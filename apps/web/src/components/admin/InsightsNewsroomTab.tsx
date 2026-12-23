'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Newspaper,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { adminFetch } from '@/lib/api';
import {
  ENTERPRISE_INSIGHTS,
  NEWSROOM_ITEMS,
  type InsightArticle,
  type NewsroomItem,
} from '@/lib/enterprise-data';
import { AdminImagePicker } from './AdminImagePicker';
import { AdminEditModal } from './AdminEditModal';

interface SiteModulesResponse {
  insights: InsightArticle[] | null;
  newsroom: NewsroomItem[] | null;
}

const INSIGHT_CATEGORIES = ['AI & Automation', 'Cloud Voice', 'Digital Commerce', 'CRM Strategy'];
const INSIGHT_TYPES = ['Research Report', 'Perspective', 'Playbook', 'Case Brief'];
const NEWS_CATEGORIES = ['Press Release', 'Product Update'];
const SERVICE_SLUGS = [
  'digital-growth',
  'whatsapp-automation',
  'cloud-voice',
  'crm-lead-management',
];

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `item-${Date.now()}`
  );
}

/**
 * Apple-styled Admin editor for Insights & Research articles and Newsroom & Events.
 * All additions, edits, and deletions persist directly to PostgreSQL and sync live.
 */
