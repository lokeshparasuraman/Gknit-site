export function getSafeSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '') ||
    'https://gknit.co.in';

  const trimmed = raw.trim().replace(/\/$/, '');
  if (!trimmed) return 'https://gknit.co.in';

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    return new URL(withProtocol).origin;
  } catch {
    return 'https://gknit.co.in';
  }
}
