-- FinShield AI — cho tới 30 ảnh mỗi bài (trước: 3). Chỉ nới ràng buộc, không đổi dữ liệu.
-- Tổng dung lượng ảnh một bài do ứng dụng giới hạn (COMMUNITY_IMAGES_TOTAL_CHARS, vừa thân yêu cầu 4,5 MB của Vercel).
BEGIN;

ALTER TABLE public.community_posts DROP CONSTRAINT community_posts_image_count_check;
ALTER TABLE public.community_posts
  ADD CONSTRAINT community_posts_image_count_check CHECK (image_count BETWEEN 0 AND 30);

ALTER TABLE public.post_images DROP CONSTRAINT post_images_position_check;
ALTER TABLE public.post_images
  ADD CONSTRAINT post_images_position_check CHECK (position BETWEEN 0 AND 29);

COMMIT;
