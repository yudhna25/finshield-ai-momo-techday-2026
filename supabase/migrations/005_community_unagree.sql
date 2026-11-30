-- 005: cho phép một máy huỷ lượt "Đồng tình" của chính mình (cũng là huỷ "Đăng lại").
-- Chỉ xoá dòng kind = 'AGREE'; lượt đến từ trả lời nhanh (gắn với bình luận) giữ nguyên.
-- Không có dòng để xoá thì trả bài như cũ (idempotent), số đếm không bao giờ âm.
BEGIN;

CREATE FUNCTION public.community_remove_report(p_post_id UUID, p_device_hash TEXT)
RETURNS SETOF public.community_posts
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_status TEXT;
  v_deleted INTEGER;
BEGIN
  SELECT status INTO v_status
  FROM public.community_posts
  WHERE id = p_post_id
  FOR UPDATE;
  IF NOT FOUND OR v_status NOT IN ('UNVERIFIED', 'VERIFIED') THEN
    RAISE EXCEPTION 'Community post is not open for interaction.' USING ERRCODE = 'P0002';
  END IF;
  DELETE FROM public.post_reports
    WHERE post_id = p_post_id AND device_hash = p_device_hash AND kind = 'AGREE';
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  IF v_deleted = 0 THEN
    RETURN QUERY SELECT * FROM public.community_posts WHERE id = p_post_id;
    RETURN;
  END IF;
  RETURN QUERY
    UPDATE public.community_posts
    SET report_count = GREATEST(report_count - 1, 0)
    WHERE id = p_post_id
    RETURNING *;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.community_remove_report(UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.community_remove_report(UUID, TEXT) TO service_role;
-- Hàm chạy bằng quyền người gọi: service_role cần quyền xoá dòng (đã có sẵn trên production, ghi rõ ở đây).
GRANT DELETE ON TABLE public.post_reports TO service_role;

COMMIT;
