import React from 'react';
import { fetchPublicBootstrap } from '@/lib/api';
import { getSafeSiteUrl } from '@/lib/site-url';
import { HomeExperience } from '@/components/home/HomeExperience';

export const revalidate = 300;

export default async function HomePage() {
  const bootstrap = await fetchPublicBootstrap();
  const { companySettings, socialLinks } = bootstrap;

  const siteUrl = getSafeSiteUrl();

  const organizationLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: companySettings.legalName,
    alternateName: companySettings.brandName,
    url: siteUrl,
    email: companySettings.email,
    telephone: companySettings.primaryPhone,
    address: {
      '@type': 'PostalAddress',
      ...(companySettings.addressLine ? { streetAddress: companySettings.addressLine } : {}),
      addressLocality: companySettings.city,
      addressRegion: companySettings.state,
      addressCountry: 'IN',
    },
    sameAs: socialLinks.map((s) => s.url),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationLd) }}
      />
      <HomeExperience bootstrap={bootstrap} />
    </>
  );
}
