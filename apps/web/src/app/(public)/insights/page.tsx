import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { InsightsHubClient } from '@/components/insights/InsightsHubClient';

export const metadata: Metadata = {
  title: 'Insights & Research',
  description:
    'Read architecture playbooks, automation reports, and digital readiness benchmarks from Global Knowledge Network Info Technologies (GKNIT).',
  alternates: { canonical: '/insights' },
};

export default function InsightsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1160px] px-6 py-24 text-[14px] text-[#6e6e73]">
          Loading Insights Hub...
        </div>
      }
    >
      <InsightsHubClient />
    </Suspense>
  );
}
