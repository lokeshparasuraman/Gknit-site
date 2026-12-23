'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { GknitLogo } from '@/components/brand/GknitLogo';
import { adminFetch } from '@/lib/api';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await adminFetch<{ user?: { roleCode?: string; permissions?: string[] } }>('/api/v1/admin/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (res?.user) {
        const isAdmin =
          res.user.roleCode === 'super_admin' ||
          (res.user.roleCode !== 'member' && (res.user.permissions?.length ?? 0) > 0);
        if (!isAdmin) {
          router.replace('/account');
          return;
        }
        if (typeof window !== 'undefined') {
          try {
            window.sessionStorage.setItem('gknit_admin_user', JSON.stringify(res.user));
          } catch {
            // ignore storage errors
          }
        }
      }
      router.replace('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-cognizant-hex-dark px-4 py-12">
      <div className="w-full max-w-[430px]">
        <div className="mb-8 text-center">
          <div className="inline-flex justify-center">
            <GknitLogo variant="dark" size="md" />
          </div>
          <h1 className="mt-5 text-[28px] font-bold tracking-[-0.025em] text-white">
            GKNIT Admin Console
          </h1>
          <p className="mt-1.5 text-[14px] text-white/70">
            Sign in with your authorized administrator credentials.
          </p>
        </div>

        <form
          onSubmit={handleLogin}
          className="rounded-[24px] border border-white/15 bg-white p-8 shadow-[0_24px_70px_rgba(0,0,0,0.35)] space-y-5"
        >
          <div>
            <label htmlFor="admin-email" className="block text-[13px] font-medium text-[#1d1d1f] mb-1.5">
              Work Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@gknit.co.in"
              className="w-full rounded-xl border border-black/15 bg-[#f8fafc] px-4 py-2.5 text-[14px] text-[#1d1d1f] focus:border-[#2f78c4] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-[13px] font-medium text-[#1d1d1f] mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-black/15 bg-[#f8fafc] pl-4 pr-11 py-2.5 text-[14px] text-[#1d1d1f] focus:border-[#2f78c4] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                title={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-1.5 my-auto flex h-8 w-8 items-center justify-center rounded-lg text-[#6e6e73] hover:text-[#1d1d1f] hover:bg-black/4 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2f78c4]"
              >
                {showPassword ? (
                  <EyeOff className="h-[17px] w-[17px] stroke-[1.75]" />
                ) : (
                  <Eye className="h-[17px] w-[17px] stroke-[1.75]" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#000048] px-6 py-3 text-[14px] font-medium text-white transition-colors hover:bg-black disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
          </button>

          <div className="pt-3 border-t border-black/6 flex items-center justify-end text-[12px] text-[#6e6e73]">
            <Link href="/" className="inline-flex items-center gap-1 hover:text-[#1d1d1f]">
              <ArrowLeft className="h-3.5 w-3.5" />
              Website
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
