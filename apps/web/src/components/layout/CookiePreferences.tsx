'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import { AppleButton } from '@/components/ui/AppleButton';

const STORAGE_KEY = 'gknit_cookie_preferences_v1';

interface CookiePrefs {
  necessary: true;
  analytics: boolean;
  functional: boolean;
  updatedAt: string;
}

export function openCookiePreferencesModal() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gknit:open-cookie-preferences'));
  }
}

export function CookiePreferences() {
  const [showBanner, setShowBanner] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [analytics, setAnalytics] = useState(true);
  const [functional, setFunctional] = useState(true);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (!stored) return;
      const parsed = JSON.parse(stored) as Partial<CookiePrefs>;
      if (typeof parsed.analytics === 'boolean') setAnalytics(parsed.analytics);
      if (typeof parsed.functional === 'boolean') setFunctional(parsed.functional);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    const onOpen = () => {
      setShowBanner(false);
      setModalOpen(true);
    };
    window.addEventListener('gknit:open-cookie-preferences', onOpen);
    return () => window.removeEventListener('gknit:open-cookie-preferences', onOpen);
  }, []);

  function savePreferences(nextAnalytics: boolean, nextFunctional: boolean) {
    const payload: CookiePrefs = {
      necessary: true,
      analytics: nextAnalytics,
      functional: nextFunctional,
      updatedAt: new Date().toISOString(),
    };
    setAnalytics(nextAnalytics);
    setFunctional(nextFunctional);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
    setShowBanner(false);
    setModalOpen(false);
  }

  return (
    <>
      {/* Subtle Apple-styled bottom frosted cookie banner */}
      <AnimatePresence>
        {showBanner && !modalOpen && (
          <motion.aside
            role="dialog"
            aria-label="Cookie Preferences"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-[540px] z-60 rounded-[22px] border border-black/9 bg-white/92 backdrop-blur-xl shadow-[0_20px_50px_rgba(0,0,0,0.14)] p-5 text-[#1d1d1f]"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2f78c4]/10 text-[#0066cc]">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold text-[#1d1d1f]">Your Privacy Choices</p>
                <p className="mt-1 text-[12px] leading-relaxed text-[#6e6e73]">
                  GKNIT uses essential cookies for site security and optional cookies to remember your regional preferences and improve site performance.{' '}
                  <Link href="/privacy-policy" className="text-[#0066cc] hover:underline">
                    Privacy Policy
                  </Link>
                </p>
                <div className="mt-3.5 flex flex-wrap items-center gap-2">
                  <AppleButton
                    size="sm"
                    variant="primary"
                    onClick={() => savePreferences(true, true)}
                  >
                    Accept All
                  </AppleButton>
                  <AppleButton
                    size="sm"
                    variant="glass-light"
                    onClick={() => savePreferences(false, false)}
                  >
                    Essential Only
                  </AppleButton>
                  <button
                    type="button"
                    onClick={() => {
                      setShowBanner(false);
                      setModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-medium text-[#0066cc] hover:underline"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>Manage Preferences</span>
                  </button>
                </div>
              </div>
              <button
                type="button"
                aria-label="Dismiss cookie notice"
                onClick={() => setShowBanner(false)}
                className="rounded-full p-1 text-[#6e6e73] hover:bg-black/5 hover:text-[#1d1d1f]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Granular Cookie Preferences Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-80 flex items-center justify-center bg-black/45 backdrop-blur-md p-4"
            onClick={() => setModalOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="cookie-modal-title"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[540px] rounded-[28px] border border-black/8 bg-white p-6 sm:p-8 shadow-[0_32px_90px_rgba(0,0,0,0.22)] text-[#1d1d1f]"
            >
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-black/8">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0066cc]">
                    Privacy Center
                  </p>
                  <h2
                    id="cookie-modal-title"
                    className="mt-1 text-[22px] font-semibold tracking-[-0.02em]"
                  >
                    Cookie Preferences
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Close Cookie Preferences"
                  onClick={() => setModalOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-black/5 text-[#1d1d1f] hover:bg-black/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 space-y-4">
                <div className="rounded-2xl bg-[#f4f6f9] p-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[14px] font-semibold text-[#1d1d1f]">
                      Strictly Necessary Cookies
                    </p>
                    <p className="mt-1 text-[12px] text-[#6e6e73] leading-relaxed">
                      Required for core site navigation, CSRF form security, and session integrity. Always active.
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                    Always On
                  </span>
                </div>

                <label className="rounded-2xl border border-black/8 p-4 flex items-start justify-between gap-4 cursor-pointer">
                  <div>
                    <p className="text-[14px] font-semibold text-[#1d1d1f]">
                      Functional &amp; Regional Preferences
                    </p>
                    <p className="mt-1 text-[12px] text-[#6e6e73] leading-relaxed">
                      Remembers your chosen GKNIT regional portal (e.g., IN-EN) and interactive demo settings.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={functional}
                    onChange={(e) => setFunctional(e.target.checked)}
                    className="mt-1 h-5 w-5 rounded accent-[#2f78c4]"
                  />
                </label>

                <label className="rounded-2xl border border-black/8 p-4 flex items-start justify-between gap-4 cursor-pointer">
                  <div>
                    <p className="text-[14px] font-semibold text-[#1d1d1f]">
                      Performance &amp; Experience Analytics
                    </p>
                    <p className="mt-1 text-[12px] text-[#6e6e73] leading-relaxed">
                      Helps us understand which solutions, industries, and insights are most useful to visitors.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={analytics}
                    onChange={(e) => setAnalytics(e.target.checked)}
                    className="mt-1 h-5 w-5 rounded accent-[#2f78c4]"
                  />
                </label>
              </div>

              <div className="mt-6 pt-5 border-t border-black/8 flex flex-wrap items-center justify-between gap-3">
                <AppleButton
                  size="md"
                  variant="glass-light"
                  onClick={() => savePreferences(false, false)}
                >
                  Essential Only
                </AppleButton>
                <div className="flex items-center gap-2.5">
                  <AppleButton
                    size="md"
                    variant="secondary-light"
                    onClick={() => savePreferences(analytics, functional)}
                  >
                    Save Selection
                  </AppleButton>
                  <AppleButton
                    size="md"
                    variant="primary"
                    onClick={() => savePreferences(true, true)}
                  >
                    Accept All
                  </AppleButton>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
