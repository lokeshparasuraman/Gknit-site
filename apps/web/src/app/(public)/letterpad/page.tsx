import React from 'react';
import type { Metadata } from 'next';
import { fetchPublicBootstrap } from '@/lib/api';
import { LetterpadBuilder } from '@/components/letterpad/LetterpadBuilder';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Official Letterpad',
  description:
    'Compose, preview, and print official A4 GKNIT letterhead documents with live company details.',
  alternates: { canonical: '/letterpad' },
};

export default async function LetterpadPage() {
  const bootstrap = await fetchPublicBootstrap();

  return (
    <div className="bg-[#f5f5f7] min-h-[calc(100dvh-44px)] text-[#1d1d1f]">
      <section className="print:hidden border-b border-black/6 bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0066cc]">
            GKNIT Resources
          </p>
          <h1 className="mt-2.5 display-section text-[32px] sm:text-[44px] font-semibold text-[#1d1d1f]">
            Official Letterpad
          </h1>
          <p className="mt-3 max-w-[640px] body-apple text-[16px] sm:text-[17px] text-[#6e6e73]">
            Create crisp, print-ready A4 letters, proposals, and offer letters with GKNIT&apos;s live company details—ready to print or save as PDF.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-5 sm:px-8 py-8 sm:py-12">
        <LetterpadBuilder company={bootstrap.companySettings} />
      </section>
    </div>
  );
}
