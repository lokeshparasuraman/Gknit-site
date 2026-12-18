import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SOLUTION_CATEGORY_SLUGS } from '@gknit/shared';
import { fetchPublicBootstrap } from '@/lib/api';
import { getSafeSiteUrl } from '@/lib/site-url';
import { ServiceDetailView } from '@/components/solutions/ServiceDetailView';

export const revalidate = 300;

export function generateStaticParams() {
  return SOLUTION_CATEGORY_SLUGS.map((slug) => ({ slug }));
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const bootstrap = await fetchPublicBootstrap();
  const category = bootstrap.serviceCategories.find((c) => c.slug === slug) ?? null;
  if (!category) return { title: 'Solution Not Found' };

  const title = category.seoTitle || `${category.name} Solutions`;
  const description = category.seoDescription || category.description;

  return {
    title,
    description,
    alternates: { canonical: `/solutions/${category.slug}` },
    openGraph: {
      title: `${title} | GKNIT`,
      description,
      url: `/solutions/${category.slug}`,
      images: category.heroImageUrl ? [{ url: category.heroImageUrl }] : undefined,
    },
  };
}

export default async function SolutionCategoryPage({ params }: PageProps) {
  const { slug } = await params;
  const bootstrap = await fetchPublicBootstrap();
  const category = bootstrap.serviceCategories.find((c) => c.slug === slug) ?? null;
  const relatedCategories = bootstrap.serviceCategories
    .filter((c) => c.slug !== slug)
    .map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      tagline: c.tagline,
      headline: c.headline,
      accentColor: c.accentColor,
    }));

  if (!category) {
    notFound();
  }

  const siteUrl = getSafeSiteUrl();
  const serviceLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: category.name,
    description: category.description,
    url: `${siteUrl}/solutions/${category.slug}`,
    provider: {
      '@type': 'Organization',
      name: bootstrap.companySettings.legalName,
      url: siteUrl,
    },
    areaServed: 'IN',
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: category.name,
      itemListElement: category.services.map((s) => ({
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: s.name,
          description: s.shortDescription,
        },
      })),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceLd) }}
      />
      <ServiceDetailView category={category} relatedCategories={relatedCategories} />
    </>
  );
}
