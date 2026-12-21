'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Download,
  ExternalLink,
  Mail,
  MessageCircle,
  Phone,
  RefreshCw,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { adminFetch, getPublicApiBase } from '@/lib/api';

interface RawStatus {
  id: string;
  code: string;
  label: string;
  colorHex: string;
}

interface ApplicationListItem {
  id: string;
  referenceCode: string;
  fullName: string;
  companyName: string | null;
  phone: string;
  email: string;
  createdAt: string;
  status: RawStatus;
}

interface ApplicationActivity {
  id: string;
  summary: string;
  details: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
}

interface ApplicationDetail extends ApplicationListItem {
  message: string;
  notes: string | null;
  activities: ApplicationActivity[];
}

/** Map underlying status codes to proper hiring / ATS stage names (never sales terms). */
const HIRING_STAGE_MAP: Record<string, { label: string; color: string }> = {
  new: { label: 'New Application', color: '#0071e3' },
  contacted: { label: 'Under Review', color: '#0ea5a4' },
  qualified: { label: 'Shortlisted', color: '#6366f1' },
  proposal_sent: { label: 'Interview', color: '#d97706' },
  negotiation: { label: 'Offer Sent', color: '#8b5cf6' },
  won: { label: 'Hired', color: '#10b981' },
  lost: { label: 'Not Selected', color: '#64748b' },
  archived: { label: 'Archived', color: '#94a3b8' },
};

function getHiringStage(status: Pick<RawStatus, 'code' | 'label' | 'colorHex'>) {
  const mapped = HIRING_STAGE_MAP[status.code];
  return mapped ?? { label: status.label, color: status.colorHex || '#0071e3' };
}

function getRoleLabel(companyName: string | null): string {
  return companyName?.replace(/^Career:\s*/i, '').trim() || 'General Application';
}

function getCareerMeta(app: ApplicationDetail) {
  for (const act of app.activities) {
    const meta = act.metadata;
    if (meta && meta.source === 'careers') {
      const rawResume = typeof meta.resumeUrl === 'string' ? meta.resumeUrl : '';
      const resumeUrl = rawResume
        ? rawResume.startsWith('http')
          ? rawResume
          : `${getPublicApiBase()}${rawResume.startsWith('/') ? '' : '/'}${rawResume}`
        : null;
      return {
        roleTitle: typeof meta.roleTitle === 'string' ? meta.roleTitle : null,
        department: typeof meta.department === 'string' ? meta.department : null,
        portfolioUrl: typeof meta.portfolioUrl === 'string' && meta.portfolioUrl ? meta.portfolioUrl : null,
        resumeUrl,
        resumeName:
          typeof meta.resumeOriginalName === 'string' && meta.resumeOriginalName
            ? meta.resumeOriginalName
            : 'Candidate-Resume.pdf',
      };
    }
  }
  return {
    roleTitle: getRoleLabel(app.companyName),
    department: null,
    portfolioUrl: null,
    resumeUrl: null,
    resumeName: 'Candidate-Resume.pdf',
  };
}

/**
 * Dedicated Apple-styled Hiring / Applicants Manager inside Admin → Careers.
 * Uses clean ATS stage names, role filters, quick actions, and resume review.
 */
