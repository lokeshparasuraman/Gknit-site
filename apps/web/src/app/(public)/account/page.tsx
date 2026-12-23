'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Briefcase,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Save,
  Trash2,
  User,
} from 'lucide-react';
import { GknitLogo } from '@/components/brand/GknitLogo';
import { adminFetch } from '@/lib/api';

interface ProfileUser {
  id: string;
  email: string;
  fullName: string;
  roleCode: string;
  roleName: string;
  permissions: string[];
}

interface ActivityItem {
  id: string;
  referenceCode: string;
  companyName: string | null;
  source: string;
  createdAt: string;
  status: { code: string; label: string; colorHex: string };
  resumeUrl?: string | null;
  resumeName?: string | null;
}

const STAGE_LABELS: Record<string, string> = {
  new: 'Received',
  contacted: 'Under Review',
  qualified: 'Shortlisted',
  proposal_sent: 'Interview',
  negotiation: 'Offer Sent',
  won: 'Accepted / Hired',
  lost: 'Closed',
  archived: 'Archived',
};

export default function AccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<ProfileUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [otpSent, setOtpSent] = useState(false);

  // Auth form fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Profile fields (normalized `user_profiles`)
  const [nameDraft, setNameDraft] = useState('');
  const [phoneDraft, setPhoneDraft] = useState('');
  const [companyDraft, setCompanyDraft] = useState('');
  const [cityDraft, setCityDraft] = useState('');
  const [stateDraft, setStateDraft] = useState('');
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);
  const [resumeName, setResumeName] = useState<string | null>(null);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [activity, setActivity] = useState<ActivityItem[]>([]);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmInput, setDeleteConfirmInput] = useState('');
  const [deleting, setDeleting] = useState(false);

  const isAdminUser = (u: ProfileUser) =>
    u.roleCode === 'super_admin' || (u.roleCode !== 'member' && u.permissions.length > 0);

  const loadActivity = useCallback(async () => {
    try {
      const res = await adminFetch<{ items: ActivityItem[] }>('/api/v1/auth/my-activity');
      setActivity(res.items);
    } catch {
      setActivity([]);
    }
  }, []);

  const loadProfileDetails = useCallback(async () => {
    try {
      const res = await adminFetch<{
        profile?: {
          phone?: string | null;
          companyName?: string | null;
          city?: string | null;
          state?: string | null;
          resumeUrl?: string | null;
          resumeName?: string | null;
        };
      }>('/api/v1/auth/profile');
      setPhoneDraft(res.profile?.phone || '');
      setCompanyDraft(res.profile?.companyName || '');
      setCityDraft(res.profile?.city || '');
      setStateDraft(res.profile?.state || '');
      setResumeUrl(res.profile?.resumeUrl || null);
      setResumeName(res.profile?.resumeName || null);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    adminFetch<{ user: ProfileUser }>('/api/v1/auth/me')
      .then((res) => {
        setUser(res.user);
        setNameDraft(res.user.fullName);
        void loadProfileDetails();
        void loadActivity();
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => setChecking(false));
  }, [loadActivity, loadProfileDetails]);

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (authMode === 'login') {
        const res = await adminFetch<{ user: ProfileUser }>('/api/v1/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email: email.trim(), password }),
        });
        setUser(res.user);
        setNameDraft(res.user.fullName);
        setPassword('');
        await Promise.all([loadProfileDetails(), loadActivity()]);
      } else if (authMode === 'register') {
        const res = await adminFetch<{ user: ProfileUser }>('/api/v1/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            fullName: fullName.trim(),
            email: email.trim(),
            phone: phone.trim() || undefined,
            password,
          }),
        });
        setUser(res.user);
        setNameDraft(res.user.fullName);
        setPhoneDraft(phone.trim());
        setPassword('');
        setNotice('Your profile has been created.');
        await loadActivity();
      } else if (!otpSent) {
        const res = await adminFetch<{ message?: string }>(
          '/api/v1/auth/forgot-password/request-otp',
          {
            method: 'POST',
            body: JSON.stringify({ identifier: resetIdentifier.trim() }),
          }
        );
        setOtpSent(true);
        setNotice(res.message || 'If an account matches, a 6-digit OTP has been sent.');
      } else {
        const res = await adminFetch<{ message?: string }>(
          '/api/v1/auth/forgot-password/verify-reset',
          {
            method: 'POST',
            body: JSON.stringify({
              identifier: resetIdentifier.trim(),
              otp: otpCode.trim(),
              newPassword: resetNewPassword,
            }),
          }
        );
        setNotice(res.message || 'Password reset successfully. Sign in with your new password.');
        setAuthMode('login');
        setOtpSent(false);
        setOtpCode('');
        setResetNewPassword('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const res = await adminFetch<{ user: ProfileUser }>('/api/v1/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: nameDraft.trim(),
          phone: phoneDraft.trim() || null,
          companyName: companyDraft.trim() || null,
          city: cityDraft.trim() || null,
          state: stateDraft.trim() || null,
        }),
      });
      setUser(res.user);
      setNotice('Profile updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setBusy(false);
    }
  }

  async function handleResumeUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setNotice('');
    setUploadingResume(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await adminFetch<{ resumeUrl: string; resumeName: string }>(
        '/api/v1/auth/profile/resume',
        { method: 'POST', body: form }
      );
      setResumeUrl(res.resumeUrl);
      setResumeName(res.resumeName);
      setNotice('Resume uploaded to your profile.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload resume.');
    } finally {
      setUploadingResume(false);
      e.target.value = '';
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await adminFetch('/api/v1/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setNotice('Password changed successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change password.');
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    try {
      await adminFetch('/api/v1/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    try {
      window.sessionStorage.removeItem('gknit_admin_user');
    } catch {
      // ignore
    }
    setUser(null);
    setActivity([]);
    setNotice('Signed out.');
  }

  async function handleDeleteAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setError('');
    setNotice('');
    setDeleting(true);
    try {
      const res = await adminFetch<{ message?: string }>('/api/v1/auth/profile', {
        method: 'DELETE',
        body: JSON.stringify({ confirmIdentifier: deleteConfirmInput.trim() }),
      });
      try {
        window.sessionStorage.removeItem('gknit_admin_user');
      } catch {
        // ignore
      }
      setUser(null);
      setActivity([]);
      setShowDeleteConfirm(false);
      setDeleteConfirmInput('');
      setAuthMode('login');
      setNotice(res.message || 'Your account has been permanently deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete account.');
    } finally {
      setDeleting(false);
    }
  }

  if (checking) {
    return (
      <div className="min-h-[76vh] flex items-center justify-center bg-white px-4 pt-24 pb-16">
        <p className="text-[15px] text-[#6e6e73]">Loading...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[calc(100vh-44px)] flex items-center justify-center bg-white px-5 pt-14 pb-8">
        <div className="w-full max-w-[420px] space-y-5">
          {/* Apple-style Minimal Centered Brand & Title */}
          <div className="text-center space-y-2.5">
            <div className="inline-flex justify-center">
              <GknitLogo variant="light" size="md" />
            </div>
            <div className="space-y-1">
              <h1 className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.032em] leading-[1.12] text-[#1d1d1f]">
                {authMode === 'login'
                  ? 'Sign in to GKNIT'
                  : authMode === 'register'
                    ? 'Create Your Account'
                    : 'Reset Password'}
              </h1>
              <p className="text-[14px] text-[#6e6e73] leading-snug">
                {authMode === 'login'
                  ? 'Manage your profile and track your applications.'
                  : authMode === 'register'
                    ? 'One account for your GKNIT profile and updates.'
                    : otpSent
                      ? 'Enter the 6-digit code sent to your mobile number.'
                      : 'Enter your registered email or mobile number.'}
              </p>
            </div>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === 'forgot' ? (
              <div className="space-y-3">
                <input
                  type="text"
                  required
                  value={resetIdentifier}
                  onChange={(e) => setResetIdentifier(e.target.value)}
                  placeholder="Email or mobile number"
                  aria-label="Registered email or mobile number"
                  className="w-full rounded-[12px] border border-[#d2d2d7] bg-white px-4 py-3.5 text-[16px] text-[#1d1d1f] placeholder:text-[#86868b] focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20 focus:outline-none transition-all"
                />
                {otpSent && (
                  <>
                    <input
                      type="text"
                      required
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="6-digit OTP"
                      aria-label="6-digit OTP"
                      className="w-full rounded-[12px] border border-[#d2d2d7] bg-white px-4 py-3.5 text-[18px] font-mono tracking-[0.28em] text-center text-[#1d1d1f] placeholder:text-[#86868b] placeholder:font-sans placeholder:tracking-normal focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20 focus:outline-none transition-all"
                    />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={resetNewPassword}
                      onChange={(e) => setResetNewPassword(e.target.value)}
                      placeholder="New password (8+ chars, A–Z, a–z, 0–9, !@#)"
                      aria-label="New password"
                      className="w-full rounded-[12px] border border-[#d2d2d7] bg-white px-4 py-3.5 text-[16px] text-[#1d1d1f] placeholder:text-[#86868b] focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20 focus:outline-none transition-all"
                    />
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {authMode === 'register' && (
                  <>
                    <div>
                      <label className="block text-[12px] font-medium text-[#424245] mb-1 px-0.5">
                        Full Name <span className="text-[#d93025]">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Enter your full name"
                        aria-label="Full Name"
                        className="w-full rounded-[12px] border border-[#d2d2d7] bg-white px-4 py-2 text-[14.5px] text-[#1d1d1f] placeholder:text-[#86868b] focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20 focus:outline-none transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-medium text-[#424245] mb-1 px-0.5">
                        Mobile Number (10 digits) <span className="text-[#d93025]">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        inputMode="numeric"
                        pattern="[0-9]{10}"
                        minLength={10}
                        maxLength={10}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="9876543210"
                        aria-label="10-digit Mobile Number"
                        className="w-full rounded-[12px] border border-[#d2d2d7] bg-white px-4 py-2 text-[14.5px] text-[#1d1d1f] placeholder:text-[#86868b] focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20 focus:outline-none transition-all"
                      />
                    </div>
                  </>
                )}

                <div>
                  {authMode === 'register' && (
                    <label className="block text-[12px] font-medium text-[#424245] mb-1 px-0.5">
                      Email <span className="text-[#d93025]">*</span>
                    </label>
                  )}
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={authMode === 'register' ? 'you@example.com' : 'Email'}
                    aria-label="Email Address"
                    className="w-full rounded-[12px] border border-[#d2d2d7] bg-white px-4 py-2 text-[14.5px] text-[#1d1d1f] placeholder:text-[#86868b] focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20 focus:outline-none transition-all"
                  />
                </div>

                <div>
                  {authMode === 'register' && (
                    <label className="block text-[12px] font-medium text-[#424245] mb-1 px-0.5">
                      Password <span className="text-[#d93025]">*</span>
                    </label>
                  )}
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        authMode === 'login'
                          ? 'Password'
                          : '8+ chars, A–Z, a–z, 0–9, !@#'
                      }
                      aria-label="Password"
                      className="w-full rounded-[12px] border border-[#d2d2d7] bg-white pl-4 pr-11 py-2 text-[14.5px] text-[#1d1d1f] placeholder:text-[#86868b] focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20 focus:outline-none transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-2 my-auto flex h-8 w-8 items-center justify-center rounded-full text-[#86868b] hover:text-[#1d1d1f] transition-colors"
                    >
                      {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-[12px] border border-rose-200 bg-rose-50 px-4 py-3 text-[13.5px] text-rose-800 text-center"
              >
                {error}
              </div>
            )}
            {notice && (
              <div className="rounded-[12px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13.5px] text-emerald-800 text-center">
                {notice}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-full bg-[#0071e3] px-6 py-3 text-[16px] font-medium text-white hover:bg-[#0077ed] active:scale-[0.99] transition-all disabled:opacity-55"
            >
              {busy
                ? 'Please wait...'
                : authMode === 'login'
                  ? 'Sign In'
                  : authMode === 'register'
                    ? 'Create Account'
                    : otpSent
                      ? 'Reset Password'
                      : 'Send Code'}
            </button>

            <div className="pt-2 text-center space-y-2.5 text-[14px]">
              {authMode === 'login' && (
                <>
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('forgot');
                        setResetIdentifier(email);
                        setOtpSent(false);
                        setError('');
                        setNotice('');
                      }}
                      className="text-[#0066cc] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="text-[#6e6e73]">
                    Don&apos;t have a GKNIT Account?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('register');
                        setError('');
                        setNotice('');
                      }}
                      className="text-[#0066cc] hover:underline font-medium"
                    >
                      Create one now
                    </button>
                  </div>
                </>
              )}
              {authMode === 'register' && (
                <div className="text-[#6e6e73]">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setError('');
                      setNotice('');
                    }}
                    className="text-[#0066cc] hover:underline font-medium"
                  >
                    Sign in
                  </button>
                </div>
              )}
              {authMode === 'forgot' && (
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setOtpSent(false);
                      setError('');
                      setNotice('');
                    }}
                    className="text-[#0066cc] hover:underline font-medium"
                  >
                    Back to Sign In
                  </button>
                </div>
              )}
            </div>
          </form>
        </div>
      </div>
    );
  }

  const initials = user.fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'U';

  return (
    <div className="min-h-[84vh] bg-white pt-16 pb-16">
      {/* Clean Enterprise Header Band */}
      <div className="border-b border-[#d2d2d7] bg-[#f5f5f7]/70">
        <div className="mx-auto max-w-[1140px] px-5 sm:px-8 py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="h-12 w-12 shrink-0 rounded-2xl bg-[#1d1d1f] text-white flex items-center justify-center text-[15px] font-semibold tracking-wide shadow-sm">
              {initials}
            </div>
            <div className="min-w-0">
              <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[#1d1d1f] truncate">
                {user.fullName}
              </h1>
              <p className="text-[13.5px] text-[#52525b] truncate">
                {user.email}
                {phoneDraft ? ` · ${phoneDraft}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center justify-center gap-1.5 self-start sm:self-auto rounded-full border border-[#86868b] bg-white px-5 py-2 text-[13px] font-medium text-[#1d1d1f] hover:bg-[#1d1d1f] hover:text-white hover:border-[#1d1d1f] transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-[1140px] px-5 sm:px-8 pt-8 space-y-8">
        {(notice || error) && (
          <div
            className={`border-l-2 px-4 py-2.5 text-[13.5px] font-medium flex items-center gap-2 ${
              error
                ? 'border-rose-600 bg-rose-50/70 text-rose-800'
                : 'border-emerald-600 bg-emerald-50/70 text-emerald-800'
            }`}
          >
            {!error && <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />}
            <span>{error || notice}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: Clean Editorial Personal Information Form */}
          <form onSubmit={handleSaveProfile} className="lg:col-span-6 space-y-5">
            <div className="border-b border-[#d2d2d7] pb-3">
              <h2 className="text-[16px] font-semibold text-[#1d1d1f]">Personal Information</h2>
              <p className="text-[13px] text-[#6e6e73] mt-0.5">
                Keep your contact details up to date for applications and inquiries.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-[12.5px] font-medium text-[#1d1d1f] mb-1.5">
                  Full Name <span className="text-[#d93025]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="w-full rounded-xl border border-[#b0b0b8] bg-white px-3.5 py-2.5 text-[14px] text-[#1d1d1f] focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/15 focus:outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-[#1d1d1f] mb-1.5">
                  Mobile Number (10 digits)
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={phoneDraft}
                  onChange={(e) => setPhoneDraft(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9876543210"
                  className="w-full rounded-xl border border-[#b0b0b8] bg-white px-3.5 py-2.5 text-[14px] text-[#1d1d1f] focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/15 focus:outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-[#1d1d1f] mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="w-full rounded-xl border border-[#c7c7cc] bg-[#f5f5f7] px-3.5 py-2.5 text-[14px] text-[#6e6e73]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[12.5px] font-medium text-[#1d1d1f] mb-1.5">
                  Company (optional)
                </label>
                <input
                  type="text"
                  value={companyDraft}
                  onChange={(e) => setCompanyDraft(e.target.value)}
                  className="w-full rounded-xl border border-[#b0b0b8] bg-white px-3.5 py-2.5 text-[14px] text-[#1d1d1f] focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/15 focus:outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-[#1d1d1f] mb-1.5">
                  City
                </label>
                <input
                  type="text"
                  value={cityDraft}
                  onChange={(e) => setCityDraft(e.target.value)}
                  className="w-full rounded-xl border border-[#b0b0b8] bg-white px-3.5 py-2.5 text-[14px] text-[#1d1d1f] focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/15 focus:outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-[#1d1d1f] mb-1.5">
                  State
                </label>
                <input
                  type="text"
                  value={stateDraft}
                  onChange={(e) => setStateDraft(e.target.value)}
                  className="w-full rounded-xl border border-[#b0b0b8] bg-white px-3.5 py-2.5 text-[14px] text-[#1d1d1f] focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/15 focus:outline-none transition-all"
                />
              </div>
            </div>

            <div className="pt-1 border-t border-[#d2d2d7] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
                <div>
                  <p className="text-[13.5px] font-semibold text-[#1d1d1f]">My Resume</p>
                  <p className="text-[12.5px] text-[#6e6e73]">
                    {resumeName ? resumeName : 'Upload a PDF, DOC, or DOCX (max 5 MB)'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {resumeUrl && (
                    <a
                      href={resumeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full border border-[#0071e3] bg-white px-4 py-1.5 text-[12.5px] font-medium text-[#0071e3] hover:bg-[#0071e3] hover:text-white transition-colors"
                    >
                      View Resume
                    </a>
                  )}
                  <label className="cursor-pointer rounded-full border border-[#86868b] bg-white px-4 py-1.5 text-[12.5px] font-medium text-[#1d1d1f] hover:bg-[#1d1d1f] hover:text-white hover:border-[#1d1d1f] transition-colors">
                    {uploadingResume ? 'Uploading...' : resumeUrl ? 'Replace' : 'Upload Resume'}
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      onChange={(e) => void handleResumeUpload(e)}
                      disabled={uploadingResume}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-full bg-[#0071e3] px-7 py-2.5 text-[14px] font-medium text-white hover:bg-[#0077ed] transition-colors disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                Save Changes
              </button>
            </div>
          </form>

          {/* Right: Clean Hairline List of My Career Applications */}
          <section className="lg:col-span-6 space-y-4">
            <div className="border-b border-[#d2d2d7] pb-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-semibold text-[#1d1d1f]">
                  My Applications
                </h2>
                <p className="text-[13px] text-[#6e6e73] mt-0.5">
                  Roles you have applied for under your profile.
                </p>
              </div>
              <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#f5f5f7] border border-[#d2d2d7] px-2 text-[12px] font-semibold text-[#1d1d1f]">
                {activity.length}
              </span>
            </div>

            {activity.length === 0 ? (
              <div className="py-10 text-[13.5px] text-[#6e6e73] border-b border-[#d2d2d7]">
                No applications found under <strong className="text-[#1d1d1f]">{user.email}</strong> yet.
              </div>
            ) : (
              <div className="divide-y divide-[#d2d2d7] border-b border-[#d2d2d7]">
                {activity.map((item) => (
                  <div
                    key={item.id}
                    className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-[13.5px]"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[#1d1d1f] truncate">
                        {item.companyName?.replace(/^Career:\s*/i, '') || 'Career Application'}
                      </p>
                      <p className="text-[12px] text-[#71717a] mt-0.5">
                        <span className="font-mono">{item.referenceCode}</span> ·{' '}
                        {new Date(item.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {item.resumeUrl && (
                        <a
                          href={item.resumeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[12px] font-medium text-[#0071e3] hover:underline"
                        >
                          View Resume
                        </a>
                      )}
                      <span className="text-[12px] font-medium text-[#3f3f46] bg-[#f4f4f5] px-2.5 py-1 rounded-md">
                        {STAGE_LABELS[item.status.code] || item.status.label}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Clean Flat Delete Account Section (member accounts only) */}
        {!isAdminUser(user) && (
          <section className="border-t border-[#d2d2d7] pt-7">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-[15.5px] font-semibold text-[#1d1d1f]">Delete Account</h2>
                <p className="text-[13px] text-[#6e6e73] mt-0.5">
                  Permanently remove your profile (<span className="text-[#1d1d1f] font-medium">{user.email}</span>
                  {phoneDraft ? ` · ${phoneDraft}` : ''}) and saved details from GKNIT.
                </p>
              </div>
              {!showDeleteConfirm && (
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setShowDeleteConfirm(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 self-start sm:self-auto rounded-full border border-rose-500 bg-white px-5 py-2 text-[13px] font-medium text-rose-600 hover:bg-rose-600 hover:text-white transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Account
                </button>
              )}
            </div>

            {showDeleteConfirm && (
              <form
                onSubmit={handleDeleteAccount}
                className="mt-4 max-w-[580px] rounded-2xl border border-rose-300 bg-rose-50/50 p-5 space-y-3.5"
              >
                <p className="text-[13.5px] text-[#1d1d1f]">
                  This action cannot be undone. Type your email address (
                  <strong>{user.email}</strong>)
                  {phoneDraft ? (
                    <>
                      {' '}
                      or mobile number (<strong>{phoneDraft}</strong>)
                    </>
                  ) : null}{' '}
                  to confirm permanent deletion.
                </p>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    required
                    value={deleteConfirmInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDeleteConfirmInput(/^\d+$/.test(val) ? val.slice(0, 10) : val);
                    }}
                    placeholder={phoneDraft ? `${user.email} or ${phoneDraft}` : user.email}
                    className="flex-1 rounded-xl border border-rose-300 bg-white px-3.5 py-2.5 text-[13.5px] text-[#1d1d1f] focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15 focus:outline-none"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowDeleteConfirm(false);
                        setDeleteConfirmInput('');
                      }}
                      disabled={deleting}
                      className="rounded-full border border-[#86868b] bg-white px-4 py-2 text-[13px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={deleting || !deleteConfirmInput.trim()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-5 py-2 text-[13px] font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {deleting ? 'Deleting...' : 'Confirm Delete'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
