'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { createLeadSchema } from '@gknit/shared';
import { ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import type { BudgetRangeDto, ServiceCategoryDto } from '@/lib/types';
import { getPublicApiBase } from '@/lib/api';

interface ContactInquiryFormProps {
  categories: ServiceCategoryDto[];
  budgetRanges: BudgetRangeDto[];
  preselectedSlug?: string;
}

export function ContactInquiryForm({
  categories,
  budgetRanges,
  preselectedSlug,
}: ContactInquiryFormProps) {
  const searchParams = useSearchParams();
  const effectiveSlug = preselectedSlug || searchParams.get('service') || undefined;

  const initialSelectedIds = useMemo(() => {
    if (!effectiveSlug) return [];
    const matchingCategory = categories.find((c) => c.slug === effectiveSlug);
    if (matchingCategory && matchingCategory.services.length > 0) {
      return [matchingCategory.services[0].id];
    }
    for (const cat of categories) {
      const svc = cat.services.find((s) => s.slug === effectiveSlug);
      if (svc) return [svc.id];
    }
    return [];
  }, [categories, effectiveSlug]);

  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [serviceIds, setServiceIds] = useState<string[]>(initialSelectedIds);

  useEffect(() => {
    if (initialSelectedIds.length > 0) {
      setServiceIds((prev) => (prev.length === 0 ? initialSelectedIds : prev));
    }
  }, [initialSelectedIds]);
  const [budgetRangeId, setBudgetRangeId] = useState('');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [websiteUrl, setWebsiteUrl] = useState(''); // Honeypot

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState('');
  const [successData, setSuccessData] = useState<{
    referenceCode: string;
    status: string;
    message: string;
  } | null>(null);

  function toggleService(id: string) {
    setServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    setFieldErrors({});

    const payload = {
      fullName,
      companyName,
      phone,
      email,
      serviceIds,
      budgetRangeId: budgetRangeId || undefined,
      message,
      consent: consent as true,
      source: effectiveSlug ? `website:${effectiveSlug}` : 'website:contact',
      websiteUrl,
    };

    const clientCheck = createLeadSchema.safeParse(payload);
    if (!clientCheck.success) {
      setFieldErrors(clientCheck.error.flatten().fieldErrors);
      setFormError('Please review the highlighted fields before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${getPublicApiBase()}/api/v1/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const body = (await res.json().catch(() => ({}))) as {
        referenceCode?: string;
        status?: string;
        message?: string;
        details?: Record<string, string[]>;
      };

      if (!res.ok) {
        if (body.details) setFieldErrors(body.details);
        throw new Error(body.message || 'Unable to submit your inquiry right now.');
      }

      setSuccessData({
        referenceCode: body.referenceCode || 'GKN-RECEIVED',
        status: body.status || 'New Inquiry',
        message: body.message || 'Thank you. Your inquiry has been received by the GKNIT team.',
      });
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : '';
      setFormError(
        !rawMsg || /failed to fetch|networkerror|load failed/i.test(rawMsg)
          ? 'Unable to reach the server right now. Please check your connection and try again, or call us directly.'
          : rawMsg
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (successData) {
    return (
      <div className="rounded-[28px] border border-emerald-500/20 bg-white p-8 sm:p-10 shadow-[0_20px_60px_rgba(0,0,0,0.06)]">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h2 className="mt-5 text-[28px] font-semibold tracking-[-0.025em] text-[#1d1d1f]">
          Inquiry Received
        </h2>
        <p className="mt-2 text-[16px] text-[#6e6e73] leading-relaxed">{successData.message}</p>

        <div className="mt-6 rounded-2xl bg-[#f4f6f9] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#86868b]">Reference Code</p>
            <p className="mt-1 text-[18px] font-semibold font-mono text-[#1d1d1f]">
              {successData.referenceCode}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#86868b]">Current Status</p>
            <p className="mt-1 text-[16px] font-medium text-[#0066cc]">{successData.status}</p>
          </div>
        </div>

        <p className="mt-6 text-[13px] text-[#6e6e73]">
          A specialist from Global Knowledge Network Info Technologies will review your selected solutions and follow up shortly.
        </p>

        <button
          type="button"
          onClick={() => {
            setSuccessData(null);
            setFullName('');
            setCompanyName('');
            setPhone('');
            setEmail('');
            setServiceIds([]);
            setBudgetRangeId('');
            setMessage('');
            setConsent(false);
          }}
          className="mt-6 inline-flex items-center rounded-full border border-black/15 px-5 py-2.5 text-[13px] font-medium text-[#1d1d1f] hover:bg-[#f4f6f9] transition-colors"
        >
          Submit another inquiry
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-[28px] border border-black/8 bg-white p-6 sm:p-10 shadow-[0_24px_70px_rgba(0,0,0,0.05)] space-y-6"
    >
      <div>
        <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
          Tell us about your project
        </h2>
        <p className="mt-1 text-[14px] text-[#6e6e73]">
          Fields marked with * are required. Every inquiry is stored securely and reviewed directly by our team.
        </p>
      </div>

      {/* Honeypot anti-spam trap (hidden from real users) */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="websiteUrl">Website URL</label>
        <input
          id="websiteUrl"
          name="websiteUrl"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={websiteUrl}
          onChange={(e) => setWebsiteUrl(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label htmlFor="fullName" className="block text-[13px] font-medium text-[#1d1d1f] mb-1.5">
            Full Name *
          </label>
          <input
            id="fullName"
            name="fullName"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your full name"
            className="w-full rounded-xl border border-black/15 bg-[#f8fafc] px-4 py-2.5 text-[14px] text-[#1d1d1f] focus:border-[#2f78c4] focus:bg-white focus:outline-none"
          />
          {fieldErrors.fullName && (
            <p className="mt-1 text-[12px] text-red-600">{fieldErrors.fullName[0]}</p>
          )}
        </div>

        <div>
          <label htmlFor="companyName" className="block text-[13px] font-medium text-[#1d1d1f] mb-1.5">
            Company Name
          </label>
          <input
            id="companyName"
            name="companyName"
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Your organization"
            className="w-full rounded-xl border border-black/15 bg-[#f8fafc] px-4 py-2.5 text-[14px] text-[#1d1d1f] focus:border-[#2f78c4] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="phone" className="block text-[13px] font-medium text-[#1d1d1f] mb-1.5">
            Phone Number *
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98XXXXXXXX"
            className="w-full rounded-xl border border-black/15 bg-[#f8fafc] px-4 py-2.5 text-[14px] text-[#1d1d1f] focus:border-[#2f78c4] focus:bg-white focus:outline-none"
          />
          {fieldErrors.phone && (
            <p className="mt-1 text-[12px] text-red-600">{fieldErrors.phone[0]}</p>
          )}
        </div>

        <div>
          <label htmlFor="email" className="block text-[13px] font-medium text-[#1d1d1f] mb-1.5">
            Business Email *
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="w-full rounded-xl border border-black/15 bg-[#f8fafc] px-4 py-2.5 text-[14px] text-[#1d1d1f] focus:border-[#2f78c4] focus:bg-white focus:outline-none"
          />
          {fieldErrors.email && (
            <p className="mt-1 text-[12px] text-red-600">{fieldErrors.email[0]}</p>
          )}
        </div>
      </div>

      {/* Multi-Service Selector */}
      <div>
        <span className="block text-[13px] font-medium text-[#1d1d1f] mb-2">
          Solutions Interested In * <span className="font-normal text-[#6e6e73]">(Select one or more)</span>
        </span>
        <div className="space-y-4 rounded-2xl border border-black/8 bg-[#f8fafc] p-4">
          {categories.map((cat) => (
            <div key={cat.id}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6e6e73] mb-2">
                {cat.name}
              </p>
              <div className="flex flex-wrap gap-2">
                {cat.services.map((svc) => {
                  const selected = serviceIds.includes(svc.id);
                  return (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => toggleService(svc.id)}
                      aria-pressed={selected}
                      className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-all border ${
                        selected
                          ? 'border-[#2f78c4] bg-[#2f78c4] text-white'
                          : 'border-black/10 bg-white text-[#1d1d1f] hover:border-[#2f78c4]/50'
                      }`}
                    >
                      {svc.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        {fieldErrors.serviceIds && (
          <p className="mt-1.5 text-[12px] text-red-600">{fieldErrors.serviceIds[0]}</p>
        )}
      </div>

      {/* Optional INR Budget Range */}
      <div>
        <label htmlFor="budgetRangeId" className="block text-[13px] font-medium text-[#1d1d1f] mb-1.5">
          Estimated Budget Range (INR) <span className="font-normal text-[#6e6e73]">(Optional)</span>
        </label>
        <select
          id="budgetRangeId"
          name="budgetRangeId"
          value={budgetRangeId}
          onChange={(e) => setBudgetRangeId(e.target.value)}
          className="w-full rounded-xl border border-black/15 bg-[#f8fafc] px-4 py-2.5 text-[14px] text-[#1d1d1f] focus:border-[#2f78c4] focus:bg-white focus:outline-none"
        >
          <option value="">Select an estimated budget range</option>
          {budgetRanges.map((br) => (
            <option key={br.id} value={br.id}>
              {br.label}
            </option>
          ))}
        </select>
      </div>

      {/* Message */}
      <div>
        <label htmlFor="message" className="block text-[13px] font-medium text-[#1d1d1f] mb-1.5">
          Project Goals &amp; Requirements *
        </label>
        <textarea
          id="message"
          name="message"
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Describe your workflow, timeline, or business objectives..."
          className="w-full rounded-xl border border-black/15 bg-[#f8fafc] px-4 py-3 text-[14px] text-[#1d1d1f] focus:border-[#2f78c4] focus:bg-white focus:outline-none"
        />
        {fieldErrors.message && (
          <p className="mt-1 text-[12px] text-red-600">{fieldErrors.message[0]}</p>
        )}
      </div>

      {/* Consent */}
      <div>
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-black/25 accent-[#2f78c4]"
          />
          <span className="text-[13px] text-[#6e6e73] leading-relaxed">
            I consent to Global Knowledge Network Info Technologies (GKNIT) contacting me by phone, email, or WhatsApp regarding this inquiry in accordance with the Privacy Policy. *
          </span>
        </label>
        {fieldErrors.consent && (
          <p className="mt-1 text-[12px] text-red-600">{fieldErrors.consent[0]}</p>
        )}
      </div>

      {formError && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          {formError}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-2">
        <span className="inline-flex items-center gap-1.5 text-[12px] text-[#6e6e73]">
          <ShieldCheck className="h-4 w-4 text-[#0066cc]" />
          Validated &amp; encrypted submission
        </span>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#2f78c4] px-8 py-3 text-[14px] font-medium text-white transition-all hover:bg-[#1e5fa8] disabled:opacity-60"
        >
          <span>{submitting ? 'Submitting Inquiry...' : 'Submit Inquiry'}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}
