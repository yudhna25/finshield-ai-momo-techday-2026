-- FinShield AI — Community feed and moderation, server-side access only.
BEGIN;

CREATE TABLE public.community_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
  typology TEXT NOT NULL,
  cluster_key TEXT,
  masked_account TEXT,
  domain_normalized TEXT,
  status TEXT NOT NULL CHECK (status IN ('PENDING_REVIEW', 'UNVERIFIED', 'VERIFIED', 'REJECTED', 'HIDDEN')),
  reject_reason TEXT CHECK (reject_reason IN ('NO_EVIDENCE', 'PERSONAL_DATA', 'NOT_SCAM', 'DUPLICATE')),
  ai_flags JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(ai_flags) = 'array'),
  author_device_hash TEXT NOT NULL,
  source_verdict_id TEXT,
  report_count INTEGER NOT NULL DEFAULT 0 CHECK (report_count >= 0),
  comment_count INTEGER NOT NULL DEFAULT 0 CHECK (comment_count >= 0),
  is_seed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ
);

CREATE TABLE public.post_reports (
  post_id UUID NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  device_hash TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('AGREE', 'SAME_CALL', 'SAME_MESSAGE', 'ALMOST_LOST', 'LOST_MONEY')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (post_id, device_hash)
);

CREATE TABLE public.post_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  device_hash TEXT NOT NULL,
  body TEXT CHECK (char_length(body) BETWEEN 1 AND 300),
  quick_reply_code TEXT CHECK (quick_reply_code IN ('SAME_CALL', 'SAME_MESSAGE', 'ALMOST_LOST', 'LOST_MONEY', 'THANKS')),
  status TEXT NOT NULL CHECK (status IN ('VISIBLE', 'PENDING_REVIEW', 'HIDDEN')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(body, quick_reply_code) = 1)
);

