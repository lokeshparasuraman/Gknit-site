import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { FastifyInstance } from 'fastify';
import type { PrismaClient } from '@gknit/database';
import { changePasswordSchema, loginSchema, passwordSchema } from '@gknit/shared';
import { z } from 'zod';
import type { AppConfig } from '../config/env.js';
import {
  CSRF_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  detectSafeResumeType,
  generateCsrfToken,
  hashPassword,
  safeText,
  signSessionToken,
  verifyPassword,
} from '../lib/security.js';
import { recordAuditLog } from '../lib/audit.js';
import { primeAuthUserCache, invalidateAuthUserCache, type createAuthGuards } from '../plugins/auth.js';

const phoneFieldSchema = z
  .string()
  .trim()
  .regex(/^\d{10}$/, 'Mobile number must be exactly 10 digits');

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name').max(120),
  email: z.string().trim().email('Please enter a valid email address').max(160),
  phone: phoneFieldSchema,
  password: passwordSchema,
});

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name').max(120),
  phone: phoneFieldSchema.optional().nullable().or(z.literal('')),
  companyName: z.string().trim().max(150).optional().nullable().or(z.literal('')),
  city: z.string().trim().max(80).optional().nullable().or(z.literal('')),
  state: z.string().trim().max(80).optional().nullable().or(z.literal('')),
});

const requestOtpSchema = z.object({
  identifier: z.string().trim().min(3, 'Enter your registered email or mobile number').max(160),
});

const verifyOtpResetSchema = z.object({
  identifier: z.string().trim().min(3).max(160),
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be a 6-digit code'),
  newPassword: passwordSchema,
});

const deleteAccountSchema = z.object({
  confirmIdentifier: z
    .string()
    .trim()
    .min(3, 'Enter your email address or 10-digit mobile number to confirm.')
    .max(160),
});

function normalizePhoneDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits.length > 10 && digits.startsWith('91') && digits.length === 12 ? digits : digits;
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length <= 4) return '****';
  return `${'*'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

function hashOtp(otp: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(`otp:${otp}`).digest('hex');
}

function verifyOtpHash(otp: string, expectedHash: string, secret: string): boolean {
  const actual = Buffer.from(hashOtp(otp, secret), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

/**
 * Dispatches a 6-digit OTP via configured SMS webhook (SMS_WEBHOOK_URL).
 * In development without a configured SMS provider, logs safely to server stdout.
 */
async function sendSmsOtp(phone: string, otp: string): Promise<'webhook' | 'dev_console'> {
  const webhookUrl = (process.env.SMS_WEBHOOK_URL || '').trim();
  if (webhookUrl) {
    const apiKey = (process.env.SMS_API_KEY || '').trim();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        to: phone,
        message: `Your GKNIT password reset OTP is ${otp}. Valid for 10 minutes. Do not share this code.`,
      }),
    });
    if (!res.ok) {
      throw new Error(`SMS provider returned HTTP ${res.status}`);
    }
    return 'webhook';
  }
  console.log(`[GKNIT DEV OTP] Password reset OTP for ${maskPhone(phone)}: ${otp} (expires in 10m)`);
  return 'dev_console';
}

// Sliding-window brute-force lockout per email (defense-in-depth alongside IP rate limit)
const LOCKOUT_MAX_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;
const failedLoginTracker = new Map<string, { count: number; lockedUntil: number; firstAt: number }>();

function checkEmailLockout(email: string): number | null {
  const rec = failedLoginTracker.get(email);
  if (!rec) return null;
  const now = Date.now();
  if (rec.lockedUntil > now) {
    return Math.ceil((rec.lockedUntil - now) / 1000);
  }
  if (now - rec.firstAt > LOCKOUT_WINDOW_MS) {
    failedLoginTracker.delete(email);
  }
  return null;
}

function recordFailedLogin(email: string): boolean {
  const now = Date.now();
  const prev = failedLoginTracker.get(email);
  if (!prev || now - prev.firstAt > LOCKOUT_WINDOW_MS) {
    failedLoginTracker.set(email, { count: 1, lockedUntil: 0, firstAt: now });
    return false;
  }
  const nextCount = prev.count + 1;
  const lockedUntil = nextCount >= LOCKOUT_MAX_ATTEMPTS ? now + LOCKOUT_WINDOW_MS : 0;
  failedLoginTracker.set(email, { count: nextCount, lockedUntil, firstAt: prev.firstAt });
  return lockedUntil > 0;
}

function clearFailedLogin(email: string): void {
  failedLoginTracker.delete(email);
}

export async function registerAuthRoutes(
  app: FastifyInstance,
  prisma: PrismaClient,
  config: AppConfig,
  guards: ReturnType<typeof createAuthGuards>
) {
const adminLoginSchema = loginSchema.extend({
  roleCode: z.string().trim().min(2).max(60).optional(),
});

// Shared secure login handler enforcing strict account-type separation
  async function handleScopedLogin(
    request: import('fastify').FastifyRequest,
    reply: import('fastify').FastifyReply,
    mode: 'member' | 'admin'
  ) {
    const parsed = (mode === 'admin' ? adminLoginSchema : loginSchema).safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: 'ValidationError',
        details: parsed.error.flatten().fieldErrors,
      });
    }
    const requestedRoleCode =
      mode === 'admin' && 'roleCode' in parsed.data && typeof parsed.data.roleCode === 'string'
        ? parsed.data.roleCode.trim().toLowerCase()
        : '';

    const email = parsed.data.email.toLowerCase();
    const lockoutSeconds = checkEmailLockout(email);
    if (lockoutSeconds !== null) {
      return reply.code(429).send({
        error: 'AccountTemporarilyLocked',
        message: `Too many failed attempts. Please try again in ${Math.max(1, Math.ceil(lockoutSeconds / 60))} minute(s).`,
      });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        profile: { select: { phone: true } },
        role: {
          include: {
            rolePermissions: {
              include: { permission: true },
            },
          },
        },
      },
    });

    if (!user || !user.isActive) {
      recordFailedLogin(email);
      return reply.code(401).send({ error: 'InvalidCredentials', message: 'Invalid email or password.' });
    }

    // Block login if duplicate accounts share the same registered phone number
    if (user.profile?.phone) {
      const phoneMatches = await prisma.userProfile.count({
        where: { phone: user.profile.phone },
      });
      if (phoneMatches > 1) {
        void recordAuditLog(prisma, {
          actorUserId: user.id,
          action: 'auth.login_duplicate_blocked',
          entityType: 'user',
          entityId: user.id,
          request,
        }).catch(() => {});
        return reply.code(409).send({
          error: 'DuplicateAccountBlocked',
          message: 'Duplicate account conflict detected for this mobile number. Please contact support.',
        });
      }
    }

    const isAdminAccount =
      user.role.code === 'super_admin' ||
      (user.role.code !== 'member' &&
        user.role.code !== 'viewer' &&
        user.role.rolePermissions.length > 0);

    // Strictly separate public user login and admin login (generic error prevents role enumeration)
    if (
      (mode === 'member' && isAdminAccount) ||
      (mode === 'admin' && !isAdminAccount) ||
      (mode === 'admin' && requestedRoleCode && user.role.code !== requestedRoleCode)
    ) {
      recordFailedLogin(email);
      return reply.code(401).send({
        error: 'InvalidCredentials',
        message: mode === 'admin' ? 'Invalid email, password, or role.' : 'Invalid email or password.',
      });
    }

    const valid = await verifyPassword(user.passwordHash, parsed.data.password);
    if (!valid) {
      const justLocked = recordFailedLogin(email);
      await recordAuditLog(prisma, {
        actorUserId: user.id,
        action: justLocked ? 'auth.login_locked' : 'auth.login_failed',
        entityType: 'user',
        entityId: user.id,
        request,
      });
      return reply.code(justLocked ? 429 : 401).send({
        error: justLocked ? 'AccountTemporarilyLocked' : 'InvalidCredentials',
        message: justLocked
          ? 'Too many failed attempts. Account temporarily locked for 15 minutes.'
          : 'Invalid email or password.',
      });
    }

    clearFailedLogin(email);

    const token = await signSessionToken(
      { sub: user.id, email: user.email, roleCode: user.role.code },
      config.jwtSecret,
      config.sessionTtlSeconds
    );
    const csrfToken = generateCsrfToken();

    const authUserPayload = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      roleId: user.roleId,
      roleCode: user.role.code,
      roleName: user.role.name,
      permissions: user.role.rolePermissions.map((rp) => rp.permission.code),
    };

    primeAuthUserCache(authUserPayload);

    void prisma.user
      .update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      })
      .catch(() => {});

    void recordAuditLog(prisma, {
      actorUserId: user.id,
      action: mode === 'admin' ? 'auth.admin_login' : 'auth.login',
      entityType: 'user',
      entityId: user.id,
      request,
    }).catch(() => {});

    reply.setCookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: config.cookieSecure,
      sameSite: 'lax',
      path: '/',
      maxAge: config.sessionTtlSeconds,
    });

    reply.setCookie(CSRF_COOKIE_NAME, csrfToken, {
      httpOnly: false,
      secure: config.cookieSecure,
      sameSite: 'lax',
      path: '/',
      maxAge: config.sessionTtlSeconds,
    });

    return {
      user: {
        id: authUserPayload.id,
        email: authUserPayload.email,
        fullName: authUserPayload.fullName,
        roleCode: authUserPayload.roleCode,
        roleName: authUserPayload.roleName,
        permissions: authUserPayload.permissions,
      },
      csrfToken,
    };
  }

  // Public member login (rejects admin accounts)
  app.post(
    '/api/v1/auth/login',
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: '15 minutes',
        },
      },
      schema: {
        tags: ['Authentication'],
        summary: 'Authenticate public member user',
      },
    },
    async (request, reply) => handleScopedLogin(request, reply, 'member')
  );

  // Dedicated admin login (rejects non-admin member accounts)
  app.post(
    '/api/v1/admin/auth/login',
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: '15 minutes',
        },
      },
      schema: {
        tags: ['Authentication'],
        summary: 'Authenticate administrator user',
      },
    },
    async (request, reply) => handleScopedLogin(request, reply, 'admin')
  );

  app.post(
    '/api/v1/auth/logout',
    {
      schema: {
        tags: ['Authentication'],
        summary: 'Clear session cookie',
      },
    },
    async (_request, reply) => {
      invalidateAuthUserCache();
      reply.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
      reply.clearCookie(CSRF_COOKIE_NAME, { path: '/' });
      return { success: true };
    }
  );

  app.get(
    '/api/v1/auth/me',
    {
      preHandler: [guards.authenticate],
      schema: {
        tags: ['Authentication'],
        summary: 'Get currently authenticated admin user profile and permissions',
      },
    },
    async (request) => {
      return {
        user: request.authUser,
        csrfToken: request.cookies?.[CSRF_COOKIE_NAME] || null,
      };
    }
  );

  app.post(
    '/api/v1/auth/change-password',
    {
      preHandler: [guards.authenticate],
      schema: {
        tags: ['Authentication'],
        summary: 'Change current user password',
      },
    },
    async (request, reply) => {
      const parsed = changePasswordSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'ValidationError', details: parsed.error.flatten().fieldErrors });
      }

      const user = await prisma.user.findUnique({ where: { id: request.authUser!.id } });
      if (!user) {
        return reply.code(404).send({ error: 'NotFound' });
      }

      const ok = await verifyPassword(user.passwordHash, parsed.data.currentPassword);
      if (!ok) {
        return reply.code(400).send({ error: 'InvalidPassword', message: 'Current password is incorrect.' });
      }

      const newHash = await hashPassword(parsed.data.newPassword);
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: newHash },
      });

      await recordAuditLog(prisma, {
        actorUserId: user.id,
        action: 'auth.change_password',
        entityType: 'user',
        entityId: user.id,
        request,
      });

      return { success: true };
    }
  );

  // Public member registration (always assigned lowest-privilege 'member' role with ZERO admin permissions)
  app.post(
    '/api/v1/auth/register',
    {
      config: {
        rateLimit: {
          max: 5,
          timeWindow: '15 minutes',
        },
      },
      schema: {
        tags: ['Authentication'],
        summary: 'Register a public member profile account',
      },
    },
    async (request, reply) => {
      const parsed = registerSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'ValidationError',
          message: parsed.error.issues[0]?.message || 'Please check your registration details.',
          details: parsed.error.flatten().fieldErrors,
        });
      }

      const email = parsed.data.email.toLowerCase();
      const cleanPhone = normalizePhoneDigits(parsed.data.phone);
      const [existingEmail, existingPhone] = await Promise.all([
        prisma.user.findUnique({ where: { email }, select: { id: true } }),
        prisma.userProfile.findFirst({ where: { phone: cleanPhone }, select: { id: true } }),
      ]);
      if (existingEmail) {
        return reply.code(409).send({
          error: 'AccountExists',
          message: 'An account with this email already exists. Please sign in instead.',
        });
      }
      if (existingPhone) {
        return reply.code(409).send({
          error: 'PhoneExists',
          message: 'An account with this mobile number already exists. Please sign in instead.',
        });
      }

      const memberRole = await prisma.role.upsert({
        where: { code: 'member' },
        update: {},
        create: {
          code: 'member',
          name: 'Member',
          description: 'Standard website user profile with no admin console access.',
          isSystem: true,
        },
      });

      const passwordHash = await hashPassword(parsed.data.password);
      let user;
      try {
        user = await prisma.user.create({
          data: {
            email,
            fullName: safeText(parsed.data.fullName),
            passwordHash,
            roleId: memberRole.id,
            isActive: true,
            lastLoginAt: new Date(),
            profile: {
              create: {
                phone: cleanPhone,
              },
            },
          },
          include: { profile: true },
        });
      } catch (err) {
        const code = (err as { code?: string }).code;
        if (code === 'P2002') {
          return reply.code(409).send({
            error: 'AccountExists',
            message: 'An account with this email or mobile number already exists.',
          });
        }
        throw err;
      }

      const token = await signSessionToken(
        { sub: user.id, email: user.email, roleCode: 'member' },
        config.jwtSecret,
        config.sessionTtlSeconds
      );
      const csrfToken = generateCsrfToken();

      const authUserPayload = {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        roleId: memberRole.id,
        roleCode: 'member',
        roleName: memberRole.name,
        permissions: [] as string[],
      };
      primeAuthUserCache(authUserPayload);

      void recordAuditLog(prisma, {
        actorUserId: user.id,
        action: 'auth.register',
        entityType: 'user',
        entityId: user.id,
        request,
      }).catch(() => {});

      reply.setCookie(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        secure: config.cookieSecure,
        sameSite: 'lax',
        path: '/',
        maxAge: config.sessionTtlSeconds,
      });
      reply.setCookie(CSRF_COOKIE_NAME, csrfToken, {
        httpOnly: false,
        secure: config.cookieSecure,
        sameSite: 'lax',
        path: '/',
        maxAge: config.sessionTtlSeconds,
      });

      return reply.code(201).send({
        user: {
          id: authUserPayload.id,
          email: authUserPayload.email,
          fullName: authUserPayload.fullName,
          roleCode: authUserPayload.roleCode,
          roleName: authUserPayload.roleName,
          permissions: [],
        },
        csrfToken,
      });
    }
  );

  // Get full normalized profile details for the signed-in user
  app.get(
    '/api/v1/auth/profile',
    {
      preHandler: [guards.authenticate],
      schema: {
        tags: ['Authentication'],
        summary: 'Fetch normalized profile record from user_profiles',
      },
    },
    async (request) => {
      const profile = await prisma.userProfile.findUnique({
        where: { userId: request.authUser!.id },
        select: {
          phone: true,
          phoneVerified: true,
          companyName: true,
          city: true,
          state: true,
          avatarUrl: true,
          resumeUrl: true,
          resumeName: true,
        },
      });
      return {
        profile: profile || {
          phone: null,
          phoneVerified: false,
          companyName: null,
          city: null,
          state: null,
          avatarUrl: null,
          resumeUrl: null,
          resumeName: null,
        },
      };
    }
  );

  // Update own profile (name in users, contact/location in normalized user_profiles)
  app.patch(
    '/api/v1/auth/profile',
    {
      preHandler: [guards.authenticate],
      schema: {
        tags: ['Authentication'],
        summary: 'Update authenticated user profile details',
      },
    },
    async (request, reply) => {
      const parsed = updateProfileSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'ValidationError',
          message: parsed.error.issues[0]?.message || 'Invalid profile data.',
        });
      }
      const cleanName = safeText(parsed.data.fullName);
      const cleanPhone = parsed.data.phone ? normalizePhoneDigits(parsed.data.phone) : null;
      if (cleanPhone) {
        const taken = await prisma.userProfile.findFirst({
          where: { phone: cleanPhone, userId: { not: request.authUser!.id } },
          select: { id: true },
        });
        if (taken) {
          return reply.code(409).send({
            error: 'PhoneExists',
            message: 'This mobile number is already linked to another account.',
          });
        }
      }
      const cleanCompany = parsed.data.companyName ? safeText(parsed.data.companyName) : null;
      const cleanCity = parsed.data.city ? safeText(parsed.data.city) : null;
      const cleanState = parsed.data.state ? safeText(parsed.data.state) : null;

      const [updated, profile] = await prisma.$transaction([
        prisma.user.update({
          where: { id: request.authUser!.id },
          data: { fullName: cleanName },
          select: { id: true, email: true, fullName: true },
        }),
        prisma.userProfile.upsert({
          where: { userId: request.authUser!.id },
          update: {
            phone: cleanPhone !== null && parsed.data.phone !== undefined ? cleanPhone : undefined,
            companyName: parsed.data.companyName !== undefined ? cleanCompany : undefined,
            city: parsed.data.city !== undefined ? cleanCity : undefined,
            state: parsed.data.state !== undefined ? cleanState : undefined,
          },
          create: {
            userId: request.authUser!.id,
            phone: cleanPhone,
            companyName: cleanCompany,
            city: cleanCity,
            state: cleanState,
          },
          select: { phone: true, phoneVerified: true, companyName: true, city: true, state: true, avatarUrl: true },
        }),
      ]);

      primeAuthUserCache({ ...request.authUser!, fullName: updated.fullName });
      return { user: { ...request.authUser!, fullName: updated.fullName }, profile };
    }
  );

  // Permanently delete the signed-in member account (confirmed by email or mobile number)
  app.delete(
    '/api/v1/auth/profile',
    {
      preHandler: [guards.authenticate],
      schema: {
        tags: ['Authentication'],
        summary: 'Permanently delete the authenticated member account from the database',
      },
    },
    async (request, reply) => {
      const parsed = deleteAccountSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'ValidationError',
          message:
            parsed.error.issues[0]?.message ||
            'Enter your email address or 10-digit mobile number to confirm.',
        });
      }

      const email = request.authUser!.email.toLowerCase();
      const user = await prisma.user.findUnique({
        where: { email },
        include: {
          profile: { select: { phone: true, resumeUrl: true } },
          role: { include: { rolePermissions: { select: { id: true } } } },
        },
      });

      if (!user) {
        return reply.code(404).send({
          error: 'NotFound',
          message: 'Account not found.',
        });
      }

      const isAdminAccount =
        user.role.code === 'super_admin' ||
        (user.role.code !== 'member' &&
          user.role.code !== 'viewer' &&
          user.role.rolePermissions.length > 0);

      if (isAdminAccount) {
        return reply.code(403).send({
          error: 'Forbidden',
          message: 'Employee accounts cannot be deleted from the member profile page.',
        });
      }

      const rawConfirm = parsed.data.confirmIdentifier.trim();
      const matchesEmail = rawConfirm.toLowerCase() === user.email.toLowerCase();
      const isDigitsOnly = /^\d+$/.test(rawConfirm);
      if (isDigitsOnly && rawConfirm.length !== 10) {
        return reply.code(400).send({
          error: 'ValidationError',
          message: 'Mobile number must be exactly 10 digits.',
        });
      }
      const matchesPhone = Boolean(
        isDigitsOnly &&
          user.profile?.phone &&
          normalizePhoneDigits(user.profile.phone) === rawConfirm
      );

      if (!matchesEmail && !matchesPhone) {
        return reply.code(400).send({
          error: 'ConfirmationMismatch',
          message: 'Please enter your registered email address or 10-digit mobile number exactly.',
        });
      }

      // Best-effort cleanup of uploaded profile resume file
      if (user.profile?.resumeUrl && user.profile.resumeUrl.startsWith('/uploads/resumes/')) {
        const resumeFile = path.basename(user.profile.resumeUrl);
        await fs.unlink(path.join(config.uploadDir, 'resumes', resumeFile)).catch(() => {});
      }

      // Delete permanently by unique email (cascades user_profiles & password_reset_otps)
      await prisma.user.delete({ where: { email: user.email } });

      clearFailedLogin(user.email.toLowerCase());
      invalidateAuthUserCache();

      void recordAuditLog(prisma, {
        actorUserId: null,
        action: 'auth.account_deleted_by_user',
        entityType: 'user',
        entityId: null,
        oldValues: {
          email: user.email,
          phone: user.profile?.phone || null,
        },
        request,
      }).catch(() => {});

      reply.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
      reply.clearCookie(CSRF_COOKIE_NAME, { path: '/' });

      return {
        success: true,
        message: 'Your account has been permanently deleted.',
      };
    }
  );

  // Forgot password Step 1: Request 6-digit OTP to registered mobile number
  app.post(
    '/api/v1/auth/forgot-password/request-otp',
    {
      config: {
        rateLimit: {
          max: 5,
          timeWindow: '15 minutes',
        },
      },
      schema: {
        tags: ['Authentication'],
        summary: 'Send a hashed 6-digit password reset OTP to the registered mobile number',
      },
    },
    async (request, reply) => {
      const parsed = requestOtpSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'ValidationError',
          message: parsed.error.issues[0]?.message || 'Enter a valid email or mobile number.',
        });
      }

      const raw = parsed.data.identifier;
      const isEmail = raw.includes('@');
      const normalizedPhone = isEmail ? '' : normalizePhoneDigits(raw);

      const user = isEmail
        ? await prisma.user.findUnique({
            where: { email: raw.toLowerCase() },
            include: { profile: true },
          })
        : await prisma.user.findFirst({
            where: {
              profile: { phone: normalizedPhone },
              isActive: true,
            },
            include: { profile: true },
          });

      // Generic safe message prevents account enumeration
      const genericMessage =
        'If an active account with a registered mobile number matches, a 6-digit OTP has been sent.';

      if (!user || !user.isActive || !user.profile?.phone) {
        return { success: true, message: genericMessage };
      }

      const otp = String(crypto.randomInt(100000, 1000000));
      const otpHash = hashOtp(otp, config.jwtSecret);
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await prisma.$transaction([
        prisma.passwordResetOtp.updateMany({
          where: { userId: user.id, consumedAt: null },
          data: { consumedAt: new Date() },
        }),
        prisma.passwordResetOtp.create({
          data: {
            userId: user.id,
            phone: user.profile.phone,
            otpHash,
            maxAttempts: 5,
            expiresAt,
            requestIp: request.ip || null,
          },
        }),
      ]);

      try {
        await sendSmsOtp(user.profile.phone, otp);
      } catch (err) {
        request.log.error({ err }, 'Failed to dispatch SMS OTP');
        return reply.code(502).send({
          error: 'SmsDeliveryFailed',
          message: 'Unable to send SMS OTP right now. Please try again shortly.',
        });
      }

      void recordAuditLog(prisma, {
        actorUserId: user.id,
        action: 'auth.password_reset_otp_requested',
        entityType: 'user',
        entityId: user.id,
        request,
      }).catch(() => {});

      return {
        success: true,
        message: `${genericMessage} (${maskPhone(user.profile.phone)})`,
      };
    }
  );

  // Forgot password Step 2: Verify 6-digit OTP & set new strong password
  app.post(
    '/api/v1/auth/forgot-password/verify-reset',
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: '15 minutes',
        },
      },
      schema: {
        tags: ['Authentication'],
        summary: 'Verify mobile OTP and reset user password',
      },
    },
    async (request, reply) => {
      const parsed = verifyOtpResetSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'ValidationError',
          message: parsed.error.issues[0]?.message || 'Check your OTP and new password.',
        });
      }

      const raw = parsed.data.identifier;
      const isEmail = raw.includes('@');
      const normalizedPhone = isEmail ? '' : normalizePhoneDigits(raw);

      const user = isEmail
        ? await prisma.user.findUnique({ where: { email: raw.toLowerCase() } })
        : await prisma.user.findFirst({
            where: { profile: { phone: normalizedPhone }, isActive: true },
          });

      if (!user || !user.isActive) {
        return reply.code(400).send({
          error: 'InvalidOtp',
          message: 'Invalid or expired OTP.',
        });
      }

      const activeOtp = await prisma.passwordResetOtp.findFirst({
        where: {
          userId: user.id,
          consumedAt: null,
          expiresAt: { gt: new Date() },
        },
        orderBy: { createdAt: 'desc' },
      });

      if (!activeOtp || activeOtp.attempts >= activeOtp.maxAttempts) {
        return reply.code(400).send({
          error: 'InvalidOtp',
          message: 'Invalid or expired OTP. Please request a new code.',
        });
      }

      const isMatch = verifyOtpHash(parsed.data.otp, activeOtp.otpHash, config.jwtSecret);
      if (!isMatch) {
        await prisma.passwordResetOtp.update({
          where: { id: activeOtp.id },
          data: { attempts: { increment: 1 } },
        });
        return reply.code(400).send({
          error: 'InvalidOtp',
          message: 'Invalid or expired OTP.',
        });
      }

      const newHash = await hashPassword(parsed.data.newPassword);
      await prisma.$transaction([
        prisma.passwordResetOtp.update({
          where: { id: activeOtp.id },
          data: { consumedAt: new Date() },
        }),
        prisma.user.update({
          where: { id: user.id },
          data: { passwordHash: newHash },
        }),
      ]);

      clearFailedLogin(user.email.toLowerCase());
      invalidateAuthUserCache();

      void recordAuditLog(prisma, {
        actorUserId: user.id,
        action: 'auth.password_reset_completed',
        entityType: 'user',
        entityId: user.id,
        request,
      }).catch(() => {});

      return {
        success: true,
        message: 'Password reset successfully. You can now sign in with your new password.',
      };
    }
  );

  // Upload / replace user's own profile resume (PDF / DOC / DOCX, max 5 MB)
  app.post(
    '/api/v1/auth/profile/resume',
    {
      preHandler: [guards.authenticate],
      schema: {
        tags: ['Authentication'],
        summary: 'Upload resume PDF/DOC/DOCX to the authenticated user profile',
      },
    },
    async (request, reply) => {
      if (!request.isMultipart()) {
        return reply.code(400).send({
          error: 'InvalidContentType',
          message: 'Upload must be multipart/form-data.',
        });
      }
      const part = await request.file();
      if (!part || !part.filename) {
        return reply.code(400).send({
          error: 'ResumeRequired',
          message: 'Please select a PDF, DOC, or DOCX file.',
        });
      }
      const buffer = await part.toBuffer();
      const maxBytes = 5 * 1024 * 1024;
      if (buffer.length === 0 || buffer.length > maxBytes) {
        return reply.code(413).send({
          error: 'FileTooLarge',
          message: 'Resume file must be under 5 MB.',
        });
      }
      const detected = detectSafeResumeType(part.filename, part.mimetype || '', buffer);
      if (!detected) {
        return reply.code(400).send({
          error: 'UnsupportedMediaType',
          message: 'Only valid PDF, DOC, or DOCX files are allowed.',
        });
      }
      const safeOriginal =
        path.basename(part.filename).replace(/[^\w.\-\s()]/g, '_').slice(0, 200) ||
        `resume${detected.ext}`;
      const fileName = `${Date.now()}-${crypto.randomBytes(16).toString('hex')}${detected.ext}`;
      const targetDir = path.join(config.uploadDir, 'resumes');
      await fs.mkdir(targetDir, { recursive: true });
      await fs.writeFile(path.join(targetDir, fileName), buffer);
      const resumeUrl = `/uploads/resumes/${fileName}`;

      const profile = await prisma.userProfile.upsert({
        where: { userId: request.authUser!.id },
        update: { resumeUrl, resumeName: safeOriginal },
        create: { userId: request.authUser!.id, resumeUrl, resumeName: safeOriginal },
        select: { resumeUrl: true, resumeName: true },
      });

      return { resumeUrl: profile.resumeUrl, resumeName: profile.resumeName };
    }
  );

  // Authenticated user's own career applications only (strictly scoped to own userId or email)
  app.get(
    '/api/v1/auth/my-activity',
    {
      preHandler: [guards.authenticate],
      schema: {
        tags: ['Authentication'],
        summary: 'Fetch career applications submitted by the signed-in user',
      },
    },
    async (request) => {
      const email = request.authUser!.email.toLowerCase();
      const rows = await prisma.lead.findMany({
        where: {
          source: 'careers',
          OR: [{ userId: request.authUser!.id }, { email }],
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
        select: {
          id: true,
          referenceCode: true,
          companyName: true,
          source: true,
          createdAt: true,
          status: { select: { code: true, label: true, colorHex: true } },
          activities: {
            select: { metadata: true },
            orderBy: { createdAt: 'asc' },
            take: 5,
          },
        },
      });
      const items = rows.map((row) => {
        let resumeUrl: string | null = null;
        let resumeName: string | null = null;
        for (const act of row.activities) {
          const meta = act.metadata as Record<string, unknown> | null;
          if (meta && typeof meta.resumeUrl === 'string' && meta.resumeUrl) {
            resumeUrl = meta.resumeUrl;
            resumeName =
              typeof meta.resumeOriginalName === 'string' ? meta.resumeOriginalName : 'Resume';
            break;
          }
        }
        return {
          id: row.id,
          referenceCode: row.referenceCode,
          companyName: row.companyName,
          source: row.source,
          createdAt: row.createdAt,
          status: row.status,
          resumeUrl,
          resumeName,
        };
      });
      return { items };
    }
  );
}
