import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://havocshift.com";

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
    .select("slug, date, created_at");

  if (error || !articles) {
    console.error("Error fetching articles for sitemap:", error);
    return staticRoutes;
  }

  const articleRoutes: MetadataRoute.Sitemap = articles
    .filter((article) => Boolean(article.slug?.trim()))
    .map((article) => {
      const rawDate = article.date || article.created_at;
      const parsedDate = rawDate ? new Date(rawDate) : new Date();
      const lastModified = Number.isNaN(parsedDate.getTime())
        ? new Date()
        : parsedDate;

      return {
        url: `${baseUrl}/articles/${encodeURIComponent(article.slug!.trim())}`,
        lastModified,
        changeFrequency: "weekly",
        priority: 0.9,
      };
    });

  return [...staticRoutes, ...articleRoutes];
}