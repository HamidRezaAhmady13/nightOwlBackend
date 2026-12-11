import type { MetadataRoute } from "next";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = "https://api.hamidreza-ahmadi.sbs";

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/feed`, changeFrequency: "hourly", priority: 0.9 },
  ];

  let postPages: MetadataRoute.Sitemap = [];
  try {
    const res = await fetch(`${base}/api/posts/feed?limit=100&page=1`, {
      next: { revalidate: 3600 },
    });

    if (res.ok) {
      const data = await res.json();
      const list = Array.isArray(data)
        ? data
        : (data.items ?? data.posts ?? data.data ?? []);

      postPages = list
        .filter((p: { id?: string }) => Boolean(p?.id))
        .map((p: { id: string }) => ({
          url: `${base}/post/${p.id}`,
          changeFrequency: "weekly" as const,
          priority: 0.7,
        }));
    }
  } catch {
    // Keep static pages if feed fetch fails
  }

  return [...staticPages, ...postPages];
}
