import React from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AlertCircle, CheckCircle2, ChevronRight } from 'lucide-react';
import { ENTERPRISE_INDUSTRIES } from '@/lib/enterprise-data';
import { fetchPublicBootstrap } from '@/lib/api';
import { AppleButton } from '@/components/ui/AppleButton';

export const revalidate = 300;

interface IndustryDetailPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return ENTERPRISE_INDUSTRIES.map((ind) => ({ slug: ind.slug }));
}

export async function generateMetadata({ params }: IndustryDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const bootstrap = await fetchPublicBootstrap();
  const industries = bootstrap.siteModules?.industries ?? ENTERPRISE_INDUSTRIES;
  const industry = industries.find((ind) => ind.slug === slug);
  if (!industry) {
    return { title: 'Industry Not Found' };
  }
  return {
    title: `${industry.name} Solutions`,
    description: industry.summary,
    alternates: { canonical: `/industries/${industry.slug}` },
  };
}

export default async function IndustryDetailPage({ params }: IndustryDetailPageProps) {
  const { slug } = await params;
  const bootstrap = await fetchPublicBootstrap();
  const industries = bootstrap.siteModules?.industries ?? ENTERPRISE_INDUSTRIES;
  const industry = industries.find((ind) => ind.slug === slug);

  if (!industry) {
    notFound();
  }

  const otherIndustries = industries.filter((item) => item.slug !== industry.slug);

  return (
    <div className="bg-white text-[#1d1d1f]">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-[#000048] text-white py-20 sm:py-28">
        <div className="absolute inset-0 pointer-events-none select-none">
          <Image
            src={industry.imageUrl}
            alt={industry.name}
            fill
            priority
            sizes="100vw"
            className="object-cover object-center opacity-35"
          />
          <div className="absolute inset-0 bg-linear-to-r from-[#000048]/95 via-[#000048]/80 to-[#000048]/45" />
        </div>

        <div className="relative mx-auto max-w-[1160px] px-5 sm:px-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12px] text-white/60 mb-6">
            <Link href="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link href="/industries" className="hover:text-white transition-colors">
              Industries
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-white">{industry.shortName}</span>
          </nav>

          <div className="max-w-[760px]">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 backdrop-blur-md px-3.5 py-1 text-[12px] font-medium text-[#5ac8fa]">
              {industry.eyebrow}
            </span>
            <h1 className="mt-4 display-hero text-[36px] sm:text-[56px] font-semibold text-white">
              {industry.name}
            </h1>
            <p className="mt-4 text-[20px] sm:text-[24px] font-medium tracking-[-0.02em] text-white/90">
              {industry.headline}
            </p>
            <p className="mt-4 body-apple text-[16px] sm:text-[18px] text-white/75">
              {industry.overview}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <AppleButton
                href={`/contact?service=${encodeURIComponent(industry.recommendedServiceSlug)}`}
                variant="primary"
                size="lg"
              >
                Request {industry.shortName} Blueprint
              </AppleButton>
              <AppleButton href="/#experience-lab" variant="glass-dark" size="lg">
                Try Live Demos
              </AppleButton>
            </div>
          </div>
        </div>
      </section>

      {/* Challenges & Solutions Split */}
      <section className="py-20 sm:py-28 bg-[#f4f6f9]">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Challenges */}
          <div className="lg:col-span-5 rounded-[6px] border border-black/7 bg-white p-7 sm:p-9">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0066cc]">
              Operational Challenges
            </p>
            <h2 className="mt-2 text-[26px] sm:text-[30px] font-semibold tracking-[-0.025em] text-[#1d1d1f]">
              Friction points we eliminate.
            </h2>
            <ul className="mt-6 space-y-4">
              {industry.challenges.map((challenge) => (
                <li key={challenge} className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-[#0066cc] shrink-0 mt-0.5" />
                  <span className="text-[15px] leading-relaxed text-[#424245]">{challenge}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Solutions */}
          <div className="lg:col-span-7 space-y-4">
            <div className="mb-2">
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0066cc]">
                GKNIT Architecture
              </p>
              <h2 className="mt-1.5 text-[28px] sm:text-[34px] font-semibold tracking-[-0.025em] text-[#1d1d1f]">
                Tailored solution stack for {industry.shortName}.
              </h2>
            </div>

            {industry.solutions.map((sol) => (
              <div
                key={sol.title}
                className="rounded-[24px] border border-black/7 bg-white p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <h3 className="text-[19px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                    {sol.title}
                  </h3>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-[#6e6e73]">
                    {sol.description}
                  </p>
                </div>
                <AppleButton href={sol.serviceHref} variant="link-light" size="md" className="shrink-0">
                  View service
                </AppleButton>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Measurable Outcomes */}
      <section className="py-20 sm:py-24 bg-white border-t border-black/6">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <div className="max-w-[680px]">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0066cc]">
              Business Impact
            </p>
            <h2 className="mt-2 display-section text-[32px] sm:text-[42px] font-semibold text-[#1d1d1f]">
              Designed for measurable operational clarity.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {industry.outcomes.map((outcome) => (
              <div
                key={outcome.label}
                className="rounded-[6px] bg-[#f4f6f9] border border-black/6 p-7"
              >
                <CheckCircle2 className="h-6 w-6 text-[#0066cc]" />
                <h3 className="mt-4 text-[20px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                  {outcome.label}
                </h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[#6e6e73]">
                  {outcome.detail}
                </p>
              </div>
            ))}
          </div>

          {/* Other Industries Strip */}
          <div className="mt-20 pt-12 border-t border-black/8">
            <div className="flex items-center justify-between gap-4 mb-6">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
                Explore Other Industries
              </p>
              <AppleButton href="/industries" variant="link-light" size="sm">
                All Industries
              </AppleButton>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {otherIndustries.map((item) => (
                <Link
                  key={item.slug}
                  href={`/industries/${item.slug}`}
                  prefetch={true}
                  className="rounded-full border border-black/10 bg-[#f8fafc] px-4 py-2 text-[13px] font-medium text-[#1d1d1f] hover:border-[#2f78c4] hover:text-[#0066cc] transition-colors"
                >
                  {item.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
