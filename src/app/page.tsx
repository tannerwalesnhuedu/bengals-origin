'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';

interface Article {
  id: string | number;
  slug: string;
  title: string;
  excerpt?: string | null;
  content?: string | null;
  category?: string | null;
  read_time?: string | null;
  image_url?: string | null; // <-- Update if your Supabase column is named cover_image or image
  created_at: string;
}

const CATEGORIES = [
  'All',
  'Bengals Jungle',
  'Around the NFL',
  'AFC North',
  'Fan Gear'
] as const;

function formatDate(dateString: string) {
  const parsed = new Date(dateString);
  return Number.isNaN(parsed.getTime()) ? '' : parsed.toLocaleDateString();
}

function HomeContent() {
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get('category');

  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('All');

  const feedSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!categoryParam) {
      setActiveCategory('All');
      return;
    }

    const matchedCategory = CATEGORIES.find(
      (cat) => cat.toLowerCase() === categoryParam.toLowerCase()
    );

    if (matchedCategory) {
      setActiveCategory(matchedCategory);
    }
  }, [categoryParam]);

  useEffect(() => {
    if (!categoryParam || loading) return;

    const timer = setTimeout(() => {
      feedSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 100);

    return () => clearTimeout(timer);
  }, [categoryParam, loading]);

  useEffect(() => {
    let isMounted = true;

    async function fetchArticles() {
      setLoading(true);
      setErrorMsg(null);

      try {
        const { data, error } = await supabase
          .from('articles')
          // Added image_url to the select query
          .select('id, slug, title, excerpt, category, read_time, image_url, created_at')
          .order('created_at', { ascending: false });

        if (!isMounted) return;

        if (error) {
          console.error('Error fetching articles:', error.message);
          setErrorMsg('Could not load articles right now. Please try again.');
        } else {
          setArticles(data ?? []);
        }
      } catch (err) {
        if (!isMounted) return;
        console.error('Unexpected error:', err);
        setErrorMsg('Something went wrong while loading posts.');
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchArticles();
    return () => {
      isMounted = false;
    };
  }, []);

  const filteredArticles = useMemo(() => {
    if (activeCategory === 'All') return articles;
    return articles.filter(
      (art) => (art.category ?? '').toLowerCase() === activeCategory.toLowerCase()
    );
  }, [articles, activeCategory]);

  // Avoid showing the featured hero article twice in the "All" feed
  const featuredArticle = articles[0];
  const feedArticles = useMemo(() => {
    if (activeCategory === 'All' && featuredArticle) {
      return filteredArticles.slice(1);
    }
    return filteredArticles;
  }, [activeCategory, featuredArticle, filteredArticles]);

  return (
    <main className="max-w-4xl mx-auto py-12 px-4 sm:px-6 space-y-10 bg-[#fdfbf7] min-h-screen text-slate-900">
      {/* Hero Section */}
      <section className="space-y-6 pt-4">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 bg-white border border-slate-200 px-4 py-1.5 rounded-full shadow-sm text-xs font-extrabold text-[#FB4F14] uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-[#FB4F14] animate-pulse" />
            Unfiltered Fan Perspectives &amp; NFL Takes
          </div>

          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-slate-900 leading-tight">
            Cincinnati Roots. Sunday-Wide NFL Reactions.
          </h1>
          <p className="text-slate-600 text-base sm:text-lg max-w-2xl leading-relaxed">
            Your go-to spot for honest Bengals breakdowns, massive league-wide storylines, game reactions, and real football passion.
          </p>
        </div>

        {/* Featured Hero Card (Split Layout with Cover Photo) */}
        {activeCategory === 'All' && featuredArticle && (
          <Link
            href={`/articles/${featuredArticle.slug}`}
            className="block group bg-white border border-slate-200 hover:border-[#FB4F14] transition-all rounded-3xl overflow-hidden shadow-sm hover:shadow-md"
          >
            <div className="flex flex-col md:flex-row">
              <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs mb-3">
                    <span className="font-bold text-[#FB4F14] bg-orange-500/10 px-3 py-1 rounded-full uppercase tracking-wider">
                      {featuredArticle.category || 'Bengals Jungle'}
                    </span>
                    <span className="text-slate-400">{formatDate(featuredArticle.created_at)}</span>
                  </div>

                  <h2 className="text-2xl sm:text-3xl font-black text-slate-900 group-hover:text-[#FB4F14] transition-colors">
                    {featuredArticle.title}
                  </h2>

                  <p className="text-slate-600 text-sm sm:text-base line-clamp-2 leading-relaxed mt-3">
                    {featuredArticle.excerpt || `${featuredArticle.content?.slice(0, 140) ?? ''}...`}
                  </p>
                </div>

                <div className="pt-5">
                  <span className="inline-block font-extrabold text-xs text-white bg-[#FB4F14] group-hover:bg-orange-600 px-5 py-2.5 rounded-xl transition-all shadow-sm">
                    Read Full Take →
                  </span>
                </div>
              </div>

              {featuredArticle.image_url && (
                <div className="md:w-80 shrink-0 bg-slate-100 overflow-hidden">
                  <img
                    src={featuredArticle.image_url}
                    alt={featuredArticle.title}
                    className="w-full h-56 md:h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
              )}
            </div>
          </Link>
        )}
      </section>

      {/* Category Filter Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              activeCategory === cat
                ? 'bg-[#FB4F14] text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Article Feed Section */}
      <section
        id="latest-takes"
        ref={feedSectionRef}
        className="space-y-6 pt-4 scroll-mt-20"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 className="text-sm font-black uppercase tracking-widest text-slate-700">
            {activeCategory === 'All' ? 'Latest Takes Across the League' : `${activeCategory} Posts`}
          </h3>
          <span className="text-xs text-slate-400 font-medium">
            {filteredArticles.length} {filteredArticles.length === 1 ? 'Article' : 'Articles'}
          </span>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 p-6 rounded-2xl space-y-3 animate-pulse"
              >
                <div className="h-3 w-24 bg-slate-200 rounded" />
                <div className="h-5 w-3/4 bg-slate-200 rounded" />
                <div className="h-4 w-full bg-slate-100 rounded" />
              </div>
            ))}
          </div>
        ) : errorMsg ? (
          <div className="bg-white border border-red-200 rounded-2xl p-8 text-center space-y-2 shadow-sm">
            <p className="text-red-600 text-sm font-semibold">{errorMsg}</p>
          </div>
        ) : feedArticles.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3 shadow-sm">
            <p className="text-slate-600 text-sm font-medium">No additional posts found in this category yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {feedArticles.map((article) => (
              <Link
                key={article.id || article.slug}
                href={`/articles/${article.slug}`}
                className="flex flex-col sm:flex-row items-stretch justify-between gap-5 bg-white border border-slate-200 hover:border-[#FB4F14] p-5 sm:p-6 rounded-2xl transition-all shadow-sm hover:shadow-md group"
              >
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#FB4F14] uppercase tracking-wider">
                        {article.category || 'Bengals Jungle'}
                      </span>
                      <span className="text-slate-400">{formatDate(article.created_at)}</span>
                    </div>
                    <h4 className="text-lg sm:text-xl font-bold text-slate-900 group-hover:text-[#FB4F14] transition-colors mt-2">
                      {article.title}
                    </h4>
                    <p className="text-slate-600 text-sm line-clamp-2 leading-relaxed mt-1.5">
                      {article.excerpt || article.content}
                    </p>
                  </div>

                  <div className="pt-4 flex items-center justify-between">
                    <span className="text-xs text-slate-400">{article.read_time || '4 min read'}</span>
                    <span className="text-xs font-bold text-[#FB4F14] group-hover:translate-x-1 transition-transform">
                      Read Take →
                    </span>
                  </div>
                </div>

                {/* Clean Right-Side Thumbnail */}
                {article.image_url && (
                  <div className="w-full sm:w-48 h-44 sm:h-auto rounded-xl overflow-hidden bg-slate-100 shrink-0">
                    <img
                      src={article.image_url}
                      alt={article.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#fdfbf7]" />}>
      <HomeContent />
    </Suspense>
  );
}