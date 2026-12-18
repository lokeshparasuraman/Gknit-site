import React from 'react';
import type { Metadata } from 'next';
import { fetchCmsPage } from '@/lib/api';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Terms and Conditions',
  description: 'Terms and Conditions for GKNIT — Global Knowledge Network Info Technologies.',
  alternates: { canonical: '/terms-and-conditions' },
};

export default async function TermsPage() {
  const page = await fetchCmsPage('terms-and-conditions');

  return (
    <article className="bg-white py-20 sm:py-28">
        <div className="mx-auto max-w-[780px] px-6">
          <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0066cc]">
            Legal
          </p>
          <h1 className="mt-3 display-section text-[36px] sm:text-[48px] font-semibold text-[#1d1d1f]">
            {page?.title || 'Terms and Conditions'}
          </h1>
          <p className="mt-3 text-[17px] text-[#6e6e73]">
            {page?.subtitle || 'Terms governing use of the GKNIT website and technology services.'}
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
          </div>
        </div>
      </article>
  );
}
