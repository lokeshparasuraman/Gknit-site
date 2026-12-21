import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { NewsroomClient } from '@/components/newsroom/NewsroomClient';
import { fetchPublicBootstrap } from '@/lib/api';
import { NEWSROOM_ITEMS } from '@/lib/enterprise-data';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Newsroom',
  description:
    'Press releases, product updates, and company announcements from Global Knowledge Network Info Technologies (GKNIT).',
  alternates: { canonical: '/newsroom' },
};

export default async function NewsroomPage() {
  const bootstrap = await fetchPublicBootstrap();
  const items = Array.isArray(bootstrap.siteModules?.newsroom)
    ? bootstrap.siteModules.newsroom
    : NEWSROOM_ITEMS;

  return (
    <Suspense fallback={<div className="min-h-[calc(100dvh-44px)] bg-white" />}>
      <NewsroomClient initialItems={items} />
    </Suspense>
  );
}
