'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { Calendar, Mail, MapPin } from 'lucide-react';
import { NEWSROOM_ITEMS, type NewsroomItem } from '@/lib/enterprise-data';
import { AppleButton } from '@/components/ui/AppleButton';

interface NewsroomClientProps {
  initialItems?: NewsroomItem[];
}

export function NewsroomClient({ initialItems }: NewsroomClientProps) {
  const items = initialItems ?? NEWSROOM_ITEMS;
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') || 'All';

  const TABS = useMemo(
    () => ['All', ...Array.from(new Set(items.map((i) => i.category)))],
    [items]
  );

  const [activeTab, setActiveTab] = useState<string>(
    TABS.includes(initialTab) ? initialTab : 'All'
  );

  // Sync active tab and scroll to specific briefing hash when clicking navbar links
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    setActiveTab(tabParam && TABS.includes(tabParam) ? tabParam : 'All');

    const hashId = typeof window !== 'undefined' ? window.location.hash.replace(/^#/, '') : '';
    if (hashId) {
      const timer = window.setTimeout(() => {
        const el = document.getElementById(hashId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);
      return () => window.clearTimeout(timer);
    }
  }, [searchParams, TABS]);

  const filteredItems = useMemo(
    () =>
      activeTab === 'All'
        ? items
        : items.filter((item) => item.category === activeTab),
    [items, activeTab]
  );

  return (
    <div className="bg-white text-[#1d1d1f]">
      {/* Compact Apple Hero */}
      <section className="relative overflow-hidden bg-[#1d1d1f] text-white py-10 sm:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_60%_0%,rgba(0,113,227,0.2),transparent_60%)]"
        />
        <div className="relative mx-auto max-w-[1160px] px-5 sm:px-8">
          <div className="max-w-[780px]">
            <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#2997ff]">
              Press &amp; Newsroom
            </p>
            <h1 className="mt-2.5 display-hero text-[32px] sm:text-[44px] font-semibold text-white">
              Official announcements &amp; platform updates.
            </h1>
            <p className="mt-3 body-apple text-[16px] sm:text-[18px] text-white/75">
              Verified press releases, product launches, and corporate milestones from Global Knowledge Network Info Technologies.
            </p>
          </div>
        </div>
      </section>

      {/* Filterable News Grid */}
      <section className="py-10 sm:py-14 bg-[#f5f5f7]">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <div className="flex flex-wrap gap-2 pb-6 border-b border-[#d2d2d7]/70">
            {TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`rounded-full border px-4 py-1.5 text-[13px] font-medium transition-colors ${
                  activeTab === tab
                    ? 'border-[#0071e3] bg-[#0071e3] text-white shadow-[0_2px_8px_rgba(0,113,227,0.28)]'
                    : 'bg-white border-[#d2d2d7] text-[#1d1d1f] hover:border-[#0071e3] hover:text-[#0066cc]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="mt-7 grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredItems.map((item) => (
              <article
                key={item.id}
                id={item.slug}
                className="scroll-mt-20 group overflow-hidden rounded-2xl border border-[#d2d2d7]/75 bg-white flex flex-col justify-between shadow-[0_2px_10px_rgba(0,0,0,0.03)] transition-all hover:shadow-[0_14px_34px_rgba(0,0,0,0.08)]"
              >
                <div>
                  <div className="relative h-[220px] w-full overflow-hidden bg-[#000048]">
                    <Image
                      src={item.imageUrl}
                      alt={item.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                    <span className="absolute top-4 left-4 rounded-full bg-black/65 backdrop-blur-md px-3 py-1 text-[11px] font-medium text-white">
                      {item.category}
                    </span>
                  </div>

                  <div className="p-7">
                    <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#6e6e73]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-[#0066cc]" />
                        {item.date}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#0066cc]" />
                        {item.locationOrFormat}
                      </span>
                    </div>

                    <h2 className="mt-3 text-[21px] sm:text-[23px] font-semibold tracking-[-0.02em] leading-snug text-[#1d1d1f]">
                      {item.title}
                    </h2>
                    <p className="mt-2.5 text-[14px] leading-relaxed text-[#6e6e73]">
                      {item.summary}
                    </p>
                  </div>
                </div>

                <div className="px-7 pb-7 pt-4 border-t border-black/6 flex flex-wrap items-center justify-between gap-3">
                  <AppleButton href={item.ctaHref} variant="primary" size="md">
                    {item.ctaLabel}
                  </AppleButton>

                  <AppleButton href="/contact?intent=media-press" variant="link-light" size="sm">
                    Media inquiry
                  </AppleButton>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Press & Media Contact Strip */}
      <section className="bg-cognizant-hex-light py-16 sm:py-20 border-t border-black/6">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8 rounded-[6px] bg-[#000048] text-white p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#26efe9]">
              Media &amp; Analyst Relations
            </p>
            <h2 className="mt-2 text-[26px] sm:text-[32px] font-semibold tracking-[-0.025em]">
              Need official GKNIT commentary or company updates?
            </h2>
            <p className="mt-2 text-[14px] text-white/70">
              Reach our communications desk directly in India (IST).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <AppleButton href="mailto:sales@gknit.co.in" variant="primary" size="md" external>
              <Mail className="h-4 w-4 mr-1" />
              sales@gknit.co.in
            </AppleButton>
            <AppleButton href="/about" variant="glass-dark" size="md">
              Company Fact Sheet
            </AppleButton>
          </div>
        </div>
      </section>
    </div>
  );
}
