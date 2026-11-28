import { createClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type ArticleRow = {
  id: string | number;
  slug?: string | null;
  title: string;
  category?: string | null;
  image_url?: string | null;
  image_credit?: string | null;
  read_time?: string | number | null;
  date?: string | null;
  created_at?: string | null;
  content?: string | null;
};

type RelatedArticleCard = Pick<
  ArticleRow,
  "id" | "slug" | "title" | "category" | "read_time" | "date" | "created_at"
>;

function getSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }

  return createClient(url, key);
}

function formatArticleDate(rawDate?: string | null): string {
  if (!rawDate) return "";

  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) {
    return rawDate;
  }

  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatReadTime(readTime?: string | number | null): string {
  if (readTime === null || readTime === undefined || readTime === "") {
    return "";
  }
  const str = String(readTime).trim();
  return /min\s*read/i.test(str) ? str : `${str} min read`;
}

function getArticleHref(item: Pick<ArticleRow, "id" | "slug">): string {
  const target = item.slug?.trim() ? item.slug.trim() : String(item.id);
  return `/articles/${encodeURIComponent(target)}`;
}

async function getArticleBySlug(slug: string): Promise<ArticleRow | null> {
  const supabase = getSupabaseClient();
  const decodedSlug = decodeURIComponent(slug);

  const { data: bySlug, error: slugError } = await supabase
    .from("articles")
    .select("*")
    .eq("slug", decodedSlug)
    .maybeSingle();

  if (slugError) {
    console.error("Error fetching article by slug:", slugError);
  }
  if (bySlug) {
    return bySlug as ArticleRow;
  }

  const { data: byId, error: idError } = await supabase
    .from("articles")
    .select("*")
    .eq("id", decodedSlug)
    .maybeSingle();

  if (idError) {
    console.error("Error fetching article by id:", idError);
  }

  return (byId as ArticleRow) ?? null;
}

