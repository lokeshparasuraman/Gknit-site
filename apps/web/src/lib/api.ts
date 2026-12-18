import { cache } from 'react';
import { FALLBACK_BOOTSTRAP, FALLBACK_PAGES } from './fallback-data';
import type { PageDto, PublicBootstrapData, ServiceCategoryDto } from './types';

export function getPublicApiBase(): string {
  // In the browser, use same-origin Next.js rewrites (/api/v1/* -> API) so HttpOnly
  // session cookies and CSRF tokens work seamlessly on localhost, LAN IPs, and production.
  if (typeof window !== 'undefined') {
    const configured = (process.env.NEXT_PUBLIC_API_URL || '').trim().replace(/\/$/, '');
    if (
      configured &&
      !configured.includes('localhost') &&
      !configured.includes('127.0.0.1') &&
      !configured.startsWith(window.location.origin)
    ) {
      return configured;
    }
    return '';
  }

  const raw = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000';
  return raw.trim().replace(/\/$/, '');
}

function getServerApiBase(): string {
  const raw =
    process.env.INTERNAL_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    `http://127.0.0.1:${(process.env.API_PORT || '4000').trim()}`;
  return raw.trim().replace('http://localhost:', 'http://127.0.0.1:').replace(/\/$/, '');
}

// Fast circuit-breaker + deduplicated in-flight request: never stalls on offline or degraded (5xx) API
// Fastify owns the in-memory bootstrap cache and invalidates it synchronously on every admin mutation,
// so Next.js always reads fresh live DB state with ~1-2ms local latency.
let apiOfflineUntil = 0;
let inFlightBootstrap: Promise<PublicBootstrapData> | null = null;
const OFFLINE_RETRY_MS = 10_000;
const SERVER_FETCH_TIMEOUT_MS = 8_000;

export function clearPublicDataCache(): void {
  inFlightBootstrap = null;
  apiOfflineUntil = 0;
}

type ServerFetchResult<T> =
  | { status: 'ok'; data: T }
  | { status: 'not_found' }
  | { status: 'offline' };

async function fastServerFetchDetailed<T>(url: string): Promise<ServerFetchResult<T>> {
  // Skip localhost API calls on hosted cloud builds (e.g., Vercel) when no remote API URL is configured
  if (
    (process.env.VERCEL === '1' || process.env.CI === 'true') &&
    (url.includes('127.0.0.1') || url.includes('localhost'))
  ) {
    return { status: 'offline' };
  }

  if (Date.now() < apiOfflineUntil) {
    return { status: 'offline' };
  }

  try {
    const res = await fetch(url, {
      next: { revalidate: 300, tags: ['public-site'] },
      signal: AbortSignal.timeout(SERVER_FETCH_TIMEOUT_MS),
    });
    if (res.status === 404) {
      return { status: 'not_found' };
    }
    if (!res.ok) {
      if (res.status >= 500) {
        apiOfflineUntil = Date.now() + OFFLINE_RETRY_MS;
      }
      return { status: 'offline' };
    }
    return { status: 'ok', data: (await res.json()) as T };
  } catch {
    apiOfflineUntil = Date.now() + OFFLINE_RETRY_MS;
    return { status: 'offline' };
  }
}

async function fastServerFetchJson<T>(url: string): Promise<T | null> {
  const result = await fastServerFetchDetailed<T>(url);
  return result.status === 'ok' ? result.data : null;
}

export const fetchPublicBootstrap = cache(async (): Promise<PublicBootstrapData> => {
  if (inFlightBootstrap) {
    return inFlightBootstrap;
  }

  inFlightBootstrap = (async () => {
    const data = await fastServerFetchJson<Partial<PublicBootstrapData>>(
      `${getServerApiBase()}/api/v1/public/bootstrap`
    );

    if (!data) {
      return FALLBACK_BOOTSTRAP;
    }

    const merged: PublicBootstrapData = {
      companySettings: data.companySettings ?? FALLBACK_BOOTSTRAP.companySettings,
      socialLinks: Array.isArray(data.socialLinks) ? data.socialLinks : FALLBACK_BOOTSTRAP.socialLinks,
      serviceCategories: Array.isArray(data.serviceCategories)
        ? data.serviceCategories
        : FALLBACK_BOOTSTRAP.serviceCategories,
      budgetRanges: Array.isArray(data.budgetRanges) ? data.budgetRanges : FALLBACK_BOOTSTRAP.budgetRanges,
      homePage: data.homePage ?? null,
      testimonials: data.testimonials ?? [],
      caseStudies: data.caseStudies ?? [],
      siteModules: data.siteModules,
    };

    return merged;
  })().finally(() => {
    inFlightBootstrap = null;
  });

  return inFlightBootstrap;
});

