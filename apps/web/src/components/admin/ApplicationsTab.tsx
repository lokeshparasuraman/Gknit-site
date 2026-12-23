'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  History,
  Mail,
  MessageCircle,
  MessageSquareText,
  Phone,
  RefreshCw,
  Save,
  Search,
  Send,
  Trash2,
  UserCheck,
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
  _count?: { activities: number };
}

interface ApplicationActivity {
  id: string;
  activityType?: string;
  summary: string;
  details: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
  actorUser?: { id: string; fullName: string; email: string } | null;
}

interface ApplicationDetail extends ApplicationListItem {
  message: string;
  notes: string | null;
  activities: ApplicationActivity[];
}

type ComposerMode = 'email' | 'whatsapp' | 'note' | 'call' | 'meeting';
type TimelineFilter = 'all' | 'comms' | 'discussion' | 'stages';

interface MessageTemplate {
  id: string;
  label: string;
  modes: ComposerMode[];
  subject: (ctx: TemplateContext) => string;
  body: (ctx: TemplateContext) => string;
}

interface TemplateContext {
  firstName: string;
  fullName: string;
  roleTitle: string;
  referenceCode: string;
  department: string | null;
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

const ACTIVITY_META: Record<
  string,
  { label: string; bg: string; text: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  email: { label: 'Email', bg: 'bg-blue-50 border-blue-200', text: 'text-blue-700', Icon: Mail },
  whatsapp: {
    label: 'WhatsApp',
    bg: 'bg-emerald-50 border-emerald-200',
    text: 'text-emerald-700',
    Icon: MessageCircle,
  },
  note: {
    label: 'Team Note',
    bg: 'bg-amber-50 border-amber-200',
    text: 'text-amber-800',
    Icon: MessageSquareText,
  },
  call: { label: 'Call Log', bg: 'bg-sky-50 border-sky-200', text: 'text-sky-700', Icon: Phone },
  meeting: {
    label: 'Interview',
    bg: 'bg-violet-50 border-violet-200',
    text: 'text-violet-700',
    Icon: CalendarClock,
  },
  status_change: {
    label: 'Stage Move',
    bg: 'bg-slate-100 border-slate-200',
    text: 'text-slate-700',
    Icon: UserCheck,
  },
  assignment: {
    label: 'Assigned',
    bg: 'bg-indigo-50 border-indigo-200',
    text: 'text-indigo-700',
    Icon: UserCheck,
  },
};

const COMPOSER_MODES: Array<{
  key: ComposerMode;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  placeholder: string;
  activeClass: string;
}> = [
    {
      key: 'email',
      label: 'Email',
      Icon: Mail,
      placeholder: 'Write an email update about the role, next steps, or interview details...',
      activeClass: 'bg-[#0071e3] text-white shadow-[0_2px_8px_rgba(0,113,227,0.3)]',
    },
    {
      key: 'whatsapp',
      label: 'WhatsApp',
      Icon: MessageCircle,
      placeholder: 'Write a concise WhatsApp message to send to the applicant...',
      activeClass: 'bg-[#16a34a] text-white shadow-[0_2px_8px_rgba(22,163,74,0.3)]',
    },
    {
      key: 'note',
      label: 'Discuss',
      Icon: MessageSquareText,
      placeholder: 'Share hiring team feedback about role fit, skills, portfolio, or next steps...',
      activeClass: 'bg-[#d97706] text-white shadow-[0_2px_8px_rgba(217,119,6,0.3)]',
    },
    {
      key: 'call',
      label: 'Call Log',
      Icon: Phone,
      placeholder: 'Summarize the screening call (notice period, CTC expectations, availability)...',
      activeClass: 'bg-[#0284c7] text-white shadow-[0_2px_8px_rgba(2,132,199,0.3)]',
    },
    {
      key: 'meeting',
      label: 'Interview',
      Icon: CalendarClock,
      placeholder: 'Add interview round details, panel notes, or scorecard summary...',
      activeClass: 'bg-[#7c3aed] text-white shadow-[0_2px_8px_rgba(124,58,237,0.3)]',
    },
  ];

const MESSAGE_TEMPLATES: MessageTemplate[] = [
  {
    id: 'ack',
    label: 'Acknowledge',
    modes: ['email', 'whatsapp'],
    subject: ({ roleTitle, referenceCode }) =>
      `Application Received — ${roleTitle} (${referenceCode}) | GKNIT`,
    body: ({ firstName, roleTitle, referenceCode }) =>
      `Hi ${firstName},\n\nThank you for applying for the ${roleTitle} position at GKNIT (Ref: ${referenceCode}). Our hiring team is reviewing your profile and portfolio, and we will follow up soon regarding next steps.\n\nWarm regards,\nGKNIT Careers Team`,
  },
  {
    id: 'shortlist',
    label: 'Shortlisted',
    modes: ['email', 'whatsapp'],
    subject: ({ roleTitle }) => `You've been shortlisted — ${roleTitle} at GKNIT`,
    body: ({ firstName, roleTitle }) =>
      `Hi ${firstName},\n\nGreat news! After reviewing your application for the ${roleTitle} role at GKNIT, we would love to schedule a quick 20-minute introductory call to discuss the role and your experience.\n\nCould you share 2–3 time slots that work for you over the next couple of days?\n\nBest regards,\nGKNIT Careers Team`,
  },
  {
    id: 'interview',
    label: 'Interview Invite',
    modes: ['email', 'whatsapp', 'meeting'],
    subject: ({ roleTitle }) => `Interview Invitation — ${roleTitle} | GKNIT`,
    body: ({ firstName, roleTitle }) =>
      `Hi ${firstName},\n\nWe would like to invite you for an interview for the ${roleTitle} role at GKNIT.\n\n• Date & Time: [Add date & time IST]\n• Format / Link: [Google Meet / Office location]\n• Duration: ~45 minutes\n\nPlease reply to confirm your availability. Looking forward to speaking with you!\n\nBest regards,\nGKNIT Careers Team`,
  },
  {
    id: 'role_discuss',
    label: 'Role / Portfolio Qs',
    modes: ['email', 'whatsapp', 'call'],
    subject: ({ roleTitle }) => `Quick follow-up regarding ${roleTitle} — GKNIT`,
    body: ({ firstName, roleTitle }) =>
      `Hi ${firstName},\n\nThanks again for your interest in the ${roleTitle} role at GKNIT. Before we move to the next round, could you briefly share:\n\n1. A project or achievement most relevant to this role\n2. Your current notice period / earliest start date\n3. Expected compensation range\n\nLooking forward to your reply.\n\nBest regards,\nGKNIT Careers Team`,
  },
  {
    id: 'offer',
    label: 'Offer Update',
    modes: ['email', 'whatsapp'],
    subject: ({ roleTitle }) => `Offer Update — ${roleTitle} | Welcome to GKNIT`,
    body: ({ firstName, roleTitle }) =>
      `Hi ${firstName},\n\nWe truly enjoyed speaking with you and are delighted to move forward with an offer for the ${roleTitle} role at GKNIT. Our team will share the formal offer details shortly—please let us know if you have any questions about the role or onboarding timeline.\n\nWarm regards,\nGKNIT Careers Team`,
  },
  {
    id: 'reject',
    label: 'Not Selected',
    modes: ['email', 'whatsapp'],
    subject: ({ roleTitle }) => `Update on your ${roleTitle} application — GKNIT`,
    body: ({ firstName, roleTitle }) =>
      `Hi ${firstName},\n\nThank you for taking the time to apply for the ${roleTitle} position at GKNIT. While we are moving forward with other candidates whose background more closely matches our current needs, we will keep your profile in our talent pool for future openings.\n\nWishing you all the best,\nGKNIT Careers Team`,
  },
];

function getHiringStage(status: Pick<RawStatus, 'code' | 'label' | 'colorHex'>) {
  const mapped = HIRING_STAGE_MAP[status.code];
  return mapped ?? { label: status.label, color: status.colorHex || '#0071e3' };
}

function getRoleLabel(companyName: string | null): string {
  return companyName?.replace(/^Career:\s*/i, '').trim() || 'General Application';
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getCareerMeta(app: ApplicationDetail) {
  for (const act of app.activities) {
    const meta = act.metadata;
    if (meta && meta.source === 'careers') {
      const rawResume = typeof meta.resumeUrl === 'string' ? meta.resumeUrl : '';
      const resumeUrl = rawResume
        ? rawResume.startsWith('/uploads/')
          ? rawResume
          : rawResume.startsWith('http')
            ? rawResume
            : `${getPublicApiBase()}${rawResume.startsWith('/') ? '' : '/'}${rawResume}`
        : null;
      return {
        roleTitle: typeof meta.roleTitle === 'string' ? meta.roleTitle : null,
        department: typeof meta.department === 'string' ? meta.department : null,
        portfolioUrl:
          typeof meta.portfolioUrl === 'string' && meta.portfolioUrl ? meta.portfolioUrl : null,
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
 * Includes ATS stage filters, resume review, role-specific email/WhatsApp outreach,
 * internal hiring team discussion notes, call/interview logging, and full activity timeline.
 */
export function ApplicationsTab({
  availableRoles = [],
  onCountChange,
}: {
  availableRoles?: string[];
  onCountChange?: (count: number) => void;
}) {
  const [statuses, setStatuses] = useState<RawStatus[]>([]);
  const [items, setItems] = useState<ApplicationListItem[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<ApplicationDetail | null>(null);
  const [stageDraftId, setStageDraftId] = useState('');
  const [notesDraft, setNotesDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Outreach & discussion composer state
  const [composerMode, setComposerMode] = useState<ComposerMode>('email');
  const [composerSubject, setComposerSubject] = useState('');
  const [composerBody, setComposerBody] = useState('');
  const [loggingActivity, setLoggingActivity] = useState(false);
  const [timelineFilter, setTimelineFilter] = useState<TimelineFilter>('all');
  const [showResumePreview, setShowResumePreview] = useState(true);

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
      if (!search.trim() && !statusFilter) {
        onCountChange?.(data.items.length);
      }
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

  const refreshSelectedDetail = useCallback(async (id: string) => {
    const res = await adminFetch<{ lead: ApplicationDetail }>(`/api/v1/admin/leads/${id}`);
    setSelected(res.lead);
    setStageDraftId(res.lead.status.id);
    setNotesDraft(res.lead.notes || '');
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
            ...item,
            status: res.lead.status,
            _count: { activities: res.lead.activities.length },
          }
          : item
      )
    );
    return res.lead;
  }, []);

  async function openDetail(id: string) {
    try {
      const lead = await refreshSelectedDetail(id);
      const meta = getCareerMeta(lead);
      setComposerSubject(
        `Regarding your ${meta.roleTitle || 'role'} application — GKNIT (${lead.referenceCode})`
      );
      setComposerBody('');
      setShowResumePreview(true);
      setTimelineFilter('all');
      setFeedback(null);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to open application.',
      });
    }
  }

  const isStageDirty = Boolean(selected && stageDraftId && stageDraftId !== selected.status.id);
  const isNotesDirty = Boolean(selected && notesDraft !== (selected.notes || ''));
  const hasUnsavedChanges = isStageDirty || isNotesDirty;

  function discardDrafts() {
    if (!selected) return;
    setStageDraftId(selected.status.id);
    setNotesDraft(selected.notes || '');
  }

  async function saveChanges() {
    if (!selected || !hasUnsavedChanges) return;
    const payload: { statusId?: string; notes?: string } = {};
    if (isStageDirty) payload.statusId = stageDraftId;
    if (isNotesDirty) payload.notes = notesDraft;

    setSaving(true);
    try {
      await adminFetch(`/api/v1/admin/leads/${selected.id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      const updated = await refreshSelectedDetail(selected.id);
      const nextStageLabel = getHiringStage(updated.status).label;
      setFeedback({
        type: 'ok',
        text: isStageDirty && isNotesDirty
          ? `Saved changes — moved ${updated.fullName} to ${nextStageLabel}.`
          : isStageDirty
            ? `Moved ${updated.fullName} to ${nextStageLabel}.`
            : 'Private hiring summary saved.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not save changes.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function deleteApplication(id: string) {
    setSaving(true);
    try {
      await adminFetch(`/api/v1/admin/leads/${id}`, { method: 'DELETE' });
      setItems((prev) => {
        const next = prev.filter((item) => item.id !== id);
        if (!search.trim() && !statusFilter) {
          onCountChange?.(next.length);
        }
        return next;
      });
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

  const templateCtx: TemplateContext | null =
    selected && careerMeta
      ? {
        firstName: selected.fullName.trim().split(/\s+/)[0] || selected.fullName,
        fullName: selected.fullName,
        roleTitle: careerMeta.roleTitle || getRoleLabel(selected.companyName),
        referenceCode: selected.referenceCode,
        department: careerMeta.department,
      }
      : null;

  function switchComposerMode(nextMode: ComposerMode) {
    setComposerMode(nextMode);
    if (!selected || !careerMeta) return;
    if (nextMode === 'email' && !composerSubject.trim()) {
      setComposerSubject(
        `Regarding your ${careerMeta.roleTitle || 'role'} application — GKNIT (${selected.referenceCode})`
      );
    } else if (nextMode !== 'email' && composerSubject.startsWith('Update on your ')) {
      setComposerSubject('');
    }
  }

  function applyTemplate(tpl: MessageTemplate) {
    if (!templateCtx) return;
    if (composerMode === 'email' || composerMode === 'meeting' || composerMode === 'call') {
      setComposerSubject(tpl.subject(templateCtx));
    }
    setComposerBody(tpl.body(templateCtx));
  }

  async function logActivity(options?: { openChannel?: 'email' | 'whatsapp' }) {
    if (!selected || !careerMeta) return;
    const body = composerBody.trim();
    const subject = composerSubject.trim();

    if (!body && !subject) {
      setFeedback({ type: 'err', text: 'Write a message or note before logging.' });
      return;
    }

    const defaultSummaryMap: Record<ComposerMode, string> = {
      email: subject || `Email sent about ${careerMeta.roleTitle || 'role'}`,
      whatsapp: `WhatsApp message regarding ${careerMeta.roleTitle || 'role'}`,
      note: subject || `Team discussion on ${careerMeta.roleTitle || 'role'} fit`,
      call: subject || `Screening call with ${selected.fullName}`,
      meeting: subject || `Interview update for ${careerMeta.roleTitle || 'role'}`,
    };

    const summary = defaultSummaryMap[composerMode].slice(0, 200);
    const details =
      composerMode === 'email' && subject
        ? `Subject: ${subject}\n\n${body || '(Opened in mail client)'}`
        : body || null;

    if (options?.openChannel === 'email') {
      const mailUrl = `mailto:${selected.email}?subject=${encodeURIComponent(
        subject || `Regarding ${careerMeta.roleTitle || 'your application'} — GKNIT`
      )}&body=${encodeURIComponent(body)}`;
      window.open(mailUrl, '_blank', 'noopener,noreferrer');
    } else if (options?.openChannel === 'whatsapp') {
      const phoneDigits = selected.phone.replace(/\D/g, '');
      const waText =
        body ||
        `Hi ${selected.fullName}, thank you for applying for the ${careerMeta.roleTitle || 'open role'
        } at GKNIT.`;
      const waUrl = `https://wa.me/${phoneDigits}?text=${encodeURIComponent(waText)}`;
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    }

    setLoggingActivity(true);
    try {
      const res = await adminFetch<{ activity: ApplicationActivity }>(
        `/api/v1/admin/leads/${selected.id}/activities`,
        {
          method: 'POST',
          body: JSON.stringify({
            activityType: composerMode,
            summary,
            details: details || undefined,
          }),
        }
      );
      setSelected((prev) =>
        prev ? { ...prev, activities: [res.activity, ...prev.activities] } : prev
      );
      setItems((prev) =>
        prev.map((item) =>
          item.id === selected.id
            ? { ...item, _count: { activities: (item._count?.activities ?? 0) + 1 } }
            : item
        )
      );
      setComposerBody('');
      setFeedback({
        type: 'ok',
        text:
          options?.openChannel === 'email'
            ? 'Opened mail app and logged email to candidate timeline.'
            : options?.openChannel === 'whatsapp'
              ? 'Opened WhatsApp and logged message to candidate timeline.'
              : composerMode === 'note'
                ? 'Discussion note added to candidate timeline.'
                : 'Update logged to candidate timeline.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not save update to timeline.',
      });
    } finally {
      setLoggingActivity(false);
    }
  }

  async function copyDraft() {
    const text =
      composerMode === 'email' && composerSubject.trim()
        ? `Subject: ${composerSubject.trim()}\n\n${composerBody.trim()}`
        : composerBody.trim();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setFeedback({ type: 'ok', text: 'Message copied to clipboard.' });
    } catch {
      setFeedback({ type: 'err', text: 'Could not access clipboard.' });
    }
  }

  const quickStageCodes = ['qualified', 'proposal_sent', 'won', 'lost'];
  const quickStages = statuses.filter((s) => quickStageCodes.includes(s.code));

  const whatsappHref = selected
    ? `https://wa.me/${selected.phone.replace(/\D/g, '')}?text=${encodeURIComponent(
      composerBody.trim() ||
      `Hi ${selected.fullName}, thank you for applying for the ${careerMeta?.roleTitle || 'open role'
      } at GKNIT.`
    )}`
    : '';

  const filteredActivities = useMemo(() => {
    if (!selected) return [];
    return selected.activities.filter((act) => {
      const type = act.activityType || 'note';
      if (timelineFilter === 'comms') return type === 'email' || type === 'whatsapp' || type === 'call';
      if (timelineFilter === 'discussion') return type === 'note' || type === 'meeting';
      if (timelineFilter === 'stages') return type === 'status_change' || type === 'assignment';
      return true;
    });
  }, [selected, timelineFilter]);

  const availableTemplates = useMemo(
    () => MESSAGE_TEMPLATES.filter((t) => t.modes.includes(composerMode)),
    [composerMode]
  );

  const activeModeConfig =
    COMPOSER_MODES.find((m) => m.key === composerMode) ?? COMPOSER_MODES[0];

  return (
    <div className="space-y-4 w-full min-w-0">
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
              className={`inline-flex items-center justify-between sm:justify-center gap-2 rounded-xl sm:rounded-full border px-3 py-2 sm:py-1.5 text-[12.5px] font-semibold transition-all ${statusFilter === ''
                ? 'border-[#0071e3] bg-[#0071e3] text-white shadow-[0_2px_10px_rgba(0,113,227,0.3)]'
                : 'border-[#d2d2d7] bg-[#fbfbfd] text-[#1d1d1f] hover:border-[#0071e3]/50 hover:bg-white'
                }`}
            >
              <span>All</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none ${statusFilter === '' ? 'bg-white/25 text-white' : 'bg-[#e8e8ed] text-[#424245]'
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
                    className={`inline-flex items-center justify-between sm:justify-center gap-1.5 rounded-xl sm:rounded-full border px-3 py-2 sm:py-1.5 text-[12.5px] font-semibold transition-all ${active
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
                      className={`shrink-0 rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none ${active ? 'bg-white/25 text-white' : 'bg-[#e8e8ed] text-[#424245]'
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
          className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-[13px] font-medium ${feedback.type === 'ok'
            ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
            : 'border-rose-200 bg-rose-50 text-rose-900'
            }`}
        >
          <span className="inline-flex items-center gap-2">
            {feedback.type === 'ok' && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="space-y-4 w-full min-w-0">
        {/* Applicants List: full grid when none selected, slim switcher strip when viewing one */}
        {loading && visibleItems.length === 0 ? (
          <div className="rounded-3xl border border-[#d2d2d7]/70 bg-white p-8 text-center text-[14px] text-[#6e6e73]">
            Loading applicants...
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#d2d2d7] bg-white p-10 text-center">
            <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f5f5f7] text-[#0071e3]">
              <Briefcase className="h-5 w-5" />
            </span>
            <h3 className="mt-3 text-[15px] font-semibold text-[#1d1d1f]">
              No applicants match this view
            </h3>
            <p className="mt-1 text-[13px] text-[#6e6e73]">
              Job applications submitted on <strong>/careers</strong> appear here automatically.
            </p>
          </div>
        ) : selected ? (
          <div className="w-full overflow-x-auto pb-1">
            <div className="flex items-stretch gap-2 min-w-max">
              {visibleItems.map((item) => {
                const roleLabel = getRoleLabel(item.companyName);
                const stage = getHiringStage(item.status);
                const active = selected.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void openDetail(item.id)}
                    className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2 text-left transition-all ${
                      active
                        ? 'border-[#0071e3] bg-white ring-2 ring-[#0071e3]/15 shadow-[0_2px_10px_rgba(0,113,227,0.08)]'
                        : 'border-[#d2d2d7]/70 bg-white/80 hover:border-[#0071e3]/50 hover:bg-white'
                    }`}
                  >
                    <span
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                      style={{ backgroundColor: stage.color }}
                    >
                      {getInitials(item.fullName)}
                    </span>
                    <div className="min-w-0 max-w-[220px]">
                      <p className="text-[12.5px] font-semibold text-[#1d1d1f] truncate">
                        {item.fullName}
                      </p>
                      <p className="text-[11px] text-[#6e6e73] truncate">
                        {roleLabel} · {stage.label}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {visibleItems.map((item) => {
              const roleLabel = getRoleLabel(item.companyName);
              const stage = getHiringStage(item.status);
              const activityCount = item._count?.activities ?? 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void openDetail(item.id)}
                  className="w-full text-left rounded-2xl border border-[#d2d2d7]/70 bg-white p-4 transition-all flex items-start justify-between gap-3 hover:border-[#0071e3]/50 hover:shadow-[0_4px_16px_rgba(0,0,0,0.04)]"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white"
                      style={{ backgroundColor: stage.color }}
                    >
                      {getInitials(item.fullName)}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[14.5px] font-semibold text-[#1d1d1f] truncate">
                          {item.fullName}
                        </span>
                        <span
                          className="rounded-full px-2 py-0.5 text-[10.5px] font-semibold text-white"
                          style={{ backgroundColor: stage.color }}
                        >
                          {stage.label}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12.5px] font-medium text-[#0066cc] truncate">
                        {roleLabel}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-[#6e6e73] truncate">
                        {item.email} · {item.phone}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <p className="font-mono text-[10.5px] text-[#86868b]">{item.referenceCode}</p>
                    <p className="text-[11px] text-[#6e6e73]">
                      {new Date(item.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                      })}
                    </p>
                    {activityCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#f5f5f7] px-2 py-0.5 text-[10.5px] font-medium text-[#424245]">
                        <History className="h-3 w-3 text-[#0066cc]" />
                        {activityCount}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Selected Applicant Equal-Height 2-Column Workspace */}
        {selected && careerMeta && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch w-full min-w-0">
            {/* LEFT: Candidate Profile, Quick Actions, Inline Resume & Submission Details */}
            <div className="lg:col-span-6 w-full min-w-0 flex flex-col overflow-hidden rounded-3xl border border-[#d2d2d7]/80 bg-white p-4 sm:p-5 shadow-[0_6px_24px_rgba(0,0,0,0.05)] space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-[#e8e8ed] pb-3.5 shrink-0">
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-[14px] font-bold text-white"
                    style={{ backgroundColor: getHiringStage(selected.status).color }}
                  >
                    {getInitials(selected.fullName)}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[10.5px] text-[#86868b]">
                        {selected.referenceCode}
                      </span>
                      <span
                        className="rounded-full px-2 py-0.5 text-[10.5px] font-semibold text-white"
                        style={{ backgroundColor: getHiringStage(selected.status).color }}
                      >
                        {getHiringStage(selected.status).label}
                      </span>
                    </div>
                    <h3 className="mt-0.5 text-[18px] font-semibold tracking-[-0.02em] text-[#1d1d1f] truncate">
                      {selected.fullName}
                    </h3>
                    <p className="text-[12.5px] font-medium text-[#0066cc] truncate">
                      {careerMeta.roleTitle || 'Career Applicant'}
                      {careerMeta.department ? ` · ${careerMeta.department}` : ''}
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-[#6e6e73] break-words">
                      {selected.email} · {selected.phone} · {formatDateTime(selected.createdAt)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close applicant details"
                  onClick={() => setSelected(null)}
                  className="rounded-full p-1.5 text-[#6e6e73] hover:bg-[#f5f5f7] shrink-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 shrink-0">
                {careerMeta.resumeUrl && (
                  <button
                    type="button"
                    onClick={() => setShowResumePreview((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors ${
                      showResumePreview
                        ? 'bg-[#1d1d1f] text-white hover:bg-[#333336]'
                        : 'bg-[#0071e3] text-white hover:bg-[#0077ed]'
                    }`}
                  >
                    {showResumePreview ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        Hide Resume
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        View Resume
                      </>
                    )}
                  </button>
                )}
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#16a34a] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#15803d]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp
                </a>
                <a
                  href={`tel:${selected.phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#d2d2d7] bg-white px-3 py-1.5 text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
                >
                  <Phone className="h-3.5 w-3.5 text-[#0066cc]" />
                  Call
                </a>
                <a
                  href={`mailto:${selected.email}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#d2d2d7] bg-white px-3 py-1.5 text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
                >
                  <Mail className="h-3.5 w-3.5 text-[#0066cc]" />
                  Mail
                </a>
                {careerMeta.portfolioUrl && (
                  <a
                    href={careerMeta.portfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#d2d2d7] bg-white px-3 py-1.5 text-[12px] font-medium text-[#0066cc] hover:bg-[#f5f5f7]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Portfolio
                  </a>
                )}
              </div>

              {careerMeta.resumeUrl && showResumePreview && (
                <div className="flex-1 flex flex-col min-h-[380px] sm:min-h-[460px] overflow-hidden rounded-2xl border border-[#e5e5ea] bg-[#f5f5f7]/70">
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[#e5e5ea] bg-white shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="h-3.5 w-3.5 text-[#1d1d1f] shrink-0" />
                      <p className="text-[12px] font-semibold text-[#1d1d1f] truncate">
                        {careerMeta.resumeName}
                      </p>
                    </div>
                    <a
                      href={careerMeta.resumeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-[#d2d2d7] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] shrink-0"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Open Full
                    </a>
                  </div>
                  {/\.pdf(\?|$)/i.test(careerMeta.resumeUrl) ||
                  /\.pdf$/i.test(careerMeta.resumeName) ? (
                    <iframe
                      src={`${careerMeta.resumeUrl}#toolbar=1&navpanes=0`}
                      title={`Resume preview for ${selected.fullName}`}
                      className="w-full flex-1 min-h-[360px] bg-white border-0"
                    />
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center px-5 py-8 text-center space-y-2 bg-white">
                      <FileText className="mx-auto h-6 w-6 text-[#86868b]" />
                      <p className="text-[12.5px] font-medium text-[#1d1d1f]">
                        Inline preview supports PDF files.
                      </p>
                      <p className="text-[11.5px] text-[#6e6e73]">
                        Click <strong>Open Full</strong> to view {careerMeta.resumeName}.
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div className="min-w-0 mt-auto shrink-0">
                <p className="text-[12px] font-semibold text-[#424245] mb-1.5">
                  Application Details
                </p>
                <pre className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] font-sans rounded-2xl border border-[#e8e8ed] bg-[#f5f5f7] p-3.5 text-[12.5px] leading-relaxed text-[#1d1d1f]">
                  {selected.message}
                </pre>
              </div>
            </div>

            {/* RIGHT: Stage Controls, Apple-Style Outreach, Timeline & Private Summary */}
            <div className="lg:col-span-6 w-full min-w-0 flex flex-col overflow-hidden rounded-3xl border border-[#d2d2d7]/80 bg-white p-4 sm:p-5 shadow-[0_6px_24px_rgba(0,0,0,0.05)] space-y-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <p className="text-[12px] font-semibold text-[#424245]">Move Hiring Stage</p>
                    {isStageDirty && (
                      <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10.5px] font-semibold text-amber-800">
                        Unsaved
                      </span>
                    )}
                  </div>
                  {hasUnsavedChanges && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={discardDrafts}
                        className="rounded-full px-2.5 py-1 text-[11.5px] font-medium text-[#6e6e73] hover:bg-[#f5f5f7] hover:text-[#1d1d1f] disabled:opacity-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void saveChanges()}
                        className="inline-flex items-center gap-1 rounded-full bg-[#0071e3] px-3 py-1 text-[11.5px] font-semibold text-white hover:bg-[#0077ed] disabled:opacity-50"
                      >
                        <Save className="h-3 w-3" />
                        {saving ? 'Saving...' : 'Save Changes'}
                      </button>
                    </div>
                  )}
                </div>
                {quickStages.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {quickStages.map((s) => {
                      const stage = getHiringStage(s);
                      const isSelectedDraft = (stageDraftId || selected.status.id) === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          disabled={saving}
                          onClick={() => setStageDraftId(s.id)}
                          className={`rounded-xl px-2.5 py-1.5 text-[12px] font-semibold border transition-colors ${
                            isSelectedDraft
                              ? 'text-white border-transparent'
                              : 'bg-white border-[#d2d2d7] text-[#1d1d1f] hover:bg-[#f5f5f7]'
                          }`}
                          style={isSelectedDraft ? { backgroundColor: stage.color } : undefined}
                        >
                          {stage.label}
                        </button>
                      );
                    })}
                  </div>
                )}
                <select
                  value={stageDraftId || selected.status.id}
                  disabled={saving}
                  onChange={(e) => setStageDraftId(e.target.value)}
                  aria-label="Full hiring stage list"
                  className="w-full rounded-xl border border-[#d2d2d7] bg-[#f5f5f7] px-3 py-1.5 text-[12.5px] font-medium text-[#1d1d1f] focus:border-[#0071e3] focus:bg-white focus:outline-none"
                >
                  {statuses.map((s) => (
                    <option key={s.id} value={s.id}>
                      {getHiringStage(s).label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-2xl border border-[#e5e5ea] bg-[#fbfbfd] p-3.5 sm:p-4 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-1">
                  <h4 className="text-[15px] font-semibold tracking-[-0.015em] text-[#1d1d1f]">
                    Outreach &amp; Discussion
                  </h4>
                  <span className="text-[11.5px] text-[#6e6e73] truncate max-w-full">
                    {careerMeta.roleTitle || 'Role'}
                  </span>
                </div>

                {/* Colored Active Segmented Control (mobile-scrollable inside track) */}
                <div className="w-full overflow-x-auto pb-0.5">
                  <div
                    role="tablist"
                    aria-label="Communication channel"
                    className="inline-flex min-w-max items-center gap-0.5 rounded-full bg-[#e8e8ed]/80 p-1"
                  >
                    {COMPOSER_MODES.map(({ key, label, Icon, activeClass }) => {
                      const active = composerMode === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => switchComposerMode(key)}
                          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[11.5px] sm:text-[12px] font-semibold transition-all ${
                            active
                              ? activeClass
                              : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {availableTemplates.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {availableTemplates.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => applyTemplate(tpl)}
                        className="rounded-full border border-[#d2d2d7]/80 bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#1d1d1f] hover:border-[#0071e3] hover:text-[#0071e3] transition-colors"
                      >
                        {tpl.label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="overflow-hidden rounded-xl border border-[#d2d2d7]/80 bg-white focus-within:border-[#0071e3] focus-within:ring-2 focus-within:ring-[#0071e3]/15 transition-all">
                  {composerMode !== 'whatsapp' && (
                    <input
                      type="text"
                      value={composerSubject}
                      onChange={(e) => setComposerSubject(e.target.value)}
                      placeholder={
                        composerMode === 'email'
                          ? 'Subject'
                          : composerMode === 'note'
                            ? 'Topic (e.g., Portfolio fit, Notice period)'
                            : composerMode === 'call'
                              ? 'Call summary'
                              : 'Interview round'
                      }
                      className="w-full border-b border-[#e8e8ed] bg-transparent px-3.5 py-2 text-[12.5px] font-medium text-[#1d1d1f] placeholder:text-[#86868b] placeholder:font-normal focus:outline-none"
                    />
                  )}
                  <textarea
                    rows={composerMode === 'email' ? 4 : 3}
                    value={composerBody}
                    onChange={(e) => setComposerBody(e.target.value)}
                    placeholder={activeModeConfig.placeholder}
                    className="w-full resize-y bg-transparent px-3.5 py-2 text-[12.5px] leading-[1.55] text-[#1d1d1f] placeholder:text-[#86868b] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => void copyDraft()}
                    disabled={!composerBody.trim() && !composerSubject.trim()}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[12px] font-medium text-[#6e6e73] hover:bg-[#e8e8ed]/70 hover:text-[#1d1d1f] transition-colors disabled:opacity-40"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </button>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {composerMode === 'email' && (
                      <button
                        type="button"
                        disabled={loggingActivity}
                        onClick={() => void logActivity({ openChannel: 'email' })}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#0077ed] transition-colors disabled:opacity-50"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        {loggingActivity ? 'Saving...' : 'Open Mail & Log'}
                      </button>
                    )}
                    {composerMode === 'whatsapp' && (
                      <button
                        type="button"
                        disabled={loggingActivity}
                        onClick={() => void logActivity({ openChannel: 'whatsapp' })}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#16a34a] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#15803d] transition-colors disabled:opacity-50"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        {loggingActivity ? 'Saving...' : 'Open WhatsApp & Log'}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={loggingActivity}
                      onClick={() => void logActivity()}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors disabled:opacity-50 ${
                        composerMode === 'email' || composerMode === 'whatsapp'
                          ? 'border border-[#d2d2d7] bg-white text-[#1d1d1f] hover:bg-[#f5f5f7]'
                          : 'bg-[#0071e3] text-white hover:bg-[#0077ed]'
                      }`}
                    >
                      <Send className="h-3.5 w-3.5" />
                      {loggingActivity
                        ? 'Saving...'
                        : composerMode === 'note'
                          ? 'Post Note'
                          : 'Save to Timeline'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#424245]">
                    <History className="h-3.5 w-3.5 text-[#0066cc]" />
                    Timeline ({selected.activities.length})
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        ['all', 'All'],
                        ['comms', 'Messages'],
                        ['discussion', 'Discussion'],
                        ['stages', 'Stages'],
                      ] as Array<[TimelineFilter, string]>
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setTimelineFilter(key)}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                          timelineFilter === key
                            ? 'bg-[#0071e3] text-white'
                            : 'bg-[#f5f5f7] text-[#6e6e73] hover:text-[#1d1d1f]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredActivities.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#d2d2d7] bg-[#fbfbfd] px-3.5 py-4 text-center text-[12px] text-[#6e6e73]">
                    No activity logged for this filter yet.
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-[210px] overflow-y-auto pr-1">
                    {filteredActivities.map((act) => {
                      const meta = ACTIVITY_META[act.activityType || 'note'] ?? ACTIVITY_META.note;
                      const Icon = meta.Icon;
                      return (
                        <div
                          key={act.id}
                          className="rounded-xl border border-[#e8e8ed] bg-white px-3 py-2.5 space-y-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold shrink-0 ${meta.bg} ${meta.text}`}
                              >
                                <Icon className="h-2.5 w-2.5" />
                                {meta.label}
                              </span>
                              <span className="text-[12px] font-semibold text-[#1d1d1f] truncate">
                                {act.summary}
                              </span>
                            </div>
                            <span className="text-[10.5px] text-[#86868b] shrink-0">
                              {formatDateTime(act.createdAt)}
                            </span>
                          </div>
                          {act.details && (
                            <p className="whitespace-pre-wrap break-words text-[12px] leading-relaxed text-[#424245]">
                              {act.details}
                            </p>
                          )}
                          {act.actorUser && (
                            <p className="text-[10.5px] text-[#86868b]">
                              by {act.actorUser.fullName}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="mt-auto">
                <label className="block text-[12px] font-semibold text-[#424245] mb-1">
                  Private Hiring Summary
                </label>
                <textarea
                  rows={2}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Overall recommendation, expected salary, notice period..."
                  className="w-full rounded-xl border border-[#d2d2d7] bg-white px-3.5 py-2 text-[12.5px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#e8e8ed]">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void deleteApplication(selected.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-[12px] font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>

                <div className="flex items-center gap-2">
                  {hasUnsavedChanges && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={discardDrafts}
                      className="rounded-full border border-[#d2d2d7] bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#6e6e73] hover:bg-[#f5f5f7] disabled:opacity-50"
                    >
                      Discard
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={saving || !hasUnsavedChanges}
                    onClick={() => void saveChanges()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-4 py-1.5 text-[12px] font-medium text-white hover:bg-[#0077ed] disabled:opacity-45"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
