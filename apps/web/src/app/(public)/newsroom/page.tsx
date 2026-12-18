import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { NewsroomClient } from '@/components/newsroom/NewsroomClient';

export const metadata: Metadata = {
  title: 'Newsroom & Events',
  description:
    'Press releases, product updates, architecture clinics, and executive webinars from Global Knowledge Network Info Technologies (GKNIT).',
  alternates: { canonical: '/newsroom' },
};

export default function NewsroomPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1160px] px-6 py-24 text-[14px] text-[#6e6e73]">
          Loading Newsroom...
        </div>
      }
    >
      <NewsroomClient />
    </Suspense>
  );
}