export const fetchServiceCategory = cache(async (slug: string): Promise<{
  category: ServiceCategoryDto | null;
  relatedCategories: Array<{
    id: string;
    slug: string;
    name: string;
    tagline: string;
    headline: string;
    accentColor: string;
  }>;
}> => {
  const result = await fastServerFetchDetailed<{
    category: ServiceCategoryDto;
    relatedCategories: Array<{
      id: string;
      slug: string;
      name: string;
      tagline: string;
      headline: string;
      accentColor: string;
    }>;
  }>(`${getServerApiBase()}/api/v1/public/services/${encodeURIComponent(slug)}`);

  if (result.status === 'ok' && result.data.category) {
    return result.data;
  }

  // If the live API explicitly returned 404 (e.g., deleted in Admin), do NOT resurrect from fallback data
  if (result.status === 'not_found') {
    return { category: null, relatedCategories: [] };
  }

  const category = FALLBACK_BOOTSTRAP.serviceCategories.find((c) => c.slug === slug) ?? null;
  const relatedCategories = FALLBACK_BOOTSTRAP.serviceCategories
    .filter((c) => c.slug !== slug)
    .map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      tagline: c.tagline,
      headline: c.headline,
      accentColor: c.accentColor,
    }));
  return { category, relatedCategories };
});

export const fetchCmsPage = cache(async (slug: string): Promise<PageDto | null> => {
  const remote = await fastServerFetchJson<{ page: PageDto }>(
    `${getServerApiBase()}/api/v1/public/pages/${encodeURIComponent(slug)}`
  );
  if (remote?.page) return remote.page;
  return FALLBACK_PAGES[slug] ?? null;
});

export function getCsrfCookieClient(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(/(?:^|;\s*)gknit_csrf=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : null;
}

const ADMIN_GET_CACHE_TTL_MS = 15_000;
const adminGetCache = new Map<string, { data: unknown; expiresAt: number }>();
const adminInFlightGets = new Map<string, Promise<unknown>>();

export function clearAdminFetchCache(): void {
  adminGetCache.clear();
}

export async function adminFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const method = (init.method || 'GET').toUpperCase();
  const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);

  // Instant memory cache + request deduplication for GET calls
  if (!isMutation && typeof window !== 'undefined' && init.cache !== 'no-store') {
    const cached = adminGetCache.get(path);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }
    const pending = adminInFlightGets.get(path);
    if (pending) {
      return pending as Promise<T>;
    }
  }

  if (isMutation) {
    const csrf = getCsrfCookieClient();
    if (csrf) headers.set('X-CSRF-Token', csrf);
    if (
      init.body !== undefined &&
      init.body !== null &&
      !(init.body instanceof FormData) &&
      !headers.has('Content-Type')
    ) {
      headers.set('Content-Type', 'application/json');
    }
  }

  const execute = async (): Promise<T> => {
    let res: Response;
    try {
      res = await fetch(`${getPublicApiBase()}${path}`, {
        ...init,
        headers,
        credentials: 'include',
      });
    } catch {
      const err = new Error(
        'Unable to reach the server. Please check your connection and ensure the API service is running.'
      ) as Error & { status?: number };
      err.status = 0;
      throw err;
    }

    if (!res.ok) {
      let errMsg = `Request failed (${res.status})`;
      try {
        const body = (await res.json()) as { message?: string; error?: string };
        errMsg = body.message || body.error || errMsg;
      } catch {
        // ignore parse error
      }
      const err = new Error(errMsg) as Error & { status?: number };
      err.status = res.status;
      throw err;
    }

    const result = (await res.json()) as T;

    if (!isMutation && typeof window !== 'undefined' && init.cache !== 'no-store') {
      adminGetCache.set(path, { data: result, expiresAt: Date.now() + ADMIN_GET_CACHE_TTL_MS });
    }

    // Automatically clear Admin GET cache, wait for Next.js revalidation, then notify all open website tabs
    if (typeof window !== 'undefined' && isMutation) {
      adminGetCache.clear();
      if (!path.startsWith('/api/v1/auth/')) {
        void fetch('/api/revalidate', { method: 'POST', cache: 'no-store' })
          .catch(() => {})
          .finally(() => {
            try {
              const ts = String(Date.now());
              window.localStorage.setItem('gknit_site_updated_at', ts);
              if (typeof BroadcastChannel !== 'undefined') {
                const ch = new BroadcastChannel('gknit-site-sync');
                ch.postMessage({ type: 'site-updated', ts });
                ch.close();
              }
            } catch {
              // ignore storage/channel errors in restricted environments
            }
          });
      }
    }

    return result;
  };

  if (!isMutation && typeof window !== 'undefined' && init.cache !== 'no-store') {
    const promise = execute().finally(() => {
      adminInFlightGets.delete(path);
    });
    adminInFlightGets.set(path, promise);
    return promise;
  }

  return execute();
}
