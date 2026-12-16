import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";

import { supabase } from "@/integrations/supabase/client";

export const POST_MAX = 500;
export const COMMENT_MAX = 300;
const FEED_LIMIT = 50;

export type Profile = {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  created_at: string;
};

export type Author = Pick<Profile, "id" | "username" | "display_name">;

export type FeedPost = {
  id: string;
  content: string;
  created_at: string;
  author: Author;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
};

export type PostComment = {
  id: string;
  content: string;
  created_at: string;
  author: Author;
};

export type FeedTab = "all" | "following";

const PROFILE_COLUMNS = "id, username, display_name, bio, created_at";
const POST_SELECT =
  "id, content, created_at, author:profiles!posts_author_id_fkey(id, username, display_name), likes(count), comments(count)";

type PostRow = {
  id: string;
  content: string;
  created_at: string;
  author: Author | null;
  likes: { count: number }[];
  comments: { count: number }[];
};

async function decorate(rows: PostRow[], me: string): Promise<FeedPost[]> {
  const ids = rows.map((r) => r.id);
  const liked = new Set<string>();
  if (ids.length > 0) {
    const { data, error } = await supabase
      .from("likes")
      .select("post_id")
      .eq("user_id", me)
      .in("post_id", ids);
    if (error) throw error;
    for (const row of data) liked.add(row.post_id);
  }
  return rows.flatMap((r) =>
    r.author
      ? [
          {
            id: r.id,
            content: r.content,
            created_at: r.created_at,
            author: r.author,
            likeCount: r.likes[0]?.count ?? 0,
            commentCount: r.comments[0]?.count ?? 0,
            likedByMe: liked.has(r.id),
          },
        ]
      : [],
  );
}

async function fetchFollowingIds(me: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("follows")
    .select("following_id")
    .eq("follower_id", me)
    .limit(1000);
  if (error) throw error;
  return data.map((r) => r.following_id);
}

async function fetchFeed(me: string, tab: FeedTab): Promise<FeedPost[]> {
  let query = supabase
    .from("posts")
    .select(POST_SELECT)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(FEED_LIMIT);
  if (tab === "following") {
    const ids = await fetchFollowingIds(me);
    query = query.in("author_id", [me, ...ids]);
  }
  const { data, error } = await query;
  if (error) throw error;
  return decorate(data as unknown as PostRow[], me);
}

export const feedQuery = (me: string, tab: FeedTab) =>
  queryOptions({ queryKey: ["feed", me, tab], queryFn: () => fetchFeed(me, tab) });

export const myProfileQuery = (me: string) =>
  queryOptions({
    queryKey: ["profile", "me", me],
    queryFn: async (): Promise<Profile> => {
      const { data, error } = await supabase
        .from("profiles")
        .select(PROFILE_COLUMNS)
        .eq("id", me)
        .single();
      if (error) throw error;
      return data;
    },
  });

export type ProfilePage = {
  profile: Profile;
  followers: number;
  following: number;
  followedByMe: boolean;
  posts: FeedPost[];
};

async function fetchProfilePage(me: string, username: string): Promise<ProfilePage> {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("username", username)
    .maybeSingle();
  if (error) throw error;
  if (!profile) throw notFound();

  const [followers, following, mine, posts] = await Promise.all([
    supabase
      .from("follows")
      .select("follower_id", { count: "exact", head: true })
      .eq("following_id", profile.id),
    supabase
      .from("follows")
      .select("following_id", { count: "exact", head: true })
      .eq("follower_id", profile.id),
    supabase
      .from("follows")
      .select("following_id")
      .eq("follower_id", me)
      .eq("following_id", profile.id)
      .maybeSingle(),
    supabase
      .from("posts")
      .select(POST_SELECT)
      .eq("author_id", profile.id)
      .order("created_at", { ascending: false })
      .order("id")
      .limit(FEED_LIMIT),
  ]);
  for (const r of [followers, following, mine, posts]) if (r.error) throw r.error;

  return {
    profile,
    followers: followers.count ?? 0,
    following: following.count ?? 0,
    followedByMe: mine.data !== null,
    posts: await decorate((posts.data ?? []) as unknown as PostRow[], me),
  };
}

export const profilePageQuery = (me: string, username: string) =>
  queryOptions({
    queryKey: ["profile", "page", me, username],
    queryFn: () => fetchProfilePage(me, username),
  });

