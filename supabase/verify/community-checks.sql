-- Read-only checks after 004–008 community migrations; apply no schema/data changes here.
SELECT t.name, c.relrowsecurity AS rls_enabled,
       NOT has_table_privilege('anon', 'public.' || t.name, 'SELECT') AS anon_no_select,
       NOT has_table_privilege('authenticated', 'public.' || t.name, 'SELECT') AS authenticated_no_select
FROM (VALUES ('community_posts'), ('post_reports'), ('post_comments'), ('post_summaries'),
             ('post_flags'), ('post_images'), ('comment_reactions')) AS t(name)
LEFT JOIN pg_class c ON c.oid = to_regclass('public.' || t.name);

SELECT routine_name, grantee, privilege_type
FROM information_schema.routine_privileges
WHERE routine_schema = 'public' AND routine_name LIKE '%community%'
ORDER BY routine_name, grantee;

SELECT status, is_seed, count(*) FROM public.community_posts GROUP BY status, is_seed ORDER BY status, is_seed;