CREATE TABLE public.post_summaries (
  post_id UUID PRIMARY KEY REFERENCES public.community_posts(id) ON DELETE CASCADE,
  summary TEXT NOT NULL,
  comment_count_at INTEGER NOT NULL CHECK (comment_count_at >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_community_posts_created ON public.community_posts (created_at DESC);
CREATE INDEX idx_community_posts_cluster ON public.community_posts (cluster_key);
CREATE INDEX idx_community_posts_staged ON public.community_posts (created_at, id)
  WHERE status = 'HIDDEN' AND reviewed_at IS NULL;
CREATE INDEX idx_post_reports_post_created ON public.post_reports (post_id, created_at);
CREATE INDEX idx_post_reports_recent ON public.post_reports (created_at, post_id, ip_hash);
CREATE INDEX idx_post_comments_post_created ON public.post_comments (post_id, created_at);
CREATE INDEX idx_post_comments_device_created ON public.post_comments (device_hash, created_at);

ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_summaries ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.community_posts, public.post_reports, public.post_comments, public.post_summaries
  FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.community_posts, public.post_reports, public.post_comments, public.post_summaries
  TO service_role;
GRANT DELETE ON TABLE public.post_summaries TO service_role;

-- A unique-key conflict or non-public post aborts the whole RPC, including any counter change.
CREATE FUNCTION public.community_add_report(p_post_id UUID, p_device_hash TEXT, p_ip_hash TEXT, p_kind TEXT)
RETURNS SETOF public.community_posts
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_status TEXT;
BEGIN
  SELECT status INTO v_status
  FROM public.community_posts
  WHERE id = p_post_id
  FOR UPDATE;
  IF NOT FOUND OR v_status NOT IN ('UNVERIFIED', 'VERIFIED') THEN
    RAISE EXCEPTION 'Community post is not open for interaction.' USING ERRCODE = 'P0002';
  END IF;
  IF p_kind = 'THANKS' THEN
    RETURN QUERY SELECT * FROM public.community_posts WHERE id = p_post_id;
    RETURN;
  END IF;
  INSERT INTO public.post_reports (post_id, device_hash, ip_hash, kind)
    VALUES (p_post_id, p_device_hash, p_ip_hash, p_kind);
  RETURN QUERY
    UPDATE public.community_posts
    SET report_count = report_count + 1
    WHERE id = p_post_id
    RETURNING *;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.community_add_report(UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.community_add_report(UUID, TEXT, TEXT, TEXT) TO service_role;

-- Reject new comments against non-public posts at write time, serializing with status updates.
CREATE FUNCTION public.community_assert_post_public()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_status TEXT;
BEGIN
  SELECT status INTO v_status
  FROM public.community_posts
  WHERE id = NEW.post_id
  FOR UPDATE;
  IF NOT FOUND OR v_status NOT IN ('UNVERIFIED', 'VERIFIED') THEN
    RAISE EXCEPTION 'Community post is not open for interaction.' USING ERRCODE = 'P0002';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.community_assert_post_public() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.community_assert_post_public() TO service_role;

CREATE TRIGGER post_comments_assert_post_public
BEFORE INSERT ON public.post_comments
FOR EACH ROW EXECUTE FUNCTION public.community_assert_post_public();

-- Atomically enforce post visibility, per-device hourly comment limit, comment insert, and optional quick-reply report.
CREATE FUNCTION public.community_submit_comment(
  p_post_id UUID,
  p_device_hash TEXT,
  p_body TEXT,
  p_quick_reply_code TEXT,
  p_status TEXT,
  p_ip_hash TEXT DEFAULT NULL,
  p_now TIMESTAMPTZ DEFAULT NULL,
  p_hourly_limit INTEGER DEFAULT NULL
)
RETURNS SETOF public.post_comments
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_now TIMESTAMPTZ := COALESCE(p_now, pg_catalog.now());
  v_status TEXT;
  v_recent_count INTEGER;
  v_oldest TIMESTAMPTZ;
  v_retry_after INTEGER;
  v_comment public.post_comments%ROWTYPE;
BEGIN
  IF p_hourly_limit IS NOT NULL THEN
    PERFORM pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended('community_comment:' || p_device_hash, 0)
    );
  END IF;

  SELECT status INTO v_status
  FROM public.community_posts
  WHERE id = p_post_id
  FOR UPDATE;
  IF NOT FOUND OR v_status NOT IN ('UNVERIFIED', 'VERIFIED') THEN
    RAISE EXCEPTION 'Community post is not open for interaction.' USING ERRCODE = 'P0002';
  END IF;

  IF p_hourly_limit IS NOT NULL THEN
    SELECT COUNT(*), MIN(created_at)
    INTO v_recent_count, v_oldest
    FROM public.post_comments
    WHERE device_hash = p_device_hash
      AND created_at > (v_now - INTERVAL '1 hour');
    IF v_recent_count >= p_hourly_limit THEN
      v_retry_after := GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_oldest + INTERVAL '1 hour' - v_now)))::INTEGER);
      RAISE EXCEPTION 'COMMENT_RATE_LIMIT' USING ERRCODE = 'P0001', DETAIL = v_retry_after::TEXT;
    END IF;
  END IF;

  INSERT INTO public.post_comments (post_id, device_hash, body, quick_reply_code, status, created_at)
  VALUES (p_post_id, p_device_hash, p_body, p_quick_reply_code, p_status, v_now)
  RETURNING * INTO v_comment;

  IF p_quick_reply_code IN ('SAME_CALL', 'SAME_MESSAGE', 'ALMOST_LOST', 'LOST_MONEY') THEN
    INSERT INTO public.post_reports (post_id, device_hash, ip_hash, kind, created_at)
    VALUES (p_post_id, p_device_hash, COALESCE(p_ip_hash, ''), p_quick_reply_code, v_now)
    ON CONFLICT (post_id, device_hash) DO NOTHING;
    IF FOUND THEN
      UPDATE public.community_posts
      SET report_count = report_count + 1
      WHERE id = p_post_id;
    END IF;
  END IF;

  RETURN NEXT v_comment;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.community_submit_comment(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, INTEGER)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.community_submit_comment(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, INTEGER)
  TO service_role;

