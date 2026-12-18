'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { Calendar, CheckCircle2, Mail, MapPin, X } from 'lucide-react';
import { NEWSROOM_ITEMS, type NewsroomItem } from '@/lib/enterprise-data';
import { AppleButton } from '@/components/ui/AppleButton';

const TABS = ['All', 'Press Release', 'Event & Webinar', 'Product Update'] as const;

export function NewsroomClient() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') || 'All';
  const [activeTab, setActiveTab] = useState<string>(
    TABS.includes(initialTab as (typeof TABS)[number]) ? initialTab : 'All'
  );

  const [rsvpEvent, setRsvpEvent] = useState<NewsroomItem | null>(null);
  const [rsvpName, setRsvpName] = useState('');
  const [rsvpEmail, setRsvpEmail] = useState('');
  const [rsvpCompany, setRsvpCompany] = useState('');
  const [rsvpRef, setRsvpRef] = useState<string | null>(null);

  const filteredItems = useMemo(
    () =>
      activeTab === 'All'
        ? NEWSROOM_ITEMS
        : NEWSROOM_ITEMS.filter((item) => item.category === activeTab),
    [activeTab]
  );

  function handleRsvpSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!rsvpName.trim() || !rsvpEmail.trim()) return;
    const code = Math.floor(100000 + Math.random() * 900000);
    setRsvpRef(`GKN-EVT-${code}`);
  }

  function closeRsvp() {
    setRsvpEvent(null);
    setRsvpRef(null);
    setRsvpName('');
    setRsvpEmail('');
    setRsvpCompany('');
  }

  return (
    <div className="bg-white text-[#1d1d1f]">
      {/* Dark Hero */}
      <section className="relative overflow-hidden bg-[#000048] text-white py-20 sm:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_60%_0%,rgba(0,113,227,0.22),transparent_60%)]"
        />
        <div className="relative mx-auto max-w-[1160px] px-5 sm:px-8">
          <div className="max-w-[760px]">
            <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#26efe9]">
              GKNIT Newsroom
            </p>
            <h1 className="mt-3 display-hero text-[38px] sm:text-[58px] font-semibold text-white">
              Company announcements, product updates &amp; live briefings.
            </h1>
            <p className="mt-5 body-apple text-[17px] sm:text-[20px] text-white/75">
              Stay up to date with press releases, architecture clinics, and upcoming executive webinars hosted by Global Knowledge Network Info Technologies.
            </p>
          </div>
        </div>
      </section>

      {/* Filterable News & Events Grid */}
      <section className="py-16 sm:py-24 bg-[#f4f6f9]">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <div className="flex flex-wrap gap-2 pb-8 border-b border-black/8">
            {TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors ${
                  activeTab === tab
                    ? 'bg-[#000048] text-white'
                    : 'bg-white border border-black/8 text-[#1d1d1f] hover:border-[#2f78c4] hover:text-[#0066cc]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredItems.map((item) => {
              const isEvent = item.category === 'Event & Webinar';
              return (
                <article
                  key={item.id}
                  id={item.slug}
                  className="scroll-mt-20 group overflow-hidden rounded-[6px] border border-black/7 bg-white flex flex-col justify-between transition-shadow hover:shadow-[0_18px_48px_rgba(0,0,0,0.07)]"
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
                    {isEvent ? (
                      <AppleButton
                        variant="primary"
                        size="md"
                        onClick={() => setRsvpEvent(item)}
                      >
                        {item.ctaLabel}
                      </AppleButton>
                    ) : (
                      <AppleButton href={item.ctaHref} variant="primary" size="md">
                        {item.ctaLabel}
                      </AppleButton>
                    )}

                    <AppleButton href="/contact?intent=media-press" variant="link-light" size="sm">
                      Media inquiry
                    </AppleButton>
                  </div>
                </article>
              );
            })}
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
              Need official GKNIT commentary or speaking engagement details?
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

      {/* Event RSVP Modal */}
      <AnimatePresence>
        {rsvpEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeRsvp}
            className="fixed inset-0 z-80 flex items-center justify-center bg-black/55 backdrop-blur-md p-3 sm:p-5 overflow-hidden overscroll-none"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="rsvp-modal-title"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[520px] max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain rounded-2xl sm:rounded-[10px] bg-white p-5 sm:p-8 shadow-[0_32px_90px_rgba(0,0,0,0.24)] text-[#1d1d1f]"
            >
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-black/8">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0066cc]">
                    {rsvpEvent.date} · {rsvpEvent.locationOrFormat}
                  </p>
                  <h2
                    id="rsvp-modal-title"
                    className="mt-1 text-[20px] font-semibold tracking-[-0.02em] leading-snug"
                  >
                    {rsvpEvent.title}
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Close RSVP modal"
                  onClick={closeRsvp}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black/5 hover:bg-black/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {rsvpRef ? (
                <div className="py-6">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600">
                    <CheckCircle2 className="h-6 w-6" />
                  </span>
                  <h3 className="mt-4 text-[22px] font-semibold">Seat Reserved</h3>
                  <p className="mt-2 text-[14px] text-[#6e6e73] leading-relaxed">
                    Thank you, <strong className="text-[#1d1d1f]">{rsvpName}</strong>. Calendar details will be shared with <strong className="text-[#1d1d1f]">{rsvpEmail}</strong>.
                  </p>
                  <div className="mt-4 rounded-2xl bg-[#f4f6f9] p-4">
                    <p className="text-[11px] uppercase tracking-[0.12em] text-[#86868b]">
                      Registration Pass
                    </p>
                    <p className="mt-1 font-mono text-[18px] font-semibold text-[#1d1d1f]">
                      {rsvpRef}
                    </p>
                  </div>
                  <div className="mt-6">
                    <AppleButton variant="primary" size="md" onClick={closeRsvp}>
                      Done
                    </AppleButton>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleRsvpSubmit} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-[12px] font-medium mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={rsvpName}
                      onChange={(e) => setRsvpName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full rounded-xl border border-black/15 bg-[#f8fafc] px-3.5 py-2.5 text-[14px] focus:border-[#2f78c4] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium mb-1">Business Email *</label>
                    <input
                      type="email"
                      required
                      value={rsvpEmail}
                      onChange={(e) => setRsvpEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full rounded-xl border border-black/15 bg-[#f8fafc] px-3.5 py-2.5 text-[14px] focus:border-[#2f78c4] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium mb-1">Organization</label>
                    <input
                      type="text"
                      value={rsvpCompany}
                      onChange={(e) => setRsvpCompany(e.target.value)}
                      placeholder="Company name"
                      className="w-full rounded-xl border border-black/15 bg-[#f8fafc] px-3.5 py-2.5 text-[14px] focus:border-[#2f78c4] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="pt-3 flex items-center justify-end gap-2.5">
                    <AppleButton variant="glass-light" size="md" onClick={closeRsvp}>
                      Cancel
                    </AppleButton>
                    <AppleButton type="submit" variant="primary" size="md">
                      Confirm RSVP
                    </AppleButton>
                  </div>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
