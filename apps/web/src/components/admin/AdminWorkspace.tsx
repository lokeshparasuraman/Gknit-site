'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart3,
  Briefcase,
  Building2,
  ChevronRight,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  LogOut,
  Newspaper,
  Settings,
  Shield,
  Users,
} from 'lucide-react';
import { GknitLogo } from '@/components/brand/GknitLogo';
import { adminFetch } from '@/lib/api';
import { OverviewTab } from './OverviewTab';
import { LeadsTab } from './LeadsTab';
import { ServicesTab } from './ServicesTab';
import { CareersIndustriesTab } from './CareersIndustriesTab';
import { InsightsNewsroomTab } from './InsightsNewsroomTab';
import { CmsTab } from './CmsTab';
import { SettingsTab } from './SettingsTab';
import { ContentTab } from './ContentTab';
import { UsersAuditTab } from './UsersAuditTab';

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
  | 'overview'
  | 'leads'
  | 'services'
  | 'careers'
  | 'insights'
  | 'cms'
  | 'settings'
  | 'content'
  | 'security';

const TAB_DESCRIPTIONS: Record<TabKey, string> = {
  overview: 'Live PostgreSQL metrics, inquiry velocity, and platform health.',
  leads: 'Manage business client inquiries, statuses, priorities, and follow-up notes.',
  services: 'Add, edit, or delete GKNIT solution pillars, services, features, and images.',
  careers: 'Manage open roles, review job applicants & resumes, and edit industries live.',
  insights: 'Publish, edit, or delete Insights articles and Newsroom announcements live.',
  cms: 'Edit public website pages, headlines, and sections with instant live sync.',
  content: 'Manage uploaded media assets, testimonials, and published stories.',
  settings: 'Update office address, contact numbers, business hours, and social links.',
  security: 'Manage administrator accounts, roles, permissions, and audit history.',
};

const APPLE_EASE = [0.22, 1, 0.36, 1] as const;

export function AdminWorkspace() {
  const router = useRouter();
  const [user, setUser] = useState<AuthMeResponse['user'] | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [mountedTabs, setMountedTabs] = useState<Set<TabKey>>(() => new Set(['overview']));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const selectTab = (tab: TabKey) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    setMountedTabs((prev) => {
      if (prev.has(tab)) return prev;
      const next = new Set(prev);
      next.add(tab);
      return next;
    });
  };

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
        router.replace('/admin/login');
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
    router.replace('/admin/login');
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
    icon: typeof BarChart3;
    perm: string;
  }> = [
    { key: 'overview', label: 'Dashboard Overview', shortLabel: 'Overview', icon: BarChart3, perm: 'dashboard:read' },
    { key: 'leads', label: 'Client Inquiries', shortLabel: 'Leads', icon: Users, perm: 'leads:read' },
    { key: 'services', label: 'Services Catalog', shortLabel: 'Services', icon: Briefcase, perm: 'services:read' },
    { key: 'careers', label: 'Careers & Industries', shortLabel: 'Careers', icon: Building2, perm: 'pages:read' },
    { key: 'insights', label: 'Insights & Newsroom', shortLabel: 'News & Blog', icon: Newspaper, perm: 'pages:read' },
    { key: 'cms', label: 'Website Pages & Sections', shortLabel: 'Pages', icon: FileText, perm: 'pages:read' },
    { key: 'content', label: 'Media Library', shortLabel: 'Media', icon: ImageIcon, perm: 'pages:read' },
    { key: 'settings', label: 'Site Settings', shortLabel: 'Settings', icon: Settings, perm: 'settings:read' },
    { key: 'security', label: 'Team & Audit Logs', shortLabel: 'Access', icon: Shield, perm: 'users:read' },
  ];
  const navItems = allNavItems.filter((item) => hasPerm(item.perm));
  const activeItem = navItems.find((n) => n.key === activeTab) ?? navItems[0];

  return (
    <div
      data-admin-portal="true"
      onClickCapture={handlePortalClickCapture}
      className="min-h-screen flex flex-col bg-[#f5f5f7] text-[#1d1d1f]"
    >
      {/* Apple.com-Inspired Translucent Single-Row Admin Navbar (48px mobile / 44px desktop) */}
      <header
        className={`fixed top-0 inset-x-0 z-70 h-12 lg:h-11 transition-colors duration-300 border-b ${
          mobileMenuOpen
            ? 'bg-white text-[#1d1d1f] border-[#d2d2d7]/80'
            : 'bg-white/85 text-[#1d1d1f] border-[#d2d2d7]/70 backdrop-blur-xl shadow-[0_1px_0_rgba(0,0,0,0.03)]'
        }`}
      >
        <nav
          aria-label="Admin Navigation"
          className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 2xl:px-10"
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
              onClick={() => selectTab('overview')}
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
                    className={`relative h-full inline-flex items-center px-1 text-[12px] xl:text-[12.5px] 2xl:text-[13.5px] tracking-[-0.01em] whitespace-nowrap transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2f78c4] rounded-sm ${
                      active
                        ? 'font-semibold text-[#1d1d1f]'
                        : 'font-normal text-[#1d1d1f]/75 hover:text-[#1d1d1f]'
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
                className={`absolute h-[1.5px] w-[17px] rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  mobileMenuOpen ? 'translate-y-0 rotate-45' : '-translate-y-[3.5px]'
                }`}
              />
              <span
                className={`absolute h-[1.5px] w-[17px] rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  mobileMenuOpen ? 'translate-y-0 -rotate-45' : 'translate-y-[3.5px]'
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
                        className={`group flex w-full items-center justify-between py-2.5 text-left transition-colors ${
                          active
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

      {/* Main Content Stage (scales smoothly mobile → tablet → PC → TV) */}
      <main className="flex-1 mx-auto w-full max-w-[1280px] 2xl:max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-18 lg:pt-17 pb-14">
        <div className="mb-7 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 min-h-[82px]">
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
              <h1 className="mt-1 text-[28px] sm:text-[34px] font-semibold tracking-[-0.03em] text-[#1d1d1f] leading-tight">
                {activeItem?.label || 'Overview'}
              </h1>
              <p className="mt-1 text-[14px] text-[#6e6e73]">
                {TAB_DESCRIPTIONS[activeTab]}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Keep visited tabs mounted for instant 0ms switching with crisp Apple.com transitions */}
        <div>
          {(
            [
              ['overview', <OverviewTab key="overview" onOpenLeads={() => selectTab('leads')} />],
              ['leads', <LeadsTab key="leads" />],
              ['services', <ServicesTab key="services" />],
              ['careers', <CareersIndustriesTab key="careers" />],
              ['insights', <InsightsNewsroomTab key="insights" />],
              ['cms', <CmsTab key="cms" />],
              ['content', <ContentTab key="content" />],
              ['settings', <SettingsTab key="settings" />],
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
                className={isActive ? 'block will-change-transform' : 'hidden'}
              >
                {content}
              </motion.div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
