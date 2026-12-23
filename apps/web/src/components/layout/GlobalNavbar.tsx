'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Globe,
  Search,
  User,
  X,
} from 'lucide-react';
import { GknitLogo } from '@/components/brand/GknitLogo';
import type { ServiceCategoryDto } from '@/lib/types';
import {
  CAREER_OPENINGS,
  ENTERPRISE_INDUSTRIES,
  ENTERPRISE_INSIGHTS,
  GLOBAL_REGIONS,
  NEWSROOM_ITEMS,
  type CareerRole,
  type EnterpriseIndustry,
  type InsightArticle,
  type NewsroomItem,
} from '@/lib/enterprise-data';

interface GlobalNavbarProps {
  categories: ServiceCategoryDto[];
  industries?: EnterpriseIndustry[];
  careerRoles?: CareerRole[];
  insights?: InsightArticle[];
  newsroom?: NewsroomItem[];
}

interface NavSubLink {
  label: string;
  href: string;
  badge?: string;
}

interface NavMenuSection {
  id: string;
  label: string;
  href: string;
  primaryHeading: string;
  primaryLinks: NavSubLink[];
  secondaryHeading: string;
  secondaryLinks: NavSubLink[];
  tertiaryHeading: string;
  tertiaryLinks: NavSubLink[];
}

const APPLE_EASE = [0.22, 1, 0.36, 1] as const;
const REGION_STORAGE_KEY = 'gknit_selected_region';