async function getRelatedArticles(
  currentArticle: ArticleRow,
  limit = 3
): Promise<RelatedArticleCard[]> {
  const supabase = getSupabaseClient();
  const results: RelatedArticleCard[] = [];
  const seenIds = new Set<string>([String(currentArticle.id)]);

  if (currentArticle.category) {
    const { data: sameCategory, error: catError } = await supabase
      .from("articles")
      .select("id, slug, title, category, read_time, date, created_at")
      .eq("category", currentArticle.category)
      .neq("id", currentArticle.id)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (catError) {
      console.error("Error fetching same-category articles:", catError);
    }

    for (const item of (sameCategory as RelatedArticleCard[]) ?? []) {
      const key = String(item.id);
      if (!seenIds.has(key) && results.length < limit) {
        seenIds.add(key);
        results.push(item);
      }
    }
  }

  if (results.length < limit) {
    const { data: fallbackPosts, error: fallbackError } = await supabase
      .from("articles")
      .select("id, slug, title, category, read_time, date, created_at")
      .neq("id", currentArticle.id)
      .order("created_at", { ascending: false })
      .limit(limit + 3);

    if (fallbackError) {
      console.error("Error fetching fallback related articles:", fallbackError);
    }

    for (const item of (fallbackPosts as RelatedArticleCard[]) ?? []) {
      const key = String(item.id);
      if (!seenIds.has(key) && results.length < limit) {
        seenIds.add(key);
        results.push(item);
      }
    }
  }

  return results;
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  const relatedArticles = await getRelatedArticles(article, 3);
  const formattedDate = formatArticleDate(article.date ?? article.created_at);
  const formattedReadTime = formatReadTime(article.read_time);
  const authorName = "Bengals Fan"; // ← Put your name here once

  return (
    <article className="max-w-3xl mx-auto px-4 py-10">
      {/* Optional back link to all articles / home */}
      <p className="text-xs text-slate-400 mt-6">
  Debug — total related found: {relatedArticles.length} | current id: {String(article.id)}
</p>
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 mb-4"
      >
        <span aria-hidden="true">←</span>
        <span>All Articles</span>
      </Link>

      {article.category ? (
        <span className="block text-xs font-extrabold uppercase tracking-wider text-[#FB4F14] mb-2">
          {article.category}
        </span>
      ) : null}

      <h1 className="text-3xl sm:text-4xl font-black text-slate-900">
        {article.title}
      </h1>

      {/* 1. TOP BYLINE: Added authorName before the date */}
      <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500 mt-3">
        <span>
          By <strong className="font-semibold text-slate-800">{authorName}</strong>
        </span>
        {formattedDate ? (
          <>
            <span>•</span>
            <span>{formattedDate}</span>
          </>
        ) : null}
        {formattedReadTime ? (
          <>
            <span>•</span>
            <span>{formattedReadTime}</span>
          </>
        ) : null}
      </div>

      {article.image_url ? (
        <figure className="mt-6">
          <img
            src={article.image_url}
            alt={article.title}
            className="w-full rounded-xl object-cover max-h-[460px]"
          />
          {article.image_credit ? (
            <figcaption className="text-xs text-slate-500 mt-2">
              {article.image_credit}
            </figcaption>
          ) : null}
        </figure>
      ) : null}

      <div className="mt-8 space-y-4 text-slate-800 leading-relaxed">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            h2: ({ children }) => (
              <h2 className="text-2xl font-extrabold text-slate-900 mt-8 mb-3">
                {children}
              </h2>
            ),
            h3: ({ children }) => (
              <h3 className="text-xl font-bold text-slate-900 mt-7 mb-2.5">
                {children}
              </h3>
            ),
            p: ({ children }) => <p className="mb-4 leading-7">{children}</p>,
            ul: ({ children }) => (
              <ul className="list-disc pl-6 my-4 space-y-1.5">{children}</ul>
            ),
            ol: ({ children }) => (
              <ol className="list-decimal pl-6 my-4 space-y-1.5">{children}</ol>
            ),
            blockquote: ({ children }) => (
              <blockquote className="border-l-4 border-[#FB4F14] pl-4 italic text-slate-600 my-5">
                {children}
              </blockquote>
            ),
            img: ({ src, alt }) => (
              <img
                src={src ?? ""}
                alt={alt ?? "Article image"}
                className="w-full rounded-xl my-6"
              />
            ),
            table: ({ children }) => (
              <div className="overflow-x-auto my-6 rounded-xl border border-slate-200">
                <table className="w-full border-collapse text-left text-sm">
                  {children}
                </table>
              </div>
            ),
            thead: ({ children }) => (
              <thead className="bg-slate-100 text-slate-900 font-bold border-b border-slate-200">
                {children}
              </thead>
            ),
            th: ({ children }) => (
              <th className="px-4 py-2.5 whitespace-nowrap">{children}</th>
            ),
            td: ({ children }) => (
              <td className="px-4 py-2.5 border-t border-slate-200">
                {children}
              </td>
            ),
          }}
        >
          {article.content ?? ""}
        </ReactMarkdown>
      </div>

      {/* 2. BOTTOM AUTHOR BIO BOX */}
      <div className="mt-12 pt-6 border-t border-slate-200 flex items-start gap-4">
        <div className="h-12 w-12 rounded-full bg-[#FB4F14] text-white font-black flex items-center justify-center shrink-0 text-lg">
          {authorName.charAt(0)}
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Written By
          </p>
          <h3 className="text-base font-extrabold text-slate-900">
            {authorName}
          </h3>
          <p className="text-sm text-slate-600 mt-1 leading-relaxed">
            Founder of Havoc Shift. Lifelong Bengals fan covering AFC North matchups, game-day gear, and Cincinnati football from the stands.{" "}
            <Link href="/about" className="text-[#FB4F14] font-semibold hover:underline">
              More about Havoc Shift →
            </Link>
          </p>
        </div>
      </div>

      {/* 3. RELATED ARTICLES */}
      {relatedArticles.length > 0 ? (
        <section aria-labelledby="related-articles-heading" className="mt-12 pt-8 border-t border-slate-200">
          <div className="flex items-center justify-between gap-4 mb-5">
            <h2
              id="related-articles-heading"
              className="text-xs font-extrabold uppercase tracking-wider text-slate-900"
            >
              {article.category ? `More From ${article.category}` : "More Takes"}
            </h2>
            <Link
              href="/"
              className="text-xs font-bold uppercase tracking-wider text-[#FB4F14] hover:underline"
            >
              All Takes →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {relatedArticles.map((related) => {
              const relatedDate = formatArticleDate(related.date ?? related.created_at);
              const relatedReadTime = formatReadTime(related.read_time);

              return (
                <Link
                  key={String(related.id)}
                  href={getArticleHref(related)}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition-all hover:border-[#FB4F14]/60 hover:shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] mb-2">
                      <span className="font-extrabold uppercase tracking-wider text-[#FB4F14] truncate">
                        {related.category || "Article"}
                      </span>
                      <span className="text-slate-400 shrink-0">
                        {relatedReadTime || relatedDate}
                      </span>
                    </div>

                    <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2 group-hover:text-[#FB4F14] transition-colors">
                      {related.title}
                    </h3>
                  </div>

                  <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#FB4F14]">
                    <span>Read Take</span>
                    <span
                      aria-hidden="true"
                      className="transition-transform group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}
    </article>
  );
}