'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  Briefcase,
  CheckCircle2,
  FileText,
  GraduationCap,
  Loader2,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CAREER_OPENINGS, type CareerRole } from '@/lib/enterprise-data';
import { getPublicApiBase } from '@/lib/api';
import { AppleButton } from '@/components/ui/AppleButton';

const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB
const RESUME_ACCEPT_ATTR =
  '.pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const ALLOWED_RESUME_EXTS = ['.pdf', '.doc', '.docx'];
const ALLOWED_RESUME_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const COUNTRY_CODES = [
  { code: '+91', iso: 'IN', label: 'India (+91)' },
  { code: '+971', iso: 'AE', label: 'UAE (+971)' },
  { code: '+1', iso: 'US', label: 'USA / Canada (+1)' },
  { code: '+44', iso: 'GB', label: 'UK (+44)' },
  { code: '+65', iso: 'SG', label: 'Singapore (+65)' },
  { code: '+61', iso: 'AU', label: 'Australia (+61)' },
  { code: '+49', iso: 'DE', label: 'Germany (+49)' },
  { code: '+966', iso: 'SA', label: 'Saudi Arabia (+966)' },
  { code: '+974', iso: 'QA', label: 'Qatar (+974)' },
  { code: '+60', iso: 'MY', label: 'Malaysia (+60)' },
  { code: '+33', iso: 'FR', label: 'France (+33)' },
  { code: '+31', iso: 'NL', label: 'Netherlands (+31)' },
  { code: '+81', iso: 'JP', label: 'Japan (+81)' },
  { code: '+94', iso: 'LK', label: 'Sri Lanka (+94)' },
  { code: '+977', iso: 'NP', label: 'Nepal (+977)' },
  { code: '+880', iso: 'BD', label: 'Bangladesh (+880)' },
] as const;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface CareersPortalClientProps {
  initialRoles?: CareerRole[];
}

