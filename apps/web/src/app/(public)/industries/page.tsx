import React from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { ENTERPRISE_INDUSTRIES } from '@/lib/enterprise-data';
import { fetchPublicBootstrap } from '@/lib/api';
import { AppleButton } from '@/components/ui/AppleButton';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Industries We Serve',
  description:
    'Discover how GKNIT engineers tailored digital commerce, WhatsApp automation, cloud voice, and LeadMithra CRM solutions across Retail, Financial Services, Manufacturing, and Real Estate.',
  alternates: { canonical: '/industries' },
};

export default async function IndustriesDirectoryPage() {
  const bootstrap = await fetchPublicBootstrap();
  const industries = bootstrap.siteModules?.industries ?? ENTERPRISE_INDUSTRIES;

  return (
    <div className="bg-white text-[#1d1d1f]">
      {/* Editorial Dark Hero */}
      <section className="relative overflow-hidden bg-[#000048] text-white py-20 sm:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_0%,rgba(0,113,227,0.22),transparent_60%)]"
        />
        <div className="relative mx-auto max-w-[1160px] px-5 sm:px-8">
          <div className="max-w-[760px]">
            <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#26efe9]">
              Industries · Sector Solutions
            </p>
            <h1 className="mt-3 display-hero text-[38px] sm:text-[58px] font-semibold text-white">
              Industry-tailored technology. Engineered for daily reliability.
            </h1>
            <p className="mt-5 body-apple text-[17px] sm:text-[20px] text-white/75">
              Every sector has distinct customer journeys, call patterns, and sales cycles. GKNIT adapts web engineering, Official WhatsApp Business API, cloud telephony, and CRM workflows to fit how your industry works.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <AppleButton href="/contact?intent=industry-consultation" variant="primary" size="lg">
                Consult an Industry Architect
              </AppleButton>
              <AppleButton href="/#readiness-assessment" variant="glass-dark" size="lg">
                Take Readiness Assessment
              </AppleButton>
            </div>
          </div>
        </div>
      </section>

      {/* Industries Showcase Grid */}
      <section className="py-20 sm:py-28 bg-[#f4f6f9]">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {industries.map((industry) => (
              <article
                key={industry.slug}
                className="group overflow-hidden rounded-[6px] border border-black/7 bg-white flex flex-col justify-between transition-shadow duration-300 hover:shadow-[0_20px_50px_rgba(0,0,0,0.07)]"
              >
                <div>
                  <div className="relative h-[230px] w-full overflow-hidden bg-[#000048]">
                    <Image
                      src={industry.imageUrl}
                      alt={industry.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-[#000048]/75 via-[#000048]/15 to-transparent" />
                    <div className="absolute left-6 bottom-4 text-white">
                      <span
                        style={{ backgroundColor: industry.accentColor }}
                        className="inline-block h-1.5 w-7 rounded-full mb-2"
                      />
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80">
                        {industry.eyebrow}
                      </p>
                    </div>
                  </div>

                  <div className="p-7 sm:p-8">
                    <h2 className="text-[24px] sm:text-[28px] font-semibold tracking-[-0.025em] text-[#1d1d1f]">
                      <Link
                        href={`/industries/${industry.slug}`}
                        prefetch={true}
                        className="hover:text-[#0066cc] transition-colors"
                      >
                        {industry.name}
                      </Link>
                    </h2>
                    <p className="mt-2.5 text-[15px] leading-relaxed text-[#6e6e73]">
                      {industry.summary}
                    </p>

                    <div className="mt-5 space-y-2">
                      {industry.outcomes.map((outcome) => (
                        <div key={outcome.label} className="flex items-start gap-2.5">
                          <CheckCircle2 className="h-4 w-4 text-[#0066cc] shrink-0 mt-0.5" />
                          <p className="text-[13px] text-[#1d1d1f]">
                            <strong className="font-semibold">{outcome.label}:</strong>{' '}
                            <span className="text-[#6e6e73]">{outcome.detail}</span>
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="px-7 sm:px-8 pb-7 pt-4 border-t border-black/6 flex flex-wrap items-center justify-between gap-3">
                  <AppleButton href={`/industries/${industry.slug}`} variant="primary" size="md">
                    Explore {industry.shortName}
                  </AppleButton>
                  <AppleButton
                    href={`/contact?service=${encodeURIComponent(industry.recommendedServiceSlug)}`}
                    variant="link-light"
                    size="md"
                  >
                    Discuss scope
                  </AppleButton>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Cross-Industry Custom Architecture CTA */}
      <section className="bg-cognizant-hex-light py-20 sm:py-24">
        <div className="mx-auto max-w-[960px] px-5 sm:px-8 text-center">
          <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0066cc]">
            Custom Industry Requirements
          </p>
          <h2 className="mt-3 display-section text-[32px] sm:text-[46px] font-semibold text-[#1d1d1f]">
            Operating in a specialized sector?
          </h2>
          <p className="mx-auto mt-4 max-w-[620px] body-apple text-[17px] text-[#6e6e73]">
            Our custom software, WhatsApp API, and cloud telephony engineering teams regularly design bespoke architectures for logistics, hospitality, professional services, and regional enterprises.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <AppleButton href="/contact?intent=custom-industry" variant="primary" size="lg">
              Start a Project
            </AppleButton>
            <AppleButton href="/solutions" variant="secondary-light" size="lg">
              Explore All Services
            </AppleButton>
          </div>
        </div>
      </section>
    </div>
  );
}
