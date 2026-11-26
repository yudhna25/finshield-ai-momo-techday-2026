-- FinShield AI — MoMo Tech Contest 2026
-- Migration 002: P1/P2 Security Hardening, Strict RPC ACLs, Containment Persistence & FTS/pg_trgm KB Search
-- Additive migration preserving 001_init.sql untouched.

-- 1. P1 #2: Lock down direct anon SELECT on scam_alerts so operational alert queue
--    is strictly served via server-verified Ops Session routes (GET /api/ops/alerts & /api/ops/alerts/stream).
DROP POLICY IF EXISTS anon_read_redacted_alerts ON scam_alerts;

-- 2. P2 #7: Allow unmeasured prompt_injection_resistance to be stored as NULL instead of fabricated 1.0
--    and clear the synthetic 1.0 placeholder on the pre-run seed row from 001_init.sql.
ALTER TABLE eval_runs ALTER COLUMN prompt_injection_resistance DROP NOT NULL;
ALTER TABLE eval_runs ALTER COLUMN prompt_injection_resistance DROP DEFAULT;
UPDATE eval_runs SET prompt_injection_resistance = NULL WHERE id = 'eval-seed-01';

-- 3. P1 #3 & P2 #6: Atomic transactional policy approval / revocation + immutable audit_logs insert
--    + server-side CONTAINED status update strictly for alerts linked to that draft policy.
CREATE OR REPLACE FUNCTION ops_decide_policy_tx(
  p_policy_id TEXT,
  p_action TEXT,
  p_analyst_name TEXT,
  p_session_id TEXT DEFAULT NULL,
  p_override_effect TEXT DEFAULT NULL,
  p_override_min_amount_vnd BIGINT DEFAULT NULL,
  p_ttl_hours INTEGER DEFAULT 6
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row policy_rules%ROWTYPE;
  v_updated policy_rules%ROWTYPE;
  v_next_conditions JSONB;
  v_next_effect TEXT;
  v_expires_at TIMESTAMPTZ;
  v_contained_ids TEXT[] := ARRAY[]::TEXT[];
BEGIN
  IF p_action NOT IN ('APPROVE', 'REVOKE') THEN
    RETURN jsonb_build_object(
      'ok', FALSE,
      'error_code', 'INVALID_ACTION',
      'message', 'Unsupported policy action.'
    );
  END IF;

  SELECT * INTO v_row
  FROM policy_rules
  WHERE id = p_policy_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', FALSE,
      'error_code', 'POLICY_NOT_FOUND',
      'message', format('Không tìm thấy chính sách %s.', p_policy_id)
    );
  END IF;

  IF v_row.is_protected THEN
    RETURN jsonb_build_object(
      'ok', FALSE,
      'error_code', 'PROTECTED_POLICY',
      'message', 'Luật nền bảo vệ hệ thống (is_protected = true) không thể bị sửa đổi hoặc thu hồi.'
    );
  END IF;

  IF p_action = 'APPROVE' THEN
    IF v_row.status NOT IN ('DRAFT_BY_AI', 'EXPIRED') THEN
      RETURN jsonb_build_object(
        'ok', FALSE,
        'error_code', 'INVALID_POLICY_STATE',
        'message', format('Chính sách %s đang ở trạng thái %s, không thể phê duyệt lại.', v_row.code, v_row.status)
      );
    END IF;

    v_next_effect := COALESCE(p_override_effect, v_row.effect);
    v_next_conditions := COALESCE(v_row.conditions_json, '{}'::jsonb);
    IF p_override_min_amount_vnd IS NOT NULL THEN
      v_next_conditions := jsonb_set(
        v_next_conditions,
        '{minAmountVnd}',
        to_jsonb(p_override_min_amount_vnd),
        TRUE
      );
    END IF;
    v_expires_at := NOW() + make_interval(hours => GREATEST(1, p_ttl_hours));

    UPDATE policy_rules
    SET
      status = 'ACTIVE',
      approved_by_human = p_analyst_name,
      effect = v_next_effect,
      conditions_json = v_next_conditions,
      expires_at = v_expires_at
    WHERE id = v_row.id
    RETURNING * INTO v_updated;

    WITH updated_alerts AS (
      UPDATE scam_alerts
      SET status = 'CONTAINED'
      WHERE id IN (
        SELECT alert_id
        FROM investigation_cases
        WHERE draft_policy_id = v_row.id
      )
      RETURNING id
    )
    SELECT COALESCE(array_agg(id), ARRAY[]::TEXT[])
    INTO v_contained_ids
    FROM updated_alerts;

    INSERT INTO audit_logs (actor, action, target_id, metadata_json)
    VALUES (
      'HUMAN_ANALYST',
      'APPROVE_POLICY',
      v_updated.id,
      jsonb_build_object(
        'code', v_updated.code,
        'analystName', p_analyst_name,
        'sessionId', p_session_id,
        'effect', v_updated.effect,
        'expiresAt', v_updated.expires_at,
        'containedAlertIds', to_jsonb(v_contained_ids)
      )
    );
  ELSE
    IF v_row.status <> 'ACTIVE' THEN
      RETURN jsonb_build_object(
        'ok', FALSE,
        'error_code', 'INVALID_POLICY_STATE',
        'message', format('Chính sách %s đang ở trạng thái %s, chỉ có thể thu hồi luật ACTIVE.', v_row.code, v_row.status)
      );
    END IF;

    UPDATE policy_rules
    SET
      status = 'REVOKED',
      approved_by_human = p_analyst_name
    WHERE id = v_row.id
    RETURNING * INTO v_updated;

    INSERT INTO audit_logs (actor, action, target_id, metadata_json)
    VALUES (
      'HUMAN_ANALYST',
      'REVOKE_POLICY',
      v_updated.id,
      jsonb_build_object(
        'code', v_updated.code,
        'analystName', p_analyst_name,
        'sessionId', p_session_id
      )
    );
  END IF;

  RETURN jsonb_build_object(
    'ok', TRUE,
    'policy', to_jsonb(v_updated),
    'contained_alert_ids', to_jsonb(v_contained_ids)
  );
