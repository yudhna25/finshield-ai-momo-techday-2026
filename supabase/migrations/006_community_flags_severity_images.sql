-- FinShield AI — mức độ bài, ảnh đính kèm, báo cáo vi phạm (khác "đồng tình") và tự giữ bài khi đủ báo cáo.
BEGIN;

ALTER TABLE public.community_posts
  ADD COLUMN severity TEXT NOT NULL DEFAULT 'WARNING' CHECK (severity IN ('DISCUSSION', 'WARNING', 'SERIOUS')),
  ADD COLUMN flag_count INTEGER NOT NULL DEFAULT 0 CHECK (flag_count >= 0),
  ADD COLUMN image_count SMALLINT NOT NULL DEFAULT 0 CHECK (image_count BETWEEN 0 AND 3);

CREATE INDEX idx_community_posts_flagged ON public.community_posts (flag_count DESC) WHERE flag_count > 0;

-- One flag per device per post; rows are deleted when an analyst resolves the reports.
CREATE TABLE public.post_flags (
  post_id UUID NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  device_hash TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN ('FALSE_INFO', 'PERSONAL_DATA', 'ABUSE', 'SPAM', 'OTHER')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (post_id, device_hash)
);

-- ponytail: JPEG data URLs in a side table (≤3 × ~290 KB per post), fine for demo scale; move to Storage if volume grows.
CREATE TABLE public.post_images (
  post_id UUID NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  position SMALLINT NOT NULL CHECK (position BETWEEN 0 AND 2),
  data_url TEXT NOT NULL CHECK (char_length(data_url) <= 400000),
  PRIMARY KEY (post_id, position)
);

ALTER TABLE public.post_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_images ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.post_flags, public.post_images FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.post_flags TO service_role;
GRANT SELECT, INSERT ON TABLE public.post_images TO service_role;

-- Flag a public post. The flag that reaches p_threshold moves the post back to PENDING_REVIEW
-- (off the feed) and writes an audit row, all in one transaction with the row lock.
CREATE FUNCTION public.community_add_flag(
  p_post_id UUID, p_device_hash TEXT, p_ip_hash TEXT, p_reason TEXT, p_threshold INTEGER
)
RETURNS SETOF public.community_posts
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_post public.community_posts%ROWTYPE;
BEGIN
  SELECT * INTO v_post FROM public.community_posts WHERE id = p_post_id FOR UPDATE;
  IF NOT FOUND OR v_post.status NOT IN ('UNVERIFIED', 'VERIFIED') THEN
    RAISE EXCEPTION 'Community post is not open for interaction.' USING ERRCODE = 'P0002';
  END IF;
  INSERT INTO public.post_flags (post_id, device_hash, ip_hash, reason)
    VALUES (p_post_id, p_device_hash, p_ip_hash, p_reason);
  UPDATE public.community_posts
    SET flag_count = flag_count + 1,
        status = CASE WHEN flag_count + 1 = p_threshold THEN 'PENDING_REVIEW' ELSE status END
    WHERE id = p_post_id
    RETURNING * INTO v_post;
  IF v_post.flag_count = p_threshold THEN
    INSERT INTO public.audit_logs (actor, action, target_id, metadata_json)
      VALUES ('CONSUMER', 'COMMUNITY_AUTO_HOLD', p_post_id::TEXT,
        pg_catalog.jsonb_build_object('flagCount', v_post.flag_count));
  END IF;
  RETURN NEXT v_post;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.community_add_flag(UUID, TEXT, TEXT, TEXT, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.community_add_flag(UUID, TEXT, TEXT, TEXT, INTEGER) TO service_role;

-- Same contract as 004, plus:
--   RESTORE ("Hiện lại") brings a reviewed HIDDEN/REJECTED post back as UNVERIFIED. It is a separate
--     action so a stale APPROVE can never resurrect a post another analyst just hid;
--   DISMISS ("Bỏ qua báo cáo") keeps a post's status;
--   APPROVE, VERIFY, RESTORE and DISMISS clear the post's flags (the analyst has looked at them).
CREATE OR REPLACE FUNCTION public.community_moderate_with_audit(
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
    OR p_action IS NULL OR p_action NOT IN ('APPROVE', 'VERIFY', 'REJECT', 'HIDE', 'DISMISS', 'RESTORE')
    OR (p_target = 'comment' AND p_action IN ('VERIFY', 'DISMISS', 'RESTORE'))
    OR (p_action = 'REJECT' AND (p_reason IS NULL
      OR p_reason NOT IN ('NO_EVIDENCE', 'PERSONAL_DATA', 'NOT_SCAM', 'DUPLICATE'))) THEN
    RAISE EXCEPTION 'Invalid community moderation action.' USING ERRCODE = '22023';
  END IF;

  IF p_target = 'post' THEN
    SELECT * INTO v_post FROM public.community_posts WHERE id = p_id FOR UPDATE;
    IF NOT FOUND THEN RETURN pg_catalog.jsonb_build_object('outcome', 'not_found'); END IF;
    v_source_status := v_post.status;
    IF (p_action = 'APPROVE' AND v_source_status <> 'PENDING_REVIEW')
      OR (p_action = 'RESTORE' AND NOT (v_source_status IN ('HIDDEN', 'REJECTED') AND v_post.reviewed_at IS NOT NULL))
      OR (p_action = 'VERIFY' AND v_source_status NOT IN ('PENDING_REVIEW', 'UNVERIFIED'))
      OR (p_action IN ('REJECT', 'HIDE') AND v_source_status NOT IN ('PENDING_REVIEW', 'UNVERIFIED', 'VERIFIED'))
      OR (p_action = 'DISMISS' AND (v_source_status NOT IN ('UNVERIFIED', 'VERIFIED') OR v_post.flag_count = 0)) THEN
      RETURN pg_catalog.jsonb_build_object('outcome', 'conflict');
    END IF;
    v_next_status := CASE p_action WHEN 'APPROVE' THEN 'UNVERIFIED' WHEN 'RESTORE' THEN 'UNVERIFIED'
      WHEN 'VERIFY' THEN 'VERIFIED' WHEN 'REJECT' THEN 'REJECTED' WHEN 'HIDE' THEN 'HIDDEN' ELSE v_source_status END;
    IF p_action IN ('APPROVE', 'VERIFY', 'DISMISS', 'RESTORE') THEN
      DELETE FROM public.post_flags WHERE post_id = p_id;
    END IF;
    UPDATE public.community_posts
      SET status = v_next_status,
          reject_reason = CASE WHEN p_action = 'REJECT' THEN p_reason ELSE NULL END,
          flag_count = CASE WHEN p_action IN ('APPROVE', 'VERIFY', 'DISMISS', 'RESTORE') THEN 0 ELSE flag_count END,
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

COMMIT;
