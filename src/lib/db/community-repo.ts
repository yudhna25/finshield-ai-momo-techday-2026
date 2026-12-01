import type { SupabaseClient } from '@supabase/supabase-js';
import {
  CommentRateLimitError,
  DuplicateReportError,
  PostNotPublicError,
  type CommunityRepo,
} from '@/shared/db-interfaces';
import type { CommentReaction, CommunityPost, FlagReason, PostComment, PostSummary } from '@/shared/types';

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
  // Optional: rows written before migration 006 (and test fixtures) lack these columns.
  severity?: CommunityPost['severity'];
  flag_count?: number;
  image_count?: number;
}

interface PostCommentRow {
  id: string;
  post_id: string;
  device_hash: string;
  body: string | null;
  quick_reply_code: PostComment['quickReply'] | null;
  status: PostComment['status'];
  created_at: string;
  parent_id?: string | null;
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
    severity: row.severity ?? 'WARNING',
    flagCount: row.flag_count ?? 0,
    imageCount: row.image_count ?? 0,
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
    ...(row.parent_id ? { parentId: row.parent_id } : {}),
  };
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SUPABASE_PAGE_SIZE = 1000;

function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

function quotePostgrestValue(value: string): string {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function afterCursor(createdAt: string, key: 'id' | 'device_hash', value: string): string {
  const time = quotePostgrestValue(createdAt);
  return `created_at.gt.${time},and(created_at.eq.${time},${key}.gt.${quotePostgrestValue(value)})`;
}

async function fetchAllPages<T>(
  fetchPage: (cursor?: T) => PromiseLike<{
    data: T[] | null;
    count: number | null;
    error: { code?: string; message: string } | null;
  }>,
  errorPrefix: string,
): Promise<T[]> {
  const results: T[] = [];
  let cursor: T | undefined;
  while (true) {
    const { data, count, error } = await fetchPage(cursor);
    if (error?.code === '22P02') return [];
    if (error) throw new Error(`${errorPrefix}: ${error.message}`);
    const page = data ?? [];
    if (page.length === 0) break;
    results.push(...page);
    if (count !== null && page.length >= count) break;
    cursor = page[page.length - 1];
  }
  return results;
}

export function createCommunityRepo(client: SupabaseClient): CommunityRepo {
  async function getPost(id: string): Promise<CommunityPost | null> {
    if (!isUuid(id)) return null;
    const { data, error } = await client.from('community_posts').select('*').eq('id', id).maybeSingle<CommunityPostRow>();
    if (error?.code === '22P02') return null;
    if (error) throw new Error(`Failed to fetch community post: ${error.message}`);
    return data ? mapPost(data) : null;
  }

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
        ...(input.severity ? { severity: input.severity } : {}),
        ...(input.imageCount ? { image_count: input.imageCount } : {}),
      }).select('*').single<CommunityPostRow>();
      if (error) throw new Error(`Failed to create community post: ${error.message}`);
      return mapPost(data);
    },
    async publishPost(id, status) {
      if (!isUuid(id)) return null;
      const { data, error } = await client.from('community_posts')
        .update({ status })
        .eq('id', id)
        .eq('status', 'HIDDEN')
        .is('reviewed_at', null)
        .select('*').maybeSingle<CommunityPostRow>();
      if (error?.code === '22P02') return null;
      if (error) throw new Error(`Failed to publish community post: ${error.message}`);
      return data ? mapPost(data) : null;
    },
    async listStagedPosts(limit = 100) {
      const { data, error } = await client.from('community_posts').select('*')
        .eq('status', 'HIDDEN')
        .is('reviewed_at', null)
        .order('created_at').order('id').limit(limit)
        .returns<CommunityPostRow[]>();
      if (error) throw new Error(`Failed to list staged community posts: ${error.message}`);
      return data.map(mapPost);
    },
    getPost,
    async listCandidates(sinceIso, limit) {
      const { data, error } = await client.from('community_posts').select('*')
        .in('status', ['PENDING_REVIEW', 'UNVERIFIED', 'VERIFIED']).gte('created_at', sinceIso)
        .order('created_at', { ascending: false }).order('id').limit(limit)
        .returns<CommunityPostRow[]>();
      if (error) throw new Error(`Failed to list community posts: ${error.message}`);
      return data.map(mapPost);
    },
    async listVerifiedSince(sinceIso, limit) {
      const { data, error } = await client.from('community_posts').select('*')
        .eq('status', 'VERIFIED').gte('created_at', sinceIso)
        .order('report_count', { ascending: false })
        .order('created_at', { ascending: false }).order('id').limit(limit)
        .returns<CommunityPostRow[]>();
      if (error) throw new Error(`Failed to list verified community posts: ${error.message}`);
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
      if (!isUuid(postId)) throw new PostNotPublicError('Community post not found.');
      const { data, error } = await client.rpc('community_add_report', {
        p_post_id: postId, p_device_hash: deviceHash, p_ip_hash: ipHash, p_kind: kind,
      }).single<CommunityPostRow>();
      if (error?.code === '23505') throw new DuplicateReportError('Device already reported this post.');
      if (error?.code === 'P0002' || error?.code === '23503') {
        throw new PostNotPublicError('Community post is not open for interaction.');
      }
      if (error) throw new Error(`Failed to report community post: ${error.message}`);
      return mapPost(data);
    },
    async removeReport(postId, deviceHash) {
      if (!isUuid(postId)) throw new PostNotPublicError('Community post not found.');
      const { data, error } = await client.rpc('community_remove_report', {
        p_post_id: postId, p_device_hash: deviceHash,
      }).single<CommunityPostRow>();
      if (error?.code === 'P0002') throw new PostNotPublicError('Community post is not open for interaction.');
      if (error) throw new Error(`Failed to remove community report: ${error.message}`);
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
      if (!isUuid(postId)) return [];
      const rows = await fetchAllPages<{ ip_hash: string; created_at: string; device_hash: string }>(
        (cursor) => {
          const query = client.from('post_reports')
            .select('ip_hash, created_at, device_hash', { count: 'exact' })
            .eq('post_id', postId)
            .gte('created_at', sinceIso);
          if (cursor) query.or(afterCursor(cursor.created_at, 'device_hash', cursor.device_hash));
          return query.order('created_at').order('device_hash').limit(SUPABASE_PAGE_SIZE);
        },
        'Failed to list recent report hashes',
      );
      return rows.map((row) => row.ip_hash);
    },
    async addComment(input) {
      if (!isUuid(input.postId)) throw new PostNotPublicError('Community post not found.');
      const { data, error } = await client.from('post_comments').insert({
        post_id: input.postId,
        device_hash: input.deviceHash,
        body: input.body ?? null,
        quick_reply_code: input.quickReply ?? null,
        status: input.status,
      }).select('*').single<PostCommentRow>();
      if (error?.code === 'P0002' || error?.code === '23503') {
        throw new PostNotPublicError('Community post is not open for interaction.');
      }
      if (error) throw new Error(`Failed to create post comment: ${error.message}`);
      return mapComment(data);
    },
    async countRecentDeviceComments(deviceHash, sinceIso) {
      const { data, count, error } = await client.from('post_comments')
        .select('created_at', { count: 'exact' })
        .eq('device_hash', deviceHash)
        .gt('created_at', sinceIso)
        .order('created_at')
        .limit(10)
        .returns<{ created_at: string }[]>();
      if (error) throw new Error(`Failed to count recent device comments: ${error.message}`);
      return { count: count ?? data.length, oldestCreatedAt: data[0]?.created_at };
    },
    async submitComment(input) {
      if (!isUuid(input.postId) || (input.parentId && !isUuid(input.parentId))) {
        throw new PostNotPublicError('Community post not found.');
      }
      const { data, error } = await client.rpc('community_submit_comment', {
        p_post_id: input.postId,
        p_device_hash: input.deviceHash,
        p_body: input.body ?? null,
        p_quick_reply_code: input.quickReply ?? null,
        p_status: input.status,
        p_ip_hash: input.ipHash ?? null,
        p_now: input.nowIso ?? null,
        p_hourly_limit: input.hourlyLimit ?? null,
        ...(input.parentId ? { p_parent_id: input.parentId } : {}),
      }).single<PostCommentRow>();
      if (error?.code === 'P0002' || error?.code === 'P0003' || error?.code === '23503') {
        throw new PostNotPublicError('Community post is not open for interaction.');
      }
      if (error?.code === 'P0001' && error.message.includes('COMMENT_RATE_LIMIT')) {
        const retryAfter = Number.parseInt(String(error.details ?? ''), 10);
        throw new CommentRateLimitError(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : 60);
      }
      if (error) throw new Error(`Failed to submit post comment: ${error.message}`);
      return mapComment(data);
    },
    async listComments(postId, viewerDeviceHash) {
      if (!isUuid(postId)) return [];
      const rows = await fetchAllPages<PostCommentRow>(
        (cursor) => {
          const base = client.from('post_comments')
            .select('*', { count: 'exact' })
            .eq('post_id', postId);
          const scoped = viewerDeviceHash === undefined
            ? base.eq('status', 'VISIBLE')
            : base.or(`status.eq.VISIBLE,and(status.eq.PENDING_REVIEW,device_hash.eq.${quotePostgrestValue(viewerDeviceHash)})`);
          if (cursor) scoped.or(afterCursor(cursor.created_at, 'id', cursor.id));
          return scoped.order('created_at').order('id').limit(SUPABASE_PAGE_SIZE).returns<PostCommentRow[]>();
        },
        'Failed to list post comments',
      );
      return rows.map(mapComment);
    },
    async setPostStatus(id, status, rejectReason) {
      if (!isUuid(id)) return null;
      const { data, error } = await client.from('community_posts')
        .update({ status, reject_reason: rejectReason ?? null, reviewed_at: new Date().toISOString() })
        .eq('id', id).select('*').maybeSingle<CommunityPostRow>();
      if (error?.code === '22P02') return null;
      if (error) throw new Error(`Failed to update community post status: ${error.message}`);
      return data ? mapPost(data) : null;
    },
    async readPublicSummarySnapshot(postId) {
      if (!isUuid(postId)) return null;
      const { data, error } = await client.rpc('community_public_summary_snapshot', { p_post_id: postId });
      if (error) throw new Error(`Failed to read public summary snapshot: ${error.message}`);
      if (data === null) return null;
      const snapshot = data as { visible_count: number; comments: PostCommentRow[] };
      return { visibleCount: snapshot.visible_count, comments: snapshot.comments.map(mapComment) };
    },
    async setCommentStatus(id, status) {
      if (!isUuid(id)) return null;
      const { data, error } = await client.from('post_comments').update({ status }).eq('id', id)
        .select('*').maybeSingle<PostCommentRow>();
      if (error?.code === '22P02') return null;
      if (error) throw new Error(`Failed to update post comment status: ${error.message}`);
      return data ? mapComment(data) : null;
    },
    async getSummary(postId) {
      if (!isUuid(postId)) return null;
      const { data, error } = await client.from('post_summaries').select('*').eq('post_id', postId)
        .maybeSingle<PostSummaryRow>();
      if (error?.code === '22P02') return null;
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
    async listCommentsForReview(limit) {
      if (limit <= 0) return [];
      const { data, error } = await client.from('post_comments').select('*')
        .in('status', ['PENDING_REVIEW', 'VISIBLE'])
        .order('status').order('created_at', { ascending: false }).order('id', { ascending: false })
        .limit(limit).returns<PostCommentRow[]>();
      if (error) throw new Error(`Failed to list comments for review: ${error.message}`);
      return data.map(mapComment);
    },
    async moderateWithAudit(input) {
      if (!isUuid(input.id)) return { outcome: 'not_found' };
      const { data, error } = await client.rpc('community_moderate_with_audit', {
        p_id: input.id, p_target: input.target, p_action: input.action, p_reason: input.reason ?? null,
        p_analyst_name: input.analystName ?? null, p_session_id: input.sessionId ?? null,
      });
      if (error) throw new Error(`Failed to moderate community content: ${error.message}`);
      if (!data) throw new Error('Missing community moderation result.');
      if (data.outcome === 'not_found' || data.outcome === 'conflict') return { outcome: data.outcome };
      if (data.outcome !== 'updated' || !data.content) throw new Error('Invalid community moderation result.');
      return { outcome: 'updated', content: input.target === 'post'
        ? mapPost(data.content as CommunityPostRow) : mapComment(data.content as PostCommentRow) };
    },
    async listReportBursts(sinceIso, limit) {
      if (limit <= 0) return [];
      const { data, error } = await client.rpc('community_list_report_bursts', {
        p_since: sinceIso, p_limit: Math.min(limit, 100),
      });
      if (error) throw new Error(`Failed to list community report bursts: ${error.message}`);
      if (!Array.isArray(data)) throw new Error('Invalid community report burst result.');
      return (data as { post: CommunityPostRow; reports: number; distinct_ips: number }[])
        .map((row) => ({ post: mapPost(row.post), reports: Number(row.reports), distinctIps: Number(row.distinct_ips) }));
    },
    async listForOps(limit) {
      const { data, error } = await client.from('community_posts').select('*')
        .or('status.neq.HIDDEN,reviewed_at.not.is.null')
        .order('created_at', { ascending: false }).order('id').limit(limit)
        .returns<CommunityPostRow[]>();
      if (error) throw new Error(`Failed to list posts for ops: ${error.message}`);
      return data.map(mapPost);
    },
    async deletePostWithAudit({ id, analystName, sessionId }) {
      if (!isUuid(id)) return false;
      const { data, error } = await client.rpc('community_delete_post_with_audit', {
        p_id: id, p_analyst_name: analystName ?? null, p_session_id: sessionId ?? null,
      });
      if (error) throw new Error(`Failed to delete community post: ${error.message}`);
      return data === true;
    },
    async toggleCommentReaction(commentId, deviceHash, emoji) {
      if (!isUuid(commentId)) throw new PostNotPublicError('Comment not found.');
      const { data, error } = await client.rpc('community_toggle_reaction', {
        p_comment_id: commentId, p_device_hash: deviceHash, p_emoji: emoji,
      });
      if (error?.code === 'P0002') throw new PostNotPublicError('Comment is not open for reactions.');
      if (error) throw new Error(`Failed to toggle comment reaction: ${error.message}`);
      return Object.fromEntries(Object.entries(data ?? {}).map(([k, v]) => [k, Number(v)]));
    },
    async listCommentReactions(commentIds) {
      const ids = commentIds.filter(isUuid);
      if (ids.length === 0) return [];
      // ponytail: một lần đọc tối đa 1000 dòng; phân trang nếu một bài có quá nhiều cảm xúc.
      const { data, error } = await client.from('comment_reactions').select('comment_id, emoji, device_hash')
        .in('comment_id', ids).limit(1000)
        .returns<{ comment_id: string; emoji: CommentReaction; device_hash: string }[]>();
      if (error) throw new Error(`Failed to list comment reactions: ${error.message}`);
      return data.map((row) => ({ commentId: row.comment_id, emoji: row.emoji, deviceHash: row.device_hash }));
    },
    async addFlag(postId, deviceHash, ipHash, reason, threshold) {
      if (!isUuid(postId)) throw new PostNotPublicError('Community post not found.');
      const { data, error } = await client.rpc('community_add_flag', {
        p_post_id: postId, p_device_hash: deviceHash, p_ip_hash: ipHash, p_reason: reason, p_threshold: threshold,
      }).single<CommunityPostRow>();
      if (error?.code === '23505') throw new DuplicateReportError('Device already flagged this post.');
      if (error?.code === 'P0002' || error?.code === '23503') {
        throw new PostNotPublicError('Community post is not open for interaction.');
      }
      if (error) throw new Error(`Failed to flag community post: ${error.message}`);
      return mapPost(data);
    },
    async listFlagReasons(postIds) {
      const ids = postIds.filter(isUuid);
      if (ids.length === 0) return [];
      const { data, error } = await client.from('post_flags').select('post_id, reason').in('post_id', ids)
        .returns<{ post_id: string; reason: FlagReason }[]>();
      if (error) throw new Error(`Failed to list post flags: ${error.message}`);
      return data.map((row) => ({ postId: row.post_id, reason: row.reason }));
    },
    async saveImages(postId, dataUrls) {
      if (dataUrls.length === 0) return;
      const { error } = await client.from('post_images')
        .insert(dataUrls.map((dataUrl, position) => ({ post_id: postId, position, data_url: dataUrl })));
      if (error) throw new Error(`Failed to save post images: ${error.message}`);
    },
    async getImage(postId, position) {
      if (!isUuid(postId)) return null;
      const { data, error } = await client.from('post_images').select('data_url')
        .eq('post_id', postId).eq('position', position).maybeSingle<{ data_url: string }>();
      if (error) throw new Error(`Failed to read post image: ${error.message}`);
      return data?.data_url ?? null;
    },
  };
}
