import React from 'react';
import { fetchPublicBootstrap } from '@/lib/api';
import { PublicShell } from '@/components/layout/PublicShell';

export const revalidate = 300;

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const bootstrap = await fetchPublicBootstrap();

  return <PublicShell bootstrap={bootstrap}>{children}</PublicShell>;
}
