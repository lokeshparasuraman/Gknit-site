'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  Briefcase,
  Building2,
  ChevronRight,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Home,
  LogOut,
  Monitor,
  Newspaper,
  RefreshCw,
  Settings,
  Shield,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { GknitLogo } from '@/components/brand/GknitLogo';
import { adminFetch } from '@/lib/api';
import { ServicesTab } from './ServicesTab';
import { CareersIndustriesTab } from './CareersIndustriesTab';
import { InsightsNewsroomTab } from './InsightsNewsroomTab';
import { CmsTab } from './CmsTab';
import { SettingsTab } from './SettingsTab';
import { UsersAuditTab } from './UsersAuditTab';
import { HeroSlidesEditor } from './HeroSlidesEditor';
import { HomeSectionsEditor } from './HomeSectionsEditor';
import { MenusTab } from './MenusTab';

interface AuthMeResponse {
  user: {
    id: string;
    email: string;
    fullName: string;
    roleCode: string;
    roleName: string;
    permissions: string[];
  };
}

type TabKey =
  | 'home'
  | 'menus'
  | 'industries'
  | 'services'
  | 'insights'
  | 'careers'
  | 'newsroom'
  | 'about'
  | 'footer'
  | 'security';

const TAB_DESCRIPTIONS: Record<TabKey, string> = {
  home: 'Edit Hero carousel slides and toggle homepage sections with live preview.',
  menus: 'Rename, reorder, show/hide, add, or delete top navigation menu links live.',
  industries: 'Add, edit, or delete industry pages displayed on the website.',
  services: 'Add, edit, or delete service categories and individual service cards.',
  insights: 'Publish, edit, or delete Insights articles and research reports.',
  careers: 'Manage open roles, review applicants & resumes, and log outreach.',
  newsroom: 'Publish, edit, or delete Newsroom announcements and updates.',
  about: 'Edit About, Contact, Privacy Policy, and Terms pages live.',
  footer: 'Edit company info, phone, email, address, social links & footer.',
  security: 'Manage employee accounts, work emails, roles, passwords, and audit logs.',
};

const TAB_PREVIEW_ROUTE: Partial<Record<TabKey, string>> = {
  home: '/',
  menus: '/',
  industries: '/industries',
  services: '/solutions',
  insights: '/insights',
  careers: '/careers',
  newsroom: '/newsroom',
  about: '/about',
  footer: '/contact',
};

const APPLE_EASE = [0.22, 1, 0.36, 1] as const;

