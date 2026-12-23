'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { adminFetch } from '@/lib/api';
import { DEFAULT_HERO_SLIDES, type HeroSlideItem } from '@/lib/enterprise-data';
import { AdminImagePicker } from './AdminImagePicker';

const APPLE_EASE = [0.22, 1, 0.36, 1] as const;

interface SiteModulesResponse {
  heroSlides?: HeroSlideItem[] | null;
}

/**
 * Apple.com-styled Admin editor for the Home Hero Carousel slides.
 * Every slide (badge, headline, description, buttons, image, and tab label)
 * saves straight to PostgreSQL and syncs live to the homepage.
 */
export function HeroSlidesEditor() {
  const [slides, setSlides] = useState<HeroSlideItem[]>(DEFAULT_HERO_SLIDES);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draft, setDraft] = useState<HeroSlideItem | null>(null);

  const loadSlides = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const data = await adminFetch<SiteModulesResponse>('/api/v1/admin/site-modules');
      setSlides(
        Array.isArray(data.heroSlides) && data.heroSlides.length > 0
          ? data.heroSlides
          : DEFAULT_HERO_SLIDES
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to load hero slides.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSlides();
  }, []);

  const persistSlides = async (nextSlides: HeroSlideItem[], toast: string): Promise<boolean> => {
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await adminFetch<{ items: HeroSlideItem[] }>(
        '/api/v1/admin/site-modules/hero-slides',
        {
          method: 'PUT',
          body: JSON.stringify({ items: nextSlides }),
        }
      );
      setSlides(res.items);
      setStatusMessage(toast);
      return true;
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not save hero slides.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const openNew = () => {
    setEditingIndex(-1);
    setDraft({
      id: `slide-${Date.now()}`,
      eyebrow: 'GKNIT · Enterprise Solution',
      title: '',
      subtitle: '',
      primaryCta: 'Explore Services',
      primaryHref: '/solutions',
      secondaryCta: 'Talk to Us',
      secondaryHref: '/contact',
      imageUrl: '/images/v2027-hero-flagship.jpg',
      tag: 'New Slide',
    });
  };

  const openEdit = (index: number) => {
    if (editingIndex === index) {
      setDraft(null);
      setEditingIndex(null);
      return;
    }
    const target = slides[index];
    if (!target) return;
    setEditingIndex(index);
    setDraft({ ...target });
  };

  const saveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (!draft.title.trim() || !draft.tag.trim()) {
      setErrorMessage('Headline and tab label are required.');
      return;
    }

    const cleaned: HeroSlideItem = {
      ...draft,
      eyebrow: draft.eyebrow.trim(),
      title: draft.title.trim(),
      subtitle: draft.subtitle.trim(),
      primaryCta: draft.primaryCta.trim() || 'Learn More',
      primaryHref: draft.primaryHref.trim() || '/solutions',
      secondaryCta: draft.secondaryCta.trim(),
      secondaryHref: draft.secondaryHref.trim() || '/contact',
      imageUrl: draft.imageUrl.trim() || '/images/v2027-hero-flagship.jpg',
      tag: draft.tag.trim(),
    };

    const next =
      editingIndex === -1 || editingIndex === null
        ? [...slides, cleaned]
        : slides.map((s, i) => (i === editingIndex ? cleaned : s));

    const ok = await persistSlides(
      next,
      editingIndex === -1
        ? `Added slide "${cleaned.tag}" — live on your homepage.`
        : `Updated slide "${cleaned.tag}" — live on your homepage.`
    );
    if (ok) {
      setDraft(null);
      setEditingIndex(null);
    }
  };

  const deleteSlide = async (index: number) => {
    if (slides.length <= 1) {
      setErrorMessage('At least one hero slide is required.');
      return;
    }
    const target = slides[index];
    if (!target) return;
    const next = slides.filter((_, i) => i !== index);
    await persistSlides(next, `Deleted slide "${target.tag}".`);
  };

  const moveSlide = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= slides.length) return;
    const next = [...slides];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    await persistSlides(next, `Reordered hero slide "${moved.tag}".`);
  };

  return (
    <div className="rounded-3xl border border-black/8 bg-white p-5 sm:p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/8 pb-4">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0071e3]/10 text-[#0071e3]">
            <SlidersHorizontal className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
              Home Hero Carousel Slides ({slides.length})
            </h3>
            <p className="text-[12.5px] text-[#6e6e73]">
              Edit every slide&apos;s badge, headline, buttons, background image, and bottom tab label.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void loadSlides()}
            disabled={loading || saving}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/12 px-3.5 py-2 text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={openNew}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-4 py-2 text-[12px] font-medium text-white hover:bg-[#0077ed] disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Slide
          </button>
        </div>
      </div>

      <AnimatePresence mode="popLayout">
        {statusMessage && (
          <motion.div
            key="hero-status"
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
            key="hero-error"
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

      {/* Create / Edit Slide Modal — portaled to document.body so it ALWAYS centers on the true screen */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {draft && (
              <motion.div
                key="hero-modal-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                onClick={() => {
                  setDraft(null);
                  setEditingIndex(null);
                }}
                className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 backdrop-blur-xs p-3 sm:p-5"
              >
                <motion.form
                  key={`hero-draft-${editingIndex ?? 'new'}`}
                  initial={{ opacity: 0, scale: 0.97, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97, y: 8 }}
                  transition={{ duration: 0.18, ease: APPLE_EASE }}
                  onClick={(e) => e.stopPropagation()}
                  onSubmit={(e) => void saveDraft(e)}
                  className="w-full max-w-[760px] max-h-[90vh] flex flex-col overflow-hidden rounded-3xl border border-black/10 bg-white shadow-[0_24px_70px_rgba(0,0,0,0.3)]"
                >
            <div className="shrink-0 flex items-center justify-between border-b border-black/8 bg-white px-5 sm:px-6 py-3.5">
              <h4 className="text-[15px] font-semibold text-[#1d1d1f]">
                {editingIndex === -1
                  ? 'Add New Hero Slide'
                  : `Edit Slide 0${(editingIndex ?? 0) + 1} · ${draft.tag}`}
              </h4>
              <button
                type="button"
                aria-label="Close edit dialog"
                onClick={() => {
                  setDraft(null);
                  setEditingIndex(null);
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#f5f5f7] text-[#1d1d1f] hover:bg-black/12 transition-colors shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#6e6e73] mb-1">
                  Bottom Tab Label *
                </label>
                <input
                  type="text"
                  required
                  value={draft.tag}
                  onChange={(e) => setDraft({ ...draft, tag: e.target.value })}
                  placeholder="e.g. WhatsApp & Bots"
                  className="w-full rounded-xl border border-black/15 bg-white px-3 py-1.5 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#6e6e73] mb-1">
                  Top Eyebrow Badge
                </label>
                <input
                  type="text"
                  value={draft.eyebrow}
                  onChange={(e) => setDraft({ ...draft, eyebrow: e.target.value })}
                  placeholder="e.g. Official WhatsApp API · Bots & CRM Hosting"
                  className="w-full rounded-xl border border-black/15 bg-white px-3 py-1.5 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#6e6e73] mb-1">
                  Headline * (Enter for line break)
                </label>
                <textarea
                  rows={2}
                  required
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder={'Reply Faster.\nSell on WhatsApp 24/7.'}
                  className="w-full rounded-xl border border-black/15 bg-white px-3 py-1.5 text-[13px] leading-snug text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#6e6e73] mb-1">
                  Description / Subtitle
                </label>
                <textarea
                  rows={2}
                  value={draft.subtitle}
                  onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                  className="w-full rounded-xl border border-black/15 bg-white px-3 py-1.5 text-[13px] leading-snug text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#6e6e73] mb-1">
                  Primary Button Text
                </label>
                <input
                  type="text"
                  value={draft.primaryCta}
                  onChange={(e) => setDraft({ ...draft, primaryCta: e.target.value })}
                  placeholder="Explore WhatsApp"
                  className="w-full rounded-xl border border-black/15 bg-white px-3 py-1.5 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#6e6e73] mb-1">
                  Primary Button Link
                </label>
                <input
                  type="text"
                  value={draft.primaryHref}
                  onChange={(e) => setDraft({ ...draft, primaryHref: e.target.value })}
                  placeholder="/solutions/whatsapp-automation"
                  className="w-full rounded-xl border border-black/15 bg-white px-3 py-1.5 text-[12.5px] font-mono text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#6e6e73] mb-1">
                  Secondary Button Text (optional)
                </label>
                <input
                  type="text"
                  value={draft.secondaryCta}
                  onChange={(e) => setDraft({ ...draft, secondaryCta: e.target.value })}
                  placeholder="Try Live Demo"
                  className="w-full rounded-xl border border-black/15 bg-white px-3 py-1.5 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#6e6e73] mb-1">
                  Secondary Button Link
                </label>
                <input
                  type="text"
                  value={draft.secondaryHref}
                  onChange={(e) => setDraft({ ...draft, secondaryHref: e.target.value })}
                  placeholder="/contact"
                  className="w-full rounded-xl border border-black/15 bg-white px-3 py-1.5 text-[12.5px] font-mono text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                />
              </div>
            </div>

            <AdminImagePicker
              label="Slide Background Image"
              value={draft.imageUrl}
              onChange={(url) => setDraft({ ...draft, imageUrl: url })}
              folder="hero"
            />
            </div>

            <div className="shrink-0 flex items-center justify-end gap-2 border-t border-black/8 bg-white px-5 sm:px-6 py-3">
              <button
                type="button"
                onClick={() => {
                  setDraft(null);
                  setEditingIndex(null);
                }}
                className="rounded-full border border-black/15 px-4 py-2 text-[12px] font-medium text-[#6e6e73] hover:bg-black/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-5 py-2 text-[12px] font-medium text-white hover:bg-[#0077ed] disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : 'Save Slide'}
              </button>
            </div>
                </motion.form>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Slide Cards List */}
      <div className="grid grid-cols-1 gap-3">
        {slides.map((slide, index) => (
          <div
            key={slide.id}
            className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-black/8 bg-[#fbfbfd] p-4"
          >
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-[#000048] border border-black/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={slide.imageUrl}
                  alt={slide.tag}
                  className="h-full w-full object-cover"
                />
                <span className="absolute top-1 left-1 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  {String(index + 1).padStart(2, '0')}
                </span>
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0066cc]">
                  <span>{slide.tag}</span>
                  {slide.eyebrow && (
                    <>
                      <span className="text-black/25">·</span>
                      <span className="text-[#6e6e73] normal-case font-normal tracking-normal truncate max-w-[300px]">
                        {slide.eyebrow}
                      </span>
                    </>
                  )}
                </div>
                <h4 className="mt-0.5 text-[15px] font-semibold text-[#1d1d1f] truncate">
                  {slide.title.replace(/\n/g, ' ')}
                </h4>
                <p className="mt-0.5 text-[12px] text-[#6e6e73] line-clamp-1">{slide.subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                aria-label="Move slide up"
                disabled={saving || index === 0}
                onClick={() => void moveSlide(index, -1)}
                className="rounded-full border border-black/12 p-1.5 text-[#1d1d1f] hover:bg-white disabled:opacity-35"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Move slide down"
                disabled={saving || index === slides.length - 1}
                onClick={() => void moveSlide(index, 1)}
                className="rounded-full border border-black/12 p-1.5 text-[#1d1d1f] hover:bg-white disabled:opacity-35"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => openEdit(index)}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-full border border-black/12 bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => void deleteSlide(index)}
                disabled={saving || slides.length <= 1}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-[12px] font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
