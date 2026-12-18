import React from 'react';
import type { Metadata } from 'next';
import { fetchCmsPage, fetchPublicBootstrap } from '@/lib/api';
import { AboutExperience } from '@/components/about/AboutExperience';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'About GKNIT',
  description:
    'Global Knowledge Network Info Technologies (GKNIT) in Dharmapuri, Tamil Nadu builds digital platforms, WhatsApp automation, cloud voice, and CRM infrastructure.',
  alternates: { canonical: '/about' },
};

export default async function AboutPage() {
  const [bootstrap, page] = await Promise.all([fetchPublicBootstrap(), fetchCmsPage('about')]);

  return <AboutExperience bootstrap={bootstrap} page={page} />;
}
