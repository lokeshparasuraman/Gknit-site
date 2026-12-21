import { z } from 'zod';

export const uuidSchema = z.string().uuid();

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(200).optional(),
  sortBy: z.string().trim().max(64).optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

// Auth
export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(8),
  newPassword: z
    .string()
    .min(10, 'New password must be at least 10 characters')
    .regex(/[A-Z]/, 'Password must include an uppercase letter')
    .regex(/[a-z]/, 'Password must include a lowercase letter')
    .regex(/[0-9]/, 'Password must include a number'),
});

// Leads & Inquiries
export const createLeadSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name').max(120),
  companyName: z.string().trim().max(150).optional().or(z.literal('')),
  phone: z
    .string()
    .trim()
    .min(7, 'Please enter a valid phone number')
    .max(25)
    .regex(/^[+\d\s\-()]+$/, 'Phone number contains invalid characters'),
  email: z.string().trim().email('Please enter a valid email address').max(160),
  serviceIds: z.array(z.string().uuid()).min(1, 'Please select at least one service'),
  budgetRangeId: z.string().uuid().optional().nullable().or(z.literal('')),
  message: z
    .string()
    .trim()
    .min(10, 'Please tell us a little more about your requirements (at least 10 characters)')
    .max(4000),
  consent: z.literal(true, {
    errorMap: () => ({ message: 'You must agree to be contacted by GKNIT regarding your inquiry' }),
  }),
  source: z.string().trim().max(60).optional(),
  // Honeypot field for spam protection (must stay empty)
  websiteUrl: z.string().max(0, 'Spam check failed').optional(),
});

export const updateLeadSchema = z.object({
  statusId: z.string().uuid().optional(),
  assignedToId: z.string().uuid().nullable().optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  notes: z.string().max(5000).nullable().optional(),
  budgetRangeId: z.string().uuid().nullable().optional(),
  serviceIds: z.array(z.string().uuid()).min(1).optional(),
});

export const assignLeadSchema = z.object({
  assignedToId: z.string().uuid().nullable(),
  note: z.string().trim().max(500).optional(),
});

export const createLeadActivitySchema = z.object({
  activityType: z.enum(['note', 'call', 'email', 'whatsapp', 'meeting', 'status_change', 'assignment']),
  summary: z.string().trim().min(2).max(200),
  details: z.string().trim().max(4000).optional(),
});

export const leadFilterSchema = paginationQuerySchema.extend({
  statusId: z.string().uuid().optional(),
  assignedToId: z.string().uuid().optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  serviceId: z.string().uuid().optional(),
  source: z.string().trim().max(60).optional(),
  excludeSource: z.string().trim().max(60).optional(),
});

// Services & Categories
export const serviceCategorySchema = z.object({
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(120),
  tagline: z.string().trim().min(2).max(200),
  headline: z.string().trim().min(2).max(200),
  description: z.string().trim().min(5).max(1500),
  heroTheme: z.enum(['dark', 'light', 'navy', 'slate']).default('dark'),
  accentColor: z.string().trim().max(32).default('#0071e3'),
  heroImageUrl: z.string().trim().max(500).optional().nullable(),
  displayOrder: z.number().int().min(0).default(0),
  isFeatured: z.boolean().default(true),
  isActive: z.boolean().default(true),
  seoTitle: z.string().trim().max(160).optional().nullable(),
  seoDescription: z.string().trim().max(320).optional().nullable(),
});

export const serviceSchema = z.object({
  categoryId: z.string().uuid(),
  slug: z.string().trim().min(2).max(100).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(140),
  shortDescription: z.string().trim().min(5).max(400),
  fullDescription: z.string().trim().min(10).max(5000),
  features: z.array(z.string().trim().min(2).max(300)).default([]),
  benefits: z.array(z.string().trim().min(2).max(300)).default([]),
  useCases: z.array(z.object({ title: z.string().min(2).max(160), description: z.string().min(5).max(500) })).default([]),
  iconName: z.string().trim().max(60).optional().nullable(),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  displayOrder: z.number().int().min(0).default(0),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  seoTitle: z.string().trim().max(160).optional().nullable(),
  seoDescription: z.string().trim().max(320).optional().nullable(),
});

// Company Settings
export const updateCompanySettingsSchema = z.object({
  brandName: z.string().trim().min(1).max(80).optional(),
  legalName: z.string().trim().min(2).max(180).optional(),
  domain: z.string().trim().max(120).optional(),
  primaryPhone: z.string().trim().min(7).max(25).optional(),
  secondaryPhone: z.string().trim().max(25).optional().nullable(),
  email: z.string().trim().email().max(160).optional(),
  whatsappNumber: z.string().trim().max(25).optional().nullable(),
  addressLine: z.string().trim().max(250).optional().nullable(),
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
  country: z.string().trim().max(80).optional(),
  postalCode: z.string().trim().max(20).optional().nullable(),
  currency: z.string().trim().length(3).optional(),
  timezone: z.string().trim().max(60).optional(),
  businessHours: z.string().trim().max(160).optional().nullable(),
  aboutSummary: z.string().trim().max(2000).optional().nullable(),
  metaTitle: z.string().trim().max(160).optional().nullable(),
  metaDescription: z.string().trim().max(320).optional().nullable(),
});

