'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Check, ChevronDown, ChevronRight } from 'lucide-react';
import type { ServiceCategoryDto } from '@/lib/types';
import { CardPopUp } from '@/components/motion/MotionPrimitives';
import { AppleButton } from '@/components/ui/AppleButton';
import { WhatsAppDemoShowcase } from '@/components/interactive/WhatsAppDemoShowcase';
import { CloudVoiceFlowDemo } from '@/components/interactive/CloudVoiceFlowDemo';
import { CrmPipelineDemo } from '@/components/interactive/CrmPipelineDemo';

interface ServiceDetailViewProps {
  category: ServiceCategoryDto;
  relatedCategories: Array<{
    id: string;
    slug: string;
    name: string;
    tagline: string;
    headline: string;
    accentColor: string;
  }>;
}

const THEME_CONFIG: Record<
  string,
  {
    heroBg: string;
    heroText: string;
    heroMuted: string;
    eyebrowColor: string;
    realPhoto: string;
  }
> = {
  'digital-growth': {
    heroBg: 'bg-cognizant-hex-slate',
    heroText: 'text-[#1d1d1f]',
    heroMuted: 'text-[#6e6e73]',
    eyebrowColor: 'text-[#0066cc]',
    realPhoto: '/images/card-digital-growth.jpg',
  },
  'whatsapp-automation': {
    heroBg: 'bg-cognizant-hex-dark',
    heroText: 'text-white',
    heroMuted: 'text-emerald-100/80',
    eyebrowColor: 'text-[#26efe9]',
    realPhoto: '/images/card-whatsapp-automation.jpg',
  },
  'cloud-voice': {
    heroBg: 'bg-cognizant-hex-dark',
    heroText: 'text-white',
    heroMuted: 'text-sky-100/80',
    eyebrowColor: 'text-[#26efe9]',
    realPhoto: '/images/v2027-cloud-telephony.jpg',
  },
  'crm-lead-management': {
    heroBg: 'bg-cognizant-hex-slate',
    heroText: 'text-[#1d1d1f]',
    heroMuted: 'text-[#6e6e73]',
    eyebrowColor: 'text-[#0066cc]',
    realPhoto: '/images/card-crm-growth.jpg',
  },
};

