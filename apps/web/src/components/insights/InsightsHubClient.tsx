'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { ENTERPRISE_INSIGHTS, type InsightArticle } from '@/lib/enterprise-data';
import { AppleButton } from '@/components/ui/AppleButton';
import { DigitalReadinessAssessment } from '@/components/interactive/DigitalReadinessAssessment';

interface InsightsHubClientProps {
  initialArticles?: InsightArticle[];
}

export function InsightsHubClient({ initialArticles }: InsightsHubClientProps) {
  const articles = initialArticles ?? ENTERPRISE_INSIGHTS;
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get('category') || 'All';

  const CATEGORIES = useMemo(
    () => ['All', ...Array.from(new Set(articles.map((a) => a.category)))],
    [articles]
  );

  const validInitial = CATEGORIES.includes(initialCategory) ? initialCategory : 'All';

  const [selectedCategory, setSelectedCategory] = useState<string>(validInitial);
  const [query, setQuery] = useState('');

  // Keep active category filter synced when navigating via navbar dropdown links
  useEffect(() => {
    const catParam = searchParams.get('category');
    setSelectedCategory(catParam && CATEGORIES.includes(catParam) ? catParam : 'All');
  }, [searchParams, CATEGORIES]);

  const featuredArticle = articles.find((a) => a.featured) ?? articles[0];

  const filteredArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((art) => {
      const matchesCategory = selectedCategory === 'All' || art.category === selectedCategory;
      const matchesQuery =
        q.length === 0 ||
        art.title.toLowerCase().includes(q) ||
        art.summary.toLowerCase().includes(q) ||
        art.category.toLowerCase().includes(q) ||
        art.type.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [articles, selectedCategory, query]);

  return (
    <div className="bg-white text-[#1d1d1f]">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-[#1d1d1f] text-white py-10 sm:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_0%,rgba(0,113,227,0.22),transparent_60%)]"
        />
        <div className="relative mx-auto max-w-[1160px] px-5 sm:px-8">
          <div className="max-w-[780px]">
            <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#2997ff]">
              Insights &amp; Perspectives
            </p>
            <h1 className="mt-2.5 display-hero text-[32px] sm:text-[44px] font-semibold text-white">
              Practical perspectives on connected business technology.
            </h1>
            <p className="mt-5 body-apple text-[17px] sm:text-[20px] text-white/75">
              Architecture playbooks, research briefs, and interactive readiness tools from our engineering, automation, cloud voice, and CRM practices.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <AppleButton href="#readiness-assessment" variant="primary" size="lg">
                Take Readiness Assessment
              </AppleButton>
              <AppleButton href="#library" variant="glass-dark" size="lg">
                Browse All Reports
              </AppleButton>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Report Spotlight */}
      {featuredArticle && (
        <section className="bg-cognizant-hex-slate py-16 sm:py-20 border-b border-black/6">
          <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0066cc] mb-5">
              Featured Report
            </p>
            <div className="overflow-hidden rounded-[30px] border border-black/7 bg-white grid grid-cols-1 lg:grid-cols-12 shadow-[0_20px_55px_rgba(0,0,0,0.05)]">
              <div className="lg:col-span-6 relative min-h-[280px] sm:min-h-[360px] bg-[#000048]">
                <Image
                  src={featuredArticle.imageUrl}
                  alt={featuredArticle.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover object-center"
                />
              </div>
              <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em]">
                    <span className="text-[#0066cc]">{featuredArticle.type}</span>
                    <span className="text-[#86868b]">·</span>
                    <span className="text-[#6e6e73]">{featuredArticle.category}</span>
                    <span className="text-[#86868b]">·</span>
                    <span className="text-[#6e6e73]">{featuredArticle.readTime}</span>
                  </div>
                  <h2 className="mt-3 text-[26px] sm:text-[32px] font-semibold tracking-[-0.025em] leading-[1.16] text-[#1d1d1f]">
                    <Link
                      href={`/insights/${featuredArticle.slug}`}
                      className="hover:text-[#0066cc] transition-colors"
                    >
                      {featuredArticle.title}
                    </Link>
                  </h2>
                  <p className="mt-3.5 text-[15px] sm:text-[16px] leading-relaxed text-[#6e6e73]">
                    {featuredArticle.summary}
                  </p>
                </div>
                <div className="mt-7 pt-5 border-t border-black/6 flex flex-wrap items-center justify-between gap-4">
                  <span className="text-[12px] text-[#6e6e73]">
                    {featuredArticle.author} · {featuredArticle.publishedDate}
                  </span>
                  <AppleButton href={`/insights/${featuredArticle.slug}`} variant="primary" size="md">
                    Read Full Report
                  </AppleButton>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Searchable & Filterable Insights Library */}
      <section id="library" className="py-20 sm:py-24 bg-white">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-8 border-b border-black/8">
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => {
                const selected = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors ${
                      selected
                        ? 'bg-[#000048] text-white'
                        : 'bg-[#f4f6f9] text-[#1d1d1f] hover:bg-[#e8e8ed]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-[300px]">
              <Search className="h-4 w-4 text-[#86868b] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter insights..."
                aria-label="Filter insights"
                className="w-full rounded-full border border-black/12 bg-[#f8fafc] pl-10 pr-4 py-2 text-[13px] text-[#1d1d1f] placeholder:text-[#86868b] focus:border-[#2f78c4] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {filteredArticles.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-[16px] text-[#6e6e73]">
                No insights match &ldquo;{query}&rdquo; in {selectedCategory}.
              </p>
              <div className="mt-4">
                <AppleButton
                  variant="secondary-light"
                  size="sm"
                  onClick={() => {
                    setSelectedCategory('All');
                    setQuery('');
                  }}
                >
                  Reset Filters
                </AppleButton>
              </div>
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredArticles.map((art) => (
                <article
                  key={art.slug}
                  className="group overflow-hidden rounded-[6px] border border-black/8 bg-[#f8fafc] flex flex-col justify-between transition-shadow hover:shadow-[0_18px_45px_rgba(0,0,0,0.06)]"
                >
                  <div>
                    <div className="relative h-[210px] w-full overflow-hidden bg-[#000048]">
                      <Image
                        src={art.imageUrl}
                        alt={art.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="p-6 sm:p-7">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em]">
                        <span className="text-[#0066cc]">{art.type}</span>
                        <span className="text-[#86868b]">·</span>
                        <span className="text-[#6e6e73]">{art.category}</span>
                        <span className="text-[#86868b]">·</span>
                        <span className="text-[#6e6e73]">{art.readTime}</span>
                      </div>
                      <h3 className="mt-2.5 text-[21px] sm:text-[23px] font-semibold tracking-[-0.022em] leading-snug text-[#1d1d1f] group-hover:text-[#0066cc] transition-colors">
                        <Link href={`/insights/${art.slug}`} prefetch={true}>
                          {art.title}
                        </Link>
                      </h3>
                      <p className="mt-2.5 text-[14px] leading-relaxed text-[#6e6e73]">
                        {art.summary}
                      </p>
                    </div>
                  </div>
                  <div className="px-6 sm:px-7 pb-6 pt-4 border-t border-black/6 flex items-center justify-between">
                    <span className="text-[12px] text-[#86868b]">{art.publishedDate}</span>
                    <AppleButton href={`/insights/${art.slug}`} variant="link-light" size="sm">
                      Read article
                    </AppleButton>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Interactive Digital Readiness Assessment */}
      <section id="readiness-assessment" className="bg-cognizant-hex-slate py-20 sm:py-24 border-t border-black/6">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <DigitalReadinessAssessment />
        </div>
      </section>
    </div>
  );
}
