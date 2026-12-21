'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pause,
  Play,
} from 'lucide-react';
import type { PublicBootstrapData } from '@/lib/types';
import { CardPopUp, Reveal } from '@/components/motion/MotionPrimitives';
import { AppleButton } from '@/components/ui/AppleButton';
import { WhatsAppDemoShowcase } from '@/components/interactive/WhatsAppDemoShowcase';
import { CloudVoiceFlowDemo } from '@/components/interactive/CloudVoiceFlowDemo';
import { CrmPipelineDemo } from '@/components/interactive/CrmPipelineDemo';
import { DigitalReadinessAssessment } from '@/components/interactive/DigitalReadinessAssessment';
import {
  CAREER_OPENINGS,
  DEFAULT_HERO_SLIDES,
  DEFAULT_HOME_SECTIONS,
  ENTERPRISE_CASE_HIGHLIGHTS,
  ENTERPRISE_INDUSTRIES,
  ENTERPRISE_INSIGHTS,
  NEWSROOM_ITEMS,
  type HomeSectionConfig,
} from '@/lib/enterprise-data';

interface HomeExperienceProps {
  bootstrap: PublicBootstrapData;
}

const APPLE_EASE = [0.22, 1, 0.36, 1] as const;

type DemoTabId = 'whatsapp' | 'voice' | 'crm';

