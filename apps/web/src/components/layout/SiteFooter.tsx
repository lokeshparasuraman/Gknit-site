'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { GknitLogo } from '@/components/brand/GknitLogo';
import { openCookiePreferencesModal } from '@/components/layout/CookiePreferences';
import type { CompanySettingsDto, ServiceCategoryDto, SocialLinkDto } from '@/lib/types';
import { ENTERPRISE_INDUSTRIES, type EnterpriseIndustry } from '@/lib/enterprise-data';

interface SiteFooterProps {
  company: CompanySettingsDto;
  categories: ServiceCategoryDto[];
  socialLinks: SocialLinkDto[];
  industries?: EnterpriseIndustry[];
}

interface FooterLinkItem {
  label: string;
  href: string;
}

interface FooterSectionGroup {
  id: string;
  title: string;
  links: FooterLinkItem[];
}

function MonochromeSocialIcon({ platform, label }: { platform: string; label: string }) {
  const key = `${platform} ${label}`.toLowerCase();

  if (key.includes('linkedin')) {
    return (
      <svg viewBox="0 0 24 24" className="h-[19px] w-[19px] fill-current" aria-hidden="true">
        <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.16 8.22C14.37 8.22 13.48 9.2 13.02 9.93V8.5H9.65C9.7 9.48 9.65 19.5 9.65 19.5H13.02V13.36C13.02 13.02 13.05 12.69 13.15 12.45C13.42 11.78 14.03 11.09 15.07 11.09C16.41 11.09 17.06 12.11 17.06 13.6V19.5H20.44V13.02Z" />
      </svg>
    );
  }

  if (key.includes('twitter') || key === 'x' || key.includes(' x')) {
    return (
      <svg viewBox="0 0 24 24" className="h-[17px] w-[17px] fill-current" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }

  if (key.includes('facebook')) {
    return (
      <svg viewBox="0 0 24 24" className="h-[19px] w-[19px] fill-current" aria-hidden="true">
        <path d="M13.5 21v-7.8h2.62l.39-3.04H13.5V8.22c0-.88.24-1.48 1.51-1.48h1.61V4.02c-.28-.04-1.23-.12-2.34-.12-2.32 0-3.9 1.42-3.9 4.02v2.24H7.76v3.04h2.62V21h3.12z" />
      </svg>
    );
  }

  if (key.includes('instagram')) {
    return (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] fill-current" aria-hidden="true">
        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
      </svg>
    );
  }

  if (key.includes('youtube')) {
    return (
      <svg viewBox="0 0 24 24" className="h-[20px] w-[20px] fill-current" aria-hidden="true">
        <path d="M23.5 6.2a3.01 3.01 0 0 0-2.12-2.13C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.52A3.01 3.01 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3.01 3.01 0 0 0 2.12 2.13c1.88.52 9.38.52 9.38.52s7.5 0 9.38-.52a3.01 3.01 0 0 0 2.12-2.13A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8zM9.6 15.6V8.4L15.8 12l-6.2 3.6z" />
      </svg>
    );
  }

  if (key.includes('whatsapp')) {
    return (
      <svg viewBox="0 0 24 24" className="h-[19px] w-[19px] fill-current" aria-hidden="true">
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm5.82 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.37-.14-.19-1.18-1.57-1.18-2.99 0-1.42.75-2.12 1.01-2.41.26-.29.58-.36.77-.36.19 0 .39.01.56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.14.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.59.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.42.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.14.26.1 1.69.8 1.98.94.29.14.48.22.55.34.07.12.07.7-.17 1.38z" />
      </svg>
    );
  }

  return (
    <span className="text-[11px] font-semibold uppercase tracking-wide">
      {label.slice(0, 2)}
    </span>
  );
}

