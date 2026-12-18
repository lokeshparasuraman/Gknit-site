'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Cpu,
  Layers,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Workflow,
} from 'lucide-react';
import type { PageDto, PublicBootstrapData } from '@/lib/types';
import { Reveal } from '@/components/motion/MotionPrimitives';
import { AppleButton } from '@/components/ui/AppleButton';

interface AboutExperienceProps {
  bootstrap: PublicBootstrapData;
  page: PageDto | null;
}

const DELIVERY_STAGES = [
  {
    step: '01',
    title: 'Understand Your Needs',
    headline: 'We listen first, then plan what actually helps your business.',
    summary:
      'We look at how calls, WhatsApp chats, and leads currently reach you—and map out a simple, practical plan to save time and win more customers.',
    deliverables: [
      'Simple review of your current customer flow',
      'Clear plan for what to build first',
      'Honest timeline and straightforward pricing',
    ],
  },
  {
    step: '02',
    title: 'Clean Design',
    headline: 'Easy to use for both your customers and your staff.',
    summary:
      'Every website, WhatsApp reply menu, call greeting, and CRM screen is kept clean and straightforward so anyone can use it without confusion.',
    deliverables: [
      'Clean, mobile-friendly website & brand look',
      'Friendly WhatsApp chat menus & call greetings',
      'Quick preview before we build everything',
    ],
  },
  {
    step: '03',
    title: 'Build & Connect',
    headline: 'Website, WhatsApp, Calling, and CRM working together.',
    summary:
      'We build your tools cleanly and connect them properly so new website inquiries, WhatsApp chats, and phone calls land right where your team can see them.',
    deliverables: [
      'Fast website, store, or Android app setup',
      'Official WhatsApp Business API & IVR calling',
      'Automatic lead capture into LeadMithra CRM',
    ],
  },
  {
    step: '04',
    title: 'Launch & Support',
    headline: 'Go live smoothly—with friendly support whenever you need us.',
    summary:
      'We launch everything smoothly, show your team how to edit and manage it easily, and stay available on call and WhatsApp as your business grows.',
    deliverables: [
      'Smooth launch with speed & Google SEO ready',
      'Easy admin dashboard & team walkthrough',
      'Friendly Indian business-hours support',
    ],
  },
];

const APPLE_EASE = [0.22, 1, 0.36, 1] as const;

