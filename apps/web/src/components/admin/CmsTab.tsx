'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, ChevronDown, ExternalLink, Save } from 'lucide-react';
import { adminFetch } from '@/lib/api';
import type { PageDto, PageSectionDto } from '@/lib/types';
import { AdminImagePicker } from './AdminImagePicker';

function formatSectionLabel(sectionKey: string): string {
  const cleaned = sectionKey
    .replace(/^(home|about|contact|privacy|terms)_/i, '')
    .replace(/[_-]+/g, ' ')
    .trim();
  if (!cleaned) return 'Section';
  return cleaned.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function CmsTab() {
  const [pages, setPages] = useState<PageDto[]>([]);
  const [selectedPageId, setSelectedPageId] = useState<string>('');
  const [expandedSectionId, setExpandedSectionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  async function load(preserveSelection = true) {
    setLoading(true);
    try {
      const res = await adminFetch<{ pages: PageDto[] }>('/api/v1/admin/pages');
      setPages(res.pages);
      if (res.pages.length > 0) {
        if (!preserveSelection || !selectedPageId || !res.pages.some((p) => p.id === selectedPageId)) {
          const home = res.pages.find((p) => p.slug === 'home') ?? res.pages[0];
          setSelectedPageId(home.id);
          setExpandedSectionId(home.sections[0]?.id ?? null);
        }
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function saveSection(sec: PageSectionDto, patch: Partial<PageSectionDto>) {
    await adminFetch(`/api/v1/admin/page-sections/${sec.id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setFeedback(`Saved "${formatSectionLabel(sec.sectionKey)}" — live on your website now.`);
    await load(true);
  }

  if (loading && pages.length === 0) {
    return (
      <div className="rounded-3xl bg-white p-10 text-center text-[14px] text-[#6e6e73] border border-black/6">
        Loading your website pages...
      </div>
    );
  }

  const activePage = pages.find((p) => p.id === selectedPageId) ?? pages[0];

  if (!activePage) {
    return (
      <div className="rounded-3xl bg-white p-10 text-center text-[14px] text-[#6e6e73] border border-black/6">
        No CMS pages found.
      </div>
    );
  }

  const liveHref = activePage.slug === 'home' ? '/' : `/${activePage.slug}`;

  return (
    <div className="space-y-6">
      {/* Apple-style Segmented Page Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Select website page"
          className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl bg-black/5 p-1.5"
        >
          {pages.map((page) => {
            const active = page.id === activePage.id;
            return (
              <button
                key={page.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSelectedPageId(page.id);
                  setExpandedSectionId(page.sections[0]?.id ?? null);
                  setFeedback('');
                }}
                className={`rounded-xl px-4 py-2 text-[13px] transition-all duration-150 ${
                  active
                    ? 'bg-white font-semibold text-[#1d1d1f] shadow-[0_1px_4px_rgba(0,0,0,0.08)]'
                    : 'font-medium text-[#6e6e73] hover:text-[#1d1d1f]'
                }`}
              >
                {page.title}
              </button>
            );
          })}
        </div>

        <Link
          href={liveHref}
          target="_blank"
          className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-full border border-black/10 bg-white px-4 py-2 text-[12.5px] font-medium text-[#0071e3] hover:bg-[#f5f5f7] transition-colors"
        >
          <span>Preview {activePage.title}</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Live Save Toast */}
      {feedback && (
        <div className="flex items-center justify-between rounded-2xl bg-[#f2fbf5] border border-emerald-200/80 px-4 py-3 text-[13px] font-medium text-emerald-800">
          <span className="inline-flex items-center gap-2">
            <Check className="h-4 w-4 text-emerald-600" />
            {feedback}
          </span>
          <button
            type="button"
            onClick={() => setFeedback('')}
            className="text-[12px] text-emerald-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Apple Grouped Settings Card for the Active Page */}
      <div className="overflow-hidden rounded-3xl border border-black/6 bg-white shadow-[0_2px_16px_rgba(0,0,0,0.03)]">
        <div className="flex items-center justify-between px-6 py-5 border-b border-black/6 bg-[#fbfbfd]">
          <div>
            <h3 className="text-[19px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
              {activePage.title}
            </h3>
            <p className="mt-0.5 text-[12.5px] text-[#6e6e73]">
              {liveHref} · {activePage.sections.length}{' '}
              {activePage.sections.length === 1 ? 'section' : 'sections'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Live
          </span>
        </div>

        <div className="divide-y divide-black/6">
          {activePage.sections.map((section) => (
            <SectionRow
              key={section.id}
              section={section}
              isExpanded={expandedSectionId === section.id}
              onToggleExpand={() =>
                setExpandedSectionId((prev) => (prev === section.id ? null : section.id))
              }
              onSave={saveSection}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function SectionRow({
  section,
  isExpanded,
  onToggleExpand,
  onSave,
}: {
  section: PageSectionDto;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onSave: (sec: PageSectionDto, patch: Partial<PageSectionDto>) => Promise<void>;
}) {
  const [title, setTitle] = useState(section.title || '');
  const [subtitle, setSubtitle] = useState(section.subtitle || '');
  const [body, setBody] = useState(section.body || '');
  const [ctaLabel, setCtaLabel] = useState(section.ctaLabel || '');
  const [ctaHref, setCtaHref] = useState(section.ctaHref || '');
  const [mediaUrl, setMediaUrl] = useState(section.mediaUrl || '');
  const [isVisible, setIsVisible] = useState(section.isVisible);
  const [saving, setSaving] = useState(false);

  const label = formatSectionLabel(section.sectionKey);
  const preview = (title || subtitle || 'Click to edit text and image').replace(/\n+/g, ' ');

  async function handleQuickToggle(nextVisible: boolean) {
    setIsVisible(nextVisible);
    setSaving(true);
    try {
      await onSave(section, { isVisible: nextVisible });
    } finally {
      setSaving(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(section, {
        title: title || null,
        subtitle: subtitle || null,
        body: body || null,
        ctaLabel: ctaLabel || null,
        ctaHref: ctaHref || null,
        mediaUrl: mediaUrl.trim() || null,
        isVisible,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="transition-colors">
      {/* Compact Apple Accordion Header */}
      <div className="flex items-center justify-between gap-4 px-6 py-4 hover:bg-[#fbfbfd]">
        <button
          type="button"
          onClick={onToggleExpand}
          className="flex-1 min-w-0 text-left focus:outline-none"
        >
          <p className="text-[15px] font-semibold tracking-[-0.015em] text-[#1d1d1f]">
            {label}
          </p>
          <p className="mt-0.5 text-[13px] text-[#6e6e73] truncate">{preview}</p>
        </button>

        <div className="flex items-center gap-4 shrink-0">
          {/* iOS-style Visibility Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={isVisible}
            aria-label={`Toggle ${label} visibility`}
            disabled={saving}
            onClick={() => void handleQuickToggle(!isVisible)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3] ${
              isVisible ? 'bg-[#34c759]' : 'bg-black/15'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform duration-200 ${
                isVisible ? 'translate-x-5.5' : 'translate-x-0.5'
              }`}
            />
          </button>

          <button
            type="button"
            onClick={onToggleExpand}
            className="inline-flex items-center gap-1 rounded-full bg-[#f5f5f7] px-3 py-1.5 text-[12px] font-medium text-[#1d1d1f] hover:bg-black/8 transition-colors"
          >
            <span>{isExpanded ? 'Close' : 'Edit'}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                isExpanded ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* Focused Editor Body */}
      {isExpanded && (
        <form
          onSubmit={(e) => void handleSave(e)}
          className="px-6 pb-6 pt-2 bg-[#fbfbfd]/70 space-y-5"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#6e6e73] mb-1.5">
                Headline
              </label>
              <textarea
                rows={2}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Section headline..."
                className="w-full rounded-2xl border border-black/10 bg-white px-4 py-2.5 text-[14px] text-[#1d1d1f] focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20 focus:outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#6e6e73] mb-1.5">
                Subtitle
              </label>
              <textarea
                rows={2}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Supporting description..."
                className="w-full rounded-2xl border border-black/10 bg-white px-4 py-2.5 text-[14px] text-[#1d1d1f] focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20 focus:outline-none transition-all"
              />
            </div>
          </div>

          {section.body !== null && (
            <div>
              <label className="block text-[12px] font-medium text-[#6e6e73] mb-1.5">
                Body Copy
              </label>
              <textarea
                rows={3}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full rounded-2xl border border-black/10 bg-white px-4 py-2.5 text-[14px] text-[#1d1d1f] focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20 focus:outline-none transition-all"
              />
            </div>
          )}

          {(section.ctaLabel || section.ctaHref) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12px] font-medium text-[#6e6e73] mb-1.5">
                  Button Label
                </label>
                <input
                  type="text"
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                  className="w-full rounded-2xl border border-black/10 bg-white px-4 py-2.5 text-[14px] text-[#1d1d1f] focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20 focus:outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#6e6e73] mb-1.5">
                  Button Link
                </label>
                <input
                  type="text"
                  value={ctaHref}
                  onChange={(e) => setCtaHref(e.target.value)}
                  className="w-full rounded-2xl border border-black/10 bg-white px-4 py-2.5 text-[13px] font-mono text-[#1d1d1f] focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20 focus:outline-none transition-all"
                />
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-black/6 bg-white p-4">
            <AdminImagePicker
              label="Section Image"
              value={mediaUrl}
              onChange={setMediaUrl}
              folder="cms"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onToggleExpand}
              className="rounded-full px-4 py-2 text-[13px] font-medium text-[#6e6e73] hover:bg-black/5 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#0077ed] active:scale-[0.985] disabled:opacity-50 transition-all"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
