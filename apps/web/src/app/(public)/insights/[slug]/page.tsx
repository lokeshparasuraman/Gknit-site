import React from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CheckCircle2, ChevronRight, Clock } from 'lucide-react';
import { ENTERPRISE_INSIGHTS } from '@/lib/enterprise-data';
import { fetchPublicBootstrap } from '@/lib/api';
import { AppleButton } from '@/components/ui/AppleButton';
import { CopyShareButton } from '@/components/insights/CopyShareButton';

export const revalidate = 300;

interface InsightDetailPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return ENTERPRISE_INSIGHTS.map((art) => ({ slug: art.slug }));
}

export async function generateMetadata({ params }: InsightDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const bootstrap = await fetchPublicBootstrap();
  const articles = Array.isArray(bootstrap.siteModules?.insights)
    ? bootstrap.siteModules.insights
    : ENTERPRISE_INSIGHTS;
  const article = articles.find((a) => a.slug === slug);
  if (!article) return { title: 'Insight Not Found' };
  return {
    title: article.title,
    description: article.summary,
    alternates: { canonical: `/insights/${article.slug}` },
  };
}

export default async function InsightDetailPage({ params }: InsightDetailPageProps) {
  const { slug } = await params;
  const bootstrap = await fetchPublicBootstrap();
  const articles = Array.isArray(bootstrap.siteModules?.insights)
    ? bootstrap.siteModules.insights
    : ENTERPRISE_INSIGHTS;
  const article = articles.find((a) => a.slug === slug);

  if (!article) {
    notFound();
  }

  const related = articles.filter((a) => a.slug !== article.slug).slice(0, 3);

  return (
    <div className="bg-white text-[#1d1d1f]">
      {/* Dark Editorial Header */}
      <section className="relative overflow-hidden bg-[#000048] text-white py-16 sm:py-24">
        <div className="mx-auto max-w-[1040px] px-5 sm:px-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12px] text-white/60 mb-6">
            <Link href="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link href="/insights" className="hover:text-white transition-colors">
              Insights
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-white truncate">{article.category}</span>
          </nav>

          <div className="flex flex-wrap items-center gap-2.5 text-[12px] font-semibold uppercase tracking-[0.14em]">
            <span className="text-[#26efe9]">{article.type}</span>
            <span className="text-white/40">·</span>
            <span className="text-white/75">{article.category}</span>
            <span className="text-white/40">·</span>
            <span className="inline-flex items-center gap-1 text-white/75">
              <Clock className="h-3.5 w-3.5" />
              {article.readTime}
            </span>
          </div>

          <h1 className="mt-4 display-section text-[32px] sm:text-[48px] font-semibold text-white">
            {article.title}
          </h1>
          <p className="mt-4 max-w-[740px] body-apple text-[17px] sm:text-[20px] text-white/75">
            {article.subtitle}
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-white/12">
            <div className="text-[13px] text-white/75">
              <span className="font-semibold text-white">{article.author}</span> · {article.authorRole} ·{' '}
              {article.publishedDate}
            </div>
            <CopyShareButton />
          </div>
        </div>
      </section>

      {/* Featured Visual */}
      <section className="bg-white pt-10 sm:pt-14">
        <div className="mx-auto max-w-[1040px] px-5 sm:px-8">
          <div className="relative aspect-[16/8.2] w-full overflow-hidden rounded-[6px] bg-[#000048] shadow-[0_20px_60px_rgba(0,0,0,0.08)]">
            <Image
              src={article.imageUrl}
              alt={article.title}
              fill
              priority
              sizes="(max-width: 1040px) 100vw, 1040px"
              className="object-cover object-center"
            />
          </div>
        </div>
      </section>

      {/* Article Body + Sticky TOC */}
      <section className="py-14 sm:py-20">
        <div className="mx-auto max-w-[1040px] px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Sticky Sidebar */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-20 lg:self-start">
            <div className="rounded-[24px] bg-[#f4f6f9] p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
                In This Briefing
              </p>
              <ul className="mt-3 space-y-2.5 text-[13px] font-medium text-[#1d1d1f]">
                <li>
                  <a href="#key-takeaways" className="hover:text-[#0066cc] transition-colors">
                    Key Takeaways
                  </a>
                </li>
                {article.sections.map((sec) => (
                  <li key={sec.id}>
                    <a href={`#${sec.id}`} className="hover:text-[#0066cc] transition-colors">
                      {sec.heading}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[24px] bg-[#000048] text-white p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#26efe9]">
                Related Practice
              </p>
              <p className="mt-2 text-[17px] font-semibold leading-snug">
                Ready to implement this architecture?
              </p>
              <p className="mt-2 text-[13px] text-white/70 leading-relaxed">
                Speak directly with our engineering team to adapt this blueprint to your business operations.
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                <AppleButton
                  href={`/contact?service=${encodeURIComponent(article.relatedServiceSlug)}`}
                  variant="primary"
                  size="sm"
                  className="w-full"
                >
                  Request Architecture Session
                </AppleButton>
                <AppleButton
                  href={`/solutions/${article.relatedServiceSlug}`}
                  variant="glass-dark"
                  size="sm"
                  className="w-full"
                >
                  Explore Solution Stack
                </AppleButton>
              </div>
            </div>
          </aside>

          {/* Main Reading Column */}
          <div className="lg:col-span-8 space-y-10">
            <div
              id="key-takeaways"
              className="rounded-[6px] border border-[#2f78c4]/20 bg-[#2f78c4]/4 p-6 sm:p-8"
            >
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#0066cc]">
                Key Takeaways
              </p>
              <ul className="mt-4 space-y-3">
                {article.keyTakeaways.map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-[#0066cc] shrink-0 mt-0.5" />
                    <span className="text-[15px] leading-relaxed text-[#1d1d1f]">{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            {article.sections.map((sec) => (
              <div key={sec.id} id={sec.id} className="scroll-mt-20">
                <h2 className="text-[26px] sm:text-[30px] font-semibold tracking-[-0.025em] text-[#1d1d1f]">
                  {sec.heading}
                </h2>
                <div className="mt-4 space-y-4">
                  {sec.paragraphs.map((p, idx) => (
                    <p
                      key={idx}
                      className="text-[16px] sm:text-[17px] leading-[1.68] text-[#424245]"
                    >
                      {p}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Related Insights */}
      <section className="bg-cognizant-hex-slate py-16 sm:py-20 border-t border-black/6">
        <div className="mx-auto max-w-[1040px] px-5 sm:px-8">
          <div className="flex items-center justify-between gap-4 mb-8">
            <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
              More Insights from GKNIT
            </h2>
            <AppleButton href="/insights" variant="link-light" size="sm">
              All insights
            </AppleButton>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {related.map((item) => (
              <Link
                key={item.slug}
                href={`/insights/${item.slug}`}
                prefetch={true}
                className="group rounded-[22px] border border-black/7 bg-white p-5 flex flex-col justify-between hover:border-[#2f78c4]/40 transition-colors"
              >
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#0066cc]">
                    {item.type}
                  </span>
                  <h3 className="mt-2 text-[16px] font-semibold leading-snug text-[#1d1d1f] group-hover:text-[#0066cc] transition-colors">
                    {item.title}
                  </h3>
                </div>
                <p className="mt-4 text-[12px] text-[#86868b]">
                  {item.publishedDate} · {item.readTime}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