export function AboutExperience({ bootstrap, page }: AboutExperienceProps) {
  const { companySettings, serviceCategories } = bootstrap;

  const [selectedSlug, setSelectedSlug] = useState<string>(
    serviceCategories[0]?.slug ?? 'digital-growth'
  );
  const [activeStageIdx, setActiveStageIdx] = useState<number>(0);

  const heroSec = page?.sections.find((s) => s.sectionKey === 'about_hero');
  const missionSec = page?.sections.find((s) => s.sectionKey === 'about_mission');
  const extraCmsSections = (page?.sections ?? []).filter(
    (s) => s.isVisible && s.sectionKey !== 'about_hero' && s.sectionKey !== 'about_mission'
  );

  const activeCategory = useMemo(
    () => serviceCategories.find((c) => c.slug === selectedSlug) ?? serviceCategories[0],
    [serviceCategories, selectedSlug]
  );

  const totalServices = useMemo(
    () => serviceCategories.reduce((acc, cat) => acc + cat.services.length, 0),
    [serviceCategories]
  );

  const activeStage = DELIVERY_STAGES[activeStageIdx] ?? DELIVERY_STAGES[0];
  const whatsappDigits = (companySettings.whatsappNumber || '919442946688').replace(/\D/g, '');
  const addressText = companySettings.addressLine?.trim() || '';
  const includeCity =
    companySettings.city &&
    !addressText.toLowerCase().includes(companySettings.city.trim().toLowerCase());
  const fullLocation = [
    addressText,
    includeCity ? companySettings.city : '',
    companySettings.state,
    companySettings.country,
  ]
    .filter((v) => v && v.trim().length > 0)
    .join(', ');

  return (
    <div className="bg-white text-[#1d1d1f]">
      {/* =====================================================================
          1. CINEMATIC OBSIDIAN EDITORIAL HERO
      ===================================================================== */}
      <section className="relative overflow-hidden bg-cognizant-hex-dark text-white">
        <div className="absolute inset-0 pointer-events-none select-none">
          <Image
            src={heroSec?.mediaUrl || '/images/v2027-innovation-hub.jpg'}
            alt="GKNIT engineering workspace"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center opacity-30 scale-[1.02]"
          />
          <div className="absolute inset-0 bg-linear-to-b from-[#000048]/75 via-[#000048]/65 to-[#000048]" />
        </div>

        <div className="relative mx-auto max-w-[1040px] px-6 pt-24 pb-16 sm:pt-32 sm:pb-24 text-center">
          <Reveal>
            <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#26efe9]">
              About {companySettings.brandName} · {companySettings.legalName}
            </p>
            <h1 className="mt-4 display-hero text-[40px] sm:text-[64px] font-semibold whitespace-pre-line">
              {heroSec?.title || 'Simple Tech.\nBuilt for Real Growth.'}
            </h1>
            <p className="mx-auto mt-6 max-w-[700px] body-apple text-[18px] sm:text-[21px] text-white/75">
              {heroSec?.subtitle || companySettings.aboutSummary}
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
              <AppleButton href="/contact" variant="primary" size="lg">
                Start a Conversation
              </AppleButton>
              <AppleButton href="/solutions" variant="secondary-dark" size="lg">
                Explore Solutions
              </AppleButton>
            </div>
          </Reveal>

          {/* Live Platform Snapshot Strip (100% derived from live bootstrap data) */}
          <Reveal delay={0.12}>
            <div className="mt-16 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 text-left">
              <div className="rounded-2xl border border-white/10 bg-white/4 backdrop-blur-md p-5">
                <p className="text-[11px] uppercase tracking-[0.14em] text-white/50">
                  Core Services
                </p>
                <p className="mt-1.5 text-[28px] sm:text-[32px] font-semibold tracking-[-0.03em] text-white">
                  {serviceCategories.length}
                </p>
                <p className="mt-0.5 text-[12px] text-white/60">Connected technology domains</p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/4 backdrop-blur-md p-5">
                <p className="text-[11px] uppercase tracking-[0.14em] text-white/50">
                  Capabilities
                </p>
                <p className="mt-1.5 text-[28px] sm:text-[32px] font-semibold tracking-[-0.03em] text-white">
                  {totalServices}+
                </p>
                <p className="mt-0.5 text-[12px] text-white/60">Specialized production modules</p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/4 backdrop-blur-md p-5">
                <p className="text-[11px] uppercase tracking-[0.14em] text-white/50">
                  Headquarters
                </p>
                <p className="mt-1.5 text-[22px] sm:text-[24px] font-semibold tracking-[-0.02em] text-white leading-tight">
                  {companySettings.city}
                </p>
                <p className="mt-1 text-[12px] text-white/60">
                  {companySettings.state}, {companySettings.country}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/4 backdrop-blur-md p-5">
                <p className="text-[11px] uppercase tracking-[0.14em] text-white/50">
                  Support Window
                </p>
                <p className="mt-1.5 text-[22px] sm:text-[24px] font-semibold tracking-[-0.02em] text-white leading-tight">
                  {companySettings.timezone}
                </p>
                <p className="mt-1 text-[12px] text-white/60 line-clamp-1">
                  {companySettings.businessHours || 'Mon–Sat Business Hours'}
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* =====================================================================
          2. INTERACTIVE "ONE CONNECTED BACKBONE" ECOSYSTEM EXPLORER
      ===================================================================== */}
      {activeCategory && (
        <section className="bg-cognizant-hex-light py-20 sm:py-28">
          <div className="mx-auto max-w-[1160px] px-6">
            <Reveal>
              <div className="max-w-[740px]">
                <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0066cc]">
                  What We Do
                </p>
                <h2 className="mt-3 display-section text-[34px] sm:text-[48px] font-semibold text-[#1d1d1f]">
                  Four simple services. All working together.
                </h2>
                <p className="mt-4 body-apple text-[17px] sm:text-[19px] text-[#6e6e73]">
                  Pick any service below to see how we help your business get more leads, reply faster, and stay organized.
                </p>
              </div>
            </Reveal>

            {/* Apple-style animated pill switcher */}
            <div
              role="tablist"
              aria-label="GKNIT Solution Pillars"
              className="mt-10 flex flex-wrap gap-2"
            >
              {serviceCategories.map((cat) => {
                const isSelected = cat.slug === activeCategory.slug;
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedSlug(cat.slug)}
                    className={`relative rounded-full px-5 py-2.5 text-[14px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2f78c4] ${
                      isSelected
                        ? 'text-white'
                        : 'bg-[#f4f6f9] text-[#1d1d1f] hover:bg-[#e8e8ed]'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="about-pillar-pill"
                        transition={{ duration: 0.28, ease: APPLE_EASE }}
                        className="absolute inset-0 rounded-full bg-[#000048]"
                      />
                    )}
                    <span className="relative z-10">{cat.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Live animated pillar showcase */}
            <div className="mt-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeCategory.slug}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.26, ease: APPLE_EASE }}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-[32px] border border-black/7 bg-[#f4f6f9] p-5 sm:p-8"
                >
                  {/* Visual frame */}
                  <div className="lg:col-span-6 relative min-h-[280px] sm:min-h-[360px] overflow-hidden rounded-[24px] bg-[#000048]">
                    {activeCategory.heroImageUrl && (
                      <Image
                        src={activeCategory.heroImageUrl}
                        alt={activeCategory.name}
                        fill
                        sizes="(max-width: 1024px) 100vw, 50vw"
                        className="object-cover object-center opacity-85"
                      />
                    )}
                    <div className="absolute inset-0 bg-linear-to-t from-[#000048]/80 via-[#000048]/25 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7 text-white">
                      <span
                        style={{ backgroundColor: activeCategory.accentColor }}
                        className="inline-block h-1.5 w-8 rounded-full mb-3"
                      />
                      <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-white/75">
                        {activeCategory.tagline}
                      </p>
                      <h3 className="mt-1 text-[24px] sm:text-[30px] font-semibold tracking-[-0.025em] leading-tight whitespace-pre-line">
                        {activeCategory.headline}
                      </h3>
                    </div>
                  </div>

                  {/* Live services & deep links */}
                  <div className="lg:col-span-6 flex flex-col justify-between py-2 sm:px-2">
                    <div>
                      <p className="text-[16px] sm:text-[18px] leading-relaxed text-[#424245]">
                        {activeCategory.description}
                      </p>

                      <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#86868b]">
                        Included in {activeCategory.name}
                      </p>

                      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {activeCategory.services.map((svc) => (
                          <Link
                            key={svc.id}
                            href={`/solutions/${activeCategory.slug}#${svc.slug}`}
                            prefetch={true}
                            className="group flex items-center justify-between rounded-2xl bg-white border border-black/6 px-4 py-3 text-[14px] font-medium text-[#1d1d1f] hover:border-[#2f78c4]/40 hover:text-[#0066cc] transition-colors"
                          >
                            <span className="truncate pr-2">{svc.name}</span>
                            <ArrowUpRight className="h-4 w-4 shrink-0 opacity-40 group-hover:opacity-100 transition-opacity" />
                          </Link>
                        ))}
                      </div>
                    </div>

                    <div className="mt-7 pt-5 border-t border-black/8 flex flex-wrap items-center gap-3">
                      <AppleButton
                        href={`/solutions/${activeCategory.slug}`}
                        variant="primary"
                        size="md"
                      >
                        Explore {activeCategory.name}
                      </AppleButton>
                      <AppleButton
                        href={`/contact?service=${encodeURIComponent(activeCategory.slug)}`}
                        variant="secondary-light"
                        size="md"
                      >
                        Discuss Scope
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
          3. ASYMMETRIC EDITORIAL BENTO — PHILOSOPHY & PRINCIPLES
      ===================================================================== */}
      <section className="bg-cognizant-hex-slate py-20 sm:py-28">
        <div className="mx-auto max-w-[1160px] px-6">
          <Reveal>
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0066cc]">
              Our Philosophy
            </p>
            <h2 className="mt-3 display-section text-[34px] sm:text-[46px] font-semibold text-[#1d1d1f] max-w-[780px]">
              {missionSec?.title ||
                'One technology partner across digital presence, communication, and automation.'}
            </h2>
          </Reveal>

          <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Large dark editorial narrative bento */}
            <Reveal className="lg:col-span-7 relative overflow-hidden rounded-[30px] bg-[#000033] text-white p-8 sm:p-10 flex flex-col justify-between min-h-[380px]">
              <div className="absolute inset-0 pointer-events-none opacity-25">
                <Image
                  src="/images/v2027-web-ecommerce.jpg"
                  alt="Connected enterprise engineering"
                  fill
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover object-center"
                />
                <div className="absolute inset-0 bg-linear-to-tr from-[#000048] via-[#000048]/80 to-black/30" />
              </div>

              <div className="relative z-10">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-[12px] font-medium text-[#26efe9]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Why GKNIT Exists
                </span>
                <p className="mt-6 text-[19px] sm:text-[22px] leading-[1.45] text-white/90 font-normal">
                  {missionSec?.body ||
                    'Modern businesses rarely struggle from a lack of tools—they struggle from disconnected tools. Websites fail to talk to CRMs, WhatsApp conversations live on personal phones, calls go unanswered after hours, and leads lose momentum waiting for follow-up. GKNIT bridges these gaps with cohesive, thoughtfully designed technology systems engineered from the ground up.'}
                </p>
              </div>

              <div className="relative z-10 mt-8 pt-6 border-t border-white/10 flex items-center gap-2.5 text-[13px] text-white/65">
                <MapPin className="h-4 w-4 text-[#26efe9] shrink-0" />
                <span>
                  Engineered in {companySettings.city}, {companySettings.state} · Built for modern teams everywhere.
                </span>
              </div>
            </Reveal>

            {/* Right 2x2 Apple engineering principles bento */}
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-5">
              <Reveal delay={0.05} className="rounded-[26px] bg-white border border-black/6 p-7">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#2f78c4]/10 text-[#0066cc]">
                  <Layers className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-[20px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                  Clarity over complexity
                </h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[#6e6e73]">
                  Enterprise systems should feel effortless to operate. We strip away friction from every screen, route, and handoff.
                </p>
              </Reveal>

              <Reveal delay={0.1} className="rounded-[26px] bg-white border border-black/6 p-7">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600">
                  <Workflow className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-[20px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                  Connected by architecture
                </h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[#6e6e73]">
                  Websites, WhatsApp APIs, telephony trunks, AI agents, and CRM pipelines share one coherent, dependable data layer.
                </p>
              </Reveal>
            </div>

            {/* Bottom horizontal pair */}
            <Reveal delay={0.12} className="lg:col-span-6 rounded-[26px] bg-white border border-black/6 p-7 flex items-start gap-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#000048] text-white">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-[20px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                  Honest, transparent engineering
                </h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[#6e6e73]">
                  Clean documentation, predictable deliverables, and real operational readiness—never inflated claims or black-box lock-in.
                </p>
              </div>
            </Reveal>

            <Reveal delay={0.16} className="lg:col-span-6 rounded-[26px] bg-white border border-black/6 p-7 flex items-start gap-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#2f78c4] text-white">
                <Cpu className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-[20px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                  Built to evolve with you
                </h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[#6e6e73]">
                  Modular TypeScript, normalized PostgreSQL schemas, and cloud-ready containers ensure your platform scales gracefully.
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* =====================================================================
          4. INTERACTIVE DELIVERY LIFECYCLE
      ===================================================================== */}
      <section id="how-we-work" className="bg-white py-20 sm:py-28 scroll-mt-16">
        <div className="mx-auto max-w-[1160px] px-6">
          <Reveal>
            <div className="max-w-[720px]">
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0066cc]">
                How We Work
              </p>
              <h2 className="mt-3 display-section text-[34px] sm:text-[46px] font-semibold text-[#1d1d1f]">
                How we take your idea live—step by step.
              </h2>
            </div>
          </Reveal>

          <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Stage selector list */}
            <div className="lg:col-span-5 space-y-2.5">
              {DELIVERY_STAGES.map((stage, idx) => {
                const isActive = idx === activeStageIdx;
                return (
                  <button
                    key={stage.step}
                    type="button"
                    onClick={() => setActiveStageIdx(idx)}
                    className={`w-full text-left rounded-2xl p-5 border transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2f78c4] ${
                      isActive
                        ? 'bg-[#000048] text-white border-[#000048] shadow-lg'
                        : 'bg-[#f4f6f9] text-[#1d1d1f] border-transparent hover:bg-[#ebebef]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-[11px] font-semibold tracking-[0.14em] ${
                          isActive ? 'text-[#26efe9]' : 'text-[#86868b]'
                        }`}
                      >
                        STAGE {stage.step}
                      </span>
                      <span
                        className={`h-2 w-2 rounded-full transition-colors ${
                          isActive ? 'bg-[#26efe9]' : 'bg-black/15'
                        }`}
                      />
                    </div>
                    <p className="mt-1.5 text-[18px] font-semibold tracking-[-0.015em]">
                      {stage.title}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Active stage detail card */}
            <div className="lg:col-span-7 flex">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeStage.step}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.24, ease: APPLE_EASE }}
                  className="w-full rounded-[30px] border border-black/8 bg-[#f8fafc] p-8 sm:p-10 flex flex-col justify-between"
                >
                  <div>
                    <span className="inline-block rounded-full bg-[#2f78c4]/10 px-3.5 py-1 text-[12px] font-semibold text-[#0066cc]">
                      Stage {activeStage.step} · {activeStage.title}
                    </span>
                    <h3 className="mt-5 text-[26px] sm:text-[32px] font-semibold tracking-[-0.025em] leading-[1.16] text-[#1d1d1f]">
                      {activeStage.headline}
                    </h3>
                    <p className="mt-4 text-[16px] sm:text-[17px] leading-relaxed text-[#424245]">
                      {activeStage.summary}
                    </p>

                    <div className="mt-7 space-y-3">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#86868b]">
                        Key Deliverables
                      </p>
                      {activeStage.deliverables.map((item) => (
                        <div key={item} className="flex items-start gap-3">
                          <CheckCircle2 className="h-5 w-5 text-[#0066cc] shrink-0 mt-0.5" />
                          <span className="text-[15px] font-medium text-[#1d1d1f]">{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-8 pt-6 border-t border-black/7 flex items-center justify-between gap-4">
                    <span className="text-[13px] text-[#6e6e73]">
                      Step {activeStageIdx + 1} of {DELIVERY_STAGES.length}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveStageIdx((prev) => (prev + 1) % DELIVERY_STAGES.length)
                      }
                      className="text-[13px] font-semibold text-[#0066cc] hover:underline"
                    >
                      Next stage →
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          5. DYNAMIC EXTRA CMS SECTIONS (if added in Admin CMS)
      ===================================================================== */}
      {extraCmsSections.length > 0 && (
        <section className="bg-[#f4f6f9] py-16 border-t border-black/6">
          <div className="mx-auto max-w-[1040px] px-6 space-y-8">
            {extraCmsSections.map((sec) => (
              <div
                key={sec.id}
                className="rounded-[28px] bg-white border border-black/7 p-8 sm:p-10"
              >
                {sec.title && (
                  <h2 className="text-[26px] sm:text-[32px] font-semibold tracking-[-0.025em] text-[#1d1d1f]">
                    {sec.title}
                  </h2>
                )}
                {sec.subtitle && (
                  <p className="mt-2 text-[17px] text-[#6e6e73]">{sec.subtitle}</p>
                )}
                {sec.body && (
                  <p className="mt-4 text-[16px] leading-relaxed text-[#424245] whitespace-pre-line">
                    {sec.body}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* =====================================================================
          6. HEADQUARTERS & DIRECT PRESENCE CARD + CLOSING CTA
      ===================================================================== */}
      <section className="bg-cognizant-hex-dark text-white py-20 sm:py-28">
        <div className="mx-auto max-w-[1120px] px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#26efe9]">
                Connect with {companySettings.brandName}
              </p>
              <h2 className="mt-3 display-section text-[34px] sm:text-[50px] font-semibold">
                Ready to unify your digital and automation stack?
              </h2>
              <p className="mt-4 max-w-[580px] text-[17px] sm:text-[19px] text-white/70 leading-relaxed">
                Speak directly with our engineering team in {companySettings.city},{' '}
                {companySettings.state}. We respond with clear architecture and practical next steps.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <AppleButton href="/contact" variant="primary" size="lg">
                  Start a Project
                </AppleButton>
                <a
                  href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
                    'Hello GKNIT team, I would like to connect regarding your technology solutions.'
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-[15px] font-medium text-[#04100b] hover:bg-emerald-400 transition-colors"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp Us</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-[28px] border border-white/12 bg-white/5 p-7 sm:p-8 space-y-5">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-white/50">
                  Registered Entity
                </p>
                <p className="mt-1 text-[18px] font-semibold text-white">
                  {companySettings.legalName}
                </p>
              </div>

              <div className="space-y-3.5 text-[14px] text-white/80">
                <div className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 text-[#26efe9] mt-0.5 shrink-0" />
                  <span>{fullLocation}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-[#26efe9] shrink-0" />
                  <a
                    href={`tel:${companySettings.primaryPhone.replace(/\s+/g, '')}`}
                    className="hover:text-[#26efe9] transition-colors"
                  >
                    {companySettings.primaryPhone}
                  </a>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-[#26efe9] shrink-0" />
                  <a
                    href={`mailto:${companySettings.email}`}
                    className="hover:text-[#26efe9] transition-colors break-all"
                  >
                    {companySettings.email}
                  </a>
                </div>
                {companySettings.businessHours && (
                  <div className="flex items-center gap-3">
                    <Clock className="h-4 w-4 text-[#26efe9] shrink-0" />
                    <span>
                      {companySettings.businessHours} ({companySettings.timezone})
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
