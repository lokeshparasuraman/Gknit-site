'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Eye, EyeOff, LayoutGrid, RefreshCw, X } from 'lucide-react';
import { adminFetch } from '@/lib/api';
import { DEFAULT_HOME_SECTIONS, type HomeSectionConfig } from '@/lib/enterprise-data';

const APPLE_EASE = [0.22, 1, 0.36, 1] as const;

interface SiteModulesResponse {
  homeSections?: HomeSectionConfig[] | null;
}

/**
 * Apple.com-styled Homepage Sections Manager.
 * Lets admins show or hide any section on the homepage live (stored in PostgreSQL).
 */
export function HomeSectionsEditor() {
  const [sections, setSections] = useState<HomeSectionConfig[]>(DEFAULT_HOME_SECTIONS);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const mergeWithDefaults = (saved?: HomeSectionConfig[] | null): HomeSectionConfig[] => {
    if (!Array.isArray(saved) || saved.length === 0) return DEFAULT_HOME_SECTIONS;
    const map = new Map(saved.map((item) => [item.key, item]));
    return DEFAULT_HOME_SECTIONS.map((def) => {
      const hit = map.get(def.key);
      return hit ? { ...def, enabled: hit.enabled } : def;
    });
  };

  const loadSections = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const data = await adminFetch<SiteModulesResponse>('/api/v1/admin/site-modules');
      setSections(mergeWithDefaults(data.homeSections));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to load section settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSections();
  }, []);

  const toggleSection = async (key: HomeSectionConfig['key']) => {
    const target = sections.find((s) => s.key === key);
    if (!target) return;

    const previous = sections;
    const nextEnabled = !target.enabled;
    const next = sections.map((s) => (s.key === key ? { ...s, enabled: nextEnabled } : s));

    // Optimistic instant UI update (0ms perceived delay)
    setSections(next);
    setSavingKey(key);
    setErrorMessage(null);
    setStatusMessage(
      nextEnabled
        ? `Shown "${target.label}" on your homepage.`
        : `Hidden "${target.label}" from your homepage.`
    );

    try {
      await adminFetch<{ items: HomeSectionConfig[] }>(
        '/api/v1/admin/site-modules/home-sections',
        {
          method: 'PUT',
          body: JSON.stringify({ items: next }),
        }
      );
    } catch (err) {
      // Revert automatically only if the save failed
      setSections(previous);
      setStatusMessage(null);
      setErrorMessage(err instanceof Error ? err.message : 'Could not update section visibility.');
    } finally {
      setSavingKey(null);
    }
  };

  const enabledCount = sections.filter((s) => s.enabled).length;

  return (
    <div className="rounded-3xl border border-black/8 bg-white p-5 sm:p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/8 pb-4">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0071e3]/10 text-[#0071e3]">
            <LayoutGrid className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
              Homepage Sections ({enabledCount} of {sections.length} visible)
            </h3>
            <p className="text-[12.5px] text-[#6e6e73]">
              Turn any section on or off instantly. Changes sync straight to your live website.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadSections()}
          disabled={loading || savingKey !== null}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-full border border-black/12 px-3.5 py-2 text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <AnimatePresence mode="popLayout">
        {statusMessage && (
          <motion.div
            key="sec-status"
            initial={{ opacity: 0, y: -8, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.985 }}
            transition={{ duration: 0.22, ease: APPLE_EASE }}
            className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-900"
          >
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              {statusMessage}
            </span>
            <button type="button" onClick={() => setStatusMessage(null)} className="text-emerald-700">
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}

        {errorMessage && (
          <motion.div
            key="sec-error"
            initial={{ opacity: 0, y: -8, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.985 }}
            transition={{ duration: 0.22, ease: APPLE_EASE }}
            className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-900"
          >
            <span>{errorMessage}</span>
            <button type="button" onClick={() => setErrorMessage(null)} className="text-rose-700">
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {sections.map((section) => {
          const isSaving = savingKey === section.key;
          return (
            <div
              key={section.key}
              className={`flex items-center justify-between gap-3 rounded-2xl border p-4 transition-colors ${
                section.enabled
                  ? 'border-black/8 bg-[#fbfbfd]'
                  : 'border-dashed border-black/15 bg-[#f5f5f7]/70 opacity-80'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  {section.enabled ? (
                    <Eye className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5 shrink-0 text-[#86868b]" />
                  )}
                  <h4 className="text-[14px] font-semibold text-[#1d1d1f] truncate">
                    {section.label}
                  </h4>
                </div>
                <p className="mt-1 text-[12px] leading-snug text-[#6e6e73]">
                  {section.description}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={section.enabled}
                aria-label={`${section.enabled ? 'Hide' : 'Show'} ${section.label}`}
                disabled={isSaving}
                onClick={() => void toggleSection(section.key)}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3] disabled:opacity-60 ${
                  section.enabled ? 'bg-[#34c759]' : 'bg-[#d1d1d6]'
                }`}
              >
                <span
                  className={`inline-block h-5.5 w-5.5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    section.enabled ? 'translate-x-5.5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
