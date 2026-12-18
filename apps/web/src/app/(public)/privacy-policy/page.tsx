import React from 'react';
import type { Metadata } from 'next';
import { fetchCmsPage, fetchPublicBootstrap } from '@/lib/api';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'Privacy Policy for GKNIT — Global Knowledge Network Info Technologies.',
  alternates: { canonical: '/privacy-policy' },
};

export default async function PrivacyPolicyPage() {
  const [bootstrap, page] = await Promise.all([
    fetchPublicBootstrap(),
    fetchCmsPage('privacy-policy'),
  ]);

  return (
    <article className="bg-white py-20 sm:py-28">
        <div className="mx-auto max-w-[780px] px-6">
          <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0066cc]">
            Legal &amp; Privacy
          </p>
          <h1 className="mt-3 display-section text-[36px] sm:text-[48px] font-semibold text-[#1d1d1f]">
            {page?.title || 'Privacy Policy'}
          </h1>
          <p className="mt-3 text-[17px] text-[#6e6e73]">
            {page?.subtitle ||
              'How Global Knowledge Network Info Technologies collects, uses, and safeguards your information.'}
          </p>

          <div className="mt-12 space-y-8 border-t border-black/10 pt-10">
            {(page?.sections ?? []).map((sec) => (
              <section key={sec.id} className="space-y-3">
                {sec.title && (
                  <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                    {sec.title}
                  </h2>
                )}
                {sec.body && (
                  <p className="text-[16px] leading-relaxed text-[#424245] whitespace-pre-line">
                    {sec.body}
                  </p>
                )}
              </section>
            ))}

            <section className="rounded-2xl bg-[#f4f6f9] p-6 text-[14px] text-[#424245]">
              <p className="font-semibold text-[#1d1d1f]">Privacy Contact</p>
              <p className="mt-1">
                {bootstrap.companySettings.legalName} ·{' '}
                {bootstrap.companySettings.addressLine
                  ? `${bootstrap.companySettings.addressLine}, `
                  : `${bootstrap.companySettings.city}, `}
                {bootstrap.companySettings.state}, {bootstrap.companySettings.country}
              </p>
              <p className="mt-1">
                Email:{' '}
                <a href={`mailto:${bootstrap.companySettings.email}`} className="text-[#0066cc] hover:underline">
                  {bootstrap.companySettings.email}
                </a>
              </p>
            </section>
          </div>
        </div>
      </article>
  );
}
