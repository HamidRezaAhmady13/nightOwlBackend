import PostClient from "./PostClient";

import { redirect } from "next/navigation";

export default async function PostPage({
  params,
}: {
  params: Promise<{ post: string[] }>;
}) {
  const { post } = await params;
  const postId = post[0];

  // If a slug exists, redirect to the clean UUID-only URL
  if (post.length > 1) {
    redirect(`/post/${postId}`);
  }

  return (
    <div>
      page works!
      <PostClient postId={postId} />;
    </div>
  );
}
