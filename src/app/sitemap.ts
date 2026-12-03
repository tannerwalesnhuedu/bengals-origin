import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://www.havocshift.com";

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/affiliate-disclosure`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/sources`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.5,
    },
  ];

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return staticRoutes;
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  const { data: articles, error } = await supabase
    .from("articles")
    .select("slug, id, created_at");

  if (error || !articles) {
    console.error("Error fetching articles for sitemap:", error);
    return staticRoutes;
  }

const articleRoutes: MetadataRoute.Sitemap = articles
    .map((article) => {
      const slugOrId = article.slug?.trim() || String(article.id ?? "").trim();
      if (!slugOrId) return null;

      const parsedDate = article.created_at
        ? new Date(article.created_at)
        : new Date();
      const lastModified = Number.isNaN(parsedDate.getTime())
        ? new Date()
        : parsedDate;

      return {
        url: `${baseUrl}/articles/${encodeURIComponent(slugOrId)}`,
        lastModified,
        changeFrequency: "weekly" as const,
        priority: 0.9,
      };
    })
    .filter((route): route is NonNullable<typeof route> => route !== null);

  return [...staticRoutes, ...articleRoutes];
}