END;
$$;

-- 4. P2 #9: Atomic sandbox API key usage increment
CREATE OR REPLACE FUNCTION increment_api_key_usage(p_api_key TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id TEXT;
BEGIN
  UPDATE api_keys_demo
  SET request_count = request_count + 1
  WHERE api_key = p_api_key
    AND is_active = TRUE
  RETURNING id INTO v_id;

  RETURN FOUND;
END;
$$;

-- 5. P2 #13: Threat KB search using indexed expression (title || ' ' || pattern_text)
--    with search_path = public, extensions so pg_trgm works on hosted Supabase (extensions schema)
--    and uses idx_scam_patterns_trgm (pattern_text % p_query) without unindexed OR.
CREATE OR REPLACE FUNCTION search_scam_patterns_kb(
  p_query TEXT,
  p_limit INTEGER DEFAULT 3
)
RETURNS TABLE (
  id TEXT,
  typology TEXT,
  title TEXT,
  pattern_text TEXT,
  source_note TEXT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_limit INTEGER := GREATEST(1, LEAST(COALESCE(p_limit, 3), 20));
  v_tsq TSQUERY;
BEGIN
  v_tsq := websearch_to_tsquery('simple', p_query);

  RETURN QUERY
  WITH fts_hits AS (
    SELECT
      k.id,
      k.typology,
      k.title,
      k.pattern_text,
      k.source_note,
      ts_rank(to_tsvector('simple', k.title || ' ' || k.pattern_text), v_tsq) AS rank_score
    FROM scam_patterns_kb k
    WHERE to_tsvector('simple', k.title || ' ' || k.pattern_text) @@ v_tsq
    ORDER BY rank_score DESC
    LIMIT v_limit
  )
  SELECT f.id, f.typology, f.title, f.pattern_text, f.source_note
  FROM fts_hits f;

  IF NOT FOUND THEN
    RETURN QUERY
    SELECT
      k.id,
      k.typology,
      k.title,
      k.pattern_text,
      k.source_note
    FROM scam_patterns_kb k
    WHERE k.pattern_text % p_query
    ORDER BY similarity(k.pattern_text, p_query) DESC
    LIMIT v_limit;
  END IF;
END;
$$;

-- 6. New P1 #1: Lock down EXECUTE ACLs on ALL 3 SECURITY DEFINER RPCs.
--    Revoke PUBLIC, anon, AND authenticated (handling Supabase default schema grants),
--    and explicitly GRANT EXECUTE strictly to service_role.
REVOKE ALL ON FUNCTION ops_decide_policy_tx(TEXT, TEXT, TEXT, TEXT, TEXT, BIGINT, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION increment_api_key_usage(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION search_scam_patterns_kb(TEXT, INTEGER) FROM PUBLIC;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON FUNCTION ops_decide_policy_tx(TEXT, TEXT, TEXT, TEXT, TEXT, BIGINT, INTEGER) FROM anon;
    REVOKE ALL ON FUNCTION increment_api_key_usage(TEXT) FROM anon;
    REVOKE ALL ON FUNCTION search_scam_patterns_kb(TEXT, INTEGER) FROM anon;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON FUNCTION ops_decide_policy_tx(TEXT, TEXT, TEXT, TEXT, TEXT, BIGINT, INTEGER) FROM authenticated;
    REVOKE ALL ON FUNCTION increment_api_key_usage(TEXT) FROM authenticated;
    REVOKE ALL ON FUNCTION search_scam_patterns_kb(TEXT, INTEGER) FROM authenticated;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    GRANT EXECUTE ON FUNCTION ops_decide_policy_tx(TEXT, TEXT, TEXT, TEXT, TEXT, BIGINT, INTEGER) TO service_role;
    GRANT EXECUTE ON FUNCTION increment_api_key_usage(TEXT) TO service_role;
    GRANT EXECUTE ON FUNCTION search_scam_patterns_kb(TEXT, INTEGER) TO service_role;
  END IF;
END $$;

-- 7. P1 #5: Private Realtime Broadcast authorization for `guardian:<token>` topics.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'realtime' AND table_name = 'messages'
  ) THEN
    EXECUTE 'DROP POLICY IF EXISTS guardian_private_broadcast_select ON realtime.messages';
    EXECUTE $pol$
      CREATE POLICY guardian_private_broadcast_select ON realtime.messages
        FOR SELECT TO authenticated
        USING (
          extension = 'broadcast'
          AND realtime.topic() = ('guardian:' || COALESCE(current_setting('request.jwt.claims', true)::jsonb->>'guardian_token', ''))
        )
    $pol$;
  END IF;
END $$;