export type PostPage = { post: FeedPost; comments: PostComment[] };

const uuid = z.uuid();

async function fetchPostPage(me: string, postId: string): Promise<PostPage> {
  if (!uuid.safeParse(postId).success) throw notFound();
  const [post, comments] = await Promise.all([
    supabase.from("posts").select(POST_SELECT).eq("id", postId).maybeSingle(),
    supabase
      .from("comments")
      .select(
        "id, content, created_at, author:profiles!comments_author_id_fkey(id, username, display_name)",
      )
      .eq("post_id", postId)
      .order("created_at")
      .order("id")
      .limit(500),
  ]);
  if (post.error) throw post.error;
  if (comments.error) throw comments.error;
  if (!post.data) throw notFound();
  const [decorated] = await decorate([post.data as unknown as PostRow], me);
  if (!decorated) throw notFound();
  const rows = comments.data as unknown as (Omit<PostComment, "author"> & {
    author: Author | null;
  })[];
  return {
    post: decorated,
    comments: rows.flatMap((c) => (c.author ? [{ ...c, author: c.author }] : [])),
  };
}

export const postPageQuery = (me: string, postId: string) =>
  queryOptions({
    queryKey: ["post", me, postId],
    queryFn: () => fetchPostPage(me, postId),
  });

export type PersonRow = Profile & { followedByMe: boolean };

async function fetchPeople(me: string, search: string): Promise<PersonRow[]> {
  // Only letters, digits, spaces and underscores reach the filter string.
  const term = search.replace(/[^\p{L}\p{N}_ ]/gu, "").trim();
  let query = supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .neq("id", me)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(50);
  if (term) query = query.or(`username.ilike.%${term}%,display_name.ilike.%${term}%`);
  const [people, following] = await Promise.all([query, fetchFollowingIds(me)]);
  if (people.error) throw people.error;
  const set = new Set(following);
  return people.data.map((p) => ({ ...p, followedByMe: set.has(p.id) }));
}

export const peopleQuery = (me: string, search: string) =>
  queryOptions({
    queryKey: ["people", me, search],
    queryFn: () => fetchPeople(me, search),
  });

// ---- writes (the database checks every one of these against the signed-in user) ----

export const postSchema = z.string().trim().min(1, "Write something first").max(POST_MAX);
export const commentSchema = z.string().trim().min(1, "Write something first").max(COMMENT_MAX);
export const profileSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,20}$/, "3–20 characters: letters, numbers or underscores"),
  display_name: z.string().trim().min(1, "Add a name").max(50, "Keep it under 50 characters"),
  bio: z.string().trim().max(160, "Keep it under 160 characters"),
});
export type ProfileInput = z.infer<typeof profileSchema>;

export async function createPost(content: string) {
  const { error } = await supabase.from("posts").insert({ content: postSchema.parse(content) });
  if (error) throw error;
}

export async function deletePost(postId: string) {
  const { error } = await supabase.from("posts").delete().eq("id", postId);
  if (error) throw error;
}

export async function setLike(me: string, postId: string, liked: boolean) {
  const { error } = liked
    ? await supabase.from("likes").upsert({ post_id: postId }, { ignoreDuplicates: true })
    : await supabase.from("likes").delete().eq("post_id", postId).eq("user_id", me);
  if (error) throw error;
}

export async function createComment(postId: string, content: string) {
  const { error } = await supabase
    .from("comments")
    .insert({ post_id: postId, content: commentSchema.parse(content) });
  if (error) throw error;
}

export async function deleteComment(commentId: string) {
  const { error } = await supabase.from("comments").delete().eq("id", commentId);
  if (error) throw error;
}

export async function setFollow(me: string, userId: string, follow: boolean) {
  const { error } = follow
    ? await supabase.from("follows").upsert({ following_id: userId }, { ignoreDuplicates: true })
    : await supabase.from("follows").delete().eq("follower_id", me).eq("following_id", userId);
  if (error) throw error;
}

export async function updateProfile(me: string, input: ProfileInput) {
  const { error } = await supabase.from("profiles").update(profileSchema.parse(input)).eq("id", me);
  if (error) {
    if (error.code === "23505") throw new Error("That username is already taken");
    throw error;
  }
}
