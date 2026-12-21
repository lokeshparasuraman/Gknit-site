import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { InsightsHubClient } from '@/components/insights/InsightsHubClient';
import { fetchPublicBootstrap } from '@/lib/api';
import { ENTERPRISE_INSIGHTS } from '@/lib/enterprise-data';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Insights & Research',
  description:
    'Read architecture playbooks, automation reports, and digital readiness benchmarks from Global Knowledge Network Info Technologies (GKNIT).',
  alternates: { canonical: '/insights' },
};

export default async function InsightsPage() {
  const bootstrap = await fetchPublicBootstrap();
  const articles = Array.isArray(bootstrap.siteModules?.insights)
    ? bootstrap.siteModules.insights
    : ENTERPRISE_INSIGHTS;

  return (
    <Suspense fallback={<div className="min-h-[calc(100dvh-44px)] bg-white" />}>
      <InsightsHubClient initialArticles={articles} />
    </Suspense>
  );
}
