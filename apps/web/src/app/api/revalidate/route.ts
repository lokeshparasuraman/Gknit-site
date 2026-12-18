import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { clearPublicDataCache } from '@/lib/api';

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const hasAdminSession = Boolean(cookieStore.get('gknit_session')?.value);

  const configuredSecret = (process.env.REVALIDATE_SECRET || '').trim();
  const headerSecret = (request.headers.get('x-revalidate-secret') || '').trim();
  const hasValidHeader =
    configuredSecret.length >= 32 &&
    headerSecret.length > 0 &&
    safeCompare(headerSecret, configuredSecret);

  if (!hasAdminSession && !hasValidHeader) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  clearPublicDataCache();
  revalidateTag('public-site');
  revalidatePath('/', 'layout');
  revalidatePath('/');
  revalidatePath('/about');
  revalidatePath('/contact');
  revalidatePath('/careers');
  revalidatePath('/industries');
  revalidatePath('/industries/[slug]', 'page');
  revalidatePath('/insights');
  revalidatePath('/insights/[slug]', 'page');
  revalidatePath('/newsroom');
  revalidatePath('/solutions');
  revalidatePath('/solutions/[slug]', 'page');
  revalidatePath('/privacy-policy');
  revalidatePath('/terms-and-conditions');

  return NextResponse.json({ revalidated: true, timestamp: Date.now() });
}
