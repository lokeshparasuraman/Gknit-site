import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { CareersPortalClient } from '@/components/careers/CareersPortalClient';
import { fetchPublicBootstrap } from '@/lib/api';
import { CAREER_OPENINGS } from '@/lib/enterprise-data';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Careers at GKNIT',
  description:
    'Explore engineering, WhatsApp automation, cloud telephony, design, and CRM consulting careers at Global Knowledge Network Info Technologies (GKNIT) in India.',
  alternates: { canonical: '/careers' },
};

export default async function CareersPage() {
  const bootstrap = await fetchPublicBootstrap();
  const roles = bootstrap.siteModules?.careersRoles ?? CAREER_OPENINGS;

  return (
    <Suspense fallback={<div className="min-h-[calc(100dvh-44px)] bg-white" />}>
      <CareersPortalClient initialRoles={roles} />
    </Suspense>
  );
}
