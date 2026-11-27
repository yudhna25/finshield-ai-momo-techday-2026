-- FinShield AI — Kiểm tra sau khi chạy migrations 001 → 002 → 003 trên Supabase.
-- Dán toàn bộ file vào Supabase SQL Editor và chạy. Mọi dòng phải có ok = true.
-- Chỉ đọc (SELECT), không thay đổi dữ liệu.

WITH expected_tables(name) AS (
  VALUES ('scam_alerts'), ('guardian_requests'), ('policy_rules'), ('investigation_cases'),
         ('scam_patterns_kb'), ('api_keys_demo'), ('eval_runs'), ('audit_logs'), ('guardian_nudges')
)
SELECT '01 Có đủ 9 bảng public' AS check_name,
       (SELECT count(*) FROM information_schema.tables t
          JOIN expected_tables e ON e.name = t.table_name
         WHERE t.table_schema = 'public') = 9 AS ok
UNION ALL
SELECT '02 RLS bật trên cả 9 bảng',
       (SELECT bool_and(c.relrowsecurity) FROM pg_class c
          JOIN pg_namespace n ON n.oid = c.relnamespace
          JOIN expected_tables e ON e.name = c.relname
         WHERE n.nspname = 'public')
UNION ALL
SELECT '03 Realtime publication có scam_alerts + policy_rules',
       (SELECT count(*) FROM pg_publication_tables
         WHERE pubname = 'supabase_realtime' AND schemaname = 'public'
           AND tablename IN ('scam_alerts', 'policy_rules')) = 2
UNION ALL
SELECT '04 Realtime publication KHÔNG có guardian_requests/guardian_nudges',
       (SELECT count(*) FROM pg_publication_tables
         WHERE pubname = 'supabase_realtime' AND schemaname = 'public'
           AND tablename IN ('guardian_requests', 'guardian_nudges')) = 0
UNION ALL
SELECT '05 scam_alerts không còn policy đọc công khai (002)',
       (SELECT count(*) FROM pg_policies
         WHERE schemaname = 'public' AND tablename = 'scam_alerts') = 0
UNION ALL
SELECT '06 policy_rules có policy anon_read_active_policies',
       EXISTS (SELECT 1 FROM pg_policies
                WHERE schemaname = 'public' AND tablename = 'policy_rules'
                  AND policyname = 'anon_read_active_policies')
UNION ALL
SELECT '07 Bảng nhạy cảm không có policy nào (chỉ service_role)',
       (SELECT count(*) FROM pg_policies
         WHERE schemaname = 'public'
           AND tablename IN ('guardian_requests', 'guardian_nudges', 'api_keys_demo', 'audit_logs')) = 0
UNION ALL
SELECT '08 realtime.messages có policy guardian_private_broadcast_select',
       EXISTS (SELECT 1 FROM pg_policies
                WHERE schemaname = 'realtime' AND tablename = 'messages'
                  AND policyname = 'guardian_private_broadcast_select')
UNION ALL
SELECT '09 RPC chỉ service_role được EXECUTE',
       NOT has_function_privilege('anon', 'public.ops_decide_policy_tx(text, text, text, text, text, bigint, integer)', 'EXECUTE')
   AND NOT has_function_privilege('authenticated', 'public.ops_decide_policy_tx(text, text, text, text, text, bigint, integer)', 'EXECUTE')
   AND NOT has_function_privilege('anon', 'public.increment_api_key_usage(text)', 'EXECUTE')
   AND NOT has_function_privilege('anon', 'public.search_scam_patterns_kb(text, integer)', 'EXECUTE')
   AND has_function_privilege('service_role', 'public.ops_decide_policy_tx(text, text, text, text, text, bigint, integer)', 'EXECUTE')
   AND has_function_privilege('service_role', 'public.increment_api_key_usage(text)', 'EXECUTE')
   AND has_function_privilege('service_role', 'public.search_scam_patterns_kb(text, integer)', 'EXECUTE')
UNION ALL
SELECT '10 Extension pg_trgm đã cài',
       EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm')
UNION ALL
SELECT '11 Seed: 4 luật nền is_protected ACTIVE',
       (SELECT count(*) FROM public.policy_rules WHERE is_protected AND status = 'ACTIVE') = 4
UNION ALL
SELECT '12 Seed: 20 mẫu Threat KB',
       (SELECT count(*) FROM public.scam_patterns_kb) = 20
UNION ALL
SELECT '13 Seed: API key sandbox đang hoạt động',
       EXISTS (SELECT 1 FROM public.api_keys_demo WHERE id = 'key-demo-momo-2026' AND is_active)
UNION ALL
SELECT '14 Migration 003: cột guardian_requests.sender_on_call',
       EXISTS (SELECT 1 FROM information_schema.columns
                WHERE table_schema = 'public' AND table_name = 'guardian_requests'
                  AND column_name = 'sender_on_call')
UNION ALL
SELECT '15 Migration 002: eval seed không còn chỉ số injection giả',
       (SELECT prompt_injection_resistance IS NULL FROM public.eval_runs WHERE id = 'eval-seed-01');