export function InsightsNewsroomTab({
  mode = 'both',
}: {
  mode?: 'insights' | 'newsroom' | 'both';
}) {
  const [subTab, setSubTab] = useState<'insights' | 'newsroom'>(
    mode === 'newsroom' ? 'newsroom' : 'insights'
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [insights, setInsights] = useState<InsightArticle[]>(ENTERPRISE_INSIGHTS);
  const [newsroom, setNewsroom] = useState<NewsroomItem[]>(NEWSROOM_ITEMS);

  // Insight draft state
  const [editingInsightIndex, setEditingInsightIndex] = useState<number | null>(null);
  const [insightDraft, setInsightDraft] = useState<InsightArticle | null>(null);
  const [takeawaysText, setTakeawaysText] = useState('');
  const [bodyParagraphsText, setBodyParagraphsText] = useState('');

  // Newsroom draft state
  const [editingNewsIndex, setEditingNewsIndex] = useState<number | null>(null);
  const [newsDraft, setNewsDraft] = useState<NewsroomItem | null>(null);

  const loadData = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const data = await adminFetch<SiteModulesResponse>('/api/v1/admin/site-modules');
      setInsights(Array.isArray(data.insights) ? data.insights : ENTERPRISE_INSIGHTS);
      setNewsroom(Array.isArray(data.newsroom) ? data.newsroom : NEWSROOM_ITEMS);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to load Insights & Newsroom.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

const APPLE_EASE = [0.22, 1, 0.36, 1] as const;

  const persistInsights = async (nextItems: InsightArticle[], toast: string): Promise<boolean> => {
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await adminFetch<{ items: InsightArticle[] }>(
        '/api/v1/admin/site-modules/insights',
        {
          method: 'PUT',
          body: JSON.stringify({ items: nextItems }),
        }
      );
      setInsights(res.items);
      setStatusMessage(toast);
      return true;
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not save insights.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const persistNewsroom = async (nextItems: NewsroomItem[], toast: string): Promise<boolean> => {
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await adminFetch<{ items: NewsroomItem[] }>(
        '/api/v1/admin/site-modules/newsroom',
        {
          method: 'PUT',
          body: JSON.stringify({ items: nextItems }),
        }
      );
      setNewsroom(res.items);
      setStatusMessage(toast);
      return true;
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not save newsroom items.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  // --- Insight Handlers ---
  const openNewInsight = () => {
    const todayLabel = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    setEditingInsightIndex(-1);
    setInsightDraft({
      slug: '',
      title: '',
      subtitle: '',
      category: 'AI & Automation',
      type: 'Perspective',
      publishedDate: todayLabel,
      readTime: '5 min read',
      author: 'GKNIT Team',
      authorRole: 'Digital & Automation Practice',
      imageUrl: '/images/v2027-hero-flagship.jpg',
      featured: false,
      summary: '',
      keyTakeaways: [],
      sections: [],
      relatedServiceSlug: 'digital-growth',
    });
    setTakeawaysText('');
    setBodyParagraphsText('');
  };

  const openEditInsight = (index: number) => {
    const target = insights[index];
    if (!target) return;
    setEditingInsightIndex(index);
    setInsightDraft({ ...target });
    setTakeawaysText((target.keyTakeaways || []).join('\n'));
    const joinedBody = (target.sections || [])
      .map((s) => `## ${s.heading}\n${(s.paragraphs || []).join('\n\n')}`)
      .join('\n\n');
    setBodyParagraphsText(joinedBody);
  };

  const parseArticleSections = (raw: string) => {
    const blocks = raw.split(/\n(?=##\s+)/).map((b) => b.trim()).filter(Boolean);
    if (blocks.length === 0) return [];
    return blocks.map((block, idx) => {
      const lines = block.split('\n');
      if (lines[0]?.startsWith('## ')) {
        const heading = lines[0].replace(/^##\s+/, '').trim() || `Section ${idx + 1}`;
        const paragraphs = lines
          .slice(1)
          .join('\n')
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean);
        return { id: `section-${idx + 1}`, heading, paragraphs };
      }
      const paragraphs = block
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean);
      return { id: `section-${idx + 1}`, heading: 'Overview', paragraphs };
    });
  };

  const saveInsightDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!insightDraft) return;
    if (!insightDraft.title.trim() || !insightDraft.summary.trim()) {
      setErrorMessage('Title and summary are required.');
      return;
    }

    const cleaned: InsightArticle = {
      ...insightDraft,
      title: insightDraft.title.trim(),
      slug: insightDraft.slug.trim() || slugify(insightDraft.title),
      subtitle: insightDraft.subtitle.trim() || insightDraft.summary.trim(),
      category: insightDraft.category.trim() || 'AI & Automation',
      type: insightDraft.type.trim() || 'Perspective',
      publishedDate: insightDraft.publishedDate.trim() || 'December 2026',
      readTime: insightDraft.readTime.trim() || '5 min read',
      author: insightDraft.author.trim() || 'GKNIT Team',
      authorRole: insightDraft.authorRole.trim() || 'GKNIT Practice',
      imageUrl: insightDraft.imageUrl.trim() || '/images/v2027-hero-flagship.jpg',
      summary: insightDraft.summary.trim(),
      keyTakeaways: takeawaysText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      sections: parseArticleSections(bodyParagraphsText),
      relatedServiceSlug: insightDraft.relatedServiceSlug.trim() || 'digital-growth',
    };

    const next =
      editingInsightIndex === -1 || editingInsightIndex === null
        ? [cleaned, ...insights]
        : insights.map((item, i) => (i === editingInsightIndex ? cleaned : item));

    const ok = await persistInsights(
      next,
      editingInsightIndex === -1
        ? `Published "${cleaned.title}" to Insights.`
        : `Updated "${cleaned.title}" live.`
    );
    if (ok) {
      setInsightDraft(null);
      setEditingInsightIndex(null);
    }
  };

  const deleteInsight = async (index: number) => {
    const target = insights[index];
    if (!target) return;
    const next = insights.filter((_, i) => i !== index);
    await persistInsights(next, `Deleted "${target.title}" from Insights.`);
  };

  // --- Newsroom Handlers ---
  const openNewNews = () => {
    const todayLabel = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    setEditingNewsIndex(-1);
    setNewsDraft({
      id: `news-${Date.now()}`,
      slug: '',
      category: 'Product Update',
      date: todayLabel,
      title: '',
      summary: '',
      locationOrFormat: 'Dharmapuri, Tamil Nadu',
      imageUrl: '/images/v2027-innovation-hub.jpg',
      ctaLabel: 'Learn More',
      ctaHref: '/contact',
    });
  };

  const openEditNews = (index: number) => {
    const target = newsroom[index];
    if (!target) return;
    setEditingNewsIndex(index);
    setNewsDraft({ ...target });
  };

  const saveNewsDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsDraft) return;
    if (!newsDraft.title.trim() || !newsDraft.summary.trim()) {
      setErrorMessage('Headline and summary are required.');
      return;
    }

    const cleaned: NewsroomItem = {
      ...newsDraft,
      title: newsDraft.title.trim(),
      slug: newsDraft.slug.trim() || slugify(newsDraft.title),
      category: newsDraft.category.trim() || 'Product Update',
      date: newsDraft.date.trim() || 'December 2026',
      summary: newsDraft.summary.trim(),
      locationOrFormat: newsDraft.locationOrFormat.trim() || 'Online · IST',
      imageUrl: newsDraft.imageUrl.trim() || '/images/v2027-innovation-hub.jpg',
      ctaLabel: newsDraft.ctaLabel.trim() || 'Learn More',
      ctaHref: newsDraft.ctaHref.trim() || '/contact',
    };

    const next =
      editingNewsIndex === -1 || editingNewsIndex === null
        ? [cleaned, ...newsroom]
        : newsroom.map((item, i) => (i === editingNewsIndex ? cleaned : item));

    const ok = await persistNewsroom(
      next,
      editingNewsIndex === -1
        ? `Published "${cleaned.title}" to Newsroom.`
        : `Updated "${cleaned.title}" live.`
    );
    if (ok) {
      setNewsDraft(null);
      setEditingNewsIndex(null);
    }
  };

  const deleteNews = async (index: number) => {
    const target = newsroom[index];
    if (!target) return;
    const next = newsroom.filter((_, i) => i !== index);
    await persistNewsroom(next, `Deleted "${target.title}" from Newsroom.`);
  };

  return (
    <div className="space-y-6">
      {/* Apple High-Contrast Segmented Control & Balanced Mobile Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[22px] border border-[#d2d2d7]/70 bg-white p-3 sm:p-3.5 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
        {mode === 'both' ? (
        <div
          role="tablist"
          aria-label="Insights and Newsroom"
          className="relative grid grid-cols-2 sm:inline-flex items-center rounded-full bg-[#e8e8ed] p-1 w-full sm:w-auto border border-black/[0.04]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'insights'}
            onClick={() => setSubTab('insights')}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 sm:px-4 py-2 sm:py-1.5 text-[13px] font-semibold whitespace-nowrap transition-colors ${
              subTab === 'insights' ? 'text-white' : 'text-[#424245] hover:text-[#1d1d1f]'
            }`}
          >
            {subTab === 'insights' && (
              <motion.span
                layoutId="insights-subtab-pill"
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="absolute inset-0 -z-10 rounded-full bg-[#0071e3] shadow-[0_2px_8px_rgba(0,113,227,0.32)]"
              />
            )}
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>Insights ({insights.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'newsroom'}
            onClick={() => setSubTab('newsroom')}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 sm:px-4 py-2 sm:py-1.5 text-[13px] font-semibold whitespace-nowrap transition-colors ${
              subTab === 'newsroom' ? 'text-white' : 'text-[#424245] hover:text-[#1d1d1f]'
            }`}
          >
            {subTab === 'newsroom' && (
              <motion.span
                layoutId="insights-subtab-pill"
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="absolute inset-0 -z-10 rounded-full bg-[#0071e3] shadow-[0_2px_8px_rgba(0,113,227,0.32)]"
              />
            )}
            <Newspaper className="h-3.5 w-3.5 shrink-0" />
            <span>Newsroom ({newsroom.length})</span>
          </button>
        </div>
        ) : (
          <div className="inline-flex items-center gap-2 px-1">
            {mode === 'insights' ? (
              <>
                <Sparkles className="h-4 w-4 text-[#0071e3] shrink-0" />
                <span className="text-[14px] font-semibold text-[#1d1d1f]">
                  Insights ({insights.length})
                </span>
              </>
            ) : (
              <>
                <Newspaper className="h-4 w-4 text-[#0071e3] shrink-0" />
                <span className="text-[14px] font-semibold text-[#1d1d1f]">
                  Newsroom ({newsroom.length})
                </span>
              </>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading || saving}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-0 rounded-full border border-[#d2d2d7] bg-white px-4 py-2 text-[13px] sm:text-[12.5px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={subTab === 'insights' ? openNewInsight : openNewNews}
            disabled={saving}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-0 rounded-full bg-[#0071e3] px-4 py-2 text-[13px] sm:text-[12.5px] font-medium text-white hover:bg-[#0077ed] disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" />
            <span>{subTab === 'insights' ? 'Add Insight' : 'Add News'}</span>
          </button>
        </div>
      </div>

      <AnimatePresence mode="popLayout">
        {statusMessage && (
          <motion.div
            key="insights-status"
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
            <button type="button" onClick={() => setStatusMessage(null)} className="text-emerald-700 hover:text-emerald-950">
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}

        {errorMessage && (
          <motion.div
            key="insights-error"
            initial={{ opacity: 0, y: -8, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.985 }}
            transition={{ duration: 0.22, ease: APPLE_EASE }}
            className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-900"
          >
            <span>{errorMessage}</span>
            <button type="button" onClick={() => setErrorMessage(null)} className="text-rose-700 hover:text-rose-950">
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =====================================================================
          INSIGHTS MANAGER
      ===================================================================== */}
      {subTab === 'insights' && (
        <div className="space-y-4">
          <AdminEditModal
            open={Boolean(insightDraft)}
            title={
              editingInsightIndex === -1
                ? 'Create New Insight Article'
                : `Edit Insight · ${insightDraft?.title || ''}`
            }
            subtitle="Publishes live to Insights when saved."
            onClose={() => {
              setInsightDraft(null);
              setEditingInsightIndex(null);
            }}
          >
            {insightDraft && (
            <form
              onSubmit={(e) => void saveInsightDraft(e)}
              className="space-y-4"
            >

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">Title *</label>
                  <input
                    type="text"
                    required
                    value={insightDraft.title}
                    onChange={(e) => setInsightDraft({ ...insightDraft, title: e.target.value })}
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">URL Slug</label>
                  <input
                    type="text"
                    value={insightDraft.slug}
                    onChange={(e) => setInsightDraft({ ...insightDraft, slug: e.target.value })}
                    placeholder="auto-generated-from-title"
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] font-mono text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">Category</label>
                  <input
                    list="insight-categories"
                    value={insightDraft.category}
                    onChange={(e) => setInsightDraft({ ...insightDraft, category: e.target.value })}
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                  />
                  <datalist id="insight-categories">
                    {INSIGHT_CATEGORIES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">Format / Type</label>
                  <input
                    list="insight-types"
                    value={insightDraft.type}
                    onChange={(e) => setInsightDraft({ ...insightDraft, type: e.target.value })}
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                  />
                  <datalist id="insight-types">
                    {INSIGHT_TYPES.map((t) => (
                      <option key={t} value={t} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">Published Date</label>
                  <input
                    type="text"
                    value={insightDraft.publishedDate}
                    onChange={(e) => setInsightDraft({ ...insightDraft, publishedDate: e.target.value })}
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">Read Time</label>
                  <input
                    type="text"
                    value={insightDraft.readTime}
                    onChange={(e) => setInsightDraft({ ...insightDraft, readTime: e.target.value })}
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">Author</label>
                  <input
                    type="text"
                    value={insightDraft.author}
                    onChange={(e) => setInsightDraft({ ...insightDraft, author: e.target.value })}
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">Related Service</label>
                  <select
                    value={insightDraft.relatedServiceSlug}
                    onChange={(e) => setInsightDraft({ ...insightDraft, relatedServiceSlug: e.target.value })}
                    className="w-full rounded-xl border border-black/15 bg-white px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                  >
                    {SERVICE_SLUGS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">Subtitle</label>
                <input
                  type="text"
                  value={insightDraft.subtitle}
                  onChange={(e) => setInsightDraft({ ...insightDraft, subtitle: e.target.value })}
                  className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">Card Summary *</label>
                <textarea
                  rows={2}
                  required
                  value={insightDraft.summary}
                  onChange={(e) => setInsightDraft({ ...insightDraft, summary: e.target.value })}
                  className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                />
              </div>

              <AdminImagePicker
                label="Cover Image"
                value={insightDraft.imageUrl}
                onChange={(url) => setInsightDraft({ ...insightDraft, imageUrl: url })}
                folder="insights"
              />

              <div>
                <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">
                  Key Takeaways (one per line)
                </label>
                <textarea
                  rows={3}
                  value={takeawaysText}
                  onChange={(e) => setTakeawaysText(e.target.value)}
                  className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">
                  Article Body (use &ldquo;## Heading&rdquo; to start a new section)
                </label>
                <textarea
                  rows={6}
                  value={bodyParagraphsText}
                  onChange={(e) => setBodyParagraphsText(e.target.value)}
                  placeholder={'## Why This Matters\nWrite your article paragraphs here...'}
                  className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] font-mono text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="inline-flex items-center gap-2 text-[13px] text-[#1d1d1f]">
                  <input
                    type="checkbox"
                    checked={Boolean(insightDraft.featured)}
                    onChange={(e) => setInsightDraft({ ...insightDraft, featured: e.target.checked })}
                    className="accent-[#0071e3]"
                  />
                  Mark as Featured Report
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setInsightDraft(null);
                      setEditingInsightIndex(null);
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
                    {saving ? 'Saving...' : 'Save Insight'}
                  </button>
                </div>
              </div>
            </form>
            )}
          </AdminEditModal>

          {insights.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-black/15 bg-white p-10 text-center">
              <p className="text-[15px] font-semibold text-[#1d1d1f]">No insights published yet.</p>
              <p className="mt-1 text-[13px] text-[#6e6e73]">Click &ldquo;Add Insight&rdquo; to publish an article.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {insights.map((article, index) => (
                <div
                  key={article.slug}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-black/8 bg-white p-5 shadow-xs"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#0066cc]">
                      <span>{article.type}</span>
                      <span className="text-black/25">·</span>
                      <span className="text-[#6e6e73]">{article.category}</span>
                      <span className="text-black/25">·</span>
                      <span className="text-[#6e6e73]">{article.publishedDate}</span>
                      {article.featured && (
                        <span className="rounded-full bg-[#0071e3]/10 px-2 py-0.5 text-[10px] text-[#0066cc]">
                          Featured
                        </span>
                      )}
                    </div>
                    <h4 className="mt-1 text-[16px] font-semibold text-[#1d1d1f]">{article.title}</h4>
                    <p className="mt-1 text-[13px] text-[#6e6e73] line-clamp-2">{article.summary}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditInsight(index)}
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-full border border-black/12 px-3.5 py-1.5 text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteInsight(index)}
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-[12px] font-medium text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          NEWSROOM & EVENTS MANAGER
      ===================================================================== */}
      {subTab === 'newsroom' && (
        <div className="space-y-4">
          <AdminEditModal
            open={Boolean(newsDraft)}
            title={
              editingNewsIndex === -1
                ? 'Create Newsroom Item'
                : `Edit Newsroom · ${newsDraft?.title || ''}`
            }
            subtitle="Publishes live to Newsroom when saved."
            onClose={() => {
              setNewsDraft(null);
              setEditingNewsIndex(null);
            }}
          >
            {newsDraft && (
            <form
              onSubmit={(e) => void saveNewsDraft(e)}
              className="space-y-4"
            >

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">Headline *</label>
                  <input
                    type="text"
                    required
                    value={newsDraft.title}
                    onChange={(e) => setNewsDraft({ ...newsDraft, title: e.target.value })}
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">Category</label>
                  <input
                    list="news-categories"
                    value={newsDraft.category}
                    onChange={(e) => setNewsDraft({ ...newsDraft, category: e.target.value })}
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                  />
                  <datalist id="news-categories">
                    {NEWS_CATEGORIES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">Date Label</label>
                  <input
                    type="text"
                    value={newsDraft.date}
                    onChange={(e) => setNewsDraft({ ...newsDraft, date: e.target.value })}
                    placeholder="e.g. January 2027"
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">Location / Format</label>
                  <input
                    type="text"
                    value={newsDraft.locationOrFormat}
                    onChange={(e) => setNewsDraft({ ...newsDraft, locationOrFormat: e.target.value })}
                    placeholder="Dharmapuri, Tamil Nadu"
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">Button Label</label>
                  <input
                    type="text"
                    value={newsDraft.ctaLabel}
                    onChange={(e) => setNewsDraft({ ...newsDraft, ctaLabel: e.target.value })}
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">Button Link</label>
                  <input
                    type="text"
                    value={newsDraft.ctaHref}
                    onChange={(e) => setNewsDraft({ ...newsDraft, ctaHref: e.target.value })}
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] font-mono text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">Summary *</label>
                <textarea
                  rows={3}
                  required
                  value={newsDraft.summary}
                  onChange={(e) => setNewsDraft({ ...newsDraft, summary: e.target.value })}
                  className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                />
              </div>

              <AdminImagePicker
                label="Feature Image"
                value={newsDraft.imageUrl}
                onChange={(url) => setNewsDraft({ ...newsDraft, imageUrl: url })}
                folder="newsroom"
              />

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setNewsDraft(null);
                    setEditingNewsIndex(null);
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
                  {saving ? 'Saving...' : 'Save Item'}
                </button>
              </div>
            </form>
            )}
          </AdminEditModal>

          {newsroom.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-black/15 bg-white p-10 text-center">
              <p className="text-[15px] font-semibold text-[#1d1d1f]">No newsroom announcements yet.</p>
              <p className="mt-1 text-[13px] text-[#6e6e73]">Click &ldquo;Add News / Event&rdquo; to publish one.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {newsroom.map((item, index) => (
                <div
                  key={item.id}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-black/8 bg-white p-5 shadow-xs"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#0066cc]">
                      <span>{item.category}</span>
                      <span className="text-black/25">·</span>
                      <span className="text-[#6e6e73]">{item.date}</span>
                      <span className="text-black/25">·</span>
                      <span className="text-[#6e6e73]">{item.locationOrFormat}</span>
                    </div>
                    <h4 className="mt-1 text-[16px] font-semibold text-[#1d1d1f]">{item.title}</h4>
                    <p className="mt-1 text-[13px] text-[#6e6e73] line-clamp-2">{item.summary}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditNews(index)}
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-full border border-black/12 px-3.5 py-1.5 text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteNews(index)}
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-[12px] font-medium text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
