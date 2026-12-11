import type { MetadataRoute } from "next";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = "https://hamidreza-ahmadi.sbs";
  const apiBase = "https://api.hamidreza-ahmadi.sbs";

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, changeFrequency: "daily", priority: 1 },
    { url: `${siteUrl}/feed`, changeFrequency: "hourly", priority: 0.9 },
  ];

  let postPages: MetadataRoute.Sitemap = [];
  try {
    const res = await fetch(`${apiBase}/api/posts/feed?limit=100&page=1`, {
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      console.error("Sitemap feed fetch failed:", res.status, res.statusText);
      return staticPages;
    }

    const data = await res.json();
    const items = Array.isArray(data?.items) ? data.items : [];

    postPages = items
      .filter((p: { id?: string }) => Boolean(p?.id))
      .map((p: { id: string }) => ({
        url: `${siteUrl}/post/${p.id}`,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      }));
  } catch (err) {
    console.error("Sitemap feed fetch error:", err);
  }

  return [...staticPages, ...postPages];
}
