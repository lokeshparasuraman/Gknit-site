'use client';

import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { adminFetch } from '@/lib/api';
import {
  CAREER_OPENINGS,
  ENTERPRISE_INDUSTRIES,
  type CareerRole,
  type EnterpriseIndustry,
} from '@/lib/enterprise-data';
import { AdminImagePicker } from './AdminImagePicker';
import { AdminEditModal } from './AdminEditModal';
import { ApplicationsTab } from './ApplicationsTab';

interface SiteModulesResponse {
  careersRoles: CareerRole[] | null;
  industries: EnterpriseIndustry[] | null;
}

const DEFAULT_DEPARTMENTS = [
  'Engineering',
  'Automation & AI',
  'Cloud Telephony',
  'Design & Media',
  'Growth & CRM',
  'Operations',
];

const DEFAULT_WORK_MODES = [
  'On-site (Dharmapuri)',
  'Hybrid (Tamil Nadu)',
  'Remote (India)',
];

const DEFAULT_EXPERIENCE = [
  'Early Career (0–2 yrs)',
  'Mid-Level (2–5 yrs)',
  'Senior (5+ yrs)',
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
}

export function CareersIndustriesTab({
  mode = 'both',
}: {
  mode?: 'careers' | 'industries' | 'both';
}) {
  const [subTab, setSubTab] = useState<'careers' | 'applicants' | 'industries'>(
    mode === 'industries' ? 'industries' : 'careers'
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [roles, setRoles] = useState<CareerRole[]>(CAREER_OPENINGS);
  const [industries, setIndustries] = useState<EnterpriseIndustry[]>(ENTERPRISE_INDUSTRIES);
  const [applicantsCount, setApplicantsCount] = useState<number>(0);

  // Active role editor
  const [editingRoleIndex, setEditingRoleIndex] = useState<number | null>(null);
  const [roleDraft, setRoleDraft] = useState<CareerRole | null>(null);
  const [roleRespText, setRoleRespText] = useState('');
  const [roleReqText, setRoleReqText] = useState('');
  const [roleSkillsText, setRoleSkillsText] = useState('');

  // Active industry editor
  const [editingIndustryIndex, setEditingIndustryIndex] = useState<number | null>(null);
  const [industryDraft, setIndustryDraft] = useState<EnterpriseIndustry | null>(null);
  const [industryChallengesText, setIndustryChallengesText] = useState('');

  const loadData = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [data, applicantsRes] = await Promise.all([
        adminFetch<SiteModulesResponse>('/api/v1/admin/site-modules'),
        adminFetch<{ pagination?: { total?: number }; items?: unknown[] }>(
          '/api/v1/admin/leads?source=careers&limit=1'
        ).catch(() => null),
      ]);
      setRoles(data.careersRoles ?? CAREER_OPENINGS);
      setIndustries(data.industries ?? ENTERPRISE_INDUSTRIES);
      if (applicantsRes) {
        const total =
          typeof applicantsRes.pagination?.total === 'number'
            ? applicantsRes.pagination.total
            : Array.isArray(applicantsRes.items)
              ? applicantsRes.items.length
              : 0;
        setApplicantsCount(total);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to load site modules.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const persistRoles = async (nextRoles: CareerRole[], toast: string) => {
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await adminFetch<{ items: CareerRole[] }>('/api/v1/admin/site-modules/careers', {
        method: 'PUT',
        body: JSON.stringify({ items: nextRoles }),
      });
      setRoles(res.items);
      setStatusMessage(toast);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not save career roles.');
    } finally {
      setSaving(false);
    }
  };

  const persistIndustries = async (nextIndustries: EnterpriseIndustry[], toast: string) => {
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await adminFetch<{ items: EnterpriseIndustry[] }>(
        '/api/v1/admin/site-modules/industries',
        {
          method: 'PUT',
          body: JSON.stringify({ items: nextIndustries }),
        }
      );
      setIndustries(res.items);
      setStatusMessage(toast);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not save industries.');
    } finally {
      setSaving(false);
    }
  };

  // --- Career Role Handlers ---
  const openNewRole = () => {
    const fresh: CareerRole = {
      id: `role-${Date.now()}`,
      slug: '',
      title: '',
      department: 'Engineering',
      location: 'Dharmapuri, Tamil Nadu / Hybrid',
      workMode: 'Hybrid (Tamil Nadu)',
      experience: 'Mid-Level (2–5 yrs)',
      employmentType: 'Full-time',
      summary: '',
      responsibilities: [],
      requirements: [],
      skills: [],
    };
    setEditingRoleIndex(-1);
    setRoleDraft(fresh);
    setRoleRespText('');
    setRoleReqText('');
    setRoleSkillsText('');
  };

  const openEditRole = (index: number) => {
    const target = roles[index];
    if (!target) return;
    setEditingRoleIndex(index);
    setRoleDraft({ ...target });
    setRoleRespText(target.responsibilities.join('\n'));
    setRoleReqText(target.requirements.join('\n'));
    setRoleSkillsText(target.skills.join(', '));
  };

  const saveRoleDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleDraft) return;
    if (!roleDraft.title.trim() || !roleDraft.summary.trim()) {
      setErrorMessage('Role title and summary are required.');
      return;
    }

    const cleaned: CareerRole = {
      ...roleDraft,
      title: roleDraft.title.trim(),
      slug: roleDraft.slug.trim() || slugify(roleDraft.title),
      department: roleDraft.department.trim() || 'Engineering',
      location: roleDraft.location.trim() || 'Dharmapuri, Tamil Nadu',
      workMode: roleDraft.workMode.trim() || 'Hybrid (Tamil Nadu)',
      experience: roleDraft.experience.trim() || 'Mid-Level (2–5 yrs)',
      employmentType: roleDraft.employmentType.trim() || 'Full-time',
      summary: roleDraft.summary.trim(),
      responsibilities: roleRespText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      requirements: roleReqText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      skills: roleSkillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };

    const next =
      editingRoleIndex === -1 || editingRoleIndex === null
        ? [...roles, cleaned]
        : roles.map((r, i) => (i === editingRoleIndex ? cleaned : r));

    await persistRoles(
      next,
      editingRoleIndex === -1
        ? `Added "${cleaned.title}" to live Careers portal.`
        : `Updated "${cleaned.title}" live.`
    );
    setRoleDraft(null);
    setEditingRoleIndex(null);
  };

  const deleteRole = async (index: number) => {
    const target = roles[index];
    if (!target) return;
    const next = roles.filter((_, i) => i !== index);
    await persistRoles(next, `Removed "${target.title}" from Careers portal.`);
  };

  // --- Industry Handlers ---
  const openNewIndustry = () => {
    const fresh: EnterpriseIndustry = {
      slug: '',
      name: '',
      shortName: '',
      eyebrow: 'Enterprise Transformation',
      headline: '',
      summary: '',
      overview: '',
      imageUrl: '/images/v2027-innovation-hub.jpg',
      accentColor: '#2f78c4',
      challenges: [],
      solutions: [
        {
          title: 'WhatsApp Business API & Automation',
          description: 'Automated customer engagement and workflow routing synced with CRM.',
          serviceHref: '/solutions/whatsapp-automation',
        },
        {
          title: 'LeadMithra CRM & Growth Systems',
          description: 'Unified lead capture, assignment, and real-time conversion analytics.',
          serviceHref: '/solutions/crm-lead-management',
        },
      ],
      outcomes: [
        { label: 'Faster Response Time', detail: 'Automated multi-channel routing eliminates inquiry delays.' },
        { label: 'Unified Visibility', detail: 'Real-time dashboards across web, WhatsApp, and voice.' },
      ],
      recommendedServiceSlug: 'digital-growth',
    };
    setEditingIndustryIndex(-1);
    setIndustryDraft(fresh);
    setIndustryChallengesText('');
  };

  const openEditIndustry = (index: number) => {
    const target = industries[index];
    if (!target) return;
    setEditingIndustryIndex(index);
    setIndustryDraft({ ...target });
    setIndustryChallengesText(target.challenges.join('\n'));
  };

  const saveIndustryDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!industryDraft) return;
    if (!industryDraft.name.trim() || !industryDraft.headline.trim() || !industryDraft.summary.trim()) {
      setErrorMessage('Industry name, headline, and summary are required.');
      return;
    }

    const cleaned: EnterpriseIndustry = {
      ...industryDraft,
      name: industryDraft.name.trim(),
      shortName: industryDraft.shortName.trim() || industryDraft.name.trim(),
      slug: industryDraft.slug.trim() || slugify(industryDraft.name),
      eyebrow: industryDraft.eyebrow.trim() || 'Industry Solutions',
      headline: industryDraft.headline.trim(),
      summary: industryDraft.summary.trim(),
      overview: industryDraft.overview.trim() || industryDraft.summary.trim(),
      imageUrl: industryDraft.imageUrl.trim() || '/images/v2027-innovation-hub.jpg',
      accentColor: industryDraft.accentColor.trim() || '#2f78c4',
      challenges: industryChallengesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    };

    const next =
      editingIndustryIndex === -1 || editingIndustryIndex === null
        ? [...industries, cleaned]
        : industries.map((item, i) => (i === editingIndustryIndex ? cleaned : item));

    await persistIndustries(
      next,
      editingIndustryIndex === -1
        ? `Added "${cleaned.name}" to live Industries.`
        : `Updated "${cleaned.name}" live.`
    );
    setIndustryDraft(null);
    setEditingIndustryIndex(null);
  };

  const deleteIndustry = async (index: number) => {
    const target = industries[index];
    if (!target) return;
    const next = industries.filter((_, i) => i !== index);
    await persistIndustries(next, `Removed "${target.name}" from live website.`);
  };

  return (
    <div className="space-y-6">
      {/* Apple High-Contrast Segmented Control & Balanced Mobile Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[22px] border border-[#d2d2d7]/70 bg-white p-3 sm:p-3.5 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
        {mode === 'industries' ? (
          <div className="inline-flex items-center gap-2 px-1">
            <Building2 className="h-4 w-4 text-[#0071e3] shrink-0" />
            <span className="text-[14px] font-semibold text-[#1d1d1f]">
              Industries ({industries.length})
            </span>
          </div>
        ) : (
          <div
            role="tablist"
            aria-label={mode === 'careers' ? 'Roles and Applicants' : 'Careers, Applicants, and Industries'}
            className={`relative grid ${
              mode === 'careers' ? 'grid-cols-2' : 'grid-cols-3'
            } sm:inline-flex items-center rounded-full bg-[#e8e8ed] p-1 w-full sm:w-auto border border-black/[0.04]`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'careers'}
              onClick={() => setSubTab('careers')}
              className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full px-3 sm:px-4 py-2 sm:py-1.5 text-[12px] sm:text-[13px] font-semibold whitespace-nowrap transition-colors ${
                subTab === 'careers'
                  ? 'bg-[#0071e3] text-white shadow-[0_2px_8px_rgba(0,113,227,0.32)]'
                  : 'text-[#424245] hover:text-[#1d1d1f]'
              }`}
            >
              <Briefcase className="h-3.5 w-3.5 shrink-0 hidden sm:inline" />
              <span>Roles ({roles.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'applicants'}
              onClick={() => setSubTab('applicants')}
              className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full px-3 sm:px-4 py-2 sm:py-1.5 text-[12px] sm:text-[13px] font-semibold whitespace-nowrap transition-colors ${
                subTab === 'applicants'
                  ? 'bg-[#0071e3] text-white shadow-[0_2px_8px_rgba(0,113,227,0.32)]'
                  : 'text-[#424245] hover:text-[#1d1d1f]'
              }`}
            >
              <UserCheck className="h-3.5 w-3.5 shrink-0 hidden sm:inline" />
              <span>Applicants ({applicantsCount})</span>
            </button>
            {mode === 'both' && (
              <button
                type="button"
                role="tab"
                aria-selected={subTab === 'industries'}
                onClick={() => setSubTab('industries')}
                className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full px-2.5 sm:px-4 py-2 sm:py-1.5 text-[12px] sm:text-[13px] font-semibold whitespace-nowrap transition-colors ${
                  subTab === 'industries'
                    ? 'bg-[#0071e3] text-white shadow-[0_2px_8px_rgba(0,113,227,0.32)]'
                    : 'text-[#424245] hover:text-[#1d1d1f]'
                }`}
              >
                <Building2 className="h-3.5 w-3.5 shrink-0 hidden sm:inline" />
                <span>Industries ({industries.length})</span>
              </button>
            )}
          </div>
        )}

        {subTab !== 'applicants' && (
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
              onClick={subTab === 'careers' ? openNewRole : openNewIndustry}
              disabled={saving}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-0 rounded-full bg-[#0071e3] px-4 py-2 text-[13px] sm:text-[12.5px] font-medium text-white hover:bg-[#0077ed] disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span>{subTab === 'careers' ? 'Add Role' : 'Add Industry'}</span>
            </button>
          </div>
        )}
      </div>

      {subTab === 'applicants' && (
        <ApplicationsTab
          availableRoles={roles.map((r) => r.title)}
          onCountChange={setApplicantsCount}
        />
      )}

      {subTab !== 'applicants' && statusMessage && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-900">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            {statusMessage}
          </span>
          <button type="button" onClick={() => setStatusMessage(null)} className="text-emerald-700 hover:text-emerald-950">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {subTab !== 'applicants' && errorMessage && (
        <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-900">
          <span>{errorMessage}</span>
          <button type="button" onClick={() => setErrorMessage(null)} className="text-rose-700 hover:text-rose-950">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* =====================================================================
          CAREERS MANAGER
      ===================================================================== */}
      {subTab === 'careers' && (
        <div className="space-y-4">
          <AdminEditModal
            open={Boolean(roleDraft)}
            title={
              editingRoleIndex === -1
                ? 'Create New Career Role'
                : `Edit Role · ${roleDraft?.title || ''}`
            }
            subtitle="Updates publish live to the Careers portal when saved."
            onClose={() => {
              setRoleDraft(null);
              setEditingRoleIndex(null);
            }}
          >
            {roleDraft && (
            <form
              onSubmit={(e) => void saveRoleDraft(e)}
              className="space-y-4"
            >

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">Role Title *</label>
                  <input
                    type="text"
                    required
                    value={roleDraft.title}
                    onChange={(e) => setRoleDraft({ ...roleDraft, title: e.target.value })}
                    placeholder="e.g. Full-Stack Software Engineer (Next.js & Node.js)"
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#2f78c4] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">Department *</label>
                  <input
                    list="career-departments"
                    value={roleDraft.department}
                    onChange={(e) => setRoleDraft({ ...roleDraft, department: e.target.value })}
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#2f78c4] focus:outline-none"
                  />
                  <datalist id="career-departments">
                    {DEFAULT_DEPARTMENTS.map((d) => (
                      <option key={d} value={d} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">Location *</label>
                  <input
                    type="text"
                    required
                    value={roleDraft.location}
                    onChange={(e) => setRoleDraft({ ...roleDraft, location: e.target.value })}
                    placeholder="Dharmapuri, Tamil Nadu / Hybrid"
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#2f78c4] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">Work Mode *</label>
                  <input
                    list="career-workmodes"
                    value={roleDraft.workMode}
                    onChange={(e) => setRoleDraft({ ...roleDraft, workMode: e.target.value })}
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#2f78c4] focus:outline-none"
                  />
                  <datalist id="career-workmodes">
                    {DEFAULT_WORK_MODES.map((m) => (
                      <option key={m} value={m} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">Experience Level *</label>
                  <input
                    list="career-experience"
                    value={roleDraft.experience}
                    onChange={(e) => setRoleDraft({ ...roleDraft, experience: e.target.value })}
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#2f78c4] focus:outline-none"
                  />
                  <datalist id="career-experience">
                    {DEFAULT_EXPERIENCE.map((exp) => (
                      <option key={exp} value={exp} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">Employment Type</label>
                  <input
                    type="text"
                    value={roleDraft.employmentType}
                    onChange={(e) => setRoleDraft({ ...roleDraft, employmentType: e.target.value })}
                    placeholder="Full-time / Internship / Contract"
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#2f78c4] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">Role Summary *</label>
                <textarea
                  rows={2}
                  required
                  value={roleDraft.summary}
                  onChange={(e) => setRoleDraft({ ...roleDraft, summary: e.target.value })}
                  placeholder="Short overview of what this role owns..."
                  className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#2f78c4] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">
                  Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={roleSkillsText}
                  onChange={(e) => setRoleSkillsText(e.target.value)}
                  placeholder="Next.js, TypeScript, Node.js, PostgreSQL"
                  className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#2f78c4] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">
                    Responsibilities (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={roleRespText}
                    onChange={(e) => setRoleRespText(e.target.value)}
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#2f78c4] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">
                    Requirements (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={roleReqText}
                    onChange={(e) => setRoleReqText(e.target.value)}
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#2f78c4] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setRoleDraft(null);
                    setEditingRoleIndex(null);
                  }}
                  className="rounded-full border border-black/15 px-4 py-2 text-[12px] font-semibold text-[#6e6e73] hover:bg-black/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#000048] px-5 py-2 text-[12px] font-semibold text-white hover:bg-[#16166b] disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? 'Saving...' : 'Save Role Live'}
                </button>
              </div>
            </form>
            )}
          </AdminEditModal>

          {roles.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#000048]/20 bg-white p-10 text-center">
              <p className="text-[15px] font-semibold text-[#1d1d1f]">No open career roles listed.</p>
              <p className="mt-1 text-[13px] text-[#6e6e73]">Click &ldquo;Add Career Role&rdquo; to publish a new opening.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {roles.map((role, index) => (
                <div
                  key={role.id}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-[#000048]/10 bg-white p-5 shadow-xs"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0066cc]">
                      <span>{role.department}</span>
                      <span className="text-black/25">·</span>
                      <span className="text-[#6e6e73]">{role.workMode}</span>
                      <span className="text-black/25">·</span>
                      <span className="text-[#6e6e73]">{role.experience}</span>
                    </div>
                    <h4 className="mt-1 text-[16px] font-semibold text-[#1d1d1f]">{role.title}</h4>
                    <p className="mt-1 text-[13px] text-[#6e6e73] line-clamp-2">{role.summary}</p>
                    {role.skills.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {role.skills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-full bg-[#f4f6f9] px-2.5 py-0.5 text-[11px] font-medium text-[#1d1d1f]"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditRole(index)}
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#000048]/15 px-3.5 py-1.5 text-[12px] font-semibold text-[#1d1d1f] hover:bg-[#f4f6f9]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteRole(index)}
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-[12px] font-semibold text-rose-700 hover:bg-rose-100"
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
          INDUSTRIES MANAGER
      ===================================================================== */}
      {subTab === 'industries' && (
        <div className="space-y-4">
          <AdminEditModal
            open={Boolean(industryDraft)}
            title={
              editingIndustryIndex === -1
                ? 'Add New Industry Vertical'
                : `Edit Industry · ${industryDraft?.name || ''}`
            }
            subtitle="Updates publish live to Industries pages when saved."
            onClose={() => {
              setIndustryDraft(null);
              setEditingIndustryIndex(null);
            }}
          >
            {industryDraft && (
            <form
              onSubmit={(e) => void saveIndustryDraft(e)}
              className="space-y-4"
            >

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">Full Industry Name *</label>
                  <input
                    type="text"
                    required
                    value={industryDraft.name}
                    onChange={(e) => setIndustryDraft({ ...industryDraft, name: e.target.value })}
                    placeholder="e.g. Retail, Consumer Goods & D2C Commerce"
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#2f78c4] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">Short Pill Label *</label>
                  <input
                    type="text"
                    required
                    value={industryDraft.shortName}
                    onChange={(e) => setIndustryDraft({ ...industryDraft, shortName: e.target.value })}
                    placeholder="e.g. Retail & D2C"
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#2f78c4] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">Eyebrow</label>
                  <input
                    type="text"
                    value={industryDraft.eyebrow}
                    onChange={(e) => setIndustryDraft({ ...industryDraft, eyebrow: e.target.value })}
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#2f78c4] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">URL Slug</label>
                  <input
                    type="text"
                    value={industryDraft.slug}
                    onChange={(e) => setIndustryDraft({ ...industryDraft, slug: e.target.value })}
                    placeholder="auto-generated-from-name"
                    className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#2f78c4] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">Headline *</label>
                <input
                  type="text"
                  required
                  value={industryDraft.headline}
                  onChange={(e) => setIndustryDraft({ ...industryDraft, headline: e.target.value })}
                  className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#2f78c4] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">Summary *</label>
                <textarea
                  rows={2}
                  required
                  value={industryDraft.summary}
                  onChange={(e) => setIndustryDraft({ ...industryDraft, summary: e.target.value })}
                  className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#2f78c4] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">Detailed Overview</label>
                <textarea
                  rows={3}
                  value={industryDraft.overview}
                  onChange={(e) => setIndustryDraft({ ...industryDraft, overview: e.target.value })}
                  className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#2f78c4] focus:outline-none"
                />
              </div>

              <AdminImagePicker
                label="Industry Feature Image"
                value={industryDraft.imageUrl}
                onChange={(nextUrl) => setIndustryDraft({ ...industryDraft, imageUrl: nextUrl })}
                folder="industries"
              />

              <div>
                <label className="block text-[12px] font-semibold text-[#1d1d1f] mb-1">
                  Key Challenges (one per line)
                </label>
                <textarea
                  rows={3}
                  value={industryChallengesText}
                  onChange={(e) => setIndustryChallengesText(e.target.value)}
                  className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#2f78c4] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIndustryDraft(null);
                    setEditingIndustryIndex(null);
                  }}
                  className="rounded-full border border-black/15 px-4 py-2 text-[12px] font-semibold text-[#6e6e73] hover:bg-black/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#000048] px-5 py-2 text-[12px] font-semibold text-white hover:bg-[#16166b] disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? 'Saving...' : 'Save Industry Live'}
                </button>
              </div>
            </form>
            )}
          </AdminEditModal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {industries.map((ind, index) => (
              <div
                key={ind.slug}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#000048]/10 bg-white p-5 shadow-xs"
              >
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0066cc]">
                    {ind.eyebrow}
                  </p>
                  <h4 className="mt-1 text-[16px] font-semibold text-[#1d1d1f]">{ind.name}</h4>
                  <p className="mt-1 text-[13px] text-[#6e6e73] line-clamp-2">{ind.summary}</p>
                </div>

                <div className="flex items-center justify-between border-t border-black/6 pt-3">
                  <span className="text-[11px] font-mono text-[#6e6e73]">/industries/{ind.slug}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditIndustry(index)}
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#000048]/15 px-3 py-1.5 text-[12px] font-semibold text-[#1d1d1f] hover:bg-[#f4f6f9]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteIndustry(index)}
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-[12px] font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