export function SiteFooter({ company, categories, socialLinks, industries }: SiteFooterProps) {
  const liveIndustries = industries ?? ENTERPRISE_INDUSTRIES;
  const [openAccordion, setOpenAccordion] = useState<string | null>(null);

  const whatWeDo: FooterSectionGroup = {
    id: 'what-we-do',
    title: 'What we do',
    links: [
      ...(liveIndustries.length > 0 ? [{ label: 'Industries', href: '/industries' }] : []),
      { label: 'Services', href: '/solutions' },
      { label: 'Insights', href: '/insights' },
    ],
  };

  const resources: FooterSectionGroup = {
    id: 'resources',
    title: 'Resources',
    links: [
      { label: 'Contact Us', href: '/contact' },
      { label: 'Careers', href: '/careers' },
      { label: 'Newsroom & Webinars', href: '/newsroom' },
      { label: 'Digital Readiness Tool', href: '/#readiness-assessment' },
    ],
  };

  const whoWeAre: FooterSectionGroup = {
    id: 'who-we-are',
    title: 'Who we are',
    links: [
      { label: 'About GKNIT', href: '/about' },
      { label: 'India Delivery Hub', href: '/about#mission' },
      { label: 'Client Success Stories', href: '/#case-studies' },
      { label: 'Live Platform Demos', href: '/#experience-lab' },
      { label: 'Start a Project', href: '/contact?intent=start-project' },
    ],
  };

  const solutionsAndInnovation: FooterSectionGroup = {
    id: 'solutions-innovation',
    title: 'Solutions and innovation',
    links: [
      ...categories.map((cat) => ({
        label: cat.name,
        href: `/solutions/${cat.slug}`,
      })),
      { label: 'All Services', href: '/solutions' },
    ],
  };

  const mobileGroups: FooterSectionGroup[] = [
    whatWeDo,
    resources,
    whoWeAre,
    solutionsAndInnovation,
  ];

  const addressText = company.addressLine?.trim() || '';
  const includeCity =
    company.city && !addressText.toLowerCase().includes(company.city.trim().toLowerCase());
  const locationLine = [
    addressText,
    includeCity ? company.city : '',
    company.state,
    company.country,
  ]
    .filter((part) => part && part.trim().length > 0)
    .join(', ');

  const handleLogoReload = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }
    event.preventDefault();
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    if (
      window.location.pathname === '/' &&
      !window.location.search &&
      !window.location.hash
    ) {
      window.location.reload();
    } else {
      window.location.assign('/');
    }
  };

  return (
    <footer className="relative bg-[#000048] text-white">
      <div className="mx-auto max-w-[1220px] px-6 sm:px-8 pt-14 sm:pt-16 pb-10">
        {/* Desktop & Tablet 4-Column Cognizant Architecture */}
        <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-12 gap-y-12 gap-x-8">
          {/* Column 1: GKNIT Brand Mark & HQ Summary */}
          <div className="lg:col-span-3 flex flex-col justify-between gap-6">
            <div>
              <a
                href="/"
                aria-label="Reload GKNIT Home"
                onClick={handleLogoReload}
                className="inline-flex items-center rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#26efe9]"
              >
                <GknitLogo variant="dark" size="lg" />
              </a>

              {locationLine && (
                <p className="mt-5 max-w-[240px] text-[12px] leading-[1.6] text-white/60">
                  {locationLine}
                </p>
              )}

              <div className="mt-3 space-y-1 text-[12px] text-white/70">
                {company.primaryPhone && (
                  <p>
                    <a
                      href={`tel:${company.primaryPhone.replace(/\s+/g, '')}`}
                      className="hover:text-[#26efe9] transition-colors"
                    >
                      {company.primaryPhone}
                    </a>
                  </p>
                )}
                {company.email && (
                  <p>
                    <a
                      href={`mailto:${company.email}`}
                      className="hover:text-[#26efe9] transition-colors"
                    >
                      {company.email}
                    </a>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Column 2: What we do + Resources stacked */}
          <div className="lg:col-span-3 space-y-10">
            <div>
              <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-white mb-4">
                {whatWeDo.title}
              </h2>
              <ul className="space-y-2.5 text-[13.5px] text-white/80">
                {whatWeDo.links.map((item) => (
                  <li key={`${item.href}-${item.label}`}>
                    <Link
                      href={item.href}
                      prefetch={true}
                      className="hover:text-[#26efe9] transition-colors"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-white mb-4">
                {resources.title}
              </h2>
              <ul className="space-y-2.5 text-[13.5px] text-white/80">
                {resources.links.map((item) => (
                  <li key={`${item.href}-${item.label}`}>
                    <Link
                      href={item.href}
                      prefetch={true}
                      className="hover:text-[#26efe9] transition-colors"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Column 3: Who we are */}
          <div className="lg:col-span-3">
            <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-white mb-4">
              {whoWeAre.title}
            </h2>
            <ul className="space-y-2.5 text-[13.5px] text-white/80">
              {whoWeAre.links.map((item) => (
                <li key={`${item.href}-${item.label}`}>
                  <Link
                    href={item.href}
                    prefetch={true}
                    className="hover:text-[#26efe9] transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Solutions and innovation (Live DB Categories) */}
          <div className="lg:col-span-3">
            <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-white mb-4">
              {solutionsAndInnovation.title}
            </h2>
            <ul className="space-y-2.5 text-[13.5px] text-white/80">
              {solutionsAndInnovation.links.map((item) => (
                <li key={`${item.href}-${item.label}`}>
                  <Link
                    href={item.href}
                    prefetch={true}
                    className="hover:text-[#26efe9] transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Mobile Brand + Collapsible Accordions */}
        <div className="sm:hidden">
          <div className="pb-6 border-b border-white/15">
            <a
              href="/"
              aria-label="Reload GKNIT Home"
              onClick={handleLogoReload}
              className="inline-flex items-center rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#26efe9]"
            >
              <GknitLogo variant="dark" size="md" />
            </a>
            {locationLine && (
              <p className="mt-3 text-[12px] leading-relaxed text-white/65">{locationLine}</p>
            )}
          </div>

          <div className="divide-y divide-white/15">
            {mobileGroups.map((group) => {
              const isOpen = openAccordion === group.id;
              return (
                <div key={group.id} className="py-3.5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenAccordion((prev) => (prev === group.id ? null : group.id))}
                    className="flex w-full items-center justify-between text-left text-[15px] font-semibold text-white"
                  >
                    <span>{group.title}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#26efe9] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <ul className="pt-3 pb-1 space-y-2.5 text-[13.5px] text-white/80">
                          {group.links.map((item) => (
                            <li key={`${item.href}-${item.label}`}>
                              <Link
                                href={item.href}
                                prefetch={true}
                                className="block hover:text-[#26efe9] transition-colors"
                              >
                                {item.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>

        {/* Crisp Horizontal Divider + Bottom Social, Legal & Back-to-Top Bar */}
        <div className="mt-12 sm:mt-14 pt-6 border-t border-white/25 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Left: Clean White Monochrome Social Icons */}
          <div className="flex flex-wrap items-center gap-5">
            {socialLinks.map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={link.label}
                title={link.label}
                className="text-white hover:text-[#26efe9] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#26efe9] rounded-sm"
              >
                <MonochromeSocialIcon platform={link.platform} label={link.label} />
              </a>
            ))}
          </div>

          {/* Right: Legal Links & Copyright */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-white/80">
            <Link href="/solutions" className="hover:text-[#26efe9] transition-colors">
              Sitemap
            </Link>
            <Link href="/terms-and-conditions" className="hover:text-[#26efe9] transition-colors">
              Terms
            </Link>
            <Link href="/privacy-policy" className="hover:text-[#26efe9] transition-colors">
              Privacy Notice
            </Link>
            <button
              type="button"
              onClick={openCookiePreferencesModal}
              className="hover:text-[#26efe9] transition-colors"
            >
              Cookie Notice
            </button>
            <span className="text-white/65">
              ©{new Date().getFullYear()} GKNIT, all rights reserved
            </span>
          </div>
        </div>

        {/* Dedicated Footer Back-to-Top Row (non-floating, zero overlap) */}
        <div className="mt-6 flex justify-end pr-0 sm:pr-14 lg:pr-0">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })}
            aria-label="Back to top"
            className="group inline-flex items-stretch overflow-hidden rounded-[6px] shadow-[0_4px_14px_rgba(0,0,0,0.22)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#26efe9]"
          >
            <span className="flex items-center bg-[#7396D4] px-3.5 py-2 text-[12.5px] font-semibold tracking-[-0.01em] text-white transition-colors duration-150 group-hover:bg-[#5E82C6]">
              Back to top
            </span>
            <span className="flex items-center justify-center bg-[#6185C9] px-2.5 py-2 text-white transition-colors duration-150 group-hover:bg-[#4F74BC]">
              <svg
                viewBox="0 0 16 14"
                className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-y-0.5"
                aria-hidden="true"
              >
                <polygon
                  points="8,2 14,12 2,12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.65"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </button>
        </div>
      </div>
    </footer>
  );
}