export function HomeExperience({ bootstrap }: HomeExperienceProps) {
  const { companySettings, homePage, serviceCategories, testimonials, caseStudies } = bootstrap;
  const sections = homePage?.sections ?? [];
  const findSection = (key: string) => sections.find((s) => s.sectionKey === key);

  const heroSection = findSection('hero');
  const finalCtaSection = findSection('final_cta');

  // Dynamic multi-slide hero backed by PostgreSQL siteModules (falls back to CMS heroSection on Slide 1)
  const heroSlides = useMemo(() => {
    const customSlides = bootstrap.siteModules?.heroSlides;
    if (Array.isArray(customSlides) && customSlides.length > 0) {
      return customSlides;
    }
    return DEFAULT_HERO_SLIDES.map((slide, idx) =>
      idx === 0
        ? {
            ...slide,
            title: heroSection?.title || slide.title,
            subtitle: heroSection?.subtitle || slide.subtitle,
            primaryCta: heroSection?.ctaLabel || slide.primaryCta,
            primaryHref: heroSection?.ctaHref || slide.primaryHref,
            secondaryCta: heroSection?.secondaryCtaLabel || slide.secondaryCta,
            secondaryHref: heroSection?.secondaryCtaHref || slide.secondaryHref,
            imageUrl: heroSection?.mediaUrl || slide.imageUrl,
          }
        : slide
    );
  }, [bootstrap.siteModules?.heroSlides, heroSection]);

  const sectionVisibility = useMemo(() => {
    const saved = bootstrap.siteModules?.homeSections;
    const map = new Map<HomeSectionConfig['key'], boolean>(
      DEFAULT_HOME_SECTIONS.map((s) => [s.key, s.enabled])
    );
    if (Array.isArray(saved)) {
      for (const item of saved) {
        map.set(item.key, Boolean(item.enabled));
      }
    }
    return map;
  }, [bootstrap.siteModules?.homeSections]);

  const showSection = (key: HomeSectionConfig['key']) => sectionVisibility.get(key) ?? true;

  const quickJumpLinks = useMemo(
    () =>
      [
        { key: 'industries_explorer' as const, label: 'Industries', shortLabel: 'Industries', href: '#industries-explorer' },
        { key: 'capabilities' as const, label: 'Services & Capabilities', shortLabel: 'Services', href: '#capabilities' },
        { key: 'experience_lab' as const, label: 'Interactive Product Lab', shortLabel: 'Product Lab', href: '#experience-lab' },
        { key: 'readiness_assessment' as const, label: 'Readiness Assessment', shortLabel: 'Readiness Check', href: '#readiness-assessment' },
        { key: 'case_studies' as const, label: 'Client Success', shortLabel: 'Client Success', href: '#case-studies' },
        { key: 'insights_hub' as const, label: 'Latest Insights', shortLabel: 'Insights', href: '#insights-hub' },
        { key: 'careers_news' as const, label: 'Careers', shortLabel: 'Careers', href: '#careers-spotlight' },
        { key: 'careers_news' as const, label: 'Newsroom', shortLabel: 'Newsroom', href: '#newsroom-spotlight' },
      ].filter((item) => sectionVisibility.get(item.key) ?? true),
    [sectionVisibility]
  );

  const whatsappDigits = (companySettings.whatsappNumber || companySettings.primaryPhone || '').replace(/\D/g, '');
  const whatsappHref = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent('Hi GKNIT, I would like to discuss a project for my business.')}`
    : '/contact';

  const liveIndustries = Array.isArray(bootstrap.siteModules?.industries)
    ? bootstrap.siteModules.industries
    : ENTERPRISE_INDUSTRIES;
  const liveCareerRoles = Array.isArray(bootstrap.siteModules?.careersRoles)
    ? bootstrap.siteModules.careersRoles
    : CAREER_OPENINGS;
  const liveInsights = Array.isArray(bootstrap.siteModules?.insights)
    ? bootstrap.siteModules.insights
    : ENTERPRISE_INSIGHTS;
  const liveNewsroom = Array.isArray(bootstrap.siteModules?.newsroom)
    ? bootstrap.siteModules.newsroom
    : NEWSROOM_ITEMS;

  const [activeSlide, setActiveSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [activeIndustrySlug, setActiveIndustrySlug] = useState(liveIndustries[0]?.slug ?? '');
  const [activeDemoTab, setActiveDemoTab] = useState<DemoTabId>('whatsapp');
  const [activeInsightCategory, setActiveInsightCategory] = useState<string>('All');

  useEffect(() => {
    if (!isAutoPlaying) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % heroSlides.length);
    }, 10000);
    return () => clearInterval(timer);
  }, [isAutoPlaying, heroSlides.length]);

  const currentSlide = heroSlides[activeSlide] ?? heroSlides[0];
  const activeIndustry =
    liveIndustries.find((i) => i.slug === activeIndustrySlug) ?? liveIndustries[0];

  const insightCategories = useMemo(
    () => ['All', ...Array.from(new Set(liveInsights.map((art) => art.category)))],
    [liveInsights]
  );
  const filteredInsights = useMemo(
    () =>
      activeInsightCategory === 'All'
        ? liveInsights
        : liveInsights.filter((art) => art.category === activeInsightCategory),
    [activeInsightCategory, liveInsights]
  );

  const combinedCaseStudies = useMemo(() => {
    if (caseStudies.length > 0) {
      return caseStudies.slice(0, 3).map((cs, idx) => ({
        id: cs.id,
        industry: cs.industry,
        title: cs.title,
        clientLabel: cs.clientName,
        summary: cs.summary,
        impactHighlight: cs.outcome || cs.solution,
        imageUrl:
          cs.coverImageUrl ||
          ENTERPRISE_CASE_HIGHLIGHTS[idx % ENTERPRISE_CASE_HIGHLIGHTS.length].imageUrl,
        serviceSlug: cs.serviceCategory?.slug || 'digital-growth',
      }));
    }
    return ENTERPRISE_CASE_HIGHLIGHTS;
  }, [caseStudies]);

  return (
    <div className="w-full overflow-x-hidden bg-white text-[#1d1d1f]">
      {/* =====================================================================
          1.ENTERPRISE HERO CAROUSEL × PRECISION UI
      ===================================================================== */}
      <section className="relative min-h-[480px] lg:min-h-[calc(100dvh-44px)] lg:max-h-[600px] bg-[#000048] text-white flex flex-col justify-between overflow-hidden">
        {/* Background photography with smooth crossfade */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide.id}
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: APPLE_EASE }}
            className="absolute inset-0 pointer-events-none select-none"
          >
            <Image
              src={currentSlide.imageUrl}
              alt={currentSlide.title}
              fill
              priority
              sizes="100vw"
              className="object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-linear-to-r from-[#000048]/92 via-[#000048]/72 to-[#000048]/35"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-linear-to-t from-[#000048] via-transparent to-[#000048]/45"
            />
          </motion.div>
        </AnimatePresence>

        {/* Main Hero Content — cleanly centered above the fold with zero wasted space */}
        <div className="relative z-10 mx-auto w-full max-w-[1160px] px-5 sm:px-8 py-10 sm:py-12 flex-1 flex flex-col justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide.id}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.45, ease: APPLE_EASE }}
              className="max-w-[740px]"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-white/18 bg-white/8 backdrop-blur-md px-3.5 py-1 text-[12px] font-medium tracking-[0.02em] text-[#5ac8fa]">
                {currentSlide.eyebrow}
              </span>

              <h1 className="mt-4 display-hero text-[36px] sm:text-[50px] lg:text-[60px] font-semibold tracking-[-0.035em] text-white whitespace-pre-line">
                {currentSlide.title}
              </h1>

              <p className="mt-4 max-w-[600px] body-apple text-[16px] sm:text-[18.5px] font-normal text-white/80">
                {currentSlide.subtitle}
              </p>

              {/* Signature Apple.com Pill CTA Pair */}
              <div className="mt-6 flex flex-wrap items-center gap-3.5">
                <AppleButton href={currentSlide.primaryHref} variant="primary" size="lg">
                  {currentSlide.primaryCta}
                </AppleButton>
                <AppleButton href={currentSlide.secondaryHref} variant="glass-dark" size="lg">
                  {currentSlide.secondaryCta}
                </AppleButton>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Hero Carousel Controls & Interactive Slide Tabs */}
        <div className="relative z-10 border-t border-white/12 bg-[#000033]/70 backdrop-blur-xl">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8 py-3 sm:py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Slide Selector Track */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 flex-1 min-w-0">
              {heroSlides.map((slide, idx) => {
                const isActive = idx === activeSlide;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    className="group text-left min-w-0 focus:outline-none"
                  >
                    <div className="h-0.5 w-full rounded-full bg-white/20 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${isActive ? 'w-full bg-[#26efe9]' : 'w-0 group-hover:w-1/2 bg-white/50'
                          }`}
                      />
                    </div>
                    <p
                      className={`mt-2 text-[11px] sm:text-[12px] font-medium truncate transition-colors ${isActive ? 'text-white' : 'text-white/60 group-hover:text-white/90'
                        }`}
                    >
                      0{idx + 1} · {slide.tag}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Cognizant Glass Prev / Play-Pause / Next Controls */}
            <div className="flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                aria-label="Previous slide"
                onClick={() =>
                  setActiveSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)
                }
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20 transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label={isAutoPlaying ? 'Pause carousel' : 'Play carousel'}
                onClick={() => setIsAutoPlaying((prev) => !prev)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20 transition-colors"
              >
                {isAutoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                aria-label="Next slide"
                onClick={() => setActiveSlide((prev) => (prev + 1) % heroSlides.length)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20 transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          2. COGNIZANT SIGNATURE 4-CARD FEATURED STRIP (Cleanly aligned across all screen sizes)
      ===================================================================== */}
      {showSection('featured_strip') && serviceCategories.length > 0 && (
        <section className="relative z-10 bg-cognizant-hex-light py-8 sm:py-10">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {serviceCategories.slice(0, 4).map((cat, idx) => {
                const ctaLabels: Record<string, string> = {
                  'digital-growth': 'Explore Design',
                  'whatsapp-automation': 'Automate WhatsApp',
                  'cloud-voice': 'Upgrade Calling',
                  'crm-lead-management': 'Grow Your Leads',
                };
                const ctaText = ctaLabels[cat.slug] || 'Explore';

                return (
                  <CardPopUp key={cat.id} index={idx} className="h-full">
                    <Link
                      href={`/solutions/${cat.slug}`}
                      prefetch={true}
                      className="group relative h-full flex flex-col overflow-hidden rounded-[22px] bg-white p-2.5 border border-[#000048]/8 shadow-[0_10px_30px_rgba(0,0,72,0.07)] hover:shadow-[0_22px_50px_rgba(0,0,72,0.16)] transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-2"
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[16px] bg-[#000048]">
                        {cat.heroImageUrl && (
                          <Image
                            src={cat.heroImageUrl}
                            alt={cat.name}
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                            className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.07]"
                          />
                        )}
                        <div className="absolute inset-0 bg-linear-to-t from-[#000048]/60 via-transparent to-transparent" />
                        <span className="absolute left-3 bottom-3 inline-flex items-center rounded-full bg-white/92 px-2.5 py-1 text-[10.5px] font-semibold tracking-[0.04em] text-[#1d1d1f] shadow-xs">
                          {cat.name}
                        </span>
                      </div>
                      <div className="flex-1 px-3 pt-4 pb-3 flex flex-col justify-between">
                        <h3 className="text-[18px] sm:text-[19px] font-semibold leading-[1.32] tracking-[-0.02em] text-[#1d1d1f] group-hover:text-[#0066cc] transition-colors">
                          {cat.headline.replace(/\n/g, ' ')}
                        </h3>
                        <div className="mt-5 pt-3 border-t border-[#000048]/8 flex items-center justify-between">
                          <span className="text-[13px] font-medium text-[#0066cc] group-hover:underline underline-offset-4 transition-colors">
                            {ctaText}
                          </span>
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f5f5f7] text-[#0071e3] transition-all duration-200 group-hover:bg-[#0071e3] group-hover:text-white group-hover:translate-x-0.5">
                            <ArrowUpRight className="h-3.5 w-3.5 stroke-[2.2]" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  </CardPopUp>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          2b. ENTERPRISE QUICK-JUMP RIBBON (Responsive Auto-Aligned Navigation)
      ===================================================================== */}
      {quickJumpLinks.length >= 3 && (
      <section
        aria-label="Quick page navigation"
        className="border-y border-[#000048]/10 bg-[#f4f6f9]"
      >
        <div className="mx-auto max-w-[1160px] px-4 sm:px-8 py-4 sm:py-5">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-4">
            <div className="flex items-center justify-between lg:justify-start gap-2 shrink-0">
              <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#6e6e73]">
                <span className="h-2 w-2 rounded-full bg-[#26efe9] ring-2 ring-[#000048]/15" />
                Jump to
              </span>
              <span className="text-[11px] font-medium text-[#6e6e73]/75 lg:hidden">
                {quickJumpLinks.length} sections
              </span>
            </div>

            <nav
              aria-label="Section shortcuts"
              className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2 w-full"
            >
              {quickJumpLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => {
                    const targetId = item.href.replace(/^#/, '');
                    const el = document.getElementById(targetId);
                    if (el) {
                      e.preventDefault();
                      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      window.history.replaceState(null, '', item.href);
                    }
                  }}
                  className="group inline-flex items-center justify-between sm:justify-center gap-1.5 min-h-10 sm:min-h-8.5 rounded-xl sm:rounded-full border border-[#000048]/10 bg-white px-3.5 py-2 sm:py-1.5 text-[12px] sm:text-[12.5px] font-semibold text-[#1d1d1f] shadow-[0_1px_2px_rgba(0,0,72,0.04)] transition-all duration-150 hover:border-[#000048] hover:bg-[#000048] hover:text-white active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2f78c4]"
                >
                  <span className="sm:hidden truncate">{item.shortLabel}</span>
                  <span className="hidden sm:inline whitespace-nowrap">{item.label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#0066cc] group-hover:text-[#26efe9] sm:hidden transition-colors" />
                </a>
              ))}
            </nav>
          </div>
        </div>
      </section>
      )}

      {/* =====================================================================
          3. INTERACTIVE INDUSTRIES EXPLORER (Cognizant Sector Expertise)
      ===================================================================== */}
      {showSection('industries_explorer') && activeIndustry && (
        <section id="industries-explorer" className="scroll-mt-14 bg-cognizant-hex-light py-12 sm:py-16">
          <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
            <Reveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-[680px]">
                <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0066cc]">
                  Industries
                </p>
                <h2 className="mt-2.5 display-section text-[34px] sm:text-[48px] font-semibold text-[#1d1d1f]">
                  Engineered for the way your industry operates.
                </h2>
                <p className="mt-3.5 body-apple text-[17px] sm:text-[19px] text-[#6e6e73]">
                  Select a sector to see how GKNIT unifies web platforms, WhatsApp API, cloud telephony, and LeadMithra CRM into measurable business outcomes.
                </p>
              </div>
              <AppleButton href="/industries" variant="secondary-light" size="md">
                View All Industries
              </AppleButton>
            </Reveal>

            {/* Apple-style animated segmented pills */}
            <div
              role="tablist"
              aria-label="Select industry"
              className="mt-10 flex flex-wrap gap-2"
            >
              {liveIndustries.map((industry) => {
                const isSelected = industry.slug === activeIndustry.slug;
                return (
                  <button
                    key={industry.slug}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveIndustrySlug(industry.slug)}
                    className={`relative rounded-full px-4 sm:px-5 py-2 text-[13px] sm:text-[14px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2f78c4] ${isSelected
                      ? 'text-white'
                      : 'bg-[#f4f6f9] text-[#1d1d1f] hover:bg-[#e8e8ed]'
                      }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="home-industry-pill"
                        transition={{ duration: 0.28, ease: APPLE_EASE }}
                        className="absolute inset-0 rounded-full bg-[#000048]"
                      />
                    )}
                    <span className="relative z-10">{industry.shortName}</span>
                  </button>
                );
              })}
            </div>

            {/* Selected Industry Showcase Card */}
            <div className="mt-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeIndustry.slug}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.26, ease: APPLE_EASE }}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-[30px] border border-black/7 bg-[#f4f6f9] p-5 sm:p-8"
                >
                  {/* Visual Photography Panel */}
                  <div className="lg:col-span-5 relative min-h-[290px] sm:min-h-[380px] overflow-hidden rounded-[22px] bg-[#000048]">
                    <Image
                      src={activeIndustry.imageUrl}
                      alt={activeIndustry.name}
                      fill
                      sizes="(max-width: 1024px) 100vw, 42vw"
                      className="object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-[#000048]/88 via-[#000048]/30 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                      <span
                        style={{ backgroundColor: activeIndustry.accentColor }}
                        className="inline-block h-1.5 w-8 rounded-full mb-3"
                      />
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/75">
                        {activeIndustry.eyebrow}
                      </p>
                      <h3 className="mt-1.5 text-[24px] sm:text-[26px] font-semibold tracking-[-0.02em] leading-snug">
                        {activeIndustry.name}
                      </h3>
                    </div>
                  </div>

                  {/* Solutions & Outcomes Panel */}
                  <div className="lg:col-span-7 flex flex-col justify-between py-1 sm:px-2">
                    <div>
                      <h4 className="text-[24px] sm:text-[28px] font-semibold tracking-[-0.025em] leading-[1.18] text-[#1d1d1f]">
                        {activeIndustry.headline}
                      </h4>
                      <p className="mt-3 text-[15px] sm:text-[16px] leading-relaxed text-[#6e6e73]">
                        {activeIndustry.overview}
                      </p>

                      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {activeIndustry.outcomes.map((outcome) => (
                          <div
                            key={outcome.label}
                            className="rounded-2xl bg-white border border-black/6 p-4"
                          >
                            <CheckCircle2 className="h-4 w-4 text-[#0066cc]" />
                            <p className="mt-2 text-[13px] font-semibold text-[#1d1d1f]">
                              {outcome.label}
                            </p>
                            <p className="mt-1 text-[12px] leading-relaxed text-[#6e6e73]">
                              {outcome.detail}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-7 pt-5 border-t border-black/8 flex flex-wrap items-center gap-3.5">
                      <AppleButton
                        href={`/industries/${activeIndustry.slug}`}
                        variant="primary"
                        size="md"
                      >
                        Explore {activeIndustry.shortName}
                      </AppleButton>
                      <AppleButton
                        href={`/contact?service=${encodeURIComponent(activeIndustry.recommendedServiceSlug)}`}
                        variant="secondary-light"
                        size="md"
                      >
                        Consult an Architect
                      </AppleButton>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          4. ENTERPRISE CAPABILITIES & SERVICES (Live CMS Service Categories)
      ===================================================================== */}
      {showSection('capabilities') && (
      <section id="capabilities" className="scroll-mt-14 bg-cognizant-hex-slate py-12 sm:py-16 border-t border-black/6">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <Reveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-[700px]">
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0066cc]">
                Our Services
              </p>
              <h2 className="mt-2.5 display-section text-[34px] sm:text-[48px] font-semibold text-[#1d1d1f]">
                Everything your business needs to grow.
              </h2>
              <p className="mt-3.5 body-apple text-[17px] sm:text-[19px] text-[#6e6e73]">
                Four simple, practical service pillars—start with one or connect them all as your business scales.
              </p>
            </div>
            <AppleButton href="/solutions" variant="secondary-light" size="md">
              All Services
            </AppleButton>
          </Reveal>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-7">
            {serviceCategories.map((cat, idx) => (
              <CardPopUp
                key={cat.id}
                index={idx}
                className="group relative rounded-[28px] border border-[#000048]/8 bg-white p-3 sm:p-3.5 flex flex-col justify-between shadow-[0_12px_36px_rgba(0,0,72,0.06)] hover:shadow-[0_24px_60px_rgba(0,0,72,0.13)] transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5"
              >
                <div>
                  {/* Inset Rounded 2027 Visual Frame */}
                  <Link
                    href={`/solutions/${cat.slug}`}
                    prefetch={true}
                    className="relative block h-[210px] sm:h-[235px] w-full overflow-hidden rounded-[20px] bg-[#000048]"
                  >
                    {cat.heroImageUrl && (
                      <Image
                        src={cat.heroImageUrl}
                        alt={cat.name}
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                      />
                    )}
                    <div className="absolute inset-0 bg-linear-to-t from-[#000048]/45 via-transparent to-transparent" />

                    {/* Clean Top-Right Service Count Badge (no numbering) */}
                    <div className="absolute right-4 top-4">
                      <span className="inline-flex items-center rounded-full bg-white/92 px-3 py-1 text-[11px] font-semibold text-[#1d1d1f] shadow-xs">
                        {cat.services.length} Services
                      </span>
                    </div>
                  </Link>

                  {/* Clean Editorial Body */}
                  <div className="px-3 sm:px-4 pt-5 pb-2">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0066cc]">
                      {cat.tagline}
                    </p>
                    <h3 className="mt-1.5 text-[23px] sm:text-[26px] font-semibold tracking-[-0.025em] leading-snug text-[#1d1d1f]">
                      <Link
                        href={`/solutions/${cat.slug}`}
                        prefetch={true}
                        className="hover:text-[#0066cc] transition-colors"
                      >
                        {cat.name}
                      </Link>
                    </h3>
                    <p className="mt-2 text-[14.5px] leading-relaxed text-[#6e6e73]">
                      {cat.description}
                    </p>

                    {/* Tactile Service Chips */}
                    <div className="mt-5 flex flex-wrap gap-2">
                      {cat.services.map((svc) => (
                        <Link
                          key={svc.id}
                          href={`/solutions/${cat.slug}#${svc.slug}`}
                          prefetch={true}
                          className="group/chip inline-flex items-center gap-1.5 rounded-full bg-[#f4f6f9] border border-[#000048]/8 px-3 py-1.5 text-[12px] font-medium text-[#1d1d1f] transition-all duration-200 hover:bg-[#000048] hover:text-white hover:border-[#000048]"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-[#2f78c4] group-hover/chip:bg-[#26efe9] transition-colors" />
                          <span>{svc.name}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Fresh Studio Footer Bar */}
                <div className="mt-6 mx-3 sm:mx-4 pt-4 pb-2 border-t border-[#000048]/8 flex flex-wrap items-center justify-between gap-3">
                  <Link
                    href={`/solutions/${cat.slug}`}
                    prefetch={true}
                    className="inline-flex items-center gap-2 rounded-full bg-[#0071e3] px-4.5 py-2 text-[13.5px] font-normal text-white transition-all duration-200 hover:bg-[#0077ed] active:scale-[0.985]"
                  >
                    <span>Explore Services</span>
                    <ChevronRight className="h-3.5 w-3.5 stroke-[2] transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Link>

                  <Link
                    href={`/contact?service=${encodeURIComponent(cat.slug)}`}
                    prefetch={true}
                    className="inline-flex items-center gap-1 rounded-full border border-[#0071e3] px-4 py-1.5 text-[13px] font-normal text-[#0071e3] hover:bg-[#0071e3] hover:text-white transition-colors"
                  >
                    <span>Get a Quote</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </CardPopUp>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* =====================================================================
          5. INTERACTIVE "EXPERIENCE GKNIT LIVE" LAB (Admin-controlled visibility)
      ===================================================================== */}
      {showSection('experience_lab') && (
      <section id="experience-lab" className="scroll-mt-14 bg-cognizant-hex-dark text-white py-12 sm:py-16">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <Reveal className="text-center max-w-[740px] mx-auto">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#26efe9]">
              Interactive Platform Lab
            </p>
            <h2 className="mt-2.5 display-section text-[34px] sm:text-[50px] font-semibold text-white">
              Experience connected systems in action.
            </h2>
            <p className="mt-4 body-apple text-[17px] sm:text-[19px] text-white/70">
              Test how GKNIT automates WhatsApp chats, routes multilingual cloud voice calls, and orchestrates LeadMithra CRM pipelines in real time.
            </p>

            {/* Cognizant Responsive Segmented Switcher (Stacked clean on mobile, pill bar on tablet/PC) */}
            <div
              role="tablist"
              aria-label="Interactive Platform Demos"
              className="mt-8 grid grid-cols-1 sm:inline-flex w-full sm:w-auto max-w-[360px] sm:max-w-none mx-auto items-center justify-center gap-1.5 rounded-2xl sm:rounded-full border border-white/15 bg-white/7 p-1.5 backdrop-blur-md"
            >
              {(
                [
                  { id: 'whatsapp', label: 'WhatsApp Automation' },
                  { id: 'voice', label: 'Cloud Voice & IVR' },
                  { id: 'crm', label: 'LeadMithra CRM' },
                ] as const
              ).map((tab) => {
                const selected = activeDemoTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveDemoTab(tab.id)}
                    className={`relative w-full sm:w-auto rounded-xl sm:rounded-full px-5 py-2.5 sm:py-2 text-[13px] sm:text-[14px] font-medium transition-colors ${selected ? 'text-white' : 'text-white/80 hover:text-white'
                      }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="home-demo-pill"
                        transition={{ duration: 0.28, ease: APPLE_EASE }}
                        className="absolute inset-0 rounded-xl sm:rounded-full bg-[#0071e3]"
                      />
                    )}
                    <span className="relative z-10 whitespace-nowrap">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </Reveal>

          <div className="mt-10">
            <AnimatePresence mode="wait">
              {activeDemoTab === 'whatsapp' && (
                <motion.div
                  key="demo-whatsapp"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: APPLE_EASE }}
                >
                  <WhatsAppDemoShowcase />
                </motion.div>
              )}
              {activeDemoTab === 'voice' && (
                <motion.div
                  key="demo-voice"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: APPLE_EASE }}
                >
                  <CloudVoiceFlowDemo />
                </motion.div>
              )}
              {activeDemoTab === 'crm' && (
                <motion.div
                  key="demo-crm"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: APPLE_EASE }}
                  className="rounded-[28px] bg-[#f4f6f9] p-4 sm:p-6 text-[#1d1d1f]"
                >
                  <CrmPipelineDemo />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>
      )}

      {/* =====================================================================
          6. INTERACTIVE DIGITAL READINESS ASSESSMENT (Cognizant Tool)
      ===================================================================== */}
      {showSection('readiness_assessment') && (
      <section id="readiness-assessment" className="scroll-mt-14 bg-cognizant-hex-light py-12 sm:py-16 border-t border-black/6">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <Reveal>
            <DigitalReadinessAssessment />
          </Reveal>
        </div>
      </section>
      )}

      {/* =====================================================================
          7. CLIENT SUCCESS STORIES & PERSPECTIVES (Case Studies + Testimonials)
      ===================================================================== */}
      {showSection('case_studies') && (
      <section id="case-studies" className="scroll-mt-14 bg-cognizant-hex-slate py-12 sm:py-16 border-t border-black/6">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <Reveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-[680px]">
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0066cc]">
                Client Impact
              </p>
              <h2 className="mt-2.5 display-section text-[34px] sm:text-[48px] font-semibold text-[#1d1d1f]">
                Real-world transformations across growing enterprises.
              </h2>
            </div>
            <AppleButton href="/contact?intent=case-study-walkthrough" variant="secondary-light" size="md">
              Request Architecture Walkthrough
            </AppleButton>
          </Reveal>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            {combinedCaseStudies.map((cs, idx) => (
              <Reveal
                key={cs.id}
                delay={idx * 0.06}
                className="group overflow-hidden rounded-[26px] border border-black/8 bg-[#f8fafc] flex flex-col justify-between transition-all hover:shadow-[0_18px_45px_rgba(0,0,0,0.06)]"
              >
                <div>
                  <div className="relative h-[200px] w-full overflow-hidden bg-[#000048]">
                    <Image
                      src={cs.imageUrl}
                      alt={cs.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                    <span className="absolute top-4 left-4 rounded-full bg-black/65 backdrop-blur-md px-3 py-1 text-[11px] font-medium text-white">
                      {cs.industry}
                    </span>
                  </div>
                  <div className="p-6">
                    <p className="text-[12px] font-medium text-[#6e6e73]">{cs.clientLabel}</p>
                    <h3 className="mt-1.5 text-[20px] font-semibold tracking-[-0.02em] leading-snug text-[#1d1d1f]">
                      {cs.title}
                    </h3>
                    <p className="mt-2.5 text-[14px] leading-relaxed text-[#6e6e73]">
                      {cs.summary}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-3 border-t border-black/6">
                  <p className="text-[12px] font-medium text-[#1d1d1f] leading-relaxed">
                    {cs.impactHighlight}
                  </p>
                  <div className="mt-3">
                    <AppleButton href={`/solutions/${cs.serviceSlug}`} variant="link-light" size="sm">
                      Explore solution stack
                    </AppleButton>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          {testimonials.length > 0 && (
            <div className="mt-16 pt-12 border-t border-black/8">
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#6e6e73] mb-6">
                Client Perspectives
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {testimonials.slice(0, 4).map((item) => (
                  <blockquote
                    key={item.id}
                    className="rounded-[26px] bg-[#f4f6f9] p-7 sm:p-8 flex flex-col justify-between"
                  >
                    <p className="text-[17px] leading-relaxed text-[#1d1d1f]">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                    <footer className="mt-5 text-[13px] text-[#6e6e73]">
                      <strong className="font-semibold text-[#1d1d1f]">{item.authorName}</strong>
                      {item.authorRole ? ` · ${item.authorRole}` : ''}
                      {item.companyName ? `, ${item.companyName}` : ''}
                    </footer>
                  </blockquote>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
      )}

      {/* =====================================================================
          8. LATEST THINKING / INSIGHTS HUB (Cognizant Thought Leadership)
      ===================================================================== */}
      {showSection('insights_hub') && (
      <section id="insights-hub" className="scroll-mt-14 bg-cognizant-hex-light py-12 sm:py-16 border-t border-black/6">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <Reveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-[680px]">
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0066cc]">
                Insights &amp; Research
              </p>
              <h2 className="mt-2.5 display-section text-[34px] sm:text-[48px] font-semibold text-[#1d1d1f]">
                Latest thinking from our engineering practices.
              </h2>
            </div>
            <AppleButton href="/insights" variant="secondary-light" size="md">
              Explore Insights Hub
            </AppleButton>
          </Reveal>

          {/* Apple-style Category Filter Pills */}
          <div className="mt-8 flex flex-wrap gap-2">
            {insightCategories.map((cat) => {
              const selected = activeInsightCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveInsightCategory(cat)}
                  className={`rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors ${selected
                    ? 'bg-[#000048] text-white'
                    : 'bg-white border border-black/8 text-[#1d1d1f] hover:border-[#2f78c4] hover:text-[#0066cc]'
                    }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredInsights.map((article) => (
              <article
                key={article.slug}
                className="group flex flex-col overflow-hidden rounded-[4px] bg-white border border-black/8 border-b-[3px] border-b-transparent hover:border-b-[#26efe9] shadow-[0_8px_24px_rgba(0,0,72,0.07)] hover:shadow-[0_16px_36px_rgba(0,0,72,0.14)] transition-all duration-300 hover:-translate-y-1"
              >
                <Link
                  href={`/insights/${article.slug}`}
                  prefetch={true}
                  className="relative aspect-[16/10] w-full overflow-hidden bg-[#000048] block shrink-0"
                >
                  <Image
                    src={article.imageUrl}
                    alt={article.title}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.05]"
                  />
                </Link>
                <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6e6e73]">
                      <span>{article.type}</span>
                      <span>·</span>
                      <span>{article.readTime}</span>
                    </div>
                    <h3 className="mt-2.5 text-[19px] sm:text-[20px] font-medium leading-[1.28] tracking-[-0.015em] text-[#0066cc] group-hover:text-[#1d1d1f] transition-colors">
                      <Link href={`/insights/${article.slug}`} prefetch={true}>
                        {article.title}
                      </Link>
                    </h3>
                    <p className="mt-2.5 text-[13px] leading-normal text-[#6e6e73] line-clamp-3">
                      {article.summary}
                    </p>
                  </div>
                  <div className="mt-5 pt-3 border-t border-black/6 flex items-center justify-between text-[12px]">
                    <span className="text-[#6e6e73]">{article.publishedDate}</span>
                    <Link
                      href={`/insights/${article.slug}`}
                      prefetch={true}
                      className="inline-flex items-center gap-0.5 font-semibold text-[#1d1d1f] group-hover:text-[#0066cc]"
                    >
                      <span>Read</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* =====================================================================
          9. CAREERS SPOTLIGHT & NEWSROOM STRIP (Cognizant India Signatures)
      ===================================================================== */}
      {showSection('careers_news') && (
      <section id="careers-news" className="scroll-mt-14 bg-cognizant-hex-slate py-12 sm:py-16 border-t border-black/6">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Careers Card */}
          <Reveal
            id="careers-spotlight"
            className="scroll-mt-16 lg:col-span-6 rounded-[30px] bg-[#000048] text-white p-8 sm:p-10 flex flex-col justify-between"
          >
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#26efe9]">
                Careers at GKNIT India
              </p>
              <h2 className="mt-2.5 text-[30px] sm:text-[38px] font-semibold tracking-[-0.03em] leading-[1.1]">
                Build systems that businesses rely on every day.
              </h2>
              <p className="mt-3.5 text-[15px] leading-relaxed text-white/75">
                Join engineers, automation specialists, and designers working across Dharmapuri HQ, hybrid Tamil Nadu hubs, and remote India.
              </p>

              <div className="mt-6 space-y-2.5">
                {liveCareerRoles.slice(0, 3).map((role) => (
                  <Link
                    key={role.id}
                    href={`/careers?role=${encodeURIComponent(role.slug)}`}
                    prefetch={true}
                    className="group flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3.5 hover:border-[#26efe9]/50 hover:bg-white/8 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-white truncate">{role.title}</p>
                      <p className="mt-0.5 flex items-center gap-2 text-[12px] text-white/60">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">{role.workMode} · {role.experience}</span>
                      </p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-white/50 group-hover:text-[#26efe9] transition-colors" />
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <AppleButton href="/careers" variant="primary" size="md">
                Explore All {liveCareerRoles.length} Open Roles
              </AppleButton>
              <AppleButton href="/careers#early-careers" variant="glass-dark" size="md">
                Early Careers Track
              </AppleButton>
            </div>
          </Reveal>

          {/* Newsroom & Events Card */}
          <Reveal
            id="newsroom-spotlight"
            delay={0.08}
            className="scroll-mt-16 lg:col-span-6 rounded-[30px] border border-black/8 bg-[#f4f6f9] p-8 sm:p-10 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-4">
                <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0066cc]">
                  Newsroom &amp; Briefings
                </p>
                <AppleButton href="/newsroom" variant="link-light" size="sm">
                  View all
                </AppleButton>
              </div>
              <h2 className="mt-2.5 text-[30px] sm:text-[38px] font-semibold tracking-[-0.03em] leading-[1.1] text-[#1d1d1f]">
                Announcements &amp; upcoming sessions.
              </h2>

              <div className="mt-6 space-y-3">
                {liveNewsroom.slice(0, 3).map((item) => (
                  <Link
                    key={item.id}
                    href={`/newsroom#${item.slug}`}
                    prefetch={true}
                    className="group block rounded-2xl border border-black/6 bg-white p-4 hover:border-[#2f78c4]/40 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.1em]">
                      <span className="text-[#0066cc]">{item.category}</span>
                      <span className="inline-flex items-center gap-1 text-[#86868b]">
                        <Calendar className="h-3 w-3" />
                        {item.date}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[15px] font-semibold text-[#1d1d1f] group-hover:text-[#0066cc] transition-colors leading-snug">
                      {item.title}
                    </p>
                    <p className="mt-1 text-[12px] text-[#6e6e73]">{item.locationOrFormat}</p>
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <AppleButton href="/newsroom" variant="dark" size="md">
                Visit Newsroom
              </AppleButton>
            </div>
          </Reveal>
        </div>
      </section>
      )}

      {/* =====================================================================
          10. FINAL ENTERPRISE TRANSFORMATION CTA
      ===================================================================== */}
      {showSection('final_cta') && (
      <section className="relative bg-cognizant-hex-dark text-white py-16 sm:py-20 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(0,113,227,0.24),transparent_62%)]"
        />
        <div className="relative z-10 mx-auto max-w-[820px] px-5 sm:px-8 text-center">
          <Reveal>
            <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#26efe9]">
              Partner with GKNIT
            </p>
            <h2 className="mt-3 display-section text-[38px] sm:text-[56px] lg:text-[64px] font-semibold text-white">
              {finalCtaSection?.title || "Let's engineer what's next."}
            </h2>
            <p className="mx-auto mt-4 max-w-[580px] body-apple text-[17px] sm:text-[21px] text-white/75">
              {finalCtaSection?.subtitle ||
                'Speak directly with our solution architects in India to design your web, WhatsApp API, cloud voice, or LeadMithra CRM roadmap.'}
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <AppleButton
                href={finalCtaSection?.ctaHref || '/contact?intent=start-project'}
                variant="primary"
                size="lg"
              >
                {finalCtaSection?.ctaLabel || 'Start a Project'}
              </AppleButton>
              <AppleButton
                href={whatsappHref}
                variant="glass-dark"
                size="lg"
                external={Boolean(whatsappDigits)}
              >
                Chat on WhatsApp
              </AppleButton>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12.5px] text-white/65">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#26efe9]" />
                {companySettings.city}, {companySettings.state}
              </span>
              <span aria-hidden="true" className="hidden sm:inline text-white/25">·</span>
              <span>English &amp; Tamil Support</span>
              {companySettings.primaryPhone && (
                <>
                  <span aria-hidden="true" className="hidden sm:inline text-white/25">·</span>
                  <a
                    href={`tel:${companySettings.primaryPhone.replace(/\s+/g, '')}`}
                    className="hover:text-[#26efe9] transition-colors"
                  >
                    {companySettings.primaryPhone}
                  </a>
                </>
              )}
            </div>
          </Reveal>
        </div>
      </section>
      )}
    </div>
  );
}