export function ApplicationsTab({ availableRoles = [] }: { availableRoles?: string[] }) {
  const [statuses, setStatuses] = useState<RawStatus[]>([]);
  const [items, setItems] = useState<ApplicationListItem[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<ApplicationDetail | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      qs.set('source', 'careers');
      qs.set('limit', '100');
      if (search.trim()) qs.set('search', search.trim());
      if (statusFilter) qs.set('statusId', statusFilter);
      const data = await adminFetch<{ items: ApplicationListItem[] }>(
        `/api/v1/admin/leads?${qs.toString()}`
      );
      setItems(data.items);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to load job applications.',
      });
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    adminFetch<{ statuses: RawStatus[] }>('/api/v1/admin/leads/meta')
      .then((res) => setStatuses(res.statuses))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  const roleOptions = useMemo(() => {
    const set = new Set<string>(availableRoles.map((r) => r.trim()).filter(Boolean));
    for (const item of items) {
      set.add(getRoleLabel(item.companyName));
    }
    return Array.from(set).sort();
  }, [availableRoles, items]);

  const visibleItems = useMemo(
    () =>
      roleFilter
        ? items.filter((item) => getRoleLabel(item.companyName) === roleFilter)
        : items,
    [items, roleFilter]
  );

  const stageCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      map.set(item.status.id, (map.get(item.status.id) ?? 0) + 1);
    }
    return map;
  }, [items]);

  async function openDetail(id: string) {
    try {
      const res = await adminFetch<{ lead: ApplicationDetail }>(`/api/v1/admin/leads/${id}`);
      setSelected(res.lead);
      setNotesDraft(res.lead.notes || '');
      setFeedback(null);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to open application.',
      });
    }
  }

  async function updateStatus(statusId: string) {
    if (!selected) return;
    const targetStatus = statuses.find((s) => s.id === statusId);
    if (!targetStatus) return;

    // Optimistic instant update
    const prevSelected = selected;
    const prevItems = items;
    setSelected({ ...selected, status: targetStatus });
    setItems((prev) =>
      prev.map((item) => (item.id === selected.id ? { ...item, status: targetStatus } : item))
    );
    setSaving(true);
    try {
      await adminFetch(`/api/v1/admin/leads/${selected.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ statusId }),
      });
      setFeedback({
        type: 'ok',
        text: `Moved ${selected.fullName} to ${getHiringStage(targetStatus).label}.`,
      });
    } catch (err) {
      setSelected(prevSelected);
      setItems(prevItems);
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not update hiring stage.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function saveNotes() {
    if (!selected) return;
    setSaving(true);
    try {
      await adminFetch(`/api/v1/admin/leads/${selected.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ notes: notesDraft }),
      });
      setSelected({ ...selected, notes: notesDraft });
      setFeedback({ type: 'ok', text: 'Hiring notes saved.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not save notes.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function deleteApplication(id: string) {
    setSaving(true);
    try {
      await adminFetch(`/api/v1/admin/leads/${id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((item) => item.id !== id));
      if (selected?.id === id) setSelected(null);
      setFeedback({ type: 'ok', text: 'Application deleted.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not delete application.',
      });
    } finally {
      setSaving(false);
    }
  }

  const careerMeta = selected ? getCareerMeta(selected) : null;
  const quickStageCodes = ['qualified', 'proposal_sent', 'won', 'lost'];
  const quickStages = statuses.filter((s) => quickStageCodes.includes(s.code));

  const whatsappHref = selected
    ? `https://wa.me/${selected.phone.replace(/\D/g, '')}?text=${encodeURIComponent(
        `Hi ${selected.fullName}, thank you for applying for the ${
          careerMeta?.roleTitle || 'open role'
        } at GKNIT.`
      )}`
    : '';

  return (
    <div className="space-y-4">
      {/* Refined Apple-Style Hiring Stage Filter Card */}
      {statuses.length > 0 && (
        <div
          role="tablist"
          aria-label="Filter applicants by hiring stage"
          className="rounded-[22px] border border-[#d2d2d7] bg-white p-3.5 sm:p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04),0_6px_20px_rgba(0,0,0,0.03)] space-y-2.5"
        >
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6e6e73]">
              Hiring Stages
            </span>
            {statusFilter !== '' && (
              <button
                type="button"
                onClick={() => setStatusFilter('')}
                className="text-[11.5px] font-medium text-[#0066cc] hover:underline"
              >
                Show all
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === ''}
              onClick={() => setStatusFilter('')}
              className={`inline-flex items-center justify-between sm:justify-center gap-2 rounded-xl sm:rounded-full border px-3 py-2 sm:py-1.5 text-[12.5px] font-semibold transition-all ${
                statusFilter === ''
                  ? 'border-[#0071e3] bg-[#0071e3] text-white shadow-[0_2px_10px_rgba(0,113,227,0.3)]'
                  : 'border-[#d2d2d7] bg-[#fbfbfd] text-[#1d1d1f] hover:border-[#0071e3]/50 hover:bg-white'
              }`}
            >
              <span>All</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none ${
                  statusFilter === ''
                    ? 'bg-white/25 text-white'
                    : 'bg-[#e8e8ed] text-[#424245]'
                }`}
              >
                {items.length}
              </span>
            </button>
            {statuses
              .filter((s) => s.code !== 'archived')
              .map((s) => {
                const stage = getHiringStage(s);
                const count = stageCounts.get(s.id) ?? 0;
                const active = statusFilter === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStatusFilter(active ? '' : s.id)}
                    className={`inline-flex items-center justify-between sm:justify-center gap-1.5 rounded-xl sm:rounded-full border px-3 py-2 sm:py-1.5 text-[12.5px] font-semibold transition-all ${
                      active
                        ? 'border-[#0071e3] bg-[#0071e3] text-white shadow-[0_2px_10px_rgba(0,113,227,0.3)]'
                        : 'border-[#d2d2d7] bg-[#fbfbfd] text-[#1d1d1f] hover:border-[#0071e3]/50 hover:bg-white'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: active ? '#ffffff' : stage.color }}
                      />
                      <span className="truncate">{stage.label}</span>
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none ${
                        active
                          ? 'bg-white/25 text-white'
                          : 'bg-[#e8e8ed] text-[#424245]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {/* Compact Mobile-Friendly Search & Filter Toolbar */}
      <div className="rounded-[22px] border border-[#d2d2d7]/70 bg-white p-3.5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] space-y-2.5 sm:space-y-0 sm:flex sm:items-center sm:gap-2.5">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#86868b]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search candidate, role, email, or phone..."
            className="w-full rounded-full border border-[#d2d2d7] bg-[#f5f5f7] pl-10 pr-4 py-2 text-[13px] text-[#1d1d1f] placeholder:text-[#86868b] focus:border-[#0071e3] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filter by role"
            className="w-full sm:w-auto sm:max-w-[200px] rounded-full border border-[#d2d2d7] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
          >
            <option value="">All Roles</option>
            {roleOptions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void loadApplications()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#d2d2d7] bg-white px-4 py-2 text-[12.5px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-[13px] font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {feedback.type === 'ok' && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
            {feedback.text}
          </span>
          <button type="button" onClick={() => setFeedback(null)} className="opacity-70 hover:opacity-100">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Applicants List */}
        <div className={`${selected ? 'lg:col-span-5' : 'lg:col-span-12'} space-y-2.5`}>
          {loading && visibleItems.length === 0 ? (
            <div className="rounded-3xl border border-[#d2d2d7]/70 bg-white p-10 text-center text-[14px] text-[#6e6e73]">
              Loading applicants...
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#d2d2d7] bg-white p-12 text-center">
              <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f5f5f7] text-[#0071e3]">
                <Briefcase className="h-6 w-6" />
              </span>
              <h3 className="mt-3 text-[16px] font-semibold text-[#1d1d1f]">
                No applicants match this view
              </h3>
              <p className="mt-1 text-[13px] text-[#6e6e73]">
                Job applications submitted on <strong>/careers</strong> appear here automatically.
              </p>
            </div>
          ) : (
            visibleItems.map((item) => {
              const roleLabel = getRoleLabel(item.companyName);
              const stage = getHiringStage(item.status);
              const active = selected?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void openDetail(item.id)}
                  className={`w-full text-left rounded-2xl border p-4 bg-white transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                    active
                      ? 'border-[#0071e3] ring-2 ring-[#0071e3]/18'
                      : 'border-[#d2d2d7]/70 hover:border-[#0071e3]/50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] font-semibold text-[#1d1d1f]">
                        {item.fullName}
                      </span>
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                        style={{ backgroundColor: stage.color }}
                      >
                        {stage.label}
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] font-medium text-[#0066cc] truncate">
                      {roleLabel}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#6e6e73] truncate">
                      {item.email} · {item.phone}
                    </p>
                  </div>

                  <div className="text-left sm:text-right shrink-0">
                    <p className="font-mono text-[11px] text-[#86868b]">{item.referenceCode}</p>
                    <p className="mt-0.5 text-[12px] text-[#6e6e73]">
                      {new Date(item.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Selected Applicant Detail & Hiring Actions */}
        {selected && careerMeta && (
          <div className="lg:col-span-7 rounded-3xl border border-[#d2d2d7]/80 bg-white p-5 sm:p-6 shadow-[0_8px_30px_rgba(0,0,0,0.06)] space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-[#e8e8ed] pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] text-[#86868b]">
                    {selected.referenceCode}
                  </span>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                    style={{ backgroundColor: getHiringStage(selected.status).color }}
                  >
                    {getHiringStage(selected.status).label}
                  </span>
                </div>
                <h3 className="mt-1 text-[20px] font-semibold text-[#1d1d1f]">
                  {selected.fullName}
                </h3>
                <p className="mt-0.5 text-[13px] font-medium text-[#0066cc]">
                  {careerMeta.roleTitle || 'Career Applicant'}
                  {careerMeta.department ? ` · ${careerMeta.department}` : ''}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close applicant details"
                onClick={() => setSelected(null)}
                className="rounded-full p-1.5 text-[#6e6e73] hover:bg-[#f5f5f7]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* One-Tap Contact & Resume Actions */}
            <div className="flex flex-wrap gap-2">
              {careerMeta.resumeUrl && (
                <a
                  href={careerMeta.resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-4 py-1.5 text-[12px] font-medium text-white hover:bg-[#0077ed]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Resume
                </a>
              )}
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#16a34a] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#15803d]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
              <a
                href={`tel:${selected.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#d2d2d7] bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
              >
                <Phone className="h-3.5 w-3.5 text-[#0066cc]" />
                Call
              </a>
              <a
                href={`mailto:${selected.email}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#d2d2d7] bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
              >
                <Mail className="h-3.5 w-3.5 text-[#0066cc]" />
                Email
              </a>
              {careerMeta.portfolioUrl && (
                <a
                  href={careerMeta.portfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#d2d2d7] bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#0066cc] hover:bg-[#f5f5f7]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Portfolio
                </a>
              )}
            </div>

            {/* One-Tap Hiring Stage Controls */}
            <div className="space-y-2.5">
              <p className="text-[12px] font-semibold text-[#424245]">Move Hiring Stage</p>
              {quickStages.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {quickStages.map((s) => {
                    const stage = getHiringStage(s);
                    const isCurrent = selected.status.id === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        disabled={saving || isCurrent}
                        onClick={() => void updateStatus(s.id)}
                        className={`rounded-xl px-3 py-2 text-[12px] font-semibold border transition-colors ${
                          isCurrent
                            ? 'text-white border-transparent'
                            : 'bg-white border-[#d2d2d7] text-[#1d1d1f] hover:bg-[#f5f5f7]'
                        }`}
                        style={isCurrent ? { backgroundColor: stage.color } : undefined}
                      >
                        {stage.label}
                      </button>
                    );
                  })}
                </div>
              )}
              <select
                value={selected.status.id}
                disabled={saving}
                onChange={(e) => void updateStatus(e.target.value)}
                aria-label="Full hiring stage list"
                className="w-full rounded-xl border border-[#d2d2d7] bg-[#f5f5f7] px-3.5 py-2 text-[12.5px] font-medium text-[#1d1d1f] focus:border-[#0071e3] focus:bg-white focus:outline-none"
              >
                {statuses.map((s) => (
                  <option key={s.id} value={s.id}>
                    {getHiringStage(s).label}
                  </option>
                ))}
              </select>
            </div>

            {/* Candidate Submission Details */}
            <div>
              <p className="text-[12px] font-semibold text-[#424245] mb-1.5">
                Application Details
              </p>
              <pre className="whitespace-pre-wrap font-sans rounded-2xl border border-[#e8e8ed] bg-[#f5f5f7] p-4 text-[13px] leading-relaxed text-[#1d1d1f]">
                {selected.message}
              </pre>
            </div>

            {/* Private Hiring Notes */}
            <div>
              <label className="block text-[12px] font-semibold text-[#424245] mb-1.5">
                Private Hiring Notes
              </label>
              <textarea
                rows={3}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Interview feedback, expected salary, notice period..."
                className="w-full rounded-2xl border border-[#d2d2d7] bg-white px-4 py-2.5 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#e8e8ed]">
              <button
                type="button"
                disabled={saving}
                onClick={() => void deleteApplication(selected.id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-[12.5px] font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Applicant
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => void saveNotes()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-5 py-2 text-[12.5px] font-medium text-white hover:bg-[#0077ed] disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : 'Save Notes'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
