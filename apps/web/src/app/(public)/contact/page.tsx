import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { fetchPublicBootstrap } from '@/lib/api';
import { ContactInquiryForm } from '@/components/contact/ContactInquiryForm';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Contact GKNIT',
  description:
    'Start a project or speak with Global Knowledge Network Info Technologies (GKNIT) in Dharmapuri, Tamil Nadu, India.',
  alternates: { canonical: '/contact' },
};

export default async function ContactPage() {
  const bootstrap = await fetchPublicBootstrap();
  const { companySettings, serviceCategories, budgetRanges } = bootstrap;

  const whatsappDigits = (companySettings.whatsappNumber || '919442946688').replace(/\D/g, '');
  const addressText = companySettings.addressLine?.trim() || '';
  const includeCity =
    companySettings.city &&
    !addressText.toLowerCase().includes(companySettings.city.trim().toLowerCase());
  const fullLocation = [
    addressText,
    includeCity ? companySettings.city : '',
    companySettings.state,
    companySettings.country,
  ]
    .filter((v) => v && v.trim().length > 0)
    .join(', ');

  return (
    <section className="bg-[#f5f5f7] py-10 sm:py-14">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-6">
          <div className="max-w-[720px] mb-8">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0066cc]">
              Contact GKNIT
            </p>
            <h1 className="mt-3 display-hero text-[40px] sm:text-[56px] font-semibold text-[#1d1d1f]">
              Let&apos;s build what&apos;s next.
            </h1>
            <p className="mt-4 body-apple text-[18px] text-[#6e6e73]">
              Share your business challenge or project scope. Our team in {companySettings.city},{' '}
              {companySettings.state} will respond with clear technical recommendations.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8">
              <Suspense
                fallback={
                  <div className="rounded-[28px] border border-black/8 bg-white p-10 text-[14px] text-[#6e6e73]">
                    Loading inquiry form...
                  </div>
                }
              >
                <ContactInquiryForm
                  categories={serviceCategories}
                  budgetRanges={budgetRanges}
                />
              </Suspense>
            </div>

            <aside id="direct-contact" className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
              <div className="rounded-[24px] bg-[#000048] text-white p-6 sm:p-7 space-y-5 shadow-[0_8px_28px_rgba(0,0,72,0.12)]">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#26efe9]">
                    Direct Channels
                  </p>
                  <h2 className="mt-2 text-[22px] font-semibold">{companySettings.brandName}</h2>
                  <p className="text-[13px] text-white/65">{companySettings.legalName}</p>
                </div>

                <div className="space-y-4 text-[14px]">
                  <div className="flex items-start gap-3">
                    <Phone className="h-4 w-4 text-[#26efe9] mt-1 shrink-0" />
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.1em] text-white/50">Call Us</p>
                      <a
                        href={`tel:${companySettings.primaryPhone.replace(/\s+/g, '')}`}
                        className="block font-medium text-white hover:text-[#26efe9] transition-colors"
                      >
                        {companySettings.primaryPhone}
                      </a>
                      {companySettings.secondaryPhone && (
                        <a
                          href={`tel:${companySettings.secondaryPhone.replace(/\s+/g, '')}`}
                          className="block font-medium text-white hover:text-[#26efe9] transition-colors"
                        >
                          {companySettings.secondaryPhone}
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Mail className="h-4 w-4 text-[#26efe9] mt-1 shrink-0" />
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.1em] text-white/50">Email</p>
                      <a
                        href={`mailto:${companySettings.email}`}
                        className="font-medium text-white hover:text-[#26efe9] transition-colors break-all"
                      >
                        {companySettings.email}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <MapPin className="h-4 w-4 text-[#26efe9] mt-1 shrink-0" />
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.1em] text-white/50">Location</p>
                      <p className="text-white/90">{fullLocation}</p>
                    </div>
                  </div>

                  {companySettings.businessHours && (
                    <div className="flex items-start gap-3">
                      <Clock className="h-4 w-4 text-[#26efe9] mt-1 shrink-0" />
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.1em] text-white/50">
                          Business Hours ({companySettings.timezone})
                        </p>
                        <p className="text-white/90">{companySettings.businessHours}</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-white/10">
                  <a
                    href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
                      'Hello GKNIT team, I would like to discuss a project inquiry.'
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 py-3 text-[14px] font-medium text-[#04100b] hover:bg-emerald-400 transition-colors"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Chat on WhatsApp</span>
                  </a>
                </div>
              </div>

              <div className="rounded-[24px] border border-black/8 bg-white p-6">
                <p className="text-[13px] font-semibold text-[#1d1d1f]">Currency &amp; Region</p>
                <p className="mt-1.5 text-[13px] text-[#6e6e73] leading-relaxed">
                  Proposals and commercial agreements are structured clearly in {companySettings.currency} with support aligned to Indian Standard Time ({companySettings.timezone}).
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>
  );
}
