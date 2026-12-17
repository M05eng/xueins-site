import type { MetadataRoute } from "next";
import { getAllArticles } from "@/lib/content";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://xueins.com";
  const staticRoutes = ["", "/tools", "/knowledge", "/news", "/courses", "/consulting", "/support/appeal"].map(
    (route) => ({
      url: `${base}${route}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: route === "" ? 1 : 0.8,
    })
  );

  const knowledgeRoutes = getAllArticles("knowledge").map((a) => ({
    url: `${base}/knowledge/${a.slug}`,
    lastModified: new Date(a.date),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const newsRoutes = getAllArticles("news").map((a) => ({
    url: `${base}/news/${a.slug}`,
    lastModified: new Date(a.date),
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...knowledgeRoutes, ...newsRoutes];
}