export function CareersPortalClient({ initialRoles }: CareersPortalClientProps) {
  const roles = initialRoles ?? CAREER_OPENINGS;
  const searchParams = useSearchParams();
  const initialDept = searchParams.get('dept') || 'All';
  const initialMode = searchParams.get('mode') || 'All Modes';
  const initialRoleSlug = searchParams.get('role');

  const DEPARTMENTS = useMemo(
    () => ['All', ...Array.from(new Set(roles.map((r) => r.department)))],
    [roles]
  );

  const WORK_MODES = useMemo(
    () => ['All Modes', ...Array.from(new Set(roles.map((r) => r.workMode)))],
    [roles]
  );

  const [selectedDept, setSelectedDept] = useState<string>(
    DEPARTMENTS.includes(initialDept) ? initialDept : 'All'
  );
  const [selectedMode, setSelectedMode] = useState<string>(
    WORK_MODES.includes(initialMode) ? initialMode : 'All Modes'
  );
  const [query, setQuery] = useState('');

  const [applyingRole, setApplyingRole] = useState<CareerRole | null>(null);
  const [applicantName, setApplicantName] = useState('');
  const [applicantEmail, setApplicantEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [applicantPhone, setApplicantPhone] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [coverNote, setCoverNote] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState(''); // Honeypot
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeError, setResumeError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [submittedResumeName, setSubmittedResumeName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const coverNoteRef = useRef<HTMLTextAreaElement | null>(null);

  // Auto-expand "Relevant Experience & Note" textarea from its 3-line default as the user types
  useEffect(() => {
    const el = coverNoteRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [coverNote, applyingRole]);

  useEffect(() => {
    if (initialRoleSlug) {
      const found = roles.find((r) => r.slug === initialRoleSlug);
      if (found) setApplyingRole(found);
    }
  }, [initialRoleSlug, roles]);

  // Sync filters, selected role, and scroll target whenever navbar query params or hash change
  useEffect(() => {
    const deptParam = searchParams.get('dept');
    const modeParam = searchParams.get('mode');
    const roleParam = searchParams.get('role');

    setSelectedDept(deptParam && DEPARTMENTS.includes(deptParam) ? deptParam : 'All');
    setSelectedMode(modeParam && WORK_MODES.includes(modeParam) ? modeParam : 'All Modes');

    if (roleParam) {
      const matched = roles.find((r) => r.slug === roleParam);
      if (matched) {
        setApplyingRole(matched);
      }
    }

    const hashId = typeof window !== 'undefined' ? window.location.hash.replace(/^#/, '') : '';
    const targetId = hashId || (deptParam || modeParam || roleParam ? 'open-roles' : '');

    if (targetId) {
      const timer = window.setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 80);
      return () => window.clearTimeout(timer);
    }
  }, [searchParams, DEPARTMENTS, WORK_MODES, roles]);

  // Lock background page scroll (desktop + iOS/Android) while modal is open
  useEffect(() => {
    if (!applyingRole) return;

    const scrollY = window.scrollY;
    const html = document.documentElement;
    const body = document.body;

    const prevHtmlOverflow = html.style.overflow;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyPosition = body.style.position;
    const prevBodyTop = body.style.top;
    const prevBodyLeft = body.style.left;
    const prevBodyRight = body.style.right;
    const prevBodyWidth = body.style.width;

    html.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'none';
    body.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';

    return () => {
      html.style.overflow = prevHtmlOverflow;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      body.style.overflow = prevBodyOverflow;
      body.style.position = prevBodyPosition;
      body.style.top = prevBodyTop;
      body.style.left = prevBodyLeft;
      body.style.right = prevBodyRight;
      body.style.width = prevBodyWidth;
      window.scrollTo(0, scrollY);
    };
  }, [applyingRole]);

  const filteredRoles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return roles.filter((role) => {
      const matchesDept = selectedDept === 'All' || role.department === selectedDept;
      const matchesMode = selectedMode === 'All Modes' || role.workMode === selectedMode;
      const matchesQuery =
        q.length === 0 ||
        role.title.toLowerCase().includes(q) ||
        role.summary.toLowerCase().includes(q) ||
        role.skills.some((sk) => sk.toLowerCase().includes(q));
      return matchesDept && matchesMode && matchesQuery;
    });
  }, [roles, selectedDept, selectedMode, query]);

  function openApplicationModal(role: CareerRole) {
    setApplyingRole(role);
    setSubmittedRef(null);
    setSubmittedResumeName(null);
    setFormError('');
    setResumeError('');
  }

  function clearResumeFile() {
    setResumeFile(null);
    setResumeError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function validateAndSelectResume(file: File | null | undefined) {
    setResumeError('');
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const hasValidExt = ALLOWED_RESUME_EXTS.some((ext) => lowerName.endsWith(ext));
    const hasValidMime = file.type ? ALLOWED_RESUME_MIMES.has(file.type.toLowerCase()) : false;

    if (!hasValidExt && !hasValidMime) {
      setResumeError('Unsupported file format. Please upload a PDF, DOC, or DOCX resume.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size === 0) {
      setResumeError('Selected file appears to be empty. Please choose another file.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size > MAX_RESUME_BYTES) {
      setResumeError('File is too large. Maximum allowed resume size is 5 MB.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setResumeFile(file);
  }

  function handleResumeInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    validateAndSelectResume(e.target.files?.[0]);
  }

  function handleDrop(e: React.DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    validateAndSelectResume(e.dataTransfer.files?.[0]);
  }

  async function handleApplicationSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!applyingRole || submitting) return;

    setFormError('');
    setResumeError('');

    const phoneDigits = applicantPhone.replace(/\D/g, '');
    if (!applicantName.trim() || !applicantEmail.trim() || !phoneDigits) {
      setFormError('Please provide your full name, email address, and phone number.');
      return;
    }

    if (phoneDigits.length !== 10) {
      setFormError('Phone number must be exactly 10 digits.');
      return;
    }

    if (!resumeFile) {
      setResumeError('Please attach your resume (PDF, DOC, or DOCX) to submit your application.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('roleId', applyingRole.id);
      formData.append('roleSlug', applyingRole.slug);
      formData.append('roleTitle', applyingRole.title);
      formData.append('department', applyingRole.department);
      formData.append('fullName', applicantName.trim());
      formData.append('phone', `${countryCode} ${phoneDigits}`);
      formData.append('email', applicantEmail.trim());
      if (portfolioUrl.trim()) formData.append('portfolioUrl', portfolioUrl.trim());
      if (coverNote.trim()) formData.append('coverNote', coverNote.trim());
      if (websiteUrl) formData.append('websiteUrl', websiteUrl);
      if (resumeFile) {
        formData.append('resume', resumeFile, resumeFile.name);
      }

      const res = await fetch(`${getPublicApiBase()}/api/v1/careers/apply`, {
        method: 'POST',
        body: formData,
      });

      const body = (await res.json().catch(() => ({}))) as {
        referenceCode?: string;
        message?: string;
        resume?: { originalName?: string } | null;
      };

      if (!res.ok) {
        throw new Error(body.message || 'Unable to submit your application right now.');
      }

      setSubmittedRef(body.referenceCode || `GKN-CAR-${Math.floor(100000 + Math.random() * 900000)}`);
      setSubmittedResumeName(body.resume?.originalName ?? (resumeFile ? resumeFile.name : null));
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : '';
      setFormError(
        !rawMsg || /failed to fetch|networkerror|load failed/i.test(rawMsg)
          ? 'Unable to reach the server right now. Please check your connection and try again.'
          : rawMsg
      );
    } finally {
      setSubmitting(false);
    }
  }

  function closeModal() {
    if (submitting) return;
    setApplyingRole(null);
    setSubmittedRef(null);
    setSubmittedResumeName(null);
    setApplicantName('');
    setApplicantEmail('');
    setCountryCode('+91');
    setApplicantPhone('');
    setPortfolioUrl('');
    setCoverNote('');
    setWebsiteUrl('');
    clearResumeFile();
    setIsDragging(false);
    setFormError('');
  }

  return (
    <div className="bg-white text-[#1d1d1f]">
      {/* Compact Apple Hero */}
      <section className="relative overflow-hidden bg-[#1d1d1f] text-white py-10 sm:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_0%,rgba(0,113,227,0.2),transparent_60%)]"
        />
        <div className="relative mx-auto max-w-[1160px] px-5 sm:px-8">
          <div className="max-w-[780px]">
            <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#2997ff]">
              Careers at GKNIT India
            </p>
            <h1 className="mt-2.5 display-hero text-[32px] sm:text-[44px] font-semibold text-white">
              Engineer systems that power real businesses every day.
            </h1>
            <p className="mt-3 body-apple text-[16px] sm:text-[18px] text-white/75">
              Join a focused engineering, automation, cloud telephony, and design team building modern digital infrastructure from Dharmapuri, Tamil Nadu and across India.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <AppleButton href="#open-roles" variant="primary" size="md">
                View Open Roles ({roles.length})
              </AppleButton>
              <AppleButton href="#early-careers" variant="glass-dark" size="md">
                Early Careers &amp; Campus
              </AppleButton>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Job Board */}
      <section id="open-roles" className="scroll-mt-16 py-10 sm:py-14 bg-white">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-black/8">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0066cc]">
                Open Opportunities
              </p>
              <h2 className="mt-2 display-section text-[32px] sm:text-[42px] font-semibold text-[#1d1d1f]">
                Find your next role at GKNIT.
              </h2>
            </div>

            <div className="relative w-full lg:w-[320px]">
              <Search className="h-4 w-4 text-[#86868b] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by skill, title, or team..."
                aria-label="Search open roles"
                className="w-full rounded-full border border-black/12 bg-[#f8fafc] pl-10 pr-4 py-2 text-[13px] text-[#1d1d1f] placeholder:text-[#86868b] focus:border-[#2f78c4] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Filter Pills */}
          <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {DEPARTMENTS.map((dept) => (
                <button
                  key={dept}
                  type="button"
                  onClick={() => setSelectedDept(dept)}
                  className={`rounded-full px-4 py-1.5 text-[12px] sm:text-[13px] font-medium transition-colors ${
                    selectedDept === dept
                      ? 'bg-[#1d1d1f] text-white'
                      : 'bg-[#f4f6f9] text-[#1d1d1f] hover:bg-[#e8e8ed]'
                  }`}
                >
                  {dept}
                </button>
              ))}
            </div>

            <select
              value={selectedMode}
              onChange={(e) => setSelectedMode(e.target.value)}
              aria-label="Filter by work mode"
              className="self-start sm:self-auto shrink-0 rounded-full border border-black/12 bg-white px-4 py-1.5 text-[12px] font-medium text-[#1d1d1f] focus:border-[#2f78c4] focus:outline-none"
            >
              {WORK_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {mode}
                </option>
              ))}
            </select>
          </div>

          {/* Role Cards */}
          <div className="mt-8 space-y-5">
            {filteredRoles.length === 0 ? (
              <div className="rounded-[24px] bg-[#f4f6f9] p-12 text-center">
                <p className="text-[16px] text-[#6e6e73]">
                  No open roles match your current filters.
                </p>
                <div className="mt-4">
                  <AppleButton
                    variant="secondary-light"
                    size="sm"
                    onClick={() => {
                      setSelectedDept('All');
                      setSelectedMode('All Modes');
                      setQuery('');
                    }}
                  >
                    Clear Filters
                  </AppleButton>
                </div>
              </div>
            ) : (
              filteredRoles.map((role) => (
                <article
                  key={role.id}
                  className="rounded-[6px] border border-black/8 bg-[#f8fafc] p-6 sm:p-8 transition-shadow hover:shadow-[0_14px_38px_rgba(0,0,0,0.05)]"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                    <div className="max-w-[760px]">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em]">
                        <span className="rounded-full bg-[#2f78c4]/10 px-2.5 py-0.5 text-[#0066cc]">
                          {role.department}
                        </span>
                        <span className="text-[#6e6e73]">{role.workMode}</span>
                        <span className="text-[#86868b]">·</span>
                        <span className="text-[#6e6e73]">{role.experience}</span>
                      </div>

                      <h3 className="mt-2.5 text-[22px] sm:text-[25px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                        {role.title}
                      </h3>
                      <p className="mt-2 text-[15px] leading-relaxed text-[#6e6e73]">
                        {role.summary}
                      </p>

                      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#86868b] mb-2">
                            Key Responsibilities
                          </p>
                          <ul className="space-y-1.5 text-[13px] text-[#424245]">
                            {role.responsibilities.map((r) => (
                              <li key={r} className="flex items-start gap-2">
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#0066cc] shrink-0 mt-0.5" />
                                <span>{r}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#86868b] mb-2">
                            Core Skills
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {role.skills.map((skill) => (
                              <span
                                key={skill}
                                className="rounded-full border border-black/8 bg-white px-3 py-1 text-[12px] font-medium text-[#1d1d1f]"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap lg:flex-col items-center lg:items-end gap-3 shrink-0">
                      <AppleButton
                        variant="primary"
                        size="md"
                        onClick={() => openApplicationModal(role)}
                      >
                        Apply Now
                      </AppleButton>
                      <span className="inline-flex items-center gap-1.5 text-[12px] leading-snug text-[#6e6e73]">
                        <Briefcase className="h-3.5 w-3.5 shrink-0" />
                        <span>{role.employmentType} · {role.location}</span>
                      </span>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Early Careers & General Application */}
      <section
        id="early-careers"
        className="scroll-mt-16 bg-cognizant-hex-slate py-12 sm:py-16 border-t border-[#d2d2d7]"
      >
        <div
          id="apply-general"
          className="scroll-mt-20 mx-auto max-w-[1160px] px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
        >
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#2f78c4]/10 px-3.5 py-1 text-[12px] font-semibold text-[#0066cc]">
              <GraduationCap className="h-4 w-4" />
              GKNIT Early Careers &amp; Graduate Track
            </span>
            <h2 className="mt-4 display-section text-[32px] sm:text-[42px] font-semibold text-[#1d1d1f]">
              Launching your career in software, automation, or cloud voice?
            </h2>
            <p className="mt-3.5 text-[16px] leading-relaxed text-[#6e6e73]">
              We actively mentor motivated engineering graduates and builders from Dharmapuri and across Tamil Nadu through structured onboarding on TypeScript, WhatsApp Business API, Cloud Voice, and CRM integrations.
            </p>
          </div>

          <div className="lg:col-span-5 rounded-[6px] bg-white border border-black/7 p-7 sm:p-8">
            <h3 className="text-[20px] font-semibold text-[#1d1d1f]">
              Don&apos;t see your exact role?
            </h3>
            <p className="mt-2 text-[14px] leading-relaxed text-[#6e6e73]">
              Send your profile, GitHub/portfolio, and area of interest directly to our hiring team.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <AppleButton
                href="mailto:sales@gknit.co.in?subject=Career%20Application%20%E2%80%94%20GKNIT"
                variant="primary"
                size="md"
                external
              >
                Email Resume
              </AppleButton>
              <AppleButton href="/contact?intent=careers" variant="secondary-light" size="md">
                Contact Hiring Desk
              </AppleButton>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Apple-Style Role Application Modal */}
      <AnimatePresence>
        {applyingRole && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeModal}
            className="fixed inset-0 z-80 flex items-center justify-center bg-black/55 backdrop-blur-md p-3 sm:p-5 overflow-hidden overscroll-none"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="apply-modal-title"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex flex-col w-full max-w-[560px] max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2.5rem)] rounded-2xl sm:rounded-[10px] bg-white shadow-[0_32px_90px_rgba(0,0,0,0.24)] text-[#1d1d1f] overflow-hidden"
            >
              {/* Fixed Header */}
              <div className="shrink-0 flex items-start justify-between gap-3 px-4 py-3.5 sm:px-7 sm:py-5 border-b border-black/8">
                <div className="min-w-0">
                  <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0066cc] truncate">
                    {applyingRole.department} · {applyingRole.workMode}
                  </p>
                  <h2
                    id="apply-modal-title"
                    className="mt-1 text-[18px] sm:text-[22px] font-semibold leading-snug tracking-[-0.02em] break-words"
                  >
                    {applyingRole.title}
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Close application modal"
                  onClick={closeModal}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black/5 hover:bg-black/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {submittedRef ? (
                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-5 sm:px-7 sm:py-6">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600">
                    <CheckCircle2 className="h-6 w-6" />
                  </span>
                  <h3 className="mt-4 text-[22px] sm:text-[24px] font-semibold">Application Received</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-[#6e6e73]">
                    Thank you, <strong className="text-[#1d1d1f]">{applicantName}</strong>. Your interest in{' '}
                    <strong className="text-[#1d1d1f]">{applyingRole.title}</strong> has been logged.
                  </p>
                  <div className="mt-5 rounded-2xl bg-[#f4f6f9] p-4 space-y-2.5">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.12em] text-[#86868b]">
                        Application Reference
                      </p>
                      <p className="mt-1 font-mono text-[18px] font-semibold text-[#1d1d1f]">
                        {submittedRef}
                      </p>
                    </div>
                    {submittedResumeName && (
                      <div className="flex items-center gap-2 border-t border-black/8 pt-2.5 text-[12px] text-[#1d1d1f]">
                        <FileText className="h-4 w-4 text-[#0066cc] shrink-0" />
                        <span className="truncate">
                          Resume uploaded: <strong>{submittedResumeName}</strong>
                        </span>
                      </div>
                    )}
                  </div>
                  <p className="mt-4 text-[12px] text-[#6e6e73]">
                    {submittedResumeName ? (
                      <>
                        Need to share an updated version? Email it referencing{' '}
                        <strong>{submittedRef}</strong> to{' '}
                        <a href="mailto:sales@gknit.co.in" className="text-[#0066cc] hover:underline">
                          sales@gknit.co.in
                        </a>
                        .
                      </>
                    ) : (
                      <>
                        You may also forward your PDF resume referencing{' '}
                        <strong>{submittedRef}</strong> to{' '}
                        <a href="mailto:sales@gknit.co.in" className="text-[#0066cc] hover:underline">
                          sales@gknit.co.in
                        </a>
                        .
                      </>
                    )}
                  </p>
                  <div className="mt-6">
                    <AppleButton variant="primary" size="md" onClick={closeModal} className="w-full sm:w-auto">
                      Done
                    </AppleButton>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleApplicationSubmit}
                  className="flex flex-1 min-h-0 flex-col overflow-hidden"
                >
                  {/* Scrollable Form Body */}
                  <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-4 sm:px-7 sm:py-5 space-y-3.5 sm:space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                      <div className="min-w-0">
                        <label className="block text-[12px] font-medium mb-1">Full Name *</label>
                        <input
                          type="text"
                          required
                          value={applicantName}
                          onChange={(e) => setApplicantName(e.target.value)}
                          placeholder="Your full name"
                          className="w-full min-w-0 rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 sm:px-3.5 sm:py-2.5 text-[16px] sm:text-[14px] focus:border-[#2f78c4] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <label htmlFor="career-phone-input" className="block text-[12px] font-medium">
                            Phone Number *
                          </label>
                          <span className="text-[11px] tabular-nums text-[#86868b]">
                            {applicantPhone.length}/10
                          </span>
                        </div>
                        <div className="flex w-full min-w-0 items-stretch rounded-xl border border-black/15 bg-[#f8fafc] focus-within:border-[#2f78c4] focus-within:bg-white overflow-hidden">
                          <select
                            aria-label="Country code"
                            value={countryCode}
                            onChange={(e) => setCountryCode(e.target.value)}
                            disabled={submitting}
                            className="shrink-0 max-w-[92px] border-r border-black/10 bg-black/[0.03] px-2 py-2 sm:py-2.5 text-[15px] sm:text-[13px] font-medium text-[#1d1d1f] focus:outline-none"
                          >
                            {COUNTRY_CODES.map((c) => (
                              <option key={`${c.iso}-${c.code}`} value={c.code}>
                                {c.iso} {c.code}
                              </option>
                            ))}
                          </select>
                          <input
                            id="career-phone-input"
                            type="tel"
                            inputMode="numeric"
                            pattern="[0-9]{10}"
                            minLength={10}
                            maxLength={10}
                            required
                            value={applicantPhone}
                            onChange={(e) =>
                              setApplicantPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                            }
                            placeholder="9876543210"
                            className="w-full min-w-0 flex-1 bg-transparent px-3 py-2 sm:py-2.5 text-[16px] sm:text-[14px] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                      <div className="min-w-0">
                        <label className="block text-[12px] font-medium mb-1">Email Address *</label>
                        <input
                          type="email"
                          required
                          value={applicantEmail}
                          onChange={(e) => setApplicantEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full min-w-0 rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 sm:px-3.5 sm:py-2.5 text-[16px] sm:text-[14px] focus:border-[#2f78c4] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div className="min-w-0">
                        <label className="block text-[12px] font-medium mb-1">
                          LinkedIn / GitHub / Portfolio
                        </label>
                        <input
                          type="url"
                          value={portfolioUrl}
                          onChange={(e) => setPortfolioUrl(e.target.value)}
                          placeholder="https://..."
                          className="w-full min-w-0 rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 sm:px-3.5 sm:py-2.5 text-[16px] sm:text-[14px] focus:border-[#2f78c4] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Honeypot field for spam protection */}
                    <input
                      type="text"
                      name="websiteUrl"
                      value={websiteUrl}
                      onChange={(e) => setWebsiteUrl(e.target.value)}
                      tabIndex={-1}
                      autoComplete="off"
                      aria-hidden="true"
                      className="hidden"
                    />

                    {/* Cross-Device Resume Upload (Mobile & Desktop) */}
                    <div className="min-w-0">
                      <label htmlFor="career-resume-upload" className="block text-[12px] font-medium mb-1">
                        Resume / CV <span className="text-red-600">*</span>{' '}
                        <span className="font-normal text-[#86868b]">(Required · PDF, DOC, DOCX · Max 5 MB)</span>
                      </label>

                      <input
                        id="career-resume-upload"
                        ref={fileInputRef}
                        type="file"
                        accept={RESUME_ACCEPT_ATTR}
                        onChange={handleResumeInputChange}
                        disabled={submitting}
                        className="sr-only"
                      />

                      {resumeFile ? (
                        <div className="flex items-center justify-between gap-2.5 rounded-xl border border-[#2f78c4]/35 bg-[#2f78c4]/5 px-3 py-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white border border-black/8 text-[#0066cc]">
                              <FileText className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-medium text-[#1d1d1f]">
                                {resumeFile.name}
                              </p>
                              <p className="text-[11px] text-[#6e6e73]">
                                {formatFileSize(resumeFile.size)} · Ready to upload
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <label
                              htmlFor="career-resume-upload"
                              className="cursor-pointer rounded-full border border-black/12 bg-white px-2.5 py-1 text-[11px] font-medium text-[#1d1d1f] hover:bg-[#f4f6f9]"
                            >
                              Change
                            </label>
                            <button
                              type="button"
                              onClick={clearResumeFile}
                              disabled={submitting}
                              aria-label="Remove resume file"
                              className="flex h-7 w-7 items-center justify-center rounded-full text-[#6e6e73] hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <label
                          htmlFor="career-resume-upload"
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setIsDragging(true);
                          }}
                          onDragLeave={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setIsDragging(false);
                          }}
                          onDrop={handleDrop}
                          className={`flex min-h-[76px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed px-3 py-3 text-center transition-colors select-none ${
                            isDragging
                              ? 'border-[#0071e3] bg-[#0071e3]/6'
                              : 'border-black/20 bg-[#f8fafc] hover:border-[#2f78c4] hover:bg-[#f0f6fc]'
                          }`}
                        >
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white border border-black/8 text-[#0066cc]">
                            <Upload className="h-4 w-4" />
                          </span>
                          <p className="text-[13px] font-medium text-[#1d1d1f]">
                            <span className="text-[#0066cc]">Tap to choose file</span>
                            <span className="hidden sm:inline"> or drag &amp; drop your resume</span>
                          </p>
                          <p className="text-[11px] text-[#86868b] leading-snug">
                            Phone Files, iCloud, Google Drive, or PC · PDF, DOC, DOCX (max 5 MB)
                          </p>
                        </label>
                      )}

                      {resumeError && (
                        <p className="mt-1.5 text-[12px] text-red-600">{resumeError}</p>
                      )}
                    </div>

                    <div className="min-w-0">
                      <label htmlFor="career-cover-note" className="block text-[12px] font-medium mb-1">
                        Relevant Experience &amp; Note
                      </label>
                      <textarea
                        id="career-cover-note"
                        ref={coverNoteRef}
                        rows={3}
                        value={coverNote}
                        onChange={(e) => setCoverNote(e.target.value)}
                        placeholder="Briefly share projects or technologies you have worked with..."
                        className="w-full min-w-0 resize-none overflow-hidden rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 sm:px-3.5 sm:py-2.5 text-[16px] sm:text-[14px] leading-relaxed focus:border-[#2f78c4] focus:bg-white focus:outline-none"
                      />
                    </div>

                    {formError && (
                      <p className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2 text-[12px] text-red-700">
                        {formError}
                      </p>
                    )}
                  </div>

                  {/* Fixed Footer Actions */}
                  <div className="shrink-0 border-t border-black/8 bg-white px-4 py-3 sm:px-7 sm:py-4 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 sm:gap-2.5">
                    <AppleButton
                      variant="glass-light"
                      size="md"
                      onClick={closeModal}
                      disabled={submitting}
                      className="w-full sm:w-auto"
                    >
                      Cancel
                    </AppleButton>
                    <AppleButton
                      type="submit"
                      variant="primary"
                      size="md"
                      disabled={submitting}
                      className="w-full sm:w-auto"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Submitting...
                        </>
                      ) : (
                        'Submit Application'
                      )}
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
