-- FinShield AI — MoMo Tech Contest 2026
-- Migration 002: P1 Security Hardening & Atomic Transactional Policy Decision RPC
-- Additive migration preserving 001_init.sql untouched.

-- 1. P1 #2: Lock down direct anon SELECT on scam_alerts so operational alert queue
--    is strictly served via server-verified Ops Session routes (GET /api/ops/alerts).
DROP POLICY IF EXISTS anon_read_redacted_alerts ON scam_alerts;

-- 2. P1 #3: Atomic transactional policy approval / revocation + immutable audit_logs insert.
--    Uses SELECT ... FOR UPDATE row locking so concurrent analysts serialize cleanly,
--    protected baseline rules cannot be modified or revoked, and any audit_logs failure
--    rolls back the policy_rules update atomically (zero partial commits / stray Realtime events).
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
        'expiresAt', v_updated.expires_at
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
    'policy', to_jsonb(v_updated)
  );
END;
$$;

REVOKE ALL ON FUNCTION ops_decide_policy_tx(TEXT, TEXT, TEXT, TEXT, TEXT, BIGINT, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION ops_decide_policy_tx(TEXT, TEXT, TEXT, TEXT, TEXT, BIGINT, INTEGER) FROM anon;

-- 3. P1 #5: Private Realtime Broadcast authorization for `guardian:<token>` topics.
--    Clients can only receive Broadcast events on a guardian topic when authorized
--    by a scoped JWT claim matching `guardian_token`; servers broadcast via service_role.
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
