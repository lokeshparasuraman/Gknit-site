export const COMPANY_DEFAULTS = {
  brandName: 'GKNIT',
  legalName: 'Global Knowledge Network Info Technologies',
  domain: 'gknit.co.in',
  primaryPhone: '+91 9442946688',
  secondaryPhone: '+91 9443531219',
  whatsappNumber: '919442946688',
  email: 'sales@gknit.co.in',
  addressLine: 'GKNIT, No.9/1c,Annai illam, #3 street, TAMS Colony, Bharatiar ITI compound, Dharmapuri',
  city: 'Dharmapuri',
  state: 'Tamil Nadu',
  country: 'India',
  currency: 'INR',
  timezone: 'Asia/Kolkata',
  businessHours: 'Mon – Sat, 9:30 AM – 6:30 PM IST',
  aboutSummary:
    'Global Knowledge Network Info Technologies (GKNIT) engineers intelligent business automation, digital products, cloud communication infrastructure, and CRM systems for modern enterprises.',
} as const;

export const PERMISSIONS = [
  { code: 'dashboard:read', name: 'View Dashboard', module: 'dashboard' },
  { code: 'leads:read', name: 'View Leads', module: 'leads' },
  { code: 'leads:write', name: 'Manage Leads', module: 'leads' },
  { code: 'leads:assign', name: 'Assign Leads', module: 'leads' },
  { code: 'leads:delete', name: 'Delete Leads', module: 'leads' },
  { code: 'services:read', name: 'View Services', module: 'services' },
  { code: 'services:write', name: 'Manage Services', module: 'services' },
  { code: 'pages:read', name: 'View CMS Pages', module: 'cms' },
  { code: 'pages:write', name: 'Edit CMS Pages', module: 'cms' },
  { code: 'settings:read', name: 'View Settings', module: 'settings' },
  { code: 'settings:write', name: 'Edit Settings', module: 'settings' },
  { code: 'media:read', name: 'View Media Assets', module: 'media' },
  { code: 'media:write', name: 'Manage Media Assets', module: 'media' },
  { code: 'testimonials:write', name: 'Manage Testimonials', module: 'content' },
  { code: 'case_studies:write', name: 'Manage Case Studies', module: 'content' },
  { code: 'newsletter:read', name: 'View Newsletter Subscribers', module: 'newsletter' },
  { code: 'newsletter:write', name: 'Manage Newsletter Subscribers', module: 'newsletter' },
  { code: 'users:read', name: 'View Users', module: 'users' },
  { code: 'users:write', name: 'Manage Users', module: 'users' },
  { code: 'roles:write', name: 'Manage Roles & Permissions', module: 'users' },
  { code: 'analytics:read', name: 'View Analytics', module: 'analytics' },
  { code: 'audit_logs:read', name: 'View Audit Logs', module: 'security' },
] as const;

export type PermissionCode = (typeof PERMISSIONS)[number]['code'];

export const SOLUTION_CATEGORY_SLUGS = [
  'digital-growth',
  'whatsapp-automation',
  'cloud-voice',
  'crm-lead-management',
] as const;

export type SolutionCategorySlug = (typeof SOLUTION_CATEGORY_SLUGS)[number];