// CMS Pages & Sections
export const pageSchema = z.object({
  slug: z.string().trim().min(1).max(100).regex(/^[a-z0-9-/]+$/),
  title: z.string().trim().min(2).max(160),
  subtitle: z.string().trim().max(300).optional().nullable(),
  status: z.enum(['draft', 'published', 'archived']).default('published'),
  seoTitle: z.string().trim().max(160).optional().nullable(),
  seoDescription: z.string().trim().max(320).optional().nullable(),
  canonicalUrl: z.string().trim().max(300).optional().nullable(),
});

export const pageSectionSchema = z.object({
  pageId: z.string().uuid(),
  sectionKey: z.string().trim().min(2).max(80),
  title: z.string().trim().max(200).optional().nullable(),
  subtitle: z.string().trim().max(400).optional().nullable(),
  body: z.string().max(10000).optional().nullable(),
  ctaLabel: z.string().trim().max(80).optional().nullable(),
  ctaHref: z.string().trim().max(250).optional().nullable(),
  secondaryCtaLabel: z.string().trim().max(80).optional().nullable(),
  secondaryCtaHref: z.string().trim().max(250).optional().nullable(),
  theme: z.enum(['dark', 'light', 'navy', 'slate']).default('light'),
  mediaUrl: z.string().trim().max(500).optional().nullable(),
  metadata: z.record(z.unknown()).optional(),
  displayOrder: z.number().int().min(0).default(0),
  isVisible: z.boolean().default(true),
});

// Social Links
export const socialLinkSchema = z.object({
  platform: z.string().trim().min(2).max(40),
  label: z.string().trim().min(2).max(80),
  url: z.string().trim().url('Please provide a valid URL').max(400),
  displayOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

// Testimonials
export const testimonialSchema = z.object({
  authorName: z.string().trim().min(2).max(120),
  authorRole: z.string().trim().max(120).optional().nullable(),
  companyName: z.string().trim().max(140).optional().nullable(),
  quote: z.string().trim().min(10).max(1500),
  rating: z.number().int().min(1).max(5).optional().nullable(),
  avatarUrl: z.string().trim().max(500).optional().nullable(),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(false),
  displayOrder: z.number().int().min(0).default(0),
});

// Case Studies
export const caseStudySchema = z.object({
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(3).max(180),
  clientName: z.string().trim().min(2).max(140),
  industry: z.string().trim().min(2).max(100),
  summary: z.string().trim().min(10).max(500),
  challenge: z.string().trim().min(10).max(4000),
  solution: z.string().trim().min(10).max(4000),
  outcome: z.string().trim().min(10).max(4000),
  coverImageUrl: z.string().trim().max(500).optional().nullable(),
  serviceCategoryId: z.string().uuid().optional().nullable(),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(false),
  publishedAt: z.string().datetime().optional().nullable(),
});

// Newsletter
export const newsletterSubscribeSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').max(160),
  fullName: z.string().trim().max(120).optional(),
  source: z.string().trim().max(60).optional(),
});

// Users & Roles
export const createUserSchema = z.object({
  email: z.string().trim().email().max(160),
  fullName: z.string().trim().min(2).max(120),
  password: z
    .string()
    .min(10, 'Password must be at least 10 characters')
    .regex(/[A-Z]/, 'Password must include an uppercase letter')
    .regex(/[a-z]/, 'Password must include a lowercase letter')
    .regex(/[0-9]/, 'Password must include a number'),
  roleId: z.string().uuid(),
  isActive: z.boolean().default(true),
});

export const updateUserSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  roleId: z.string().uuid().optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(10).optional(),
});

export const updateRolePermissionsSchema = z.object({
  permissionIds: z.array(z.string().uuid()),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateLeadInput = z.infer<typeof createLeadSchema>;
export type UpdateLeadInput = z.infer<typeof updateLeadSchema>;
export type CreateLeadActivityInput = z.infer<typeof createLeadActivitySchema>;
export type ServiceCategoryInput = z.infer<typeof serviceCategorySchema>;
export type ServiceInput = z.infer<typeof serviceSchema>;
export type UpdateCompanySettingsInput = z.infer<typeof updateCompanySettingsSchema>;
export type PageInput = z.infer<typeof pageSchema>;
export type PageSectionInput = z.infer<typeof pageSectionSchema>;
export type SocialLinkInput = z.infer<typeof socialLinkSchema>;
export type TestimonialInput = z.infer<typeof testimonialSchema>;
export type CaseStudyInput = z.infer<typeof caseStudySchema>;
export type NewsletterSubscribeInput = z.infer<typeof newsletterSubscribeSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
