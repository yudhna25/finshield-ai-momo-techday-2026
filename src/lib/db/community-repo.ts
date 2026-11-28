import type { SupabaseClient } from '@supabase/supabase-js';
import { DuplicateReportError, type CommunityRepo } from '@/shared/db-interfaces';
import type { CommunityPost, PostComment, PostSummary } from '@/shared/types';

interface CommunityPostRow {
  id: string;
  title: string;
  body: string;
  typology: CommunityPost['typology'];
  cluster_key: string | null;
  masked_account: string | null;
  domain_normalized: string | null;
  status: CommunityPost['status'];
  reject_reason: CommunityPost['rejectReason'] | null;
  ai_flags: string[];
  author_device_hash: string;
  source_verdict_id: string | null;
  report_count: number;
  comment_count: number;
  is_seed: boolean;
  created_at: string;
  reviewed_at: string | null;
}

interface PostCommentRow {
  id: string;
  post_id: string;
  device_hash: string;
  body: string | null;
  quick_reply_code: PostComment['quickReply'] | null;
  status: PostComment['status'];
  created_at: string;
}

interface PostSummaryRow {
  post_id: string;
  summary: string;
  comment_count_at: number;
  created_at: string;
}

function mapPost(row: CommunityPostRow): CommunityPost {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    typology: row.typology,
    clusterKey: row.cluster_key ?? undefined,
    maskedAccount: row.masked_account ?? undefined,
    domainNormalized: row.domain_normalized ?? undefined,
    status: row.status,
    rejectReason: row.reject_reason ?? undefined,
    aiFlags: row.ai_flags,
    authorDeviceHash: row.author_device_hash,
    sourceVerdictId: row.source_verdict_id ?? undefined,
    reportCount: row.report_count,
    commentCount: row.comment_count,
    isSeed: row.is_seed,
    createdAt: row.created_at,
    reviewedAt: row.reviewed_at ?? undefined,
  };
}

function mapComment(row: PostCommentRow): PostComment {
  return {
    id: row.id,
    postId: row.post_id,
    deviceHash: row.device_hash,
    body: row.body ?? undefined,
    quickReply: row.quick_reply_code ?? undefined,
    status: row.status,
    createdAt: row.created_at,
  };
}

