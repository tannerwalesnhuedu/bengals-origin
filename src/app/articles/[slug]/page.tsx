import type { ReactNode } from "react";
import { createClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export const dynamic = "force-dynamic";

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
  affiliate_url?: string | null;
};

type RelatedArticleCard = Pick<
  ArticleRow,
  "id" | "slug" | "title" | "category" | "read_time"
>;

type TocItem = {
  id: string;
  text: string;
  level: 2 | 3;
};

type SluggerFn = (rawText: string) => string;

function normalizeMarkdownNewlines(markdown: string): string {
  return markdown.replace(/\r\n/g, "\n").replace(/\\n/g, "\n");
}

function stripMarkdownInline(raw: string): string {
  return raw
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~]+/g, "")
    .replace(/<[^>]+>/g, "")
    .trim();
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function createHeadingSlugger(): SluggerFn {
  const counts = new Map<string, number>();

  return (rawText: string): string => {
    const base = slugifyHeading(stripMarkdownInline(rawText)) || "section";
    const nextCount = (counts.get(base) ?? 0) + 1;
    counts.set(base, nextCount);
    return nextCount === 1 ? base : `${base}-${nextCount}`;
  };
}

function extractHeadings(
  markdown: string,
  includeH3 = true,
  slugger: SluggerFn = createHeadingSlugger()
): TocItem[] {
  const normalized = normalizeMarkdownNewlines(markdown).replace(
    /([^\n])\s+(#{2,3}\s+)/g,
    "$1\n$2"
  );
  const headings: TocItem[] = [];
  let inCodeBlock = false;

  for (const line of normalized.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    const match = trimmed.match(/^(#{2,3})\s+(.+)$/);
    if (!match) continue;

    const level = match[1].length as 2 | 3;
    if (level === 3 && !includeH3) continue;

    const cleanText = stripMarkdownInline(match[2]);
    if (!cleanText) continue;

    headings.push({
      id: slugger(cleanText),
      text: cleanText,
      level,
    });
  }

  return headings;
}

function formatTocLabel(text: string, maxChars = 26): string {
  const clean = text.trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, maxChars).trimEnd()}...`;
}

function getNodeText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(getNodeText).join("");
  }
  if (node && typeof node === "object" && "props" in node) {
    return getNodeText(
      (node as { props?: { children?: ReactNode } }).props?.children
    );
  }
  return "";
}

function getSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY"
    );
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

  const { data, error } = await supabase
    .from("articles")
    .select("id, slug, title, category, read_time")
    .order("id", { ascending: false })
    .limit(12);

  if (error || !data) {
    console.error("getRelatedArticles error:", error);
    return [];
  }

  const others = (data as RelatedArticleCard[]).filter(
    (item) => String(item.id) !== String(currentArticle.id)
  );

  const currentCat = (currentArticle.category ?? "").trim().toLowerCase();
  const sameCategory = currentCat
    ? others.filter(
        (item) => (item.category ?? "").trim().toLowerCase() === currentCat
      )
    : [];

  const otherCategories = others.filter((item) => !sameCategory.includes(item));

  return [...sameCategory, ...otherCategories].slice(0, limit);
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
  const authorName = "Bengals Fan";

 const markdownContent = normalizeMarkdownNewlines(article.content ?? "");
  const tocSlugger = createHeadingSlugger();
  const headings = extractHeadings(markdownContent, false, tocSlugger);
  const renderHeadingId = createHeadingSlugger();
  const resolvedSlug = article.slug?.trim() || String(article.id);

  return (
    <div className="relative py-10 px-4">
      {/* Fixed sleek Jump to Section box on wide desktop screens */}
      {headings.length > 0 ? (
        <aside className="hidden lg:block fixed right-4 top-28 z-30 w-48">
          <nav
            aria-label="Jump to section"
            className="rounded-xl border border-slate-200 bg-white/95 p-3.5 shadow-sm backdrop-blur-xs"
          >
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
              Jump to Section
            </p>
            <div className="flex flex-col gap-1">
              {headings.map((heading) => (
                <a
                  key={heading.id}
                  href={`#${heading.id}`}
                  title={heading.text}
                  className="rounded-md px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#FB4F14]"
                >
                  {formatTocLabel(heading.text, 22)}
                </a>
              ))}
            </div>
          </nav>
        </aside>
      ) : null}

      {/* Centered main article column */}
     <article className="max-w-2xl mx-auto">
        <Link className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 mb-4" href="/">
          <span aria-hidden="true">←</span>
          <span>All Articles</span>
        </Link>

        {article.category ? (
          <span className="block text-xs font-extrabold uppercase tracking-wider text-[#FB4F14] mb-2">
            {article.category}
          </span>
        ) : null}

        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
          {article.title}
        </h1>

        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500 mt-3 pb-6 border-b border-slate-200">
          <span>
            By{" "}
            <strong className="font-semibold text-slate-800">
              {authorName}
            </strong>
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
              className="w-full rounded-xl object-cover max-h-115 shadow-sm"
            />
            {article.image_credit ? (
              <figcaption className="text-xs text-slate-500 mt-2">
                {article.image_credit}
              </figcaption>
            ) : null}
          </figure>
        ) : null}

        {/* Compact inline Jump to Section box on smaller screens */}
        {headings.length > 0 ? (
          <nav
            aria-label="Jump to section"
            className="lg:hidden mt-6 rounded-xl border border-slate-200 bg-slate-50/90 p-3.5"
          >
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
              Jump to Section
            </p>
            <div className="flex flex-wrap gap-1.5">
              {headings.map((heading) => (
                <a
                  key={heading.id}
                  href={`#${heading.id}`}
                  title={heading.text}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors hover:border-[#FB4F14] hover:text-[#FB4F14]"
                >
                  {formatTocLabel(heading.text, 22)}
                </a>
              ))}
            </div>
          </nav>
        ) : null}

        <div className="mt-8 space-y-4 text-slate-800 leading-relaxed">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              a: ({ href, children }) => {
  const isExternal = href?.startsWith("http");
  return (
    <a
      href={href}
      target={isExternal ? "_blank" : undefined}
      rel={isExternal ? "noopener noreferrer sponsored" : undefined}
      className="font-semibold text-blue-600 underline decoration-blue-600/40 underline-offset-2 transition-colors hover:text-blue-800 hover:decoration-blue-800"
    >
      {children}
    </a>
  );
},            
              h2: ({ children }) => {
                const id = renderHeadingId(getNodeText(children));
                return (
                  <h2
                    id={id}
                    className="scroll-mt-24 text-2xl font-extrabold text-slate-900 mt-9 mb-3"
                  >
                    {children}
                  </h2>
                );
              },
              h3: ({ children }) => {
                const id = renderHeadingId(getNodeText(children));
                return (
                  <h3
                    id={id}
                    className="scroll-mt-24 text-xl font-extrabold text-slate-900 mt-8 mb-2.5"
                  >
                    {children}
                  </h3>
                );
              },
              p: ({ children }) => (
                <p className="mb-4 leading-7 text-[17px] text-slate-700">
                  {children}
                </p>
              ),
              ul: ({ children }) => (
                <ul className="list-disc pl-6 my-4 space-y-1.5 text-slate-700">
                  {children}
                </ul>
              ),
              ol: ({ children }) => (
                <ol className="list-decimal pl-6 my-4 space-y-1.5 text-slate-700">
                  {children}
                </ol>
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
            {markdownContent}
          </ReactMarkdown>

          {article.affiliate_url ? (
            <div className="my-8 rounded-2xl border border-[#FB4F14]/30 bg-orange-50/40 p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FB4F14]">
                    Featured Fan Gear
                  </span>
                  <h3 className="mt-1 text-base font-extrabold text-slate-900">
                    Check Current Sizing &amp; Availability
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Compare official Bengals jersey tiers, colors, and game-day stock.
                  </p>
                </div>
                <a
                  href={article.affiliate_url}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="shrink-0 inline-flex items-center justify-center rounded-xl bg-[#FB4F14] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white transition-colors hover:bg-[#e0430c]"
                >
                  Shop Gear →
                </a>
              </div>
              <p className="mt-3 pt-3 border-t border-orange-200/60 text-[11px] text-slate-500">
                Disclosure: Havoc Shift may earn a commission at no extra cost to you if you buy through this link.{" "}
                <Link href="/affiliate-disclosure" className="underline hover:text-slate-700">
                  Learn more
                </Link>
                .
              </p>
            </div>
          ) : null}

          <div className="mt-10 pt-6 border-t border-slate-200 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Research &amp; Fact-Checking
            </p>
            <p className="text-sm text-slate-600 mt-0.5">
              View the stats, links, and references used in this breakdown.
            </p>
          </div>
          <Link
            href={`/sources?slug=${encodeURIComponent(resolvedSlug)}`}
            className="shrink-0 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#FB4F14] transition-colors hover:border-[#FB4F14] hover:bg-slate-50"
          >
            View Sources →
          </Link>
        </div>
        </div>

        <div className="mt-12 p-6 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-start gap-4">
          <div className="h-12 w-12 rounded-full bg-[#FB4F14] text-white font-black flex items-center justify-center shrink-0 text-lg shadow-xs">
            {authorName.charAt(0)}
          </div>
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
              Written By
            </p>
            <h3 className="text-base font-extrabold text-slate-900">
              {authorName}
            </h3>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
              Founder of Havoc Shift. Lifelong Bengals fan covering AFC North
              matchups, game-day gear, and Cincinnati football from the stands.{" "}
              <Link className="text-[#FB4F14] font-semibold hover:underline" href="/about">
                More about Havoc Shift →
              </Link>
            </p>
          </div>
        </div>

        {relatedArticles.length > 0 ? (
          <section
            aria-labelledby="related-articles-heading"
            className="mt-12 pt-8 border-t border-slate-200"
          >
            <div className="flex items-center justify-between gap-4 mb-5">
              <h2
                id="related-articles-heading"
                className="text-xs font-extrabold uppercase tracking-wider text-slate-900"
              >
                {article.category
                  ? `More From ${article.category}`
                  : "More Takes"}
              </h2>
              <Link className="text-xs font-bold uppercase tracking-wider text-[#FB4F14] hover:underline" href="/">
                All Takes →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {relatedArticles.map((related) => {
                const relatedReadTime = formatReadTime(related.read_time);

                return (
                  <Link className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition-all hover:border-[#FB4F14]/60 hover:shadow-sm" href={getArticleHref(related)} key={String(related.id)}>
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] mb-2">
                        <span className="font-extrabold uppercase tracking-wider text-[#FB4F14] truncate">
                          {related.category || "Article"}
                        </span>
                        {relatedReadTime ? (
                          <span className="text-slate-400 shrink-0">
                            {relatedReadTime}
                          </span>
                        ) : null}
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
    </div>
  );
}