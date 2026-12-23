'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { GknitLogo } from '@/components/brand/GknitLogo';
import { adminFetch } from '@/lib/api';

const EMPLOYEE_ROLES = [
  { code: 'super_admin', label: 'Super Administrator' },
  { code: 'admin', label: 'Administrator' },
  { code: 'sales_manager', label: 'Sales Manager' },
  { code: 'content_editor', label: 'Content Editor' },
];

export default function EmployeeLoginPage() {
  const router = useRouter();
  const [roleCode, setRoleCode] = useState('super_admin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await adminFetch<{
        user?: { roleCode?: string; permissions?: string[] };
      }>('/api/v1/admin/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          roleCode,
          email: email.trim(),
          password,
        }),
      });
      if (res?.user && typeof window !== 'undefined') {
        try {
          window.sessionStorage.setItem('gknit_admin_user', JSON.stringify(res.user));
        } catch {
          // ignore storage errors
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
    <div className="min-h-[86vh] flex items-center justify-center bg-white px-5 pt-24 pb-20">
      <div className="w-full max-w-[420px] space-y-8">
        <div className="text-center space-y-4">
          <div className="inline-flex justify-center">
            <GknitLogo variant="light" size="md" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-[30px] sm:text-[36px] font-semibold tracking-[-0.032em] leading-[1.12] text-[#1d1d1f]">
              Employee Sign In
            </h1>
            <p className="text-[15px] text-[#6e6e73] leading-relaxed">
              Choose your role and enter your authorized work credentials.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-3">
            <div>
              <label
                htmlFor="employee-role"
                className="block text-[12px] font-medium text-[#6e6e73] mb-1.5 px-1"
              >
                Select Role
              </label>
              <select
                id="employee-role"
                value={roleCode}
                onChange={(e) => setRoleCode(e.target.value)}
                className="w-full rounded-[12px] border border-[#d2d2d7] bg-white px-4 py-3.5 text-[15px] text-[#1d1d1f] focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20 focus:outline-none transition-all"
              >
                {EMPLOYEE_ROLES.map((role) => (
                  <option key={role.code} value={role.code}>
                    {role.label}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Work Email"
              aria-label="Work Email"
              className="w-full rounded-[12px] border border-[#d2d2d7] bg-white px-4 py-3.5 text-[16px] text-[#1d1d1f] placeholder:text-[#86868b] focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20 focus:outline-none transition-all"
            />

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                aria-label="Password"
                className="w-full rounded-[12px] border border-[#d2d2d7] bg-white pl-4 pr-11 py-3.5 text-[16px] text-[#1d1d1f] placeholder:text-[#86868b] focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20 focus:outline-none transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-2 my-auto flex h-9 w-9 items-center justify-center rounded-full text-[#86868b] hover:text-[#1d1d1f] transition-colors"
              >
                {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-[12px] border border-rose-200 bg-rose-50 px-4 py-3 text-[13.5px] text-rose-800 text-center"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#0071e3] px-6 py-3 text-[16px] font-medium text-white hover:bg-[#0077ed] active:scale-[0.99] transition-all disabled:opacity-55"
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>

          <div className="pt-2 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[14px] text-[#6e6e73] hover:text-[#1d1d1f]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Website
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
