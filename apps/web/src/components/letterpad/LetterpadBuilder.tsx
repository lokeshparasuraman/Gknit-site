'use client';

import React, { useEffect, useState } from 'react';
import { Check, Copy, FileText, Globe, Mail, MapPin, Phone, Printer, RotateCcw } from 'lucide-react';
import { GknitLogo } from '@/components/brand/GknitLogo';
import type { CompanySettingsDto } from '@/lib/types';

interface LetterpadDraft {
  docBadge: string;
  referenceNo: string;
  date: string;
  recipientName: string;
  recipientTitle: string;
  recipientCompany: string;
  recipientAddress: string;
  subject: string;
  salutation: string;
  body: string;
  closing: string;
  signatoryName: string;
  signatoryTitle: string;
  accent: 'navy' | 'blue';
}

interface LetterpadBuilderProps {
  company: CompanySettingsDto;
}

const DRAFT_STORAGE_KEY = 'gknit_public_letterpad_draft_v1';

function todayFormatted(): string {
  return new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function buildTemplates(dateStr: string): Record<'official' | 'proposal' | 'offer', Partial<LetterpadDraft>> {
  return {
    official: {
      docBadge: 'Official Communication',
      referenceNo: `GKN/${new Date().getFullYear()}/001`,
      date: dateStr,
      subject: 'Regarding Upcoming Technology Engagement',
      salutation: 'Dear Sir / Madam,',
      body: `We are pleased to share this official communication from Global Knowledge Network Info Technologies (GKNIT).\n\nPlease feel free to reach out to our team if you require any clarification, supporting documentation, or next-step scheduling.\n\nWe value our association and look forward to working closely with you.`,
      closing: 'Warm regards,',
    },
    proposal: {
      docBadge: 'Proposal Cover Letter',
      referenceNo: `GKN/PROP/${new Date().getFullYear()}/001`,
      date: dateStr,
      subject: 'Proposal for Digital Growth, WhatsApp Automation & CRM Implementation',
      salutation: 'Dear Client,',
      body: `Thank you for inviting Global Knowledge Network Info Technologies (GKNIT) to understand your business goals.\n\nWe have prepared a tailored solution covering clean web presence, Official WhatsApp Business API automation, cloud voice routing, and LeadMithra CRM integration—designed to capture every inquiry and speed up customer response.\n\nWe would be glad to walk you through the timeline, deliverables, and pricing at your convenience.`,
      closing: 'Sincerely,',
    },
    offer: {
      docBadge: 'Offer Letter',
      referenceNo: `GKN/HR/${new Date().getFullYear()}/001`,
      date: dateStr,
      subject: 'Offer of Employment at GKNIT',
      salutation: 'Dear Candidate,',
      body: `We are delighted to extend an offer to join Global Knowledge Network Info Technologies (GKNIT) as part of our growing engineering and digital team.\n\nYour role, compensation structure, joining date, and reporting location are outlined in the enclosed annexure.\n\nPlease confirm your acceptance by replying to our official email within five (5) business days. We look forward to welcoming you onboard.`,
      closing: 'With best wishes,',
    },
  };
}

function createInitialDraft(): LetterpadDraft {
  return {
    docBadge: 'Official Communication',
    referenceNo: `GKN/${new Date().getFullYear()}/001`,
    date: todayFormatted(),
    recipientName: 'Mr. / Ms. Recipient Name',
    recipientTitle: 'Director / Manager',
    recipientCompany: 'Client Organization Name',
    recipientAddress: 'City, State, India',
    subject: 'Regarding Upcoming Technology Engagement',
    salutation: 'Dear Sir / Madam,',
    body: `We are pleased to share this official communication from Global Knowledge Network Info Technologies (GKNIT).\n\nPlease feel free to reach out to our team if you require any clarification, supporting documentation, or next-step scheduling.\n\nWe value our association and look forward to working closely with you.`,
    closing: 'Warm regards,',
    signatoryName: 'Authorized Signatory',
    signatoryTitle: 'Global Knowledge Network Info Technologies',
    accent: 'navy',
  };
}

/**
 * Public A4 Official GKNIT Letterpad Builder.
 * Uses live company details passed from the server layout/page and prints cleanly to PDF.
 */
export function LetterpadBuilder({ company }: LetterpadBuilderProps) {
  const [draft, setDraft] = useState<LetterpadDraft>(() => createInitialDraft());
  const [copied, setCopied] = useState(false);

  // Restore saved local draft after hydration
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<LetterpadDraft>;
        setDraft((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Auto-save draft locally while composing
  useEffect(() => {
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // ignore storage errors
    }
  }, [draft]);

  const applyTemplate = (key: 'official' | 'proposal' | 'offer') => {
    const tpl = buildTemplates(todayFormatted())[key];
    if (tpl) setDraft((prev) => ({ ...prev, ...tpl }));
  };

  const resetDraft = () => {
    setDraft(createInitialDraft());
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleCopyText = async () => {
    const fullText = [
      company.legalName,
      `${draft.docBadge} | Ref: ${draft.referenceNo} | Date: ${draft.date}`,
      '',
      'To,',
      draft.recipientName,
      draft.recipientTitle,
      draft.recipientCompany,
      draft.recipientAddress,
      '',
      `Subject: ${draft.subject}`,
      '',
      draft.salutation,
      '',
      draft.body,
      '',
      draft.closing,
      draft.signatoryName,
      draft.signatoryTitle,
    ]
      .filter((line) => line !== undefined)
      .join('\n');

    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const addressLineFull = [
    company.addressLine,
    company.city && !company.addressLine?.toLowerCase().includes(company.city.toLowerCase())
      ? company.city
      : null,
    company.state,
    company.postalCode,
    company.country,
  ]
    .filter(Boolean)
    .join(', ');

  const accentBarClass = draft.accent === 'navy' ? 'bg-[#000048]' : 'bg-[#0071e3]';
  const accentTextClass = draft.accent === 'navy' ? 'text-[#000048]' : 'text-[#0066cc]';
  const paragraphs = draft.body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="space-y-6">
      {/* Top Action Toolbar (hidden when printing) */}
      <div className="print:hidden flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-black/8 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#6e6e73] mr-1">
            <FileText className="h-3.5 w-3.5" />
            Templates:
          </span>
          <button
            type="button"
            onClick={() => applyTemplate('official')}
            className="rounded-full bg-[#f5f5f7] px-3.5 py-1.5 text-[12px] font-medium text-[#1d1d1f] hover:bg-black/8 transition-colors"
          >
            Official Letter
          </button>
          <button
            type="button"
            onClick={() => applyTemplate('proposal')}
            className="rounded-full bg-[#f5f5f7] px-3.5 py-1.5 text-[12px] font-medium text-[#1d1d1f] hover:bg-black/8 transition-colors"
          >
            Proposal Cover
          </button>
          <button
            type="button"
            onClick={() => applyTemplate('offer')}
            className="rounded-full bg-[#f5f5f7] px-3.5 py-1.5 text-[12px] font-medium text-[#1d1d1f] hover:bg-black/8 transition-colors"
          >
            Offer Letter
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={resetDraft}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/12 px-3.5 py-2 text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={() => void handleCopyText()}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/12 px-3.5 py-2 text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] transition-colors"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy Text'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-4 py-2 text-[12px] font-medium text-white hover:bg-[#0077ed] transition-colors"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Editor + Live A4 Letterhead Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Compact Compose Form (hidden on print) */}
        <div className="print:hidden xl:col-span-5 rounded-3xl border border-black/8 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-black/6 pb-3">
            <h2 className="text-[16px] font-semibold text-[#1d1d1f]">Compose Letter</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDraft({ ...draft, accent: 'navy' })}
                className={`h-5 w-5 rounded-full bg-[#000048] ${draft.accent === 'navy' ? 'ring-2 ring-offset-2 ring-[#000048]' : ''}`}
                aria-label="Midnight navy theme"
              />
              <button
                type="button"
                onClick={() => setDraft({ ...draft, accent: 'blue' })}
                className={`h-5 w-5 rounded-full bg-[#0071e3] ${draft.accent === 'blue' ? 'ring-2 ring-offset-2 ring-[#0071e3]' : ''}`}
                aria-label="Apple blue theme"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11.5px] font-medium text-[#6e6e73] mb-1">Header Label</label>
              <input
                type="text"
                value={draft.docBadge}
                onChange={(e) => setDraft({ ...draft, docBadge: e.target.value })}
                className="w-full rounded-xl border border-black/12 px-3 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-medium text-[#6e6e73] mb-1">Reference No.</label>
              <input
                type="text"
                value={draft.referenceNo}
                onChange={(e) => setDraft({ ...draft, referenceNo: e.target.value })}
                className="w-full rounded-xl border border-black/12 px-3 py-2 text-[13px] font-mono text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11.5px] font-medium text-[#6e6e73] mb-1">Date</label>
              <input
                type="text"
                value={draft.date}
                onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                className="w-full rounded-xl border border-black/12 px-3 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-[11.5px] font-medium text-[#6e6e73] mb-1">Recipient Name</label>
              <input
                type="text"
                value={draft.recipientName}
                onChange={(e) => setDraft({ ...draft, recipientName: e.target.value })}
                className="w-full rounded-xl border border-black/12 px-3 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-medium text-[#6e6e73] mb-1">Role / Title</label>
              <input
                type="text"
                value={draft.recipientTitle}
                onChange={(e) => setDraft({ ...draft, recipientTitle: e.target.value })}
                className="w-full rounded-xl border border-black/12 px-3 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-medium text-[#6e6e73] mb-1">Organization</label>
              <input
                type="text"
                value={draft.recipientCompany}
                onChange={(e) => setDraft({ ...draft, recipientCompany: e.target.value })}
                className="w-full rounded-xl border border-black/12 px-3 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-medium text-[#6e6e73] mb-1">Address / City</label>
              <input
                type="text"
                value={draft.recipientAddress}
                onChange={(e) => setDraft({ ...draft, recipientAddress: e.target.value })}
                className="w-full rounded-xl border border-black/12 px-3 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11.5px] font-medium text-[#6e6e73] mb-1">Subject</label>
            <input
              type="text"
              value={draft.subject}
              onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
              className="w-full rounded-xl border border-black/12 px-3 py-2 text-[13px] font-medium text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11.5px] font-medium text-[#6e6e73] mb-1">Salutation</label>
            <input
              type="text"
              value={draft.salutation}
              onChange={(e) => setDraft({ ...draft, salutation: e.target.value })}
              className="w-full rounded-xl border border-black/12 px-3 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11.5px] font-medium text-[#6e6e73] mb-1">
              Letter Body (blank line = new paragraph)
            </label>
            <textarea
              rows={7}
              value={draft.body}
              onChange={(e) => setDraft({ ...draft, body: e.target.value })}
              className="w-full rounded-xl border border-black/12 px-3 py-2 text-[13px] leading-relaxed text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11.5px] font-medium text-[#6e6e73] mb-1">Signatory Name</label>
              <input
                type="text"
                value={draft.signatoryName}
                onChange={(e) => setDraft({ ...draft, signatoryName: e.target.value })}
                className="w-full rounded-xl border border-black/12 px-3 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-medium text-[#6e6e73] mb-1">Signatory Designation</label>
              <input
                type="text"
                value={draft.signatoryTitle}
                onChange={(e) => setDraft({ ...draft, signatoryTitle: e.target.value })}
                className="w-full rounded-xl border border-black/12 px-3 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Right: Live Printable A4 Letterpad Sheet */}
        <div className="xl:col-span-7 flex justify-center">
          <article
            id="gknit-letterpad-sheet"
            className="w-full max-w-[794px] min-h-[1040px] bg-white rounded-2xl print:rounded-none border border-black/10 print:border-0 shadow-[0_18px_50px_rgba(0,0,72,0.08)] print:shadow-none flex flex-col justify-between overflow-hidden"
          >
            <div>
              {/* Top Brand Accent Bar */}
              <div className={`h-2.5 w-full ${accentBarClass}`} />

              {/* Letterhead Header */}
              <header className="px-8 sm:px-12 pt-8 pb-6 border-b border-black/10 flex flex-col sm:flex-row sm:items-start justify-between gap-5">
                <div>
                  <GknitLogo variant="light" size="md" showFullName />
                  <p className="mt-2 text-[11.5px] text-[#6e6e73] max-w-[320px] leading-relaxed">
                    Digital Growth · WhatsApp Automation · Cloud Voice · CRM
                  </p>
                </div>

                <div className="text-left sm:text-right space-y-1 text-[11.5px] text-[#424245]">
                  <span className={`inline-block rounded-full bg-[#f5f5f7] px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] ${accentTextClass}`}>
                    {draft.docBadge}
                  </span>
                  {company.primaryPhone && (
                    <p className="pt-1 inline-flex sm:flex items-center sm:justify-end gap-1.5">
                      <Phone className="h-3 w-3 text-[#6e6e73]" />
                      <span>{company.primaryPhone}</span>
                    </p>
                  )}
                  {company.email && (
                    <p className="flex items-center sm:justify-end gap-1.5">
                      <Mail className="h-3 w-3 text-[#6e6e73]" />
                      <span>{company.email}</span>
                    </p>
                  )}
                  {company.domain && (
                    <p className="flex items-center sm:justify-end gap-1.5">
                      <Globe className="h-3 w-3 text-[#6e6e73]" />
                      <span>https://{company.domain}</span>
                    </p>
                  )}
                </div>
              </header>

              {/* Main Letter Body */}
              <div className="px-8 sm:px-12 py-8 space-y-6 text-[#1d1d1f]">
                {/* Ref & Date Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[#424245]">
                  <p>
                    <span className="font-semibold text-[#1d1d1f]">Ref:</span>{' '}
                    <span className="font-mono">{draft.referenceNo}</span>
                  </p>
                  <p>
                    <span className="font-semibold text-[#1d1d1f]">Date:</span> {draft.date}
                  </p>
                </div>

                {/* Recipient Block */}
                <div className="text-[13.5px] leading-[1.6] text-[#1d1d1f]">
                  <p className="font-semibold text-[#6e6e73] text-[12px] uppercase tracking-[0.06em]">To,</p>
                  {draft.recipientName && <p className="font-semibold mt-1">{draft.recipientName}</p>}
                  {draft.recipientTitle && <p className="text-[#424245]">{draft.recipientTitle}</p>}
                  {draft.recipientCompany && <p className="text-[#424245]">{draft.recipientCompany}</p>}
                  {draft.recipientAddress && <p className="text-[#424245]">{draft.recipientAddress}</p>}
                </div>

                {/* Subject */}
                {draft.subject && (
                  <div className="border-l-[3px] border-[#0071e3] bg-[#f5f5f7]/70 px-4 py-2.5 text-[14px]">
                    <span className="font-semibold text-[#1d1d1f]">Subject: </span>
                    <span className="font-medium text-[#1d1d1f]">{draft.subject}</span>
                  </div>
                )}

                {/* Salutation & Body Paragraphs */}
                <div className="space-y-4 text-[14px] leading-[1.75] text-[#1d1d1f]">
                  {draft.salutation && <p>{draft.salutation}</p>}
                  {paragraphs.map((p, idx) => (
                    <p key={idx} className="whitespace-pre-line">
                      {p}
                    </p>
                  ))}
                </div>

                {/* Signatory Block */}
                <div className="pt-10 space-y-1 text-[13.5px]">
                  <p className="text-[#424245]">{draft.closing}</p>
                  <div className="pt-12">
                    <div className="w-48 border-b border-black/30 mb-2" />
                    <p className="font-semibold text-[#1d1d1f]">{draft.signatoryName}</p>
                    <p className="text-[12.5px] text-[#6e6e73]">{draft.signatoryTitle}</p>
                    <p className={`text-[12px] font-semibold mt-0.5 ${accentTextClass}`}>
                      {company.legalName}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Official Footer Strip */}
            <footer className="letterpad-footer mt-8 border-t border-black/10 bg-[#f8fafc] px-8 sm:px-12 py-4 text-[11px] text-[#6e6e73] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <p className="flex items-start gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#0066cc]" />
                <span>{addressLineFull}</span>
              </p>
              <p className="shrink-0 font-medium text-[#1d1d1f]">
                {company.brandName} · {company.domain}
              </p>
            </footer>
            <div className={`h-1.5 w-full ${accentBarClass}`} />
          </article>
        </div>
      </div>
    </div>
  );
}