-- Keep the public comment count in sync and invalidate cached summaries when a comment leaves VISIBLE.
CREATE FUNCTION public.community_update_comment_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  delta INTEGER := (NEW.status = 'VISIBLE')::integer;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    delta := delta - (OLD.status = 'VISIBLE')::integer;
  END IF;
  IF delta <> 0 THEN
    UPDATE public.community_posts
    SET comment_count = comment_count + delta
    WHERE id = NEW.post_id;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = 'VISIBLE' AND NEW.status <> 'VISIBLE' THEN
    DELETE FROM public.post_summaries WHERE post_id = NEW.post_id;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.community_update_comment_count() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.community_update_comment_count() TO service_role;

CREATE TRIGGER post_comments_update_count
AFTER INSERT OR UPDATE OF status ON public.post_comments
FOR EACH ROW EXECUTE FUNCTION public.community_update_comment_count();

-- Ops-only moderation: a row lock serializes competing decisions at the storage boundary.
-- Audit insert errors abort the RPC transaction, including counters and summary invalidation.
-- Invoker privileges are intentional: only service_role can execute or access these tables.
CREATE FUNCTION public.community_moderate_with_audit(
  p_id UUID,
  p_target TEXT,
  p_action TEXT,
  p_reason TEXT DEFAULT NULL,
  p_analyst_name TEXT DEFAULT NULL,
  p_session_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_source_status TEXT;
  v_next_status TEXT;
  v_post public.community_posts%ROWTYPE;
  v_comment public.post_comments%ROWTYPE;
  v_content JSONB;
BEGIN
  IF p_target IS NULL OR p_target NOT IN ('post', 'comment')
    OR p_action IS NULL OR p_action NOT IN ('APPROVE', 'VERIFY', 'REJECT', 'HIDE')
    OR (p_target = 'comment' AND p_action = 'VERIFY')
    OR (p_action = 'REJECT' AND (p_reason IS NULL
      OR p_reason NOT IN ('NO_EVIDENCE', 'PERSONAL_DATA', 'NOT_SCAM', 'DUPLICATE'))) THEN
    RAISE EXCEPTION 'Invalid community moderation action.' USING ERRCODE = '22023';
  END IF;

  IF p_target = 'post' THEN
    SELECT * INTO v_post FROM public.community_posts WHERE id = p_id FOR UPDATE;
    IF NOT FOUND THEN RETURN pg_catalog.jsonb_build_object('outcome', 'not_found'); END IF;
    v_source_status := v_post.status;
    IF (p_action = 'APPROVE' AND v_source_status <> 'PENDING_REVIEW')
      OR (p_action = 'VERIFY' AND v_source_status NOT IN ('PENDING_REVIEW', 'UNVERIFIED'))
      OR (p_action IN ('REJECT', 'HIDE') AND v_source_status NOT IN ('PENDING_REVIEW', 'UNVERIFIED', 'VERIFIED')) THEN
      RETURN pg_catalog.jsonb_build_object('outcome', 'conflict');
    END IF;
    v_next_status := CASE p_action WHEN 'APPROVE' THEN 'UNVERIFIED' WHEN 'VERIFY' THEN 'VERIFIED'
      WHEN 'REJECT' THEN 'REJECTED' ELSE 'HIDDEN' END;
    UPDATE public.community_posts
      SET status = v_next_status,
          reject_reason = CASE WHEN p_action = 'REJECT' THEN p_reason ELSE NULL END,
          reviewed_at = pg_catalog.now()
      WHERE id = p_id AND status = v_source_status
      RETURNING * INTO v_post;
    IF NOT FOUND THEN RETURN pg_catalog.jsonb_build_object('outcome', 'conflict'); END IF;
    v_content := pg_catalog.to_jsonb(v_post);
  ELSE
    SELECT * INTO v_comment FROM public.post_comments WHERE id = p_id FOR UPDATE;
    IF NOT FOUND THEN RETURN pg_catalog.jsonb_build_object('outcome', 'not_found'); END IF;
    v_source_status := v_comment.status;
    IF (p_action = 'APPROVE' AND v_source_status <> 'PENDING_REVIEW')
      OR (p_action IN ('REJECT', 'HIDE') AND v_source_status NOT IN ('PENDING_REVIEW', 'VISIBLE')) THEN
      RETURN pg_catalog.jsonb_build_object('outcome', 'conflict');
    END IF;
    UPDATE public.post_comments
      SET status = CASE WHEN p_action = 'APPROVE' THEN 'VISIBLE' ELSE 'HIDDEN' END
      WHERE id = p_id AND status = v_source_status
      RETURNING * INTO v_comment;
    IF NOT FOUND THEN RETURN pg_catalog.jsonb_build_object('outcome', 'conflict'); END IF;
    v_content := pg_catalog.to_jsonb(v_comment);
  END IF;

  INSERT INTO public.audit_logs (actor, action, target_id, metadata_json)
    VALUES ('HUMAN_ANALYST', 'COMMUNITY_' || p_action, p_id::TEXT,
      pg_catalog.jsonb_strip_nulls(pg_catalog.jsonb_build_object(
        'target', p_target, 'reason', p_reason, 'analystName', p_analyst_name, 'sessionId', p_session_id)));
  RETURN pg_catalog.jsonb_build_object('outcome', 'updated', 'content', v_content);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.community_moderate_with_audit(UUID, TEXT, TEXT, TEXT, TEXT, TEXT)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.community_moderate_with_audit(UUID, TEXT, TEXT, TEXT, TEXT, TEXT)
  TO service_role;

-- Aggregate ALL recent reports on public posts before ordering/limiting qualifying cards.
-- The result is bounded to 100 cards, independent of the pending/unverified review queue.
CREATE FUNCTION public.community_list_report_bursts(p_since TIMESTAMPTZ, p_limit INTEGER DEFAULT 100)
RETURNS TABLE (post JSONB, reports BIGINT, distinct_ips BIGINT)
LANGUAGE sql STABLE
SET search_path = ''
AS $$
  WITH bursts AS (
    SELECT r.post_id, COUNT(*) AS reports, COUNT(DISTINCT r.ip_hash) AS distinct_ips
    FROM public.post_reports r
    JOIN public.community_posts p ON p.id = r.post_id
    WHERE r.created_at >= p_since AND p.status IN ('UNVERIFIED', 'VERIFIED')
    GROUP BY r.post_id
    HAVING COUNT(*) >= 20 AND COUNT(DISTINCT r.ip_hash) <= 3
  )
  SELECT pg_catalog.to_jsonb(p), b.reports, b.distinct_ips
  FROM bursts b JOIN public.community_posts p ON p.id = b.post_id
  ORDER BY b.reports DESC, p.created_at DESC, p.id
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 100), 0), 100);
$$;

