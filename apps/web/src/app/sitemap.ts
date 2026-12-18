import type { MetadataRoute } from 'next';
import { SOLUTION_CATEGORY_SLUGS } from '@gknit/shared';
import { getSafeSiteUrl } from '@/lib/site-url';
import { ENTERPRISE_INDUSTRIES, ENTERPRISE_INSIGHTS } from '@/lib/enterprise-data';

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSafeSiteUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${siteUrl}/industries`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${siteUrl}/solutions`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${siteUrl}/insights`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${siteUrl}/careers`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${siteUrl}/newsroom`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${siteUrl}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${siteUrl}/contact`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${siteUrl}/privacy-policy`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${siteUrl}/terms-and-conditions`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
  ];

  const solutionRoutes: MetadataRoute.Sitemap = SOLUTION_CATEGORY_SLUGS.map((slug) => ({
    url: `${siteUrl}/solutions/${slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.9,
  }));

  const industryRoutes: MetadataRoute.Sitemap = ENTERPRISE_INDUSTRIES.map((ind) => ({
    url: `${siteUrl}/industries/${ind.slug}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.85,
  }));

  const insightRoutes: MetadataRoute.Sitemap = ENTERPRISE_INSIGHTS.map((art) => ({
    url: `${siteUrl}/insights/${art.slug}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  return [...staticRoutes, ...solutionRoutes, ...industryRoutes, ...insightRoutes];
}
