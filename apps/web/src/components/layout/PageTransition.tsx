'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const lastSyncRef = useRef<string>('');
  const [navigating, setNavigating] = useState(false);

  // Always open at the very top on browser reload and redirect sub-pages back to "/"
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    try {
      lastSyncRef.current = window.localStorage.getItem('gknit_site_updated_at') || '';
    } catch {
      // ignore storage errors
    }

    const currentPath = window.location.pathname;
    if (currentPath.startsWith('/admin')) return;

    try {
      if (window.sessionStorage.getItem('gknit_auto_reload') === '1') {
        window.sessionStorage.removeItem('gknit_auto_reload');
        return;
      }
    } catch {
      // ignore storage errors
    }

    const navEntry = performance.getEntriesByType?.('navigation')?.[0] as
      | PerformanceNavigationTiming
      | undefined;
    const legacyNav = (performance as Performance & { navigation?: { type?: number } }).navigation;
    const isReload = navEntry?.type === 'reload' || legacyNav?.type === 1;

    if (isReload) {
      if (currentPath !== '/' || window.location.hash || window.location.search) {
        window.location.replace('/');
        return;
      }
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      requestAnimationFrame(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      });
    }
  }, []);

  // Auto-reload live website across all devices whenever Admin saves changes or a new deployment goes live
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.location.pathname.startsWith('/admin')) return;

    try {
      lastSyncRef.current = window.localStorage.getItem('gknit_site_updated_at') || '';
    } catch {
      // ignore storage errors
    }

    let disposed = false;
    let reloading = false;
    let pendingReloadReason: 'content' | 'deploy' | null = null;
    let baselineWebBuildId: string | null = null;
    let baselineContentVersion: string | null = null;

    const isUserBusyInForm = (): boolean => {
      if (document.querySelector('[role="dialog"]')) return true;
      const active = document.activeElement;
      if (!active) return false;
      const tag = active.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select';
    };

    const performAutoReload = async (reason: 'content' | 'deploy') => {
      if (disposed || reloading) return;
      if (isUserBusyInForm()) {
        pendingReloadReason = reason;
        return;
      }
      reloading = true;
      pendingReloadReason = null;
      if (reason === 'content') {
        await fetch('/api/revalidate', { method: 'POST', cache: 'no-store' }).catch(() => undefined);
      }
      try {
        window.sessionStorage.setItem('gknit_auto_reload', '1');
      } catch {
        // ignore storage errors
      }
      window.location.reload();
    };

    const checkServerVersion = async () => {
      if (disposed || reloading) return;
      if (document.visibilityState && document.visibilityState !== 'visible') return;
      if (pendingReloadReason && !isUserBusyInForm()) {
        void performAutoReload(pendingReloadReason);
        return;
      }

      try {
        const res = await fetch('/api/version', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as {
          webBuildId?: string;
          contentVersion?: string;
        };
        const nextBuild = typeof data.webBuildId === 'string' ? data.webBuildId : '';
        const nextContent = typeof data.contentVersion === 'string' ? data.contentVersion : '';

        if (baselineWebBuildId === null && nextBuild) {
          baselineWebBuildId = nextBuild;
        }
        if (baselineContentVersion === null && nextContent && nextContent !== '0') {
          baselineContentVersion = nextContent;
        }

        if (baselineWebBuildId && nextBuild && nextBuild !== baselineWebBuildId) {
          void performAutoReload('deploy');
          return;
        }
        if (
          baselineContentVersion &&
          nextContent &&
          nextContent !== '0' &&
          nextContent !== baselineContentVersion
        ) {
          void performAutoReload('content');
        }
      } catch {
        // Ignore transient offline/restart errors; next poll will detect the new build/version
      }
    };

    const triggerLocalAdminSync = (ts?: string) => {
      if (ts) lastSyncRef.current = ts;
      void performAutoReload('content');
    };

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel('gknit-site-sync');
        channel.onmessage = (event: MessageEvent<{ type?: string; ts?: string }>) => {
          if (event.data?.type === 'site-updated') {
            triggerLocalAdminSync(event.data.ts);
          }
        };
      }
    } catch {
      // ignore BroadcastChannel errors
    }

    const onStorage = (event: StorageEvent) => {
      if (event.key === 'gknit_site_updated_at' && event.newValue) {
        triggerLocalAdminSync(event.newValue);
      }
    };

    const onVisibilityOrFocus = () => {
      if (document.visibilityState && document.visibilityState !== 'visible') return;
      try {
        const latest = window.localStorage.getItem('gknit_site_updated_at') || '';
        if (latest && latest !== lastSyncRef.current) {
          triggerLocalAdminSync(latest);
          return;
        }
      } catch {
        // ignore storage errors
      }
      void checkServerVersion();
    };

    const onOnline = () => {
      void checkServerVersion();
    };

    // Initial baseline check + lightweight 15s polling while tab is visible
    void checkServerVersion();
    const pollInterval = window.setInterval(() => {
      void checkServerVersion();
    }, 15_000);

    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', onVisibilityOrFocus);
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisibilityOrFocus);

    return () => {
      disposed = true;
      window.clearInterval(pollInterval);
      channel?.close();
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', onVisibilityOrFocus);
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
    };
  }, [router]);

  useEffect(() => {
    setNavigating(false);
  }, [pathname]);

  useEffect(() => {
    const onDocumentClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== '_self') return;
      if (anchor.hasAttribute('download')) return;

      const rawHref = anchor.getAttribute('href');
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
        return;
      }

      try {
        const nextUrl = new URL(anchor.href, window.location.origin);
        if (nextUrl.origin !== window.location.origin) return;
        if (nextUrl.pathname === pathname) return;
        setNavigating(true);
      } catch {
        // ignore invalid URLs
      }
    };

    document.addEventListener('click', onDocumentClick, true);
    return () => document.removeEventListener('click', onDocumentClick, true);
  }, [pathname]);

  // Safety timeout in case a route navigation is aborted or stays on the same path
  useEffect(() => {
    if (!navigating) return;
    const id = setTimeout(() => setNavigating(false), 3500);
    return () => clearTimeout(id);
  }, [navigating]);

  return (
    <>
      {/* Sleek 2px Apple-style route transition hairline (only shown if a route takes >120ms) */}
      <AnimatePresence>
        {navigating && (
          <motion.div
            key="route-progress"
            aria-hidden="true"
            initial={{ scaleX: 0, opacity: 1 }}
            animate={{ scaleX: 0.85, opacity: 1 }}
            exit={{ scaleX: 1, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-0 left-0 right-0 z-90 h-0.5 origin-left bg-linear-to-r from-[#2f78c4] via-[#26efe9] to-[#2f78c4] pointer-events-none"
          />
        )}
      </AnimatePresence>

      {/* Zero-remount, zero-lag content stage; min-h keeps footer strictly below fold */}
      <div className="flex-1 flex flex-col min-h-[calc(100dvh-44px)]">{children}</div>
    </>
  );
}