REVOKE EXECUTE ON FUNCTION public.community_list_report_bursts(TIMESTAMPTZ, INTEGER)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.community_list_report_bursts(TIMESTAMPTZ, INTEGER)
  TO service_role;

-- Read-only, one SQL statement: parent, total and bounded sources share one MVCC snapshot.
CREATE FUNCTION public.community_public_summary_snapshot(p_post_id UUID)
RETURNS JSONB
LANGUAGE sql STABLE
SET search_path = ''
AS $$
  SELECT (
    SELECT pg_catalog.jsonb_build_object(
      'visible_count', (SELECT pg_catalog.count(*) FROM public.post_comments c
        WHERE c.post_id = p.id AND c.status = 'VISIBLE'),
      'comments', COALESCE((
        SELECT pg_catalog.jsonb_agg(pg_catalog.to_jsonb(latest) ORDER BY latest.created_at, latest.id)
        FROM (SELECT c.* FROM public.post_comments c
          WHERE c.post_id = p.id AND c.status = 'VISIBLE'
          ORDER BY c.created_at DESC, c.id DESC LIMIT 50) latest
      ), '[]'::jsonb)
    ) FROM public.community_posts p
    WHERE p.id = p_post_id AND p.status IN ('UNVERIFIED', 'VERIFIED')
  );
$$;

REVOKE EXECUTE ON FUNCTION public.community_public_summary_snapshot(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.community_public_summary_snapshot(UUID) TO service_role;

COMMIT;
