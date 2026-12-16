CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text NOT NULL UNIQUE,
  display_name text NOT NULL,
  bio text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_username_format CHECK (username ~ '^[a-z0-9_]{3,20}$'),
  CONSTRAINT profiles_display_name_len CHECK (char_length(display_name) BETWEEN 1 AND 50),
  CONSTRAINT profiles_bio_len CHECK (char_length(bio) <= 160)
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can view profiles" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE TO authenticated
  USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));

CREATE TABLE public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT posts_content_len CHECK (char_length(btrim(content)) BETWEEN 1 AND 500)
);
CREATE INDEX posts_author_created_idx ON public.posts (author_id, created_at DESC);
CREATE INDEX posts_created_idx ON public.posts (created_at DESC, id);
GRANT SELECT, INSERT, DELETE ON public.posts TO authenticated;
GRANT ALL ON public.posts TO service_role;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can view posts" ON public.posts FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can create their own posts" ON public.posts FOR INSERT TO authenticated WITH CHECK (author_id = (select auth.uid()));
CREATE POLICY "Users can delete their own posts" ON public.posts FOR DELETE TO authenticated USING (author_id = (select auth.uid()));

CREATE TABLE public.comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT comments_content_len CHECK (char_length(btrim(content)) BETWEEN 1 AND 300)
);
CREATE INDEX comments_post_created_idx ON public.comments (post_id, created_at);
CREATE INDEX comments_author_idx ON public.comments (author_id);
GRANT SELECT, INSERT, DELETE ON public.comments TO authenticated;
GRANT ALL ON public.comments TO service_role;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can view comments" ON public.comments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can create their own comments" ON public.comments FOR INSERT TO authenticated WITH CHECK (author_id = (select auth.uid()));
CREATE POLICY "Users can delete their own comments" ON public.comments FOR DELETE TO authenticated USING (author_id = (select auth.uid()));

CREATE TABLE public.likes (
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);
CREATE INDEX likes_user_idx ON public.likes (user_id);
GRANT SELECT, INSERT, DELETE ON public.likes TO authenticated;
GRANT ALL ON public.likes TO service_role;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can view likes" ON public.likes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can add their own likes" ON public.likes FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users can remove their own likes" ON public.likes FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.follows (
  follower_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, following_id),
  CONSTRAINT follows_not_self CHECK (follower_id <> following_id)
);
CREATE INDEX follows_following_idx ON public.follows (following_id);
GRANT SELECT, INSERT, DELETE ON public.follows TO authenticated;
GRANT ALL ON public.follows TO service_role;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can view follows" ON public.follows FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can follow as themselves" ON public.follows FOR INSERT TO authenticated WITH CHECK (follower_id = (select auth.uid()));
CREATE POLICY "Users can unfollow as themselves" ON public.follows FOR DELETE TO authenticated USING (follower_id = (select auth.uid()));

CREATE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  base text;
  candidate text;
  tries int := 0;
  dname text;
BEGIN
  base := lower(regexp_replace(coalesce(split_part(NEW.email, '@', 1), ''), '[^a-zA-Z0-9_]', '', 'g'));
  base := left(base, 14);
  IF char_length(base) < 3 THEN
    base := 'user' || base;
  END IF;
  candidate := base;
  WHILE EXISTS (SELECT 1 FROM public.profiles WHERE username = candidate) AND tries < 20 LOOP
    tries := tries + 1;
    candidate := base || (floor(random() * 9000) + 1000)::int::text;
  END LOOP;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE username = candidate) THEN
    candidate := 'u' || substr(replace(NEW.id::text, '-', ''), 1, 16);
  END IF;
  dname := left(coalesce(
    nullif(btrim(NEW.raw_user_meta_data->>'display_name'), ''),
    nullif(btrim(NEW.raw_user_meta_data->>'full_name'), ''),
    nullif(btrim(NEW.raw_user_meta_data->>'name'), ''),
    base
  ), 50);
  INSERT INTO public.profiles (id, username, display_name) VALUES (NEW.id, candidate, dname);
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();