export function createCommunityRepo(client: SupabaseClient): CommunityRepo {
  return {
    async createPost(input) {
      const { data, error } = await client.from('community_posts').insert({
        title: input.title,
        body: input.body,
        typology: input.typology,
        cluster_key: input.clusterKey ?? null,
        masked_account: input.maskedAccount ?? null,
        domain_normalized: input.domainNormalized ?? null,
        status: input.status,
        reject_reason: input.rejectReason ?? null,
        ai_flags: input.aiFlags,
        author_device_hash: input.authorDeviceHash,
        source_verdict_id: input.sourceVerdictId ?? null,
        reviewed_at: input.reviewedAt ?? null,
      }).select('*').single<CommunityPostRow>();
      if (error) throw new Error(`Failed to create community post: ${error.message}`);
      return mapPost(data);
    },
    async getPost(id) {
      const { data, error } = await client.from('community_posts').select('*').eq('id', id).maybeSingle<CommunityPostRow>();
      if (error) throw new Error(`Failed to fetch community post: ${error.message}`);
      return data ? mapPost(data) : null;
    },
    async listCandidates(sinceIso, limit) {
      const { data, error } = await client.from('community_posts').select('*')
        .in('status', ['PENDING_REVIEW', 'UNVERIFIED', 'VERIFIED']).gte('created_at', sinceIso)
        .order('created_at', { ascending: false }).order('id').limit(limit)
        .returns<CommunityPostRow[]>();
      if (error) throw new Error(`Failed to list community posts: ${error.message}`);
      return data.map(mapPost);
    },
    async listForReview(limit) {
      const { data, error } = await client.from('community_posts').select('*')
        .in('status', ['PENDING_REVIEW', 'UNVERIFIED'])
        .order('status').order('report_count', { ascending: false })
        .order('created_at', { ascending: false }).order('id').limit(limit)
        .returns<CommunityPostRow[]>();
      if (error) throw new Error(`Failed to list posts for review: ${error.message}`);
      return data.map(mapPost);
    },
    async addReport(postId, deviceHash, ipHash, kind) {
      const { data, error } = await client.rpc('community_add_report', {
        p_post_id: postId, p_device_hash: deviceHash, p_ip_hash: ipHash, p_kind: kind,
      }).single<CommunityPostRow>();
      if (error?.code === '23505') throw new DuplicateReportError('Device already reported this post.');
      if (error) throw new Error(`Failed to report community post: ${error.message}`);
      return mapPost(data);
    },
    async countReportsByCluster(clusterKey) {
      const { count, error } = await client.from('post_reports')
        .select('community_posts!inner(cluster_key)', { count: 'exact', head: true })
        .eq('community_posts.cluster_key', clusterKey);
      if (error) throw new Error(`Failed to count reports by cluster: ${error.message}`);
      return count ?? 0;
    },
    async recentReportIpHashes(postId, sinceIso) {
      const { data, error } = await client.from('post_reports').select('ip_hash')
        .eq('post_id', postId).gte('created_at', sinceIso).order('created_at').order('device_hash')
        .returns<{ ip_hash: string }[]>();
      if (error) throw new Error(`Failed to list recent report hashes: ${error.message}`);
      return data.map((row) => row.ip_hash);
    },
    async addComment(input) {
      const { data, error } = await client.from('post_comments').insert({
        post_id: input.postId,
        device_hash: input.deviceHash,
        body: input.body ?? null,
        quick_reply_code: input.quickReply ?? null,
        status: input.status,
      }).select('*').single<PostCommentRow>();
      if (error) throw new Error(`Failed to create post comment: ${error.message}`);
      return mapComment(data);
    },
    async listComments(postId, viewerDeviceHash) {
      const query = () => client.from('post_comments').select('*').eq('post_id', postId)
        .order('created_at').order('id');
      const [visible, pending] = await Promise.all([
        query().eq('status', 'VISIBLE').returns<PostCommentRow[]>(),
        viewerDeviceHash === undefined
          ? null
          : query().eq('status', 'PENDING_REVIEW').eq('device_hash', viewerDeviceHash).returns<PostCommentRow[]>(),
      ]);
      const error = visible.error ?? pending?.error;
      if (error) throw new Error(`Failed to list post comments: ${error.message}`);
      // Moderation can move a comment between the two reads.
      const rows = new Map((pending?.data ?? []).map((row) => [row.id, row]));
      for (const row of visible.data ?? []) rows.set(row.id, row);
      return [...rows.values()]
        .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))
        .map(mapComment);
    },
    async setPostStatus(id, status, rejectReason) {
      const { data, error } = await client.from('community_posts')
        .update({ status, reject_reason: rejectReason ?? null, reviewed_at: new Date().toISOString() })
        .eq('id', id).select('*').maybeSingle<CommunityPostRow>();
      if (error) throw new Error(`Failed to update community post status: ${error.message}`);
      return data ? mapPost(data) : null;
    },
    async setCommentStatus(id, status) {
      const { data, error } = await client.from('post_comments').update({ status }).eq('id', id)
        .select('*').maybeSingle<PostCommentRow>();
      if (error) throw new Error(`Failed to update post comment status: ${error.message}`);
      return data ? mapComment(data) : null;
    },
    async getSummary(postId) {
      const { data, error } = await client.from('post_summaries').select('*').eq('post_id', postId)
        .maybeSingle<PostSummaryRow>();
      if (error) throw new Error(`Failed to fetch post summary: ${error.message}`);
      return data ? {
        postId: data.post_id, summary: data.summary, commentCountAt: data.comment_count_at, createdAt: data.created_at,
      } : null;
    },
    async saveSummary(summary) {
      const { error } = await client.from('post_summaries').upsert({
        post_id: summary.postId,
        summary: summary.summary,
        comment_count_at: summary.commentCountAt,
        created_at: summary.createdAt,
      }, { onConflict: 'post_id' });
      if (error) throw new Error(`Failed to save post summary: ${error.message}`);
    },
  };
}
