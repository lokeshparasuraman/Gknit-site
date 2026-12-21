'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Download, FileText, MessageSquarePlus, Search, Trash2, UserPlus } from 'lucide-react';
import { adminFetch, getPublicApiBase } from '@/lib/api';

interface LeadMeta {
  statuses: Array<{ id: string; code: string; label: string; colorHex: string }>;
  assignees: Array<{ id: string; fullName: string; email: string }>;
}

interface LeadListItem {
  id: string;
  referenceCode: string;
  fullName: string;
  companyName: string | null;
  phone: string;
  email: string;
  priority: string;
  createdAt: string;
  status: { id: string; label: string; colorHex: string };
  budgetRange: { label: string } | null;
  assignedTo: { id: string; fullName: string } | null;
  services: Array<{ service: { id: string; name: string } }>;
}

interface LeadActivityItem {
  id: string;
  activityType: string;
  summary: string;
  details: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
  actorUser: { fullName: string } | null;
}

interface LeadDetail extends LeadListItem {
  message: string;
  notes: string | null;
  source: string;
  activities: LeadActivityItem[];
}

function extractResumeAttachment(lead: LeadDetail): {
  url: string;
  name: string;
  sizeBytes?: number;
} | null {
  for (const act of lead.activities) {
    const meta = act.metadata;
    if (meta && typeof meta.resumeUrl === 'string' && meta.resumeUrl.length > 0) {
      const rawUrl = meta.resumeUrl;
      const resolvedUrl = rawUrl.startsWith('http')
        ? rawUrl
        : `${getPublicApiBase()}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;
      return {
        url: resolvedUrl,
        name:
          typeof meta.resumeOriginalName === 'string' && meta.resumeOriginalName
            ? meta.resumeOriginalName
            : 'Applicant-Resume.pdf',
        sizeBytes: typeof meta.resumeSizeBytes === 'number' ? meta.resumeSizeBytes : undefined,
      };
    }
  }
  return null;
}

function formatResumeSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function LeadsTab() {
  const [meta, setMeta] = useState<LeadMeta>({ statuses: [], assignees: [] });
  const [leads, setLeads] = useState<LeadListItem[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedLead, setSelectedLead] = useState<LeadDetail | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [activityType, setActivityType] = useState<'note' | 'call' | 'email' | 'whatsapp' | 'meeting'>('call');
  const [activitySummary, setActivitySummary] = useState('');
  const [activityDetails, setActivityDetails] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadLeads = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      qs.set('excludeSource', 'careers');
      if (search.trim()) qs.set('search', search.trim());
      if (statusFilter) qs.set('statusId', statusFilter);
      const data = await adminFetch<{ items: LeadListItem[] }>(`/api/v1/admin/leads?${qs.toString()}`);
      setLeads(data.items);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to load leads right now.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    adminFetch<LeadMeta>('/api/v1/admin/leads/meta').then(setMeta).catch(() => undefined);
  }, []);

  useEffect(() => {
    void loadLeads();
  }, [loadLeads]);

  async function openLeadDetail(id: string) {
    try {
      const res = await adminFetch<{ lead: LeadDetail }>(`/api/v1/admin/leads/${id}`);
      setSelectedLead(res.lead);
      setNotesDraft(res.lead.notes || '');
      setFeedback('');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to load lead details.');
    }
  }

  async function handleUpdateLead(patch: Record<string, unknown>) {
    if (!selectedLead) return;
    try {
      await adminFetch(`/api/v1/admin/leads/${selectedLead.id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setFeedback('Lead updated.');
      await Promise.all([openLeadDetail(selectedLead.id), loadLeads()]);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to update lead.');
    }
  }

  async function handleAssign(assignedToId: string) {
    if (!selectedLead) return;
    try {
      await adminFetch(`/api/v1/admin/leads/${selectedLead.id}/assign`, {
        method: 'POST',
        body: JSON.stringify({ assignedToId: assignedToId || null }),
      });
      setFeedback('Assignment updated.');
      await Promise.all([openLeadDetail(selectedLead.id), loadLeads()]);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to update assignment.');
    }
  }

  async function handleAddActivity(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedLead || !activitySummary.trim()) return;
    try {
      await adminFetch(`/api/v1/admin/leads/${selectedLead.id}/activities`, {
        method: 'POST',
        body: JSON.stringify({
          activityType,
          summary: activitySummary.trim(),
          details: activityDetails.trim() || undefined,
        }),
      });
      setActivitySummary('');
      setActivityDetails('');
      setFeedback('Activity logged.');
      await openLeadDetail(selectedLead.id);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to log activity.');
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Delete this lead permanently?')) return;
    try {
      await adminFetch(`/api/v1/admin/leads/${id}`, { method: 'DELETE' });
      if (selectedLead?.id === id) setSelectedLead(null);
      await loadLeads();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to delete lead.');
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Filterable Lead Table */}
      <div className="lg:col-span-7 rounded-2xl border border-black/7 bg-white p-5">
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[#86868b] absolute left-3.5 top-2.5" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ref code, email, phone..."
              className="w-full rounded-xl border border-black/15 bg-[#f8fafc] pl-9 pr-3 py-2 text-[13px] focus:border-[#2f78c4] focus:bg-white focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 text-[13px] focus:border-[#2f78c4] focus:outline-none"
          >
            <option value="">All Statuses</option>
            {meta.statuses.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="text-[13px] text-[#6e6e73]">Loading leads...</p>
        ) : leads.length === 0 ? (
          <p className="text-[13px] text-[#6e6e73] py-6 text-center">No matching inquiries found.</p>
        ) : (
          <div className="space-y-2.5">
            {leads.map((lead) => {
              const active = selectedLead?.id === lead.id;
              return (
                <button
                  key={lead.id}
                  type="button"
                  onClick={() => void openLeadDetail(lead.id)}
                  className={`w-full text-left rounded-2xl border p-4 transition-all ${
                    active
                      ? 'border-[#2f78c4] bg-[#2f78c4]/4'
                      : 'border-black/7 bg-[#f8fafc] hover:border-black/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[14px] font-semibold text-[#1d1d1f]">
                        {lead.fullName}{' '}
                        <span className="font-mono text-[11px] font-normal text-[#86868b]">
                          {lead.referenceCode}
                        </span>
                      </p>
                      <p className="text-[12px] text-[#6e6e73]">
                        {lead.companyName ? `${lead.companyName} · ` : ''}
                        {lead.phone} · {lead.email}
                      </p>
                    </div>
                    <span
                      style={{ color: lead.status.colorHex }}
                      className="rounded-full bg-white border border-black/6 px-2.5 py-0.5 text-[11px] font-semibold shrink-0"
                    >
                      {lead.status.label}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6e6e73]">
                    <span>{lead.services.map((s) => s.service.name).join(', ')}</span>
                    <span>
                      {lead.assignedTo ? `Assigned: ${lead.assignedTo.fullName}` : 'Unassigned'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right: Lead Inspector & Activity History */}
      <div className="lg:col-span-5 rounded-2xl border border-black/7 bg-white p-5">
        {!selectedLead ? (
          <div className="py-16 text-center text-[13px] text-[#6e6e73]">
            Select a lead from the list to manage status, assignment, notes, and inquiry history.
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-black/7 pb-4">
              <div>
                <p className="font-mono text-[11px] text-[#0066cc]">{selectedLead.referenceCode}</p>
                <h3 className="text-[18px] font-semibold text-[#1d1d1f]">{selectedLead.fullName}</h3>
                <p className="text-[12px] text-[#6e6e73]">
                  {selectedLead.companyName || 'Individual Inquiry'} · {selectedLead.phone}
                </p>
                <p className="text-[12px] text-[#6e6e73]">{selectedLead.email}</p>
              </div>
              <button
                type="button"
                onClick={() => void handleDelete(selectedLead.id)}
                aria-label="Delete lead"
                className="p-2 rounded-lg text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            {feedback && (
              <p className="rounded-xl bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">
                {feedback}
              </p>
            )}

            <div className="rounded-xl bg-[#f4f6f9] p-3.5 text-[13px] text-[#1d1d1f]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6e6e73] mb-1">
                {selectedLead.source === 'careers' ? 'Application Details' : 'Customer Message'}
              </p>
              <p className="leading-relaxed whitespace-pre-line">{selectedLead.message}</p>
              {selectedLead.budgetRange && (
                <p className="mt-2 text-[12px] text-[#6e6e73]">
                  Budget: <strong className="text-[#1d1d1f]">{selectedLead.budgetRange.label}</strong>
                </p>
              )}
            </div>

            {(() => {
              const resume = extractResumeAttachment(selectedLead);
              if (!resume) return null;
              return (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#2f78c4]/25 bg-[#2f78c4]/5 p-3.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white border border-black/8 text-[#0066cc]">
                      <FileText className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0066cc]">
                        Attached Resume
                      </p>
                      <p className="truncate text-[13px] font-medium text-[#1d1d1f]">
                        {resume.name}
                        {resume.sizeBytes ? (
                          <span className="ml-1.5 text-[11px] font-normal text-[#6e6e73]">
                            ({formatResumeSize(resume.sizeBytes)})
                          </span>
                        ) : null}
                      </p>
                    </div>
                  </div>
                  <a
                    href={resume.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#0071e3] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#0077ed]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    View / Download
                  </a>
                </div>
              );
            })()}

            {/* Status, Priority, Assignee Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#6e6e73] mb-1">
                  Status
                </label>
                <select
                  value={selectedLead.status.id}
                  onChange={(e) => void handleUpdateLead({ statusId: e.target.value })}
                  className="w-full rounded-xl border border-black/15 px-3 py-2 text-[13px]"
                >
                  {meta.statuses.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#6e6e73] mb-1">
                  Priority
                </label>
                <select
                  value={selectedLead.priority}
                  onChange={(e) => void handleUpdateLead({ priority: e.target.value })}
                  className="w-full rounded-xl border border-black/15 px-3 py-2 text-[13px]"
                >
                  {['low', 'medium', 'high', 'urgent'].map((p) => (
                    <option key={p} value={p}>
                      {p.charAt(0).toUpperCase() + p.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase text-[#6e6e73] mb-1">
                <UserPlus className="h-3.5 w-3.5" />
                Assign Team Member
              </label>
              <select
                value={selectedLead.assignedTo?.id || ''}
                onChange={(e) => void handleAssign(e.target.value)}
                className="w-full rounded-xl border border-black/15 px-3 py-2 text-[13px]"
              >
                <option value="">Unassigned</option>
                {meta.assignees.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName} ({u.email})
                  </option>
                ))}
              </select>
            </div>

            {/* Internal Notes */}
            <div>
              <label className="block text-[11px] font-semibold uppercase text-[#6e6e73] mb-1">
                Internal Notes
              </label>
              <textarea
                rows={2}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                className="w-full rounded-xl border border-black/15 p-2.5 text-[13px]"
              />
              <button
                type="button"
                onClick={() => void handleUpdateLead({ notes: notesDraft })}
                className="mt-1.5 rounded-full bg-[#000048] px-4 py-1.5 text-[12px] font-medium text-white hover:bg-black"
              >
                Save Notes
              </button>
            </div>

            {/* Log New Activity */}
            <form onSubmit={handleAddActivity} className="border-t border-black/7 pt-4 space-y-2.5">
              <p className="flex items-center gap-1.5 text-[12px] font-semibold text-[#1d1d1f]">
                <MessageSquarePlus className="h-4 w-4 text-[#0066cc]" />
                Log Inquiry Activity
              </p>
              <div className="flex gap-2">
                <select
                  value={activityType}
                  onChange={(e) => setActivityType(e.target.value as typeof activityType)}
                  className="rounded-xl border border-black/15 px-2.5 py-1.5 text-[12px]"
                >
                  <option value="call">Call</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="email">Email</option>
                  <option value="meeting">Meeting</option>
                  <option value="note">Note</option>
                </select>
                <input
                  type="text"
                  required
                  value={activitySummary}
                  onChange={(e) => setActivitySummary(e.target.value)}
                  placeholder="Summary (e.g., Shared proposal)"
                  className="flex-1 rounded-xl border border-black/15 px-3 py-1.5 text-[12px]"
                />
              </div>
              <input
                type="text"
                value={activityDetails}
                onChange={(e) => setActivityDetails(e.target.value)}
                placeholder="Optional details..."
                className="w-full rounded-xl border border-black/15 px-3 py-1.5 text-[12px]"
              />
              <button
                type="submit"
                className="rounded-full bg-[#2f78c4] px-4 py-1.5 text-[12px] font-medium text-white hover:bg-[#1e5fa8]"
              >
                Add Activity
              </button>
            </form>

            {/* Timeline */}
            <div className="border-t border-black/7 pt-4">
              <p className="text-[12px] font-semibold text-[#1d1d1f] mb-3">Activity History</p>
              <div className="space-y-2.5 max-h-[240px] overflow-y-auto">
                {selectedLead.activities.map((act) => (
                  <div key={act.id} className="rounded-xl bg-[#f8fafc] border border-black/5 p-3">
                    <div className="flex items-center justify-between text-[11px] text-[#86868b]">
                      <span className="uppercase font-semibold text-[#0066cc]">{act.activityType}</span>
                      <span>{new Date(act.createdAt).toLocaleString('en-IN')}</span>
                    </div>
                    <p className="mt-1 text-[13px] font-medium text-[#1d1d1f]">{act.summary}</p>
                    {act.details && <p className="mt-0.5 text-[12px] text-[#6e6e73]">{act.details}</p>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
