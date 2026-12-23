import React from 'react';
import { GlobalNavbar } from './GlobalNavbar';
import { PageTransition } from './PageTransition';
import { SiteFooter } from './SiteFooter';
import { FloatingWhatsApp } from './FloatingWhatsApp';
import { CookiePreferences } from './CookiePreferences';
import type { PublicBootstrapData } from '@/lib/types';

interface PublicShellProps {
  bootstrap: PublicBootstrapData;
  children: React.ReactNode;
}

export function PublicShell({ bootstrap, children }: PublicShellProps) {
  return (
    <div className="min-h-screen flex flex-col">
      <GlobalNavbar
        categories={bootstrap.serviceCategories}
        industries={bootstrap.siteModules?.industries ?? undefined}
        careerRoles={bootstrap.siteModules?.careersRoles ?? undefined}
        insights={bootstrap.siteModules?.insights ?? undefined}
        newsroom={bootstrap.siteModules?.newsroom ?? undefined}
        navMenus={bootstrap.siteModules?.navMenus ?? undefined}
      />
      <main className="flex-1 flex flex-col min-h-[calc(100dvh-44px)] pt-12 lg:pt-11">
        <PageTransition>{children}</PageTransition>
      </main>
      <SiteFooter
        company={bootstrap.companySettings}
        categories={bootstrap.serviceCategories}
        socialLinks={bootstrap.socialLinks}
        industries={bootstrap.siteModules?.industries ?? undefined}
      />
      <FloatingWhatsApp whatsappNumber={bootstrap.companySettings.whatsappNumber} />
      <CookiePreferences />
    </div>
  );
}