export function ServiceDetailView({ category, relatedCategories }: ServiceDetailViewProps) {
  const theme = THEME_CONFIG[category.slug] ?? THEME_CONFIG['digital-growth'];
  const isDarkHero =
    category.slug === 'whatsapp-automation' ||
    category.slug === 'cloud-voice';

  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="w-full">
      {/* 1. COMPACT APPLE HERO + IMMEDIATE SHOWCASE */}
      <section className={`${theme.heroBg} ${theme.heroText} pt-8 sm:pt-10 pb-10 sm:pb-12`}>
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <div className="text-center mx-auto max-w-[780px]">
            <p className={`text-[12px] font-semibold uppercase tracking-[0.16em] ${theme.eyebrowColor}`}>
              {category.name}
            </p>
            <h1 className="mt-2.5 display-hero text-[30px] sm:text-[42px] lg:text-[48px] font-semibold whitespace-pre-line">
              {category.headline}
            </h1>
            <p className={`mt-3 body-apple text-[16px] sm:text-[18px] ${theme.heroMuted}`}>
              {category.description}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <AppleButton
                href={`/contact?service=${encodeURIComponent(category.slug)}`}
                variant="primary"
                size="md"
              >
                Get Started
              </AppleButton>
              <AppleButton
                href="#capabilities"
                variant={isDarkHero ? 'secondary-dark' : 'secondary-light'}
                size="md"
              >
                See Services
              </AppleButton>
            </div>
          </div>

          {/* Single focused visual showcase — visible immediately above the fold */}
          <div className="mt-7 sm:mt-8">
            {category.slug === 'whatsapp-automation' ? (
              <WhatsAppDemoShowcase />
            ) : category.slug === 'cloud-voice' ? (
              <CloudVoiceFlowDemo />
            ) : category.slug === 'crm-lead-management' ? (
              <CrmPipelineDemo />
            ) : (
              (category.heroImageUrl || theme.realPhoto) && (
                <div className="overflow-hidden rounded-[24px] sm:rounded-[30px] shadow-[0_20px_60px_rgba(0,0,0,0.08)]">
                  <div className="relative aspect-[16/9] w-full">
                    <Image
                      src={category.heroImageUrl || theme.realPhoto}
                      alt={`${category.name} showcase`}
                      fill
                      priority
                      sizes="(max-width: 1080px) 100vw, 1080px"
                      className="object-cover"
                    />
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      </section>

      {/* 2. SIMPLE, NEAT 2-COLUMN SERVICES GRID */}
      {category.services.length > 0 && (
        <section id="capabilities" className="bg-cognizant-hex-light text-[#1d1d1f] py-16 sm:py-24">
          <div className="mx-auto max-w-[1080px] px-5 sm:px-8">
            <div className="max-w-[640px] mb-12">
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0066cc]">
                Included Services
              </p>
              <h2 className="mt-2 display-section text-[30px] sm:text-[42px] font-semibold text-[#1d1d1f]">
                What&apos;s inside {category.name}.
              </h2>
            </div>

            <div
              className={`grid grid-cols-1 gap-5 ${
                category.services.length === 1 ? 'max-w-[640px]' : 'md:grid-cols-2'
              }`}
            >
            {category.services.map((service, index) => {
              const isExpanded = expandedId === service.id;
              const topFeatures = (service.features ?? []).slice(0, 3);
              const extraBenefits = service.benefits ?? [];

              return (
                <CardPopUp
                  key={service.id}
                  index={index}
                  className="group relative scroll-mt-20 overflow-hidden rounded-[6px] border border-black/8 bg-white shadow-[0_8px_24px_rgba(0,0,72,0.06)] hover:shadow-[0_18px_40px_rgba(0,0,72,0.14)] transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between"
                >
                  <div id={service.slug}>
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#000048]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={service.imageUrl || theme.realPhoto}
                        alt={service.name}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.07]"
                      />
                      <div className="absolute inset-0 bg-linear-to-t from-[#000048]/45 via-transparent to-transparent opacity-60 group-hover:opacity-30 transition-opacity duration-300" />
                    </div>
                    <div className="p-6 sm:p-7">
                      <h3 className="text-[21px] sm:text-[22px] font-medium tracking-[-0.015em] leading-snug text-[#0066cc] group-hover:text-[#1d1d1f] transition-colors">
                        {service.name}
                      </h3>
                      <p className="mt-2.5 text-[14px] leading-relaxed text-[#6e6e73]">
                        {service.shortDescription}
                      </p>

                      {topFeatures.length > 0 && (
                        <ul className="mt-5 space-y-2 text-[14px] text-[#424245]">
                          {topFeatures.map((feat) => (
                            <li key={feat} className="flex items-start gap-2.5">
                              <Check className="h-4 w-4 text-[#06c7cc] shrink-0 mt-0.5" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {/* Optional progressive disclosure — keeps the default page neat & uncluttered */}
                      {isExpanded && extraBenefits.length > 0 && (
                        <div className="mt-5 pt-4 border-t border-black/8 space-y-2 text-[13px] text-[#6e6e73]">
                          {extraBenefits.map((ben) => (
                            <p key={ben}>• {ben}</p>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-6 sm:px-7 py-4 border-t border-black/6 flex items-center justify-between gap-4">
                    <Link
                      href={`/contact?service=${encodeURIComponent(service.slug)}`}
                      prefetch={true}
                      className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#0066cc] group-hover:text-[#1d1d1f] transition-colors"
                    >
                      <span>Get Started</span>
                      <svg
                        viewBox="0 0 14 16"
                        className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                        aria-hidden="true"
                      >
                        <polygon
                          points="2,2 12,8 2,14"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </Link>

                    {extraBenefits.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : service.id)}
                        className="inline-flex items-center gap-1 text-[13px] font-medium text-[#6e6e73] hover:text-[#1d1d1f] transition-colors"
                      >
                        <span>{isExpanded ? 'Less' : 'More'}</span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                    )}
                  </div>
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 inset-x-0 h-[3px] origin-left scale-x-0 bg-[#26efe9] transition-transform duration-300 ease-out group-hover:scale-x-100"
                  />
                </CardPopUp>
              );
            })}
          </div>
        </div>
      </section>
      )}

      {/* 3. COMPACT RELATED SOLUTIONS */}
      {relatedCategories.length > 0 && (
        <section className="bg-[#f4f6f9] py-16 border-t border-black/6">
          <div className="mx-auto max-w-[1080px] px-5 sm:px-8">
            <div className="flex items-end justify-between gap-4 mb-8">
              <h2 className="text-[24px] sm:text-[30px] font-semibold tracking-[-0.025em] text-[#1d1d1f]">
                Other Services
              </h2>
              <Link
                href="/solutions"
                prefetch={true}
                className="inline-flex items-center gap-1 text-[14px] font-medium text-[#0066cc] hover:underline"
              >
                <span>View all</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            <div
              className={`grid grid-cols-1 gap-4 ${
                relatedCategories.length === 1
                  ? 'max-w-[360px]'
                  : relatedCategories.length === 2
                    ? 'sm:grid-cols-2'
                    : relatedCategories.length === 3
                      ? 'sm:grid-cols-3'
                      : 'sm:grid-cols-2 lg:grid-cols-4'
              }`}
            >
            {relatedCategories.map((rel) => (
              <Link
                key={rel.slug}
                href={`/solutions/${rel.slug}`}
                prefetch={true}
                className="group rounded-2xl bg-white border border-black/6 p-5 transition-all hover:-translate-y-0.5 hover:shadow-sm flex flex-col justify-between"
              >
                <div>
                  <span
                    style={{ backgroundColor: rel.accentColor }}
                    className="inline-block h-1.5 w-7 rounded-full mb-3"
                  />
                  <h3 className="text-[17px] font-semibold tracking-[-0.015em] text-[#1d1d1f] group-hover:text-[#0066cc] transition-colors">
                    {rel.name}
                  </h3>
                  <p className="mt-1 text-[13px] text-[#6e6e73]">{rel.tagline}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-[#0066cc]">
                  <span>Explore</span>
                  <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. CLEAN CLOSING CTA */}
      <section className="bg-cognizant-hex-dark text-white py-20">
        <div className="mx-auto max-w-[740px] px-5 sm:px-8 text-center">
          <h2 className="display-section text-[32px] sm:text-[44px] font-semibold">
            Ready to get started with {category.name}?
          </h2>
          <p className="mt-3 text-[17px] text-white/70">
            Tell us what you need and our team will map out a simple, clear plan.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <AppleButton
              href={`/contact?service=${encodeURIComponent(category.slug)}`}
              variant="primary"
              size="lg"
            >
              Start a Project
            </AppleButton>
            <AppleButton href="/contact#direct-contact" variant="secondary-dark" size="lg">
              Talk to Our Team
            </AppleButton>
          </div>
        </div>
      </section>
    </div>
  );
}