export function AdminWorkspace() {
  const router = useRouter();
  const [user, setUser] = useState<AuthMeResponse['user'] | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [mountedTabs, setMountedTabs] = useState<Set<TabKey>>(() => new Set(['home']));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showLivePreview, setShowLivePreview] = useState(true);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [previewNonce, setPreviewNonce] = useState(0);
  const [tabReady, setTabReady] = useState(false);
  const previewContainerRef = React.useRef<HTMLDivElement>(null);
  const [previewScale, setPreviewScale] = useState(0.4);

  useEffect(() => {
    if (previewDevice !== 'desktop') return;
    const el = previewContainerRef.current;
    if (!el) return;
    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setPreviewScale(Math.min(1, width / 1440));
      }
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, [previewDevice, showLivePreview, tabReady, activeTab]);

  const selectTab = (tab: TabKey) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    setMountedTabs((prev) => {
      if (prev.has(tab)) return prev;
      const next = new Set(prev);
      next.add(tab);
      return next;
    });
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      window.history.replaceState(null, '', url.toString());
    }
  };

  useEffect(() => {
    // Restore the exact admin tab from URL (?tab=...) so browser reload stays on the same route
    const validTabs: TabKey[] = [
      'home',
      'industries',
      'services',
      'insights',
      'careers',
      'newsroom',
      'about',
      'footer',
      'security',
    ];
    try {
      const param = new URLSearchParams(window.location.search).get('tab') as TabKey | null;
      if (param && validTabs.includes(param)) {
        setActiveTab(param);
        setMountedTabs((prev) => {
          if (prev.has(param)) return prev;
          const next = new Set(prev);
          next.add(param);
          return next;
        });
      }
    } catch {
      // ignore invalid URLs
    } finally {
      setTabReady(true);
    }
  }, []);

  useEffect(() => {
    // Hydrate cached admin user post-mount (zero SSR hydration mismatch + instant render)
    try {
      const raw = window.sessionStorage.getItem('gknit_admin_user');
      if (raw) {
        setUser(JSON.parse(raw) as AuthMeResponse['user']);
        setCheckingAuth(false);
      }
    } catch {
      // ignore storage errors
    }

    adminFetch<AuthMeResponse>('/api/v1/auth/me')
      .then((res) => {
        // Strictly block standard website members from ever entering the Admin Console
        if (res.user.roleCode === 'member' || (res.user.roleCode !== 'super_admin' && res.user.permissions.length === 0)) {
          try {
            window.sessionStorage.removeItem('gknit_admin_user');
          } catch {
            // ignore
          }
          router.replace('/account');
          return;
        }
        setUser(res.user);
        try {
          window.sessionStorage.setItem('gknit_admin_user', JSON.stringify(res.user));
        } catch {
          // ignore
        }
        // Warm cache for core tabs in the background so switching tabs feels instantaneous
        void Promise.allSettled([
          adminFetch('/api/v1/admin/settings'),
          adminFetch('/api/v1/admin/social-links'),
          adminFetch('/api/v1/admin/service-categories'),
          adminFetch('/api/v1/admin/pages'),
        ]);
      })
      .catch(() => {
        try {
          window.sessionStorage.removeItem('gknit_admin_user');
        } catch {
          // ignore
        }
        router.replace('/employee-login');
      })
      .finally(() => setCheckingAuth(false));
  }, [router]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const handlePortalClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    const btn = target?.closest('button:not(:disabled), a[role="button"], a[class*="rounded-full"]') as HTMLElement | null;
    if (!btn) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    // Subtle Apple-style rebound animation
    btn.removeAttribute('data-apple-pop');
    void btn.offsetWidth;
    btn.setAttribute('data-apple-pop', 'true');
    window.setTimeout(() => {
      btn.removeAttribute('data-apple-pop');
    }, 440);

    // Soft specular press halo anchored at click position
    const rect = btn.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const size = Math.max(rect.width, rect.height, 44);
    const pulse = document.createElement('span');
    pulse.className = 'apple-click-pulse';
    pulse.style.width = `${size}px`;
    pulse.style.height = `${size}px`;
    pulse.style.left = `${e.clientX ? e.clientX - rect.left : rect.width / 2}px`;
    pulse.style.top = `${e.clientY ? e.clientY - rect.top : rect.height / 2}px`;
    pulse.setAttribute('aria-hidden', 'true');
    btn.appendChild(pulse);
    window.setTimeout(() => {
      pulse.remove();
    }, 520);
  };

  async function handleLogout() {
    setMobileMenuOpen(false);
    try {
      window.sessionStorage.removeItem('gknit_admin_user');
    } catch {
      // ignore
    }
    await adminFetch('/api/v1/auth/logout', { method: 'POST' }).catch(() => undefined);
    router.replace('/employee-login');
  }

  if (checkingAuth || !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#f4f6f9]">
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, ease: APPLE_EASE }}
          className="flex flex-col items-center gap-3"
        >
          <motion.div
            animate={{ opacity: [0.75, 1, 0.75] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <GknitLogo variant="light" size="md" />
          </motion.div>
          <p className="text-[14px] text-[#6e6e73] tracking-[-0.01em]">
            Opening GKNIT Console...
          </p>
        </motion.div>
      </div>
    );
  }

  const hasPerm = (code: string) =>
    user.roleCode === 'super_admin' || user.permissions.includes(code);

  const allNavItems: Array<{
    key: TabKey;
    label: string;
    shortLabel: string;
    icon: typeof Home;
    perm: string;
  }> = [
    { key: 'home', label: 'Homepage', shortLabel: 'Home', icon: Home, perm: 'pages:read' },
    { key: 'menus', label: 'Navigation Menus', shortLabel: 'Menus', icon: FileText, perm: 'pages:read' },
    { key: 'industries', label: 'Industries', shortLabel: 'Industries', icon: Building2, perm: 'pages:read' },
    { key: 'services', label: 'Services', shortLabel: 'Services', icon: Briefcase, perm: 'services:read' },
    { key: 'insights', label: 'Insights', shortLabel: 'Insights', icon: Sparkles, perm: 'pages:read' },
    { key: 'careers', label: 'Careers & Applicants', shortLabel: 'Careers', icon: Briefcase, perm: 'pages:read' },
    { key: 'newsroom', label: 'Newsroom', shortLabel: 'Newsroom', icon: Newspaper, perm: 'pages:read' },
    { key: 'about', label: 'About & Pages', shortLabel: 'About', icon: FileText, perm: 'pages:read' },
    { key: 'footer', label: 'Footer & Contact', shortLabel: 'Footer', icon: Settings, perm: 'settings:read' },
    { key: 'security', label: 'Manage Employees', shortLabel: 'Employees', icon: Shield, perm: 'users:read' },
  ];
  const navItems = allNavItems.filter((item) => hasPerm(item.perm));
  const activeItem = navItems.find((n) => n.key === activeTab) ?? navItems[0];
  const previewRoute = TAB_PREVIEW_ROUTE[activeTab] ?? null;

  return (
    <div
      data-admin-portal="true"
      onClickCapture={handlePortalClickCapture}
      className="min-h-screen w-full overflow-x-hidden flex flex-col bg-[#f5f5f7] text-[#1d1d1f]"
    >
      {/* Apple.com-Inspired Translucent Single-Row Admin Navbar (48px mobile / 44px desktop) */}
      <header
        className={`fixed top-0 inset-x-0 z-70 h-12 lg:h-11 transition-colors duration-300 border-b ${mobileMenuOpen
          ? 'bg-white text-[#1d1d1f] border-[#d2d2d7]/80'
          : 'bg-white/85 text-[#1d1d1f] border-[#d2d2d7]/70 backdrop-blur-xl shadow-[0_1px_0_rgba(0,0,0,0.03)]'
          }`}
      >
        <nav
          aria-label="Admin Navigation"
          className="flex h-full w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8"
        >
          {/* Left: Compact GKNIT Brand */}
          <motion.div
            initial={false}
            animate={{
              opacity: mobileMenuOpen ? 0 : 1,
              pointerEvents: mobileMenuOpen ? 'none' : 'auto',
            }}
            transition={{ duration: 0.16 }}
            className="flex items-center gap-2.5 shrink-0"
          >
            <button
              type="button"
              onClick={() => selectTab('home')}
              className="flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2f78c4] rounded-md"
              aria-label="GKNIT Admin Overview"
            >
              <GknitLogo variant="light" size="sm" />
            </button>
            <span className="hidden sm:inline-block border-l border-black/15 pl-2.5 text-[11px] font-medium tracking-[-0.01em] text-[#6e6e73]">
              Admin
            </span>
          </motion.div>

          {/* Desktop Center: Crystal-Clear Apple.com Navigation (scales cleanly laptop → PC → TV) */}
          <ul className="hidden lg:flex items-center justify-center gap-4 xl:gap-6 2xl:gap-8 h-full min-w-0">
            {navItems.map((item) => {
              const active = activeTab === item.key;

              return (
                <li key={item.key} className="relative h-full flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={() => selectTab(item.key)}
                    aria-current={active ? 'page' : undefined}
                    title={item.label}
                    className={`relative h-full inline-flex items-center px-1.5 text-[13.5px] xl:text-[14.5px] tracking-[-0.01em] whitespace-nowrap transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2f78c4] rounded-sm ${active
                      ? 'font-semibold text-[#1d1d1f]'
                      : 'font-medium text-[#1d1d1f]/75 hover:text-[#1d1d1f]'
                      }`}
                  >
                    <span>{item.shortLabel}</span>
                    {active && (
                      <motion.span
                        layoutId="admin-nav-active-underline"
                        transition={{ type: 'spring', stiffness: 420, damping: 34, mass: 0.8 }}
                        className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#0071e3]"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Right: Minimal Apple.com Utility Actions + Mobile Two-Line Hamburger */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden lg:flex items-center gap-3.5">
              <Link
                href="/"
                target="_blank"
                className="inline-flex items-center gap-1 text-[12px] font-normal text-[#1d1d1f]/80 hover:text-[#0066cc] transition-colors"
              >
                <span>View Site</span>
                <ExternalLink className="h-3 w-3 opacity-70" />
              </Link>

              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                transition={{ duration: 0.16, ease: APPLE_EASE }}
                onClick={() => void handleLogout()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] px-3 py-1 text-[11.5px] font-medium text-white hover:bg-[#0071e3] transition-colors"
              >
                <LogOut className="h-3 w-3" />
                <span>Sign Out</span>
              </motion.button>
            </div>

            <motion.div
              animate={{
                opacity: mobileMenuOpen ? 0 : 0.85,
                scale: mobileMenuOpen ? 0.9 : 1,
                pointerEvents: mobileMenuOpen ? 'none' : 'auto',
              }}
              transition={{ duration: 0.16 }}
              className="lg:hidden"
            >
              <Link
                href="/"
                target="_blank"
                aria-label="View Website"
                title="View Website"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#1d1d1f] hover:bg-black/5"
              >
                <ExternalLink className="h-[16px] w-[16px] stroke-[1.75]" />
              </Link>
            </motion.div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close Admin Menu' : 'Open Admin Menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="gknit-admin-mobile-drawer"
              className="lg:hidden relative flex h-9 w-9 items-center justify-center rounded-full text-[#1d1d1f] opacity-85 hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2f78c4]"
            >
              <span className="sr-only">{mobileMenuOpen ? 'Close Menu' : 'Open Menu'}</span>
              <span
                className={`absolute h-[1.5px] w-[17px] rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${mobileMenuOpen ? 'translate-y-0 rotate-45' : '-translate-y-[3.5px]'
                  }`}
              />
              <span
                className={`absolute h-[1.5px] w-[17px] rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${mobileMenuOpen ? 'translate-y-0 -rotate-45' : 'translate-y-[3.5px]'
                  }`}
              />
            </button>
          </div>
        </nav>
      </header>

      {/* Apple.com-Style Full-Screen Mobile & Tablet Admin Curtain Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            id="gknit-admin-mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Admin Navigation Menu"
            initial={{ clipPath: 'inset(0% 0% 100% 0%)', opacity: 0.96 }}
            animate={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 }}
            exit={{ clipPath: 'inset(0% 0% 100% 0%)', opacity: 0.96 }}
            transition={{ duration: 0.34, ease: [0.4, 0, 0.2, 1] }}
            className="lg:hidden fixed inset-0 z-65 h-dvh overflow-y-auto overflow-x-hidden bg-[#fbfbfd] text-[#1d1d1f] pt-12"
          >
            <div className="mx-auto max-w-[640px] px-7 sm:px-10 pt-6 pb-16">
              <ul className="space-y-1">
                {navItems.map((item, idx) => {
                  const active = activeTab === item.key;

                  return (
                    <motion.li
                      key={item.key}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.28, delay: idx * 0.03, ease: APPLE_EASE }}
                    >
                      <button
                        type="button"
                        onClick={() => selectTab(item.key)}
                        className={`group flex w-full items-center justify-between py-2.5 text-left transition-colors ${active
                          ? 'text-[#0066cc]'
                          : 'text-[#1d1d1f] hover:text-[#0066cc]'
                          }`}
                      >
                        <span className="text-[26px] sm:text-[28px] font-semibold tracking-[-0.025em] leading-tight">
                          {item.label}
                        </span>
                        <ChevronRight className="h-5 w-5 shrink-0 stroke-[2] opacity-40 group-hover:opacity-90 group-hover:translate-x-0.5 transition-all" />
                      </button>
                    </motion.li>
                  );
                })}
              </ul>

              <div className="mt-8 pt-6 border-t border-black/8 space-y-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6e6e73]">
                    Signed In As
                  </p>
                  <p className="mt-1 text-[16px] font-semibold text-[#1d1d1f]">{user.fullName}</p>
                  <p className="text-[13px] text-[#6e6e73]">
                    {user.roleName} · {user.email}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/"
                    target="_blank"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#000048] px-5 py-2.5 text-[14px] font-medium text-white hover:bg-[#16166b] transition-colors"
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>View Website</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-black/15 bg-white px-5 py-2.5 text-[14px] font-medium text-[#1d1d1f] hover:bg-black/5 transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Stage — tight padding so zero screen space is wasted */}
      <main className="flex-1 w-full min-w-0 px-3 sm:px-5 lg:px-6 pt-15 lg:pt-14 pb-8">
        <div
          className={`mb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 ${
            tabReady && previewRoute && showLivePreview
              ? 'xl:pr-[calc(34vw+1.25rem)] 2xl:pr-[540px]'
              : ''
          }`}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: APPLE_EASE }}
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0066cc]">
                GKNIT Control Center · {user.fullName}
              </p>
              <h1 className="mt-0.5 text-[24px] sm:text-[28px] font-semibold tracking-[-0.03em] text-[#1d1d1f] leading-tight">
                {activeItem?.label || 'Homepage'}
              </h1>
              <p className="mt-0.5 text-[13px] text-[#6e6e73]">
                {TAB_DESCRIPTIONS[activeTab]}
              </p>
            </motion.div>
          </AnimatePresence>

          {previewRoute && (
            <button
              type="button"
              onClick={() => setShowLivePreview((prev) => !prev)}
              className={`inline-flex items-center justify-center gap-1.5 self-start sm:self-auto rounded-full px-4 py-2 text-[13px] font-semibold transition-colors shrink-0 ${
                showLivePreview
                  ? 'bg-[#1d1d1f] text-white hover:bg-[#333336]'
                  : 'bg-[#0071e3] text-white hover:bg-[#0077ed]'
              }`}
            >
              {showLivePreview ? (
                <>
                  <EyeOff className="h-4 w-4" />
                  Hide Live Preview
                </>
              ) : (
                <>
                  <Eye className="h-4 w-4" />
                  Show Live Preview
                </>
              )}
            </button>
          )}
        </div>

        <div className="w-full min-w-0">
          {/* Keep visited tabs mounted for instant switching; reserve exact space for the fixed preview on PC */}
          <div
            className={
              tabReady && previewRoute && showLivePreview
                ? 'min-w-0 min-h-[360px] xl:pr-[calc(34vw+1.25rem)] 2xl:pr-[540px] transition-[padding] duration-200'
                : 'min-w-0 min-h-[360px]'
            }
          >
            {(
              [
                [
                  'home',
                  <div key="home" className="space-y-6">
                    <HeroSlidesEditor />
                    <HomeSectionsEditor />
                  </div>,
                ],
                ['menus', <MenusTab key="menus" />],
                ['industries', <CareersIndustriesTab key="industries" mode="industries" />],
                ['services', <ServicesTab key="services" />],
                ['insights', <InsightsNewsroomTab key="insights" mode="insights" />],
                ['careers', <CareersIndustriesTab key="careers" mode="careers" />],
                ['newsroom', <InsightsNewsroomTab key="newsroom" mode="newsroom" />],
                ['about', <CmsTab key="about" initialPageSlug="about" excludeHome={true} />],
                ['footer', <SettingsTab key="footer" />],
                ['security', <UsersAuditTab key="security" />],
              ] as Array<[TabKey, React.ReactNode]>
            ).map(([tabKey, content]) => {
              if (!mountedTabs.has(tabKey)) return null;
              const isActive = activeTab === tabKey;
              return (
                <motion.div
                  key={tabKey}
                  initial={false}
                  animate={
                    isActive
                      ? { opacity: 1, y: 0, scale: 1 }
                      : { opacity: 0, y: 8, scale: 0.992 }
                  }
                  transition={{ duration: 0.32, ease: APPLE_EASE }}
                  className={isActive ? 'block' : 'hidden'}
                >
                  {content}
                </motion.div>
              );
            })}
          </div>

          {/* Fixed Side-by-Side Live Preview on PC (never shifts when scrolling or editing) */}
          {tabReady && previewRoute && showLivePreview && (
            <aside className="mt-5 xl:mt-0 xl:fixed xl:right-5 xl:top-[64px] xl:z-30 xl:w-[34vw] xl:max-w-[520px] xl:max-h-[calc(100vh-80px)] xl:overflow-y-auto w-full min-w-0 overflow-hidden rounded-2xl border border-[#d2d2d7]/80 bg-white shadow-[0_8px_28px_rgba(0,0,0,0.08)]">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#e8e8ed] bg-[#fbfbfd]">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shrink-0" />
                  <span className="text-[12.5px] font-semibold text-[#1d1d1f] truncate">
                    Live Preview · {previewRoute}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="inline-flex items-center rounded-full bg-[#e8e8ed] p-0.5">
                    <button
                      type="button"
                      onClick={() => setPreviewDevice('desktop')}
                      aria-label="Desktop preview"
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        previewDevice === 'desktop'
                          ? 'bg-white text-[#1d1d1f] shadow-xs'
                          : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                      }`}
                    >
                      <Monitor className="h-3 w-3" />
                      PC
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice('mobile')}
                      aria-label="Mobile preview"
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        previewDevice === 'mobile'
                          ? 'bg-white text-[#1d1d1f] shadow-xs'
                          : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                      }`}
                    >
                      <Smartphone className="h-3 w-3" />
                      Mobile
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewNonce((n) => n + 1)}
                    aria-label="Refresh preview"
                    className="rounded-full border border-[#d2d2d7] bg-white p-1.5 text-[#1d1d1f] hover:bg-[#f5f5f7]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                  <Link
                    href={previewRoute}
                    target="_blank"
                    aria-label="Open live page in new tab"
                    className="rounded-full border border-[#d2d2d7] bg-white p-1.5 text-[#0071e3] hover:bg-[#f5f5f7]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
              <div className="flex justify-center bg-[#f5f5f7] p-2 sm:p-3">
                {previewDevice === 'mobile' ? (
                  <iframe
                    key={`${previewRoute}-${previewNonce}-mobile`}
                    src={previewRoute}
                    loading="lazy"
                    title={`Mobile preview of ${previewRoute}`}
                    className="w-[390px] max-w-full h-[640px] bg-white border border-[#d2d2d7]/70 rounded-2xl"
                  />
                ) : (
                  <div
                    ref={previewContainerRef}
                    className="w-full aspect-[16/10] overflow-hidden rounded-2xl border border-[#d2d2d7]/70 bg-white"
                  >
                    <iframe
                      key={`${previewRoute}-${previewNonce}-pc`}
                      src={previewRoute}
                      loading="lazy"
                      title={`Desktop PC preview of ${previewRoute}`}
                      style={{
                        width: '1440px',
                        height: '900px',
                        transform: `scale(${previewScale})`,
                        transformOrigin: 'top left',
                      }}
                      className="border-0 bg-white block"
                    />
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 border-t border-[#e8e8ed] bg-[#fbfbfd]">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#86868b] mr-1">
                  Jump
                </span>
                {[
                  ['/', 'Home'],
                  ['/industries', 'Industries'],
                  ['/solutions', 'Services'],
                  ['/insights', 'Insights'],
                  ['/careers', 'Careers'],
                  ['/newsroom', 'Newsroom'],
                  ['/about', 'About'],
                  ['/contact', 'Contact'],
                ].map(([route, label]) => (
                  <button
                    key={route}
                    type="button"
                    onClick={() => {
                      const targetMap: Record<string, TabKey> = {
                        '/': 'home',
                        '/industries': 'industries',
                        '/solutions': 'services',
                        '/insights': 'insights',
                        '/careers': 'careers',
                        '/newsroom': 'newsroom',
                        '/about': 'about',
                        '/contact': 'footer',
                      };
                      const tab = targetMap[route];
                      if (tab) selectTab(tab);
                    }}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                      previewRoute === route
                        ? 'bg-[#0071e3] text-white'
                        : 'bg-[#e8e8ed]/80 text-[#424245] hover:bg-[#d2d2d7]/70'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </aside>
          )}
        </div>
      </main>
    </div>
  );
}