export function GlobalNavbar({
  categories,
  industries,
  careerRoles,
  insights,
  newsroom,
}: GlobalNavbarProps) {
  const liveIndustries = industries ?? ENTERPRISE_INDUSTRIES;
  const liveCareerRoles = careerRoles ?? CAREER_OPENINGS;
  const liveInsights = insights ?? ENTERPRISE_INSIGHTS;
  const liveNewsroom = newsroom ?? NEWSROOM_ITEMS;
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [activeDesktopMenu, setActiveDesktopMenu] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [regionOpen, setRegionOpen] = useState(false);
  const [selectedRegionCode, setSelectedRegionCode] = useState<string>('IN-EN');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSubmenuId, setMobileSubmenuId] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const searchInputRef = useRef<HTMLInputElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastFocusAtRef = useRef<number>(0);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(REGION_STORAGE_KEY);
      if (saved && GLOBAL_REGIONS.some((r) => r.code === saved)) {
        setSelectedRegionCode(saved);
      }
    } catch {
      // Ignore storage access errors in restricted modes
    }
  }, []);

  const handleSelectRegion = useCallback((code: string) => {
    setSelectedRegionCode(code);
    try {
      window.localStorage.setItem(REGION_STORAGE_KEY, code);
    } catch {
      // Ignore storage access errors
    }
    setRegionOpen(false);
  }, []);

  const currentRegion = useMemo(
    () => GLOBAL_REGIONS.find((r) => r.code === selectedRegionCode) ?? GLOBAL_REGIONS[0],
    [selectedRegionCode]
  );

  // Cognizant.com/in/en enterprise navigation architecture delivered in Apple.com frosted curtains
  const navSections = useMemo<NavMenuSection[]>(() => {
    const featuredServices: NavSubLink[] = categories
      .flatMap((cat) =>
        cat.services.slice(0, 2).map((svc) => ({
          label: svc.name,
          href: `/solutions/${cat.slug}#${svc.slug}`,
        }))
      )
      .slice(0, 6);

    return [
      {
        id: 'industries',
        label: 'Industries',
        href: '/industries',
        primaryHeading: 'Explore Industries',
        primaryLinks: [
          { label: 'All Industries Overview', href: '/industries' },
          ...liveIndustries.map((ind) => ({
            label: ind.name,
            href: `/industries/${ind.slug}`,
          })),
        ],
        secondaryHeading: 'Transformation Themes',
        secondaryLinks: [
          { label: 'Omnichannel Retail & UPI Commerce', href: '/industries/retail-d2c-commerce' },
          { label: 'Financial Voice & CRM Workflows', href: '/industries/financial-services' },
          { label: 'Dealer & Field Force Digitization', href: '/industries/manufacturing-distribution' },
          { label: 'Real-Time Property Lead Engines', href: '/industries/real-estate-infrastructure' },
        ],
        tertiaryHeading: 'Industry Tools',
        tertiaryLinks: [
          { label: 'Digital Readiness Assessment', href: '/#readiness-assessment' },
          { label: 'Digital Readiness Check', href: '/#readiness-assessment' },
          { label: 'Speak with an Industry Architect', href: '/contact?intent=industry-consultation' },
        ],
      },
      {
        id: 'services',
        label: 'Services',
        href: '/solutions',
        primaryHeading: 'Explore Services',
        primaryLinks: [
          { label: 'All Capabilities Overview', href: '/solutions' },
          ...categories.map((cat) => ({
            label: cat.name,
            href: `/solutions/${cat.slug}`,
          })),
        ],
        secondaryHeading: 'Featured Capabilities',
        secondaryLinks:
          featuredServices.length > 0
            ? featuredServices
            : [
              { label: 'Web & Ecommerce Engineering', href: '/solutions/digital-growth' },
              { label: 'Official WhatsApp Business API', href: '/solutions/whatsapp-automation' },
              { label: 'Cloud Telephony & SIP Trunks', href: '/solutions/cloud-voice' },
              { label: 'LeadMithra CRM Integration', href: '/solutions/crm-lead-management' },
            ],
        tertiaryHeading: 'Quick Actions',
        tertiaryLinks: [
          { label: 'All Services', href: '/solutions' },
          { label: 'Custom Software Engineering', href: '/solutions/crm-lead-management#custom-software-development' },
          { label: 'Start a Project (RFP)', href: '/contact?intent=start-project' },
          { label: '+91 9442946688', href: 'tel:+919442946688' },
        ],
      },
      {
        id: 'insights',
        label: 'Insights',
        href: '/insights',
        primaryHeading: 'Latest Thinking',
        primaryLinks: [
          { label: 'Insights & Research Hub', href: '/insights' },
          ...liveInsights.map((art) => ({
            label: art.title.length > 52 ? `${art.title.slice(0, 52)}…` : art.title,
            href: `/insights/${art.slug}`,
          })),
        ],
        secondaryHeading: 'Browse by Practice',
        secondaryLinks: [
          { label: 'AI & WhatsApp Automation', href: '/insights?category=AI+%26+Automation' },
          { label: 'Cloud Voice & Telephony', href: '/insights?category=Cloud+Voice' },
          { label: 'Digital Commerce & Web', href: '/insights?category=Digital+Commerce' },
          { label: 'CRM & Growth Strategy', href: '/insights?category=CRM+Strategy' },
        ],
        tertiaryHeading: 'Interactive Tools',
        tertiaryLinks: [
          { label: 'Digital Readiness Assessment', href: '/insights#readiness-assessment' },
          { label: 'Client Case Highlights', href: '/#case-studies' },
          { label: 'Subscribe to Insights', href: '/#footer-newsletter' },
        ],
      },
      {
        id: 'careers',
        label: 'Careers',
        href: '/careers',
        primaryHeading: 'Careers at GKNIT',
        primaryLinks: [
          { label: 'Explore All Open Roles', href: '/careers#open-roles' },
          { label: 'Engineering & Full-Stack', href: '/careers?dept=Engineering#open-roles' },
          { label: 'Automation & WhatsApp API', href: '/careers?dept=Automation+%26+AI#open-roles' },
          { label: 'Cloud Telephony & SIP', href: '/careers?dept=Cloud+Telephony#open-roles' },
          { label: 'Design, Media & Growth', href: '/careers?dept=Design+%26+Media#open-roles' },
        ],
        secondaryHeading: 'Programs & Culture',
        secondaryLinks: [
          { label: 'Early Careers & Campus Track', href: '/careers#early-careers' },
          { label: 'Life at GKNIT Dharmapuri HQ', href: '/about' },
          { label: 'Hybrid & Remote India Roles', href: '/careers?mode=Hybrid+%28Tamil+Nadu%29#open-roles' },
        ],
        tertiaryHeading: 'Hiring Desk',
        tertiaryLinks: [
          { label: 'Submit General Application', href: '/careers#apply-general' },
          { label: 'About Our Engineering Team', href: '/about' },
        ],
      },
      {
        id: 'newsroom',
        label: 'Newsroom',
        href: '/newsroom',
        primaryHeading: 'Newsroom',
        primaryLinks: [
          { label: 'All Newsroom Updates', href: '/newsroom' },
          { label: 'Press Releases', href: '/newsroom?tab=Press+Release' },
          { label: 'Product Announcements', href: '/newsroom?tab=Product+Update' },
        ],
        secondaryHeading: 'Featured Briefings',
        secondaryLinks: liveNewsroom.slice(0, 3).map((item) => ({
          label: item.title.length > 54 ? `${item.title.slice(0, 54)}…` : item.title,
          href: `/newsroom#${item.slug}`,
        })),
        tertiaryHeading: 'Media & Press',
        tertiaryLinks: [
          { label: 'Media Inquiries', href: '/contact?intent=media-press' },
          { label: 'About GKNIT', href: '/about' },
        ],
      },
      {
        id: 'about',
        label: 'About',
        href: '/about',
        primaryHeading: 'About GKNIT',
        primaryLinks: [
          { label: 'Company Overview', href: '/about' },
          { label: 'Official Letterpad', href: '/letterpad' },
          { label: 'Connected Engineering Model', href: '/about#how-we-work' },
          { label: 'Contact & Regional HQ', href: '/contact' },
        ],
        secondaryHeading: 'Trust & Governance',
        secondaryLinks: [
          { label: 'Privacy Policy', href: '/privacy-policy' },
          { label: 'Terms & Conditions', href: '/terms-and-conditions' },
        ],
        tertiaryHeading: 'Direct Channels',
        tertiaryLinks: [
          { label: 'sales@gknit.co.in', href: 'mailto:sales@gknit.co.in' },
          { label: '+91 9442946688', href: 'tel:+919442946688' },
          { label: 'Dharmapuri, Tamil Nadu, India', href: '/contact#direct-contact' },
        ],
      },
    ];
  }, [categories]);

  const activeDesktopSection = useMemo(
    () => navSections.find((s) => s.id === activeDesktopMenu) ?? null,
    [navSections, activeDesktopMenu]
  );

  const activeMobileSection = useMemo(
    () => navSections.find((s) => s.id === mobileSubmenuId) ?? null,
    [navSections, mobileSubmenuId]
  );

  const clearTimers = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
  }, []);

  const closeAllMenus = useCallback(() => {
    clearTimers();
    if (typeof document !== 'undefined') {
      document.body.style.overflow = '';
    }
    setActiveDesktopMenu(null);
    setSearchOpen(false);
    setRegionOpen(false);
    setMobileOpen(false);
    setMobileSubmenuId(null);
  }, [clearTimers]);

  const handleNavLinkClick = useCallback(
    (href: string) => {
      closeAllMenus();
      const hashIndex = href.indexOf('#');
      if (hashIndex === -1) return;
      const targetPath = href.slice(0, hashIndex).split('?')[0] || '/';
      const hashId = href.slice(hashIndex + 1);
      if (hashId && targetPath === pathname) {
        window.setTimeout(() => {
          const el = document.getElementById(hashId);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 80);
      }
    },
    [closeAllMenus, pathname]
  );

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleDesktopClose = useCallback(() => {
    clearTimers();
    closeTimerRef.current = setTimeout(() => {
      setActiveDesktopMenu(null);
    }, 130);
  }, [clearTimers]);

  const openDesktopMenu = useCallback(
    (id: string) => {
      // Never auto-open mega-menu when switching back from another system app or while unfocused
      if (typeof document !== 'undefined' && !document.hasFocus()) return;
      if (Date.now() - lastFocusAtRef.current < 400) return;

      clearCloseTimer();
      if (openTimerRef.current) {
        clearTimeout(openTimerRef.current);
        openTimerRef.current = null;
      }

      // If a menu is already open, switch immediately; otherwise require 160ms deliberate hover intent
      if (activeDesktopMenu !== null) {
        setSearchOpen(false);
        setRegionOpen(false);
        setActiveDesktopMenu(id);
      } else {
        openTimerRef.current = setTimeout(() => {
          if (typeof document !== 'undefined' && !document.hasFocus()) return;
          setSearchOpen(false);
          setRegionOpen(false);
          setActiveDesktopMenu(id);
          openTimerRef.current = null;
        }, 160);
      }
    },
    [activeDesktopMenu, clearCloseTimer]
  );

  // Close menus & record focus timestamp when switching between system apps / browser tabs
  useEffect(() => {
    const onBlur = () => {
      clearTimers();
      setActiveDesktopMenu(null);
      setRegionOpen(false);
    };
    const onFocus = () => {
      lastFocusAtRef.current = Date.now();
      clearTimers();
      setActiveDesktopMenu(null);
    };
    const onVisibility = () => {
      if (document.hidden) {
        onBlur();
      } else {
        onFocus();
      }
    };

    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      clearTimers();
    };
  }, [clearTimers]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    closeAllMenus();
  }, [pathname, closeAllMenus]);

  useEffect(() => {
    if (searchOpen) {
      const id = setTimeout(() => searchInputRef.current?.focus(), 80);
      return () => clearTimeout(id);
    }
    setQuery('');
  }, [searchOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (mobileOpen && mobileSubmenuId) {
          setMobileSubmenuId(null);
        } else {
          closeAllMenus();
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setActiveDesktopMenu(null);
        setRegionOpen(false);
        setMobileOpen(false);
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeAllMenus, mobileOpen, mobileSubmenuId]);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  useEffect(() => () => clearCloseTimer(), [clearCloseTimer]);

  // Unified enterprise search across Services, Industries, Insights, Careers & Newsroom
  const searchResults = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (trimmed.length < 2) return null;

    const matchedCategories = categories.filter(
      (c) =>
        c.name.toLowerCase().includes(trimmed) ||
        c.description.toLowerCase().includes(trimmed) ||
        c.tagline.toLowerCase().includes(trimmed)
    );

    const matchedServices = categories
      .flatMap((c) =>
        c.services.map((s) => ({
          ...s,
          categorySlug: c.slug,
          categoryName: c.name,
        }))
      )
      .filter(
        (s) =>
          s.name.toLowerCase().includes(trimmed) ||
          s.shortDescription.toLowerCase().includes(trimmed)
      )
      .slice(0, 6);

    const matchedIndustries = liveIndustries.filter(
      (ind) =>
        ind.name.toLowerCase().includes(trimmed) ||
        ind.summary.toLowerCase().includes(trimmed) ||
        ind.headline.toLowerCase().includes(trimmed)
    ).slice(0, 4);

    const matchedInsights = liveInsights.filter(
      (art) =>
        art.title.toLowerCase().includes(trimmed) ||
        art.category.toLowerCase().includes(trimmed) ||
        art.summary.toLowerCase().includes(trimmed)
    ).slice(0, 4);

    const matchedRoles = liveCareerRoles.filter(
      (role) =>
        role.title.toLowerCase().includes(trimmed) ||
        role.department.toLowerCase().includes(trimmed) ||
        role.skills.some((sk) => sk.toLowerCase().includes(trimmed))
    ).slice(0, 3);

    const matchedNews = liveNewsroom.filter(
      (item) =>
        item.title.toLowerCase().includes(trimmed) ||
        item.category.toLowerCase().includes(trimmed) ||
        item.summary.toLowerCase().includes(trimmed)
    ).slice(0, 3);

    const total =
      matchedCategories.length +
      matchedServices.length +
      matchedIndustries.length +
      matchedInsights.length +
      matchedRoles.length +
      matchedNews.length;

    return {
      total,
      matchedCategories,
      matchedServices,
      matchedIndustries,
      matchedInsights,
      matchedRoles,
      matchedNews,
    };
  }, [query, categories]);

  const anyDesktopOverlayOpen = Boolean(activeDesktopSection) || searchOpen || regionOpen;
  const anyOverlayOpen = anyDesktopOverlayOpen || mobileOpen;

  const barBg = anyOverlayOpen
    ? 'bg-[#f8fafc] text-[#1d1d1f] border-b border-black/8'
    : scrolled
      ? 'bg-[#f8fafc]/92 text-[#1d1d1f] border-b border-black/8 backdrop-blur-md'
      : 'bg-[#f8fafc]/95 text-[#1d1d1f] border-b border-black/6 backdrop-blur-md';

  const isRouteActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div onMouseLeave={scheduleDesktopClose}>
      {/* =====================================================================
          APPLE.COM EXACT SLIM FROSTED GLOBAL NAVBAR (48px mobile / 44px desktop)
      ===================================================================== */}
      <header
        className={`fixed top-0 inset-x-0 z-70 h-12 lg:h-11 transition-colors duration-200 ${barBg}`}
      >
        <nav
          aria-label="Global Navigation"
          className="flex h-full w-full items-center justify-between px-4 sm:px-8 lg:px-12 xl:px-16"
        >
          {/* Left slot: GKNIT Logo (crossfades to Back chevron inside mobile submenu) */}
          <div className="relative flex items-center h-full min-w-9 shrink-0">
            <AnimatePresence mode="wait" initial={false}>
              {mobileOpen && activeMobileSection ? (
                <motion.button
                  key="mobile-back"
                  type="button"
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.18, ease: APPLE_EASE }}
                  onClick={() => setMobileSubmenuId(null)}
                  aria-label="Back to main menu"
                  className="lg:hidden -ml-2 flex h-9 w-9 items-center justify-center rounded-full text-[#1d1d1f] opacity-85 hover:opacity-100 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2f78c4]"
                >
                  <ChevronLeft className="h-5 w-5 stroke-[1.75]" />
                </motion.button>
              ) : (
                <motion.div
                  key="brand-logo"
                  initial={false}
                  animate={{
                    opacity: mobileOpen ? 0 : 1,
                    pointerEvents: mobileOpen ? 'none' : 'auto',
                  }}
                  transition={{ duration: 0.16 }}
                  className="flex items-center"
                >
                  <a
                    href="/"
                    aria-label="GKNIT Home"
                    onClick={(event) => {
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
                      closeAllMenus();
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
                    }}
                    className="flex items-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2f78c4] rounded-md"
                  >
                    <GknitLogo variant="light" size="sm" />
                  </a>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Desktop Center Navigation — Pure Apple.com 12px text rhythm (6 balanced items) */}
          <ul className="hidden lg:flex items-center justify-center gap-8 xl:gap-10 h-full">
            {navSections.map((section) => {
              const active = isRouteActive(section.href);
              const isOpen = activeDesktopMenu === section.id;

              return (
                <li
                  key={section.id}
                  onMouseEnter={() => openDesktopMenu(section.id)}
                  className="h-full flex items-center"
                >
                  <Link
                    href={section.href}
                    prefetch={true}
                    onClick={closeAllMenus}
                    onFocus={() => openDesktopMenu(section.id)}
                    aria-expanded={isOpen}
                    className={`px-2 py-1 text-[14px] lg:text-[15px] tracking-[-0.01em] whitespace-nowrap transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2f78c4] rounded ${active || isOpen
                        ? 'text-[#1d1d1f] font-semibold'
                        : 'text-[#1d1d1f]/80 font-medium hover:text-[#1d1d1f]'
                      }`}
                  >
                    {section.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Right slot: Search + Region Selector (IN-EN) + Apple 2-Line Hamburger */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <motion.button
              type="button"
              animate={{
                opacity: mobileOpen ? 0 : 0.82,
                scale: mobileOpen ? 0.92 : 1,
                pointerEvents: mobileOpen ? 'none' : 'auto',
              }}
              whileHover={{ opacity: 1 }}
              transition={{ duration: 0.16 }}
              onClick={() => {
                setActiveDesktopMenu(null);
                setRegionOpen(false);
                setMobileOpen(false);
                setMobileSubmenuId(null);
                setSearchOpen((prev) => !prev);
              }}
              aria-label="Search GKNIT"
              aria-expanded={searchOpen}
              title="Search (Ctrl+K)"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#1d1d1f] hover:bg-black/[0.045] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2f78c4]"
            >
              {searchOpen ? (
                <X className="h-[15px] w-[15px] stroke-[1.8]" />
              ) : (
                <Search className="h-[15px] w-[15px] stroke-[1.8]" />
              )}
            </motion.button>

            <motion.button
              type="button"
              animate={{
                opacity: mobileOpen ? 0 : 0.85,
                scale: mobileOpen ? 0.92 : 1,
                pointerEvents: mobileOpen ? 'none' : 'auto',
              }}
              whileHover={{ opacity: 1 }}
              transition={{ duration: 0.16 }}
              onClick={() => {
                setActiveDesktopMenu(null);
                setSearchOpen(false);
                setMobileOpen(false);
                setMobileSubmenuId(null);
                setRegionOpen((prev) => !prev);
              }}
              aria-label="Select Country or Region"
              aria-expanded={regionOpen}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium tracking-[-0.01em] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2f78c4] ${regionOpen
                  ? 'bg-[#000048] text-white'
                  : 'text-[#1d1d1f]/80 hover:bg-black/[0.045] hover:text-[#1d1d1f]'
                }`}
            >
              <Globe className="h-[13.5px] w-[13.5px] stroke-[1.8]" />
              <span className="hidden sm:inline">{currentRegion.code}</span>
            </motion.button>

            <Link
              href="/account"
              aria-label="Account & Profile"
              title="Account & Profile"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#1d1d1f]/80 hover:bg-black/[0.045] hover:text-[#1d1d1f] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2f78c4]"
            >
              <User className="h-[15px] w-[15px] stroke-[1.8]" />
            </Link>

            {/* Signature 2-Line Hamburger that smoothly morphs into X */}
            <button
              type="button"
              onClick={() => {
                setSearchOpen(false);
                setRegionOpen(false);
                setActiveDesktopMenu(null);
                if (mobileOpen) {
                  setMobileOpen(false);
                  setMobileSubmenuId(null);
                } else {
                  setMobileOpen(true);
                }
              }}
              aria-label={mobileOpen ? 'Close Menu' : 'Open Menu'}
              aria-expanded={mobileOpen}
              aria-controls="gknit-mobile-drawer"
              className="lg:hidden relative flex h-9 w-9 items-center justify-center rounded-full text-[#1d1d1f] opacity-90 hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2f78c4]"
            >
              <span className="sr-only">{mobileOpen ? 'Close Menu' : 'Open Menu'}</span>
              <span
                className={`absolute h-[1.4px] w-[17px] rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${mobileOpen ? 'translate-y-0 rotate-45' : '-translate-y-[3.5px]'
                  }`}
              />
              <span
                className={`absolute h-[1.4px] w-[17px] rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${mobileOpen ? 'translate-y-0 -rotate-45' : 'translate-y-[3.5px]'
                  }`}
              />
            </button>
          </div>
        </nav>
      </header>

      {/* =====================================================================
          APPLE.COM BLURRED PAGE BACKDROP (for Desktop Mega-Menu, Search, Region)
      ===================================================================== */}
      <AnimatePresence>
        {anyDesktopOverlayOpen && (
          <motion.div
            key="desktop-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={closeAllMenus}
            aria-hidden="true"
            className="fixed inset-0 top-12 lg:top-11 z-55 bg-black/28 backdrop-blur-sm"
          />
        )}
      </AnimatePresence>

      {/* =====================================================================
          DESKTOP APPLE.COM FULL-WIDTH FROSTED MEGA-MENU CURTAIN
      ===================================================================== */}
      <AnimatePresence>
        {activeDesktopSection && (
          <motion.div
            key="desktop-curtain"
            onMouseEnter={clearCloseTimer}
            onMouseLeave={scheduleDesktopClose}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: APPLE_EASE }}
            className="hidden lg:block fixed top-11 inset-x-0 z-60 border-b border-black/8 bg-[#f8fafc] text-[#1d1d1f] shadow-[0_24px_54px_rgba(0,0,0,0.14)]"
          >
            <motion.div
              key={activeDesktopSection.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: APPLE_EASE }}
              className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 pt-10 pb-12 grid grid-cols-12 gap-8 lg:gap-10"
            >
              {/* Primary Column */}
              <div className="col-span-4">
                <p className="text-[13.5px] font-medium text-[#6e6e73] mb-4">
                  {activeDesktopSection.primaryHeading}
                </p>
                <ul className="space-y-2.5">
                  {activeDesktopSection.primaryLinks.map((item) => (
                    <li key={`${item.href}-${item.label}`}>
                      <Link
                        href={item.href}
                        onClick={() => handleNavLinkClick(item.href)}
                        className="block text-[22px] lg:text-[24px] font-semibold tracking-[-0.025em] leading-[1.25] text-[#1d1d1f] hover:text-[#0066cc] transition-colors"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Secondary Column — Same Size as Left */}
              <div className="col-span-4">
                <p className="text-[13.5px] font-medium text-[#6e6e73] mb-4">
                  {activeDesktopSection.secondaryHeading}
                </p>
                <ul className="space-y-2.5">
                  {activeDesktopSection.secondaryLinks.map((item) => (
                    <li key={`${item.href}-${item.label}`}>
                      <Link
                        href={item.href}
                        onClick={() => handleNavLinkClick(item.href)}
                        className="block text-[22px] lg:text-[24px] font-semibold tracking-[-0.025em] leading-[1.25] text-[#1d1d1f] hover:text-[#0066cc] transition-colors"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Tertiary Column — Same Size as Left */}
              <div className="col-span-4">
                <p className="text-[13.5px] font-medium text-[#6e6e73] mb-4">
                  {activeDesktopSection.tertiaryHeading}
                </p>
                <ul className="space-y-2.5">
                  {activeDesktopSection.tertiaryLinks.map((item) => {
                    const isExternalProtocol =
                      item.href.startsWith('tel:') || item.href.startsWith('mailto:');
                    return (
                      <li key={`${item.href}-${item.label}`}>
                        {isExternalProtocol ? (
                          <a
                            href={item.href}
                            className="block text-[22px] lg:text-[24px] font-semibold tracking-[-0.025em] leading-[1.25] text-[#1d1d1f] hover:text-[#0066cc] transition-colors"
                          >
                            {item.label}
                          </a>
                        ) : (
                          <Link
                            href={item.href}
                            onClick={() => handleNavLinkClick(item.href)}
                            className="block text-[22px] lg:text-[24px] font-semibold tracking-[-0.025em] leading-[1.25] text-[#1d1d1f] hover:text-[#0066cc] transition-colors"
                          >
                            {item.label}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =====================================================================
          APPLE.COM SEARCH CURTAIN (Full Enterprise Catalog Search)
      ===================================================================== */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            key="search-curtain"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: APPLE_EASE }}
            className="fixed top-12 lg:top-11 inset-x-0 z-60 max-h-[calc(100dvh-48px)] lg:max-h-[calc(100dvh-44px)] overflow-y-auto border-b border-black/8 bg-[#f8fafc] text-[#1d1d1f] shadow-[0_24px_54px_rgba(0,0,0,0.14)]"
          >
            <div className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 py-8 sm:py-10">
              <div className="flex items-center gap-3 pb-3.5 border-b border-black/8">
                <Search className="h-5 w-5 shrink-0 text-[#6e6e73]" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search services, industries, insights, or careers"
                  aria-label="Search GKNIT"
                  className="w-full bg-transparent text-[20px] sm:text-[24px] font-semibold tracking-[-0.02em] text-[#1d1d1f] placeholder:text-[#86868b] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="rounded-full bg-black/6 px-3 py-1 text-[12px] font-medium text-[#1d1d1f] hover:bg-black/10"
                  >
                    Clear
                  </button>
                )}
              </div>

              {!searchResults ? (
                <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-8">
                  <div>
                    <p className="text-[12px] text-[#6e6e73] mb-3.5">Quick Links</p>
                    <ul className="space-y-2.5 text-[14px] font-medium">
                      {[
                        { label: 'Industries We Serve', href: '/industries' },
                        { label: 'All Technology Services', href: '/solutions' },
                        { label: 'Insights & Research Hub', href: '/insights' },
                        { label: 'Digital Readiness Assessment', href: '/#readiness-assessment' },
                        { label: 'Careers at GKNIT', href: '/careers' },
                        { label: 'Newsroom', href: '/newsroom' },
                      ].map((link) => (
                        <li key={link.href}>
                          <Link
                            href={link.href}
                            prefetch={true}
                            onClick={closeAllMenus}
                            className="inline-flex items-center gap-2.5 text-[#1d1d1f] hover:text-[#0066cc] transition-colors"
                          >
                            <ArrowRight className="h-3.5 w-3.5 text-[#86868b]" />
                            <span>{link.label}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="text-[12px] text-[#6e6e73] mb-3.5">Core Solution Pillars</p>
                    <ul className="space-y-2.5 text-[14px] font-medium">
                      {categories.map((cat) => (
                        <li key={cat.slug}>
                          <Link
                            href={`/solutions/${cat.slug}`}
                            prefetch={true}
                            onClick={closeAllMenus}
                            className="inline-flex items-center gap-2.5 text-[#1d1d1f] hover:text-[#0066cc] transition-colors"
                          >
                            <ArrowRight className="h-3.5 w-3.5 text-[#86868b]" />
                            <span>{cat.name}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : searchResults.total === 0 ? (
                <p className="mt-6 text-[14px] text-[#6e6e73]">
                  No matches for &ldquo;{query}&rdquo;. Try searching for WhatsApp, IVR, LeadMithra, Ecommerce, or Engineer.
                </p>
              ) : (
                <div className="mt-7 space-y-6">
                  {(searchResults.matchedCategories.length > 0 ||
                    searchResults.matchedServices.length > 0) && (
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#86868b] mb-2">
                          Services &amp; Capabilities
                        </p>
                        <div className="space-y-1.5">
                          {searchResults.matchedCategories.map((c) => (
                            <Link
                              key={c.id}
                              href={`/solutions/${c.slug}`}
                              prefetch={true}
                              onClick={closeAllMenus}
                              className="flex items-center justify-between rounded-xl px-3 py-2.5 hover:bg-black/[0.045] transition-colors"
                            >
                              <span className="text-[15px] font-semibold">{c.name}</span>
                              <span className="text-[12px] text-[#6e6e73]">{c.tagline}</span>
                            </Link>
                          ))}
                          {searchResults.matchedServices.map((s) => (
                            <Link
                              key={s.id}
                              href={`/solutions/${s.categorySlug}#${s.slug}`}
                              prefetch={true}
                              onClick={closeAllMenus}
                              className="block rounded-xl px-3 py-2.5 hover:bg-black/[0.045] transition-colors"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[14px] font-medium">{s.name}</span>
                                <span className="text-[11px] text-[#0066cc]">{s.categoryName}</span>
                              </div>
                              <p className="text-[12px] text-[#6e6e73] line-clamp-1">
                                {s.shortDescription}
                              </p>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                  {searchResults.matchedIndustries.length > 0 && (
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#86868b] mb-2">
                        Industries
                      </p>
                      <div className="space-y-1.5">
                        {searchResults.matchedIndustries.map((ind) => (
                          <Link
                            key={ind.slug}
                            href={`/industries/${ind.slug}`}
                            prefetch={true}
                            onClick={closeAllMenus}
                            className="block rounded-xl px-3 py-2.5 hover:bg-black/[0.045] transition-colors"
                          >
                            <span className="text-[14px] font-medium">{ind.name}</span>
                            <p className="text-[12px] text-[#6e6e73] line-clamp-1">{ind.summary}</p>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.matchedInsights.length > 0 && (
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#86868b] mb-2">
                        Insights &amp; Research
                      </p>
                      <div className="space-y-1.5">
                        {searchResults.matchedInsights.map((art) => (
                          <Link
                            key={art.slug}
                            href={`/insights/${art.slug}`}
                            prefetch={true}
                            onClick={closeAllMenus}
                            className="block rounded-xl px-3 py-2.5 hover:bg-black/[0.045] transition-colors"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[14px] font-medium">{art.title}</span>
                              <span className="text-[11px] text-[#0066cc] shrink-0">{art.type}</span>
                            </div>
                            <p className="text-[12px] text-[#6e6e73] line-clamp-1">{art.summary}</p>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.matchedRoles.length > 0 && (
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#86868b] mb-2">
                        Careers
                      </p>
                      <div className="space-y-1.5">
                        {searchResults.matchedRoles.map((role) => (
                          <Link
                            key={role.id}
                            href={`/careers?role=${encodeURIComponent(role.slug)}`}
                            prefetch={true}
                            onClick={closeAllMenus}
                            className="flex items-center justify-between rounded-xl px-3 py-2.5 hover:bg-black/[0.045] transition-colors"
                          >
                            <span className="text-[14px] font-medium">{role.title}</span>
                            <span className="text-[12px] text-[#6e6e73]">{role.workMode}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.matchedNews.length > 0 && (
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#86868b] mb-2">
                        Newsroom &amp; Events
                      </p>
                      <div className="space-y-1.5">
                        {searchResults.matchedNews.map((item) => (
                          <Link
                            key={item.id}
                            href={`/newsroom#${item.slug}`}
                            prefetch={true}
                            onClick={closeAllMenus}
                            className="flex items-center justify-between rounded-xl px-3 py-2.5 hover:bg-black/[0.045] transition-colors"
                          >
                            <span className="text-[14px] font-medium">{item.title}</span>
                            <span className="text-[11px] text-[#0066cc] shrink-0">{item.category}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =====================================================================
          APPLE.COM STYLE REGION & DELIVERY DESK CURTAIN (Cognizant IN-EN Portal)
      ===================================================================== */}
      <AnimatePresence>
        {regionOpen && (
          <motion.div
            key="region-curtain"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: APPLE_EASE }}
            className="fixed top-12 lg:top-11 inset-x-0 z-60 max-h-[calc(100dvh-48px)] overflow-y-auto border-b border-black/8 bg-[#f8fafc] text-[#1d1d1f] shadow-[0_24px_54px_rgba(0,0,0,0.14)]"
          >
            <div className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 py-8 sm:py-10">
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 pb-6 border-b border-black/8">
                <div>
                  <p className="text-[12px] text-[#6e6e73]">Global Locations &amp; Delivery Desks</p>
                  <h2 className="mt-1 text-[22px] sm:text-[26px] font-semibold tracking-[-0.025em] text-[#1d1d1f]">
                    Select your region
                  </h2>
                </div>
                <p className="text-[12px] text-[#6e6e73]">
                  Active portal: <strong className="text-[#1d1d1f]">{currentRegion.label}</strong> ·{' '}
                  {currentRegion.currency}
                </p>
              </div>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {GLOBAL_REGIONS.map((region) => {
                  const isSelected = region.code === currentRegion.code;
                  return (
                    <button
                      key={region.code}
                      type="button"
                      onClick={() => handleSelectRegion(region.code)}
                      className={`text-left rounded-2xl border p-4 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2f78c4] ${isSelected
                          ? 'border-[#2f78c4] bg-[#2f78c4]/5'
                          : 'border-black/8 bg-white hover:border-black/20'
                        }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0066cc]">
                          {region.code}
                        </span>
                        {isSelected && (
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#2f78c4] text-white">
                            <Check className="h-3 w-3 stroke-[2.5]" />
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-[15px] font-semibold text-[#1d1d1f]">
                        {region.label}
                      </p>
                      <p className="mt-1 text-[12px] text-[#6e6e73] leading-relaxed">
                        {region.description}
                      </p>
                      <div className="mt-3 pt-2.5 border-t border-black/6 text-[11px] text-[#6e6e73] space-y-0.5">
                        <p className="font-medium text-[#1d1d1f]">{region.hub}</p>
                        <p>
                          {region.timezone} · {region.currency}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =====================================================================
          APPLE.COM FULL-SCREEN MOBILE & TABLET MENU WITH SMOOTH DRILL-DOWN
      ===================================================================== */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="gknit-mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation"
            initial={{ clipPath: 'inset(0% 0% 100% 0%)', opacity: 0.96 }}
            animate={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 }}
            exit={{ clipPath: 'inset(0% 0% 100% 0%)', opacity: 0.96 }}
            transition={{ duration: 0.34, ease: [0.4, 0, 0.2, 1] }}
            className="lg:hidden fixed inset-0 z-65 h-dvh overflow-y-auto overflow-x-hidden pt-12 bg-[#f8fafc] text-[#1d1d1f]"
          >
            <div className="mx-auto max-w-[640px] px-7 sm:px-10 pt-6 pb-16">
              <AnimatePresence mode="wait" initial={false}>
                {!activeMobileSection ? (
                  <motion.div
                    key="mobile-root"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.22, ease: APPLE_EASE }}
                  >
                    <ul className="space-y-1">
                      {navSections.map((section) => {
                        const active = isRouteActive(section.href);
                        return (
                          <li key={section.id}>
                            <button
                              type="button"
                              onClick={() => setMobileSubmenuId(section.id)}
                              className={`group flex w-full items-center justify-between py-2.5 text-left transition-colors ${active ? 'text-[#0066cc]' : 'text-[#1d1d1f] hover:text-[#0066cc]'
                                }`}
                            >
                              <span className="text-[26px] sm:text-[28px] font-semibold tracking-[-0.025em] leading-tight">
                                {section.label}
                              </span>
                              <ChevronRight className="h-5 w-5 shrink-0 stroke-[2] opacity-40 group-hover:opacity-90 group-hover:translate-x-0.5 transition-all" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>

                    <div className="mt-8 pt-6 border-t border-black/8 space-y-3">
                      <button
                        type="button"
                        onClick={() => {
                          setMobileOpen(false);
                          setRegionOpen(true);
                        }}
                        className="inline-flex items-center gap-2 rounded-full border border-black/12 bg-white px-4 py-2 text-[13px] font-medium text-[#1d1d1f]"
                      >
                        <Globe className="h-4 w-4 text-[#0066cc]" />
                        <span>
                          {currentRegion.label} ({currentRegion.code})
                        </span>
                      </button>

                      <div className="flex flex-wrap gap-3 pt-2">
                        <Link
                          href="/contact"
                          onClick={closeAllMenus}
                          className="inline-flex items-center justify-center rounded-full bg-[#0071e3] hover:bg-[#0077ed] px-5 py-2.5 text-[14px] font-normal text-white transition-colors"
                        >
                          Contact Us
                        </Link>
                        <a
                          href="tel:+919442946688"
                          className="inline-flex items-center justify-center rounded-full border border-[#0071e3] px-5 py-2.5 text-[14px] font-normal text-[#0071e3] hover:bg-[#0071e3] hover:text-white transition-colors"
                        >
                          +91 9442946688
                        </a>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key={`mobile-sub-${activeMobileSection.id}`}
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 24 }}
                    transition={{ duration: 0.22, ease: APPLE_EASE }}
                    className="space-y-8"
                  >
                    <div>
                      <p className="text-[12px] font-normal text-[#6e6e73] mb-3">
                        {activeMobileSection.primaryHeading}
                      </p>
                      <ul className="space-y-2.5">
                        {activeMobileSection.primaryLinks.map((item) => (
                          <li key={`${item.href}-${item.label}`}>
                            <Link
                              href={item.href}
                              onClick={() => handleNavLinkClick(item.href)}
                              className="block text-[20px] font-semibold tracking-[-0.02em] leading-snug text-[#1d1d1f] hover:text-[#0066cc]"
                            >
                              {item.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-5 border-t border-black/8">
                      <p className="text-[12px] font-normal text-[#6e6e73] mb-3">
                        {activeMobileSection.secondaryHeading}
                      </p>
                      <ul className="space-y-2.5">
                        {activeMobileSection.secondaryLinks.map((item) => (
                          <li key={`${item.href}-${item.label}`}>
                            <Link
                              href={item.href}
                              onClick={() => handleNavLinkClick(item.href)}
                              className="block text-[20px] font-semibold tracking-[-0.02em] leading-snug text-[#1d1d1f] hover:text-[#0066cc]"
                            >
                              {item.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-5 border-t border-black/8">
                      <p className="text-[12px] font-normal text-[#6e6e73] mb-3">
                        {activeMobileSection.tertiaryHeading}
                      </p>
                      <ul className="space-y-2.5">
                        {activeMobileSection.tertiaryLinks.map((item) => {
                          const isExternalProtocol =
                            item.href.startsWith('tel:') || item.href.startsWith('mailto:');
                          return (
                            <li key={`${item.href}-${item.label}`}>
                              {isExternalProtocol ? (
                                <a
                                  href={item.href}
                                  onClick={closeAllMenus}
                                  className="block text-[20px] font-semibold tracking-[-0.02em] leading-snug text-[#1d1d1f] hover:text-[#0066cc]"
                                >
                                  {item.label}
                                </a>
                              ) : (
                                <Link
                                  href={item.href}
                                  onClick={() => handleNavLinkClick(item.href)}
                                  className="block text-[20px] font-semibold tracking-[-0.02em] leading-snug text-[#1d1d1f] hover:text-[#0066cc]"
                                >
                                  {item.label}
                                </Link>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
