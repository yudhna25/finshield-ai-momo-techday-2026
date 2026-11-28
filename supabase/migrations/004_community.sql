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
CREATE INDEX idx_post_reports_post_created ON public.post_reports (post_id, created_at);
CREATE INDEX idx_post_comments_post_created ON public.post_comments (post_id, created_at);

ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_summaries ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.community_posts, public.post_reports, public.post_comments, public.post_summaries
  FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.community_posts, public.post_reports, public.post_comments, public.post_summaries
  TO service_role;
GRANT DELETE ON TABLE public.post_summaries TO service_role;

-- A unique-key conflict aborts the whole RPC, including any counter change.
CREATE FUNCTION public.community_add_report(p_post_id UUID, p_device_hash TEXT, p_ip_hash TEXT, p_kind TEXT)
RETURNS SETOF public.community_posts
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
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

COMMIT;
