-- FinShield AI — trả lời bình luận, thả cảm xúc cho bình luận, chuyên viên xóa hẳn bài.
-- Bình luận không còn hàng duyệt tay: AI chặn ngay lúc gửi, nên bình luận cũ đang chờ duyệt được ẩn.
BEGIN;

-- Trả lời: một cấp. Trả lời một câu trả lời thì gắn vào bình luận gốc của nó.
ALTER TABLE public.post_comments
  ADD COLUMN parent_id UUID REFERENCES public.post_comments(id) ON DELETE CASCADE;
CREATE INDEX idx_post_comments_parent ON public.post_comments (parent_id) WHERE parent_id IS NOT NULL;

UPDATE public.post_comments SET status = 'HIDDEN' WHERE status = 'PENDING_REVIEW';

CREATE TABLE public.comment_reactions (
  comment_id UUID NOT NULL REFERENCES public.post_comments(id) ON DELETE CASCADE,
  device_hash TEXT NOT NULL,
  emoji TEXT NOT NULL CHECK (emoji IN ('LIKE', 'LOVE', 'WOW', 'SAD', 'ANGRY', 'PRAY')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (comment_id, device_hash, emoji)
);
ALTER TABLE public.comment_reactions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.comment_reactions FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.comment_reactions TO service_role;

-- Xóa hẳn bài: các bảng con đều ON DELETE CASCADE.
GRANT DELETE ON TABLE public.community_posts TO service_role;

DROP FUNCTION public.community_submit_comment(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, INTEGER);

-- Như 004, thêm p_parent_id: bình luận cha phải cùng bài và đang hiện; trả lời của trả lời gắn vào gốc.
CREATE FUNCTION public.community_submit_comment(
  p_post_id UUID,
  p_device_hash TEXT,
  p_body TEXT,
  p_quick_reply_code TEXT,
  p_status TEXT,
  p_ip_hash TEXT DEFAULT NULL,
  p_now TIMESTAMPTZ DEFAULT NULL,
  p_hourly_limit INTEGER DEFAULT NULL,
  p_parent_id UUID DEFAULT NULL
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
  v_parent public.post_comments%ROWTYPE;
  v_parent_id UUID;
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

  IF p_parent_id IS NOT NULL THEN
    SELECT * INTO v_parent FROM public.post_comments WHERE id = p_parent_id;
    IF NOT FOUND OR v_parent.post_id <> p_post_id OR v_parent.status <> 'VISIBLE' THEN
      RAISE EXCEPTION 'Parent comment is not open for replies.' USING ERRCODE = 'P0003';
    END IF;
    v_parent_id := COALESCE(v_parent.parent_id, v_parent.id);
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

  INSERT INTO public.post_comments (post_id, device_hash, body, quick_reply_code, status, created_at, parent_id)
  VALUES (p_post_id, p_device_hash, p_body, p_quick_reply_code, p_status, v_now, v_parent_id)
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

REVOKE EXECUTE ON FUNCTION public.community_submit_comment(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, INTEGER, UUID)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.community_submit_comment(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, INTEGER, UUID)
  TO service_role;

-- Bật/tắt một cảm xúc của một máy trên một bình luận đang hiện của bài công khai.
-- Trả về số lượt theo từng cảm xúc của bình luận đó.
CREATE FUNCTION public.community_toggle_reaction(p_comment_id UUID, p_device_hash TEXT, p_emoji TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  PERFORM 1
  FROM public.post_comments c
  JOIN public.community_posts p ON p.id = c.post_id
  WHERE c.id = p_comment_id AND c.status = 'VISIBLE' AND p.status IN ('UNVERIFIED', 'VERIFIED');
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Comment is not open for reactions.' USING ERRCODE = 'P0002';
  END IF;

  DELETE FROM public.comment_reactions
  WHERE comment_id = p_comment_id AND device_hash = p_device_hash AND emoji = p_emoji;
  IF NOT FOUND THEN
    INSERT INTO public.comment_reactions (comment_id, device_hash, emoji)
    VALUES (p_comment_id, p_device_hash, p_emoji)
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN COALESCE((
    SELECT pg_catalog.jsonb_object_agg(emoji, n)
    FROM (SELECT emoji, pg_catalog.count(*) AS n FROM public.comment_reactions
          WHERE comment_id = p_comment_id GROUP BY emoji) t
  ), '{}'::jsonb);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.community_toggle_reaction(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.community_toggle_reaction(UUID, TEXT, TEXT) TO service_role;

-- Xóa hẳn bài (kèm ảnh, bình luận, báo cáo, tóm tắt) và ghi nhật ký trong cùng giao dịch.
CREATE FUNCTION public.community_delete_post_with_audit(
  p_id UUID,
  p_analyst_name TEXT DEFAULT NULL,
  p_session_id TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_title TEXT;
BEGIN
  DELETE FROM public.community_posts WHERE id = p_id RETURNING title INTO v_title;
  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;
  INSERT INTO public.audit_logs (actor, action, target_id, metadata_json)
    VALUES ('HUMAN_ANALYST', 'COMMUNITY_DELETE', p_id::TEXT,
      pg_catalog.jsonb_strip_nulls(pg_catalog.jsonb_build_object(
        'target', 'post', 'title', v_title, 'analystName', p_analyst_name, 'sessionId', p_session_id)));
  RETURN TRUE;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.community_delete_post_with_audit(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.community_delete_post_with_audit(UUID, TEXT, TEXT) TO service_role;

COMMIT;
