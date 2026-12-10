import type { Metadata } from "next";
import PostClient from "./PostClient";

export const dynamic = "force-dynamic";

function getFirstWords(content: unknown, count = 3): string {
  if (typeof content !== "string") return "";
  return content.trim().split(/\s+/).filter(Boolean).slice(0, count).join(" ");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ post: string[] }>;
}): Promise<Metadata> {
  const { post } = await params;
  const postId = post?.[0];

  if (!postId) {
    return { title: "Post" };
  }

  try {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:3001";
    const res = await fetch(`${baseUrl}/posts/${postId}`, {
      cache: "no-store",
    });

    if (!res.ok) {
      return { title: "Post" };
    }

    const data = await res.json();
    const previewWords = getFirstWords(data?.content, 3);

    return {
      title: previewWords || "Post",
      description:
        typeof data?.content === "string"
          ? data.content.trim().slice(0, 155)
          : undefined,
    };
  } catch {
    return { title: "Post" };
  }
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ post: string[] }>;
}) {
  const { post } = await params;
  const postId = post?.[0];

  if (!postId) {
    return <p>No post ID provided</p>;
  }

  return (
    <div>
      <PostClient postId={postId} />
    </div>
  );
}
