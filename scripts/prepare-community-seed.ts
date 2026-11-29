// Offline only: print reviewable SQL; never connect to a database or load .env.
// node --import tsx scripts/prepare-community-seed.ts > community-seed.sql
import { createInMemoryRepos } from '../src/shared/in-memory-repos';

async function main() {
  const posts = await createInMemoryRepos().community.listCandidates('1970-01-01T00:00:00.000Z', 12);
  if (posts.length !== 12 || posts.some((post) => !post.isSeed)) throw new Error('Expected twelve labelled sample posts');
  const quote = (value: string) => `'${value.replaceAll("'", "''")}'`;
  console.log('-- FinShield synthetic demo posts. Review before applying after migration 004.');
  console.log('-- No real allegations, identities or transfers. Counts are simulated; is_seed remains true.');
  console.log('BEGIN;');
  posts.forEach((post, index) => {
    const id = `ad048000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`;
    const values = [id, post.title, post.body, post.typology, post.clusterKey ?? '', post.maskedAccount ?? '', post.domainNormalized ?? '', post.status, 'community-seed'];
    console.log(`INSERT INTO public.community_posts (id,title,body,typology,cluster_key,masked_account,domain_normalized,status,author_device_hash,report_count,comment_count,is_seed,created_at) VALUES (${values.map(quote).join(',')},${post.reportCount},0,true,now() - interval '${index + 1} hours') ON CONFLICT (id) DO NOTHING;`);
  });
  console.log('COMMIT;');
  console.log("SELECT count(*) AS expected_twelve FROM public.community_posts WHERE is_seed AND id BETWEEN 'ad048000-0000-4000-8000-000000000001'::uuid AND 'ad048000-0000-4000-8000-000000000012'::uuid;");
}

main().catch((error: unknown) => { console.error(error instanceof Error ? error.message : 'Seed generation failed'); process.exitCode = 1; });
