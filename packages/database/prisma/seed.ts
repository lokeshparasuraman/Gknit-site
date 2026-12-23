import { PrismaClient } from '@prisma/client';
import { hash } from '@node-rs/argon2';
import { COMPANY_DEFAULTS, PERMISSIONS, passwordSchema } from '@gknit/shared';

const prisma = new PrismaClient();

// @node-rs/argon2 Algorithm.Argon2id === 2
const ARGON2_OPTIONS = {
  algorithm: 2,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 1,
};

async function main() {
  console.log('Seeding GKNIT PostgreSQL database...');

  // 1. Permissions
  const permissionRecords = new Map<string, string>();
  for (const perm of PERMISSIONS) {
    const upserted = await prisma.permission.upsert({
      where: { code: perm.code },
      update: { name: perm.name, module: perm.module },
      create: {
        code: perm.code,
        name: perm.name,
        module: perm.module,
        description: `Allows user to ${perm.name.toLowerCase()}`,
      },
    });
    permissionRecords.set(perm.code, upserted.id);
  }

  // 2. Roles & RolePermissions
  const roleDefinitions = [
    {
      code: 'super_admin',
      name: 'Super Administrator',
      description: 'Full unrestricted access across all GKNIT platform modules, security, and users.',
      isSystem: true,
      permissions: PERMISSIONS.map((p) => p.code),
    },
    {
      code: 'admin',
      name: 'Administrator',
      description: 'Manages leads, services, CMS content, company settings, and team members.',
      isSystem: true,
      permissions: PERMISSIONS.filter((p) => p.code !== 'roles:write').map((p) => p.code),
    },
    {
      code: 'sales_manager',
      name: 'Sales Manager',
      description: 'Manages incoming inquiries, lead status updates, assignments, and sales analytics.',
      isSystem: true,
      permissions: [
        'dashboard:read',
        'leads:read',
        'leads:write',
        'leads:assign',
        'services:read',
        'analytics:read',
        'newsletter:read',
      ],
    },
    {
      code: 'content_editor',
      name: 'Content Editor',
      description: 'Edits website pages, services, media assets, testimonials, and case studies.',
      isSystem: true,
      permissions: [
        'dashboard:read',
        'services:read',
        'services:write',
        'pages:read',
        'pages:write',
        'media:read',
        'media:write',
        'testimonials:write',
        'case_studies:write',
      ],
    },
    {
      code: 'viewer',
      name: 'Viewer',
      description: 'Read-only visibility into dashboard, leads, services, and analytics.',
      isSystem: true,
      permissions: ['dashboard:read', 'leads:read', 'services:read', 'pages:read', 'analytics:read'],
    },
  ];

  const roleIdMap = new Map<string, string>();
  for (const roleDef of roleDefinitions) {
    const role = await prisma.role.upsert({
      where: { code: roleDef.code },
      update: { name: roleDef.name, description: roleDef.description },
      create: {
        code: roleDef.code,
        name: roleDef.name,
        description: roleDef.description,
        isSystem: roleDef.isSystem,
      },
    });
    roleIdMap.set(roleDef.code, role.id);

    for (const permCode of roleDef.permissions) {
      const permId = permissionRecords.get(permCode);
      if (permId) {
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId: permId } },
          update: {},
          create: { roleId: role.id, permissionId: permId },
        });
      }
    }
  }

  // 3. Initial Super Admin User (credentials strictly from environment variables)
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@gknit.co.in').toLowerCase();
  const adminPassword = (process.env.SEED_ADMIN_PASSWORD || '').trim();
  const passwordCheck = passwordSchema.safeParse(adminPassword);
  if (!passwordCheck.success) {
    const reasons = passwordCheck.error.issues.map((issue) => issue.message).join('; ');
    throw new Error(
      `SEED_ADMIN_PASSWORD in .env does not meet password requirements: ${reasons}.`
    );
  }
  const adminName = process.env.SEED_ADMIN_NAME || 'GKNIT Administrator';
  const superAdminRoleId = roleIdMap.get('super_admin')!;

  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    const passwordHash = await hash(adminPassword, ARGON2_OPTIONS);
    await prisma.user.create({
      data: {
        email: adminEmail,
        fullName: adminName,
        passwordHash,
        roleId: superAdminRoleId,
        isActive: true,
      },
    });
  }

  // 4. Company Settings (editable via Admin Dashboard — street address left blank intentionally)
  await prisma.companySetting.upsert({
    where: { singletonKey: 'default' },
    update: {
      addressLine: COMPANY_DEFAULTS.addressLine,
      aboutSummary: COMPANY_DEFAULTS.aboutSummary,
      metaDescription:
        'Intelligent automation, digital experiences, cloud telephony, and CRM solutions engineered for modern businesses.',
    },
    create: {
      singletonKey: 'default',
      brandName: COMPANY_DEFAULTS.brandName,
      legalName: COMPANY_DEFAULTS.legalName,
      domain: COMPANY_DEFAULTS.domain,
      primaryPhone: COMPANY_DEFAULTS.primaryPhone,
      secondaryPhone: COMPANY_DEFAULTS.secondaryPhone,
      email: COMPANY_DEFAULTS.email,
      whatsappNumber: COMPANY_DEFAULTS.whatsappNumber,
      addressLine: COMPANY_DEFAULTS.addressLine,
      city: COMPANY_DEFAULTS.city,
      state: COMPANY_DEFAULTS.state,
      country: COMPANY_DEFAULTS.country,
      currency: COMPANY_DEFAULTS.currency,
      timezone: COMPANY_DEFAULTS.timezone,
      businessHours: COMPANY_DEFAULTS.businessHours,
      aboutSummary: COMPANY_DEFAULTS.aboutSummary,
      metaTitle: 'GKNIT — Global Knowledge Network Info Technologies',
      metaDescription:
        'Intelligent automation, digital experiences, cloud telephony, and CRM solutions engineered for modern businesses.',
    },
  });

  // 5. Lead Statuses
  const statuses = [
    { code: 'new', label: 'New Inquiry', colorHex: '#0071e3', displayOrder: 1, isDefault: true, isTerminal: false },
    { code: 'contacted', label: 'Contacted', colorHex: '#0ea5a4', displayOrder: 2, isDefault: false, isTerminal: false },
    { code: 'qualified', label: 'Qualified', colorHex: '#6366f1', displayOrder: 3, isDefault: false, isTerminal: false },
    { code: 'proposal_sent', label: 'Proposal Sent', colorHex: '#f59e0b', displayOrder: 4, isDefault: false, isTerminal: false },
    { code: 'negotiation', label: 'Negotiation', colorHex: '#8b5cf6', displayOrder: 5, isDefault: false, isTerminal: false },
    { code: 'won', label: 'Won', colorHex: '#10b981', displayOrder: 6, isDefault: false, isTerminal: true },
    { code: 'lost', label: 'Closed Lost', colorHex: '#64748b', displayOrder: 7, isDefault: false, isTerminal: true },
    { code: 'archived', label: 'Archived', colorHex: '#94a3b8', displayOrder: 8, isDefault: false, isTerminal: true },
  ];
  for (const st of statuses) {
    await prisma.leadStatus.upsert({
      where: { code: st.code },
      update: { label: st.label, colorHex: st.colorHex, displayOrder: st.displayOrder },
      create: st,
    });
  }

  // 6. Budget Ranges (INR)
  const budgetRanges = [
    { label: 'Under ₹25,000', minAmountInr: 0, maxAmountInr: 25000, displayOrder: 1 },
    { label: '₹25,000 – ₹75,000', minAmountInr: 25000, maxAmountInr: 75000, displayOrder: 2 },
    { label: '₹75,000 – ₹2,00,000', minAmountInr: 75000, maxAmountInr: 200000, displayOrder: 3 },
    { label: '₹2,00,000 – ₹5,00,000', minAmountInr: 200000, maxAmountInr: 500000, displayOrder: 4 },
    { label: '₹5,00,000+', minAmountInr: 500000, maxAmountInr: null, displayOrder: 5 },
    { label: 'Not sure yet — Advise me', minAmountInr: null, maxAmountInr: null, displayOrder: 6 },
  ];
  for (const br of budgetRanges) {
    await prisma.budgetRange.upsert({
      where: { label: br.label },
      update: { minAmountInr: br.minAmountInr, maxAmountInr: br.maxAmountInr, displayOrder: br.displayOrder },
      create: br,
    });
  }

  // 7. Social Links
  const socialLinks = [
    { platform: 'whatsapp', label: 'WhatsApp', url: 'https://wa.me/919442946688', displayOrder: 1 },
    { platform: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com', displayOrder: 2 },
    { platform: 'instagram', label: 'Instagram', url: 'https://www.instagram.com', displayOrder: 3 },
    { platform: 'facebook', label: 'Facebook', url: 'https://www.facebook.com', displayOrder: 4 },
    { platform: 'youtube', label: 'YouTube', url: 'https://www.youtube.com', displayOrder: 5 },
  ];
  for (const sl of socialLinks) {
    await prisma.socialLink.upsert({
      where: { platform: sl.platform },
      update: { label: sl.label, displayOrder: sl.displayOrder },
      create: sl,
    });
  }

  // 8. Service Categories & Services (All 5 categories + complete catalog)
  const catalog = [
    {
      slug: 'digital-growth',
      name: 'Digital Growth',
      tagline: 'Design. Engineering. Mobile.',
      headline: 'Your Digital Presence. Elevated.',
      description:
        'Beautiful digital experiences designed to help businesses connect, communicate and grow.',
      heroTheme: 'light',
      accentColor: '#0071e3',
      heroImageUrl: '/images/card-digital-growth.jpg',
      displayOrder: 1,
      seoTitle: 'Digital Growth & Web Engineering | GKNIT',
      seoDescription:
        'Graphics design, AI video creation, custom web development, ecommerce platforms, and Android app development by GKNIT.',
      services: [
        {
          slug: 'graphics-design',
          name: 'Graphics Design',
          shortDescription: 'Cohesive brand identities, campaign visuals, and high-precision marketing collateral crafted for clarity.',
          fullDescription:
            'We design distinctive visual identity systems, digital brand guidelines, social campaign creatives, product catalogs, and executive presentation decks built to elevate brand recall across every touchpoint.',
          features: [
            'Brand identity & visual guidelines',
            'Social media and digital ad creative systems',
            'Product packaging, brochures & print-ready collateral',
            'UI visual assets and custom vector iconography',
          ],
          benefits: [
            'Consistent, unmistakable brand presence across channels',
            'Faster campaign execution with reusable design systems',
            'Higher audience clarity and visual polish',
          ],
          useCases: [
            { title: 'Brand Launch & Refresh', description: 'Complete visual identity rollout for growing businesses entering digital markets.' },
            { title: 'Campaign Creative Engines', description: 'Structured multi-format visual kits for Meta, WhatsApp, and web campaigns.' },
          ],
          iconName: 'Palette',
          displayOrder: 1,
          isFeatured: true,
        },
        {
          slug: 'ai-video-creation',
          name: 'AI Video Creation',
          shortDescription: 'Studio-grade product explainers, multilingual brand reels, and promotional videos produced with AI workflows.',
          fullDescription:
            'Accelerate visual storytelling with modern AI-assisted video production—combining crisp scripting, motion design, voice synthesis, and brand-consistent editing for product launches, social campaigns, and customer onboarding.',
          features: [
            'Product explainer & promotional video production',
            'Regional and multilingual voiceovers for Tamil, English, and Hindi audiences',
            'Short-form social reels and ad creative variations',
            'Brand-aligned motion graphics and captioning',
          ],
          benefits: [
            'Significantly shorter production turnaround times',
            'Scalable localized video content without repeated studio shoots',
            'Engaging storytelling formatted for web, WhatsApp, and social feeds',
          ],
          useCases: [
            { title: 'Product Showcase Videos', description: 'Crisp launch videos highlighting product features and business value.' },
            { title: 'Multilingual Outreach', description: 'Localized campaign reels tailored to regional customer segments.' },
          ],
          iconName: 'Film',
          displayOrder: 2,
          isFeatured: true,
        },
        {
          slug: 'web-development',
          name: 'Web Development',
          shortDescription: 'High-speed, search-optimized websites and custom web applications engineered with modern architecture.',
          fullDescription:
            'From flagship corporate websites to bespoke business portals, we engineer fast, secure, responsive web platforms using modern frameworks, clean semantics, and maintainable cloud architecture.',
          features: [
            'Server-rendered, SEO-ready responsive web architecture',
            'Custom business portals, booking flows, and CMS integration',
            'Performance optimization focused on Core Web Vitals',
            'Accessibility-conscious UI and enterprise security practices',
          ],
          benefits: [
            'First-impression credibility that reflects product quality',
            'Faster load times on both desktop and mobile networks',
            'Flexible content management without developer bottlenecks',
          ],
          useCases: [
            { title: 'Flagship Brand Websites', description: 'Editorial-grade digital storefronts engineered for high conversion.' },
            { title: 'Customer & Partner Portals', description: 'Authenticated web applications integrated with internal workflows.' },
          ],
          iconName: 'Globe',
          displayOrder: 3,
          isFeatured: true,
        },
        {
          slug: 'ecommerce-development',
          name: 'Ecommerce Development',
          shortDescription: 'Seamless online storefronts with Indian payment gateways, inventory workflows, and conversion-focused UX.',
          fullDescription:
            'Build dependable ecommerce experiences tailored for retail, D2C, and B2B commerce—complete with intuitive product discovery, UPI & card checkout integrations, order notifications, and catalog administration.',
          features: [
            'Custom product catalog, variants, and smart filtering',
            'Razorpay, UPI, card, and COD checkout workflows',
            'Automated WhatsApp and email order status updates',
            'Inventory management, GST-ready invoicing, and shipping integration',
          ],
          benefits: [
            'Frictionless mobile checkout built for Indian buyers',
            'Direct ownership of customer data and brand experience',
            'Unified operations across web catalog, WhatsApp, and CRM',
          ],
          useCases: [
            { title: 'D2C Retail Storefronts', description: 'Mobile-first shopping experiences with rapid checkout and WhatsApp order tracking.' },
            { title: 'B2B Wholesale Ordering', description: 'Tiered pricing and bulk inquiry portals for distributors and dealers.' },
          ],
          iconName: 'ShoppingBag',
          displayOrder: 4,
          isFeatured: true,
        },
        {
          slug: 'android-app-development',
          name: 'Android App Development',
          shortDescription: 'Reliable, intuitive Android applications built for customers, field teams, and operational workflows.',
          fullDescription:
            'We architect and deliver smooth, resilient Android applications designed for everyday reliability—covering consumer apps, delivery and field service apps, and Play Store release management.',
          features: [
            'Modern responsive UI optimized for diverse Android devices',
            'Offline-resilient local caching and background sync',
            'Push notifications, deep links, and secure REST API integration',
            'Google Play Store compliance, telemetry, and release support',
          ],
          benefits: [
            'Direct presence on the devices your customers use daily',
            'Real-time visibility for field sales and service teams',
            'Clean architecture engineered for long-term updates',
          ],
          useCases: [
            { title: 'Customer Companion Apps', description: 'Direct booking, catalog browsing, and loyalty engagement on Android.' },
            { title: 'Field Operations Apps', description: 'Mobile attendance, order capture, and lead follow-up for distributed teams.' },
          ],
          iconName: 'Smartphone',
          displayOrder: 5,
          isFeatured: true,
        },
      ],
    },
    {
      slug: 'whatsapp-automation',
      name: 'WhatsApp Automation',
      tagline: 'Official API. Intelligent Workflows.',
      headline: 'Conversations. On Autopilot.',
      description:
        'Smarter customer communication through intelligent WhatsApp automation.',
      heroTheme: 'dark',
      accentColor: '#10b981',
      heroImageUrl: '/images/card-whatsapp-automation.jpg',
      displayOrder: 2,
      seoTitle: 'WhatsApp Business API & Automation | GKNIT',
      seoDescription:
        'WhatsApp Bulk Messaging, Official WhatsApp Business API, interactive bots, and hosted WhatsApp CRM solutions from GKNIT.',
      services: [
        {
          slug: 'whatsapp-bulk-messaging',
          name: 'WhatsApp Bulk Messaging',
          shortDescription: 'Structured, opt-in broadcast campaigns with rich media templates, scheduling, and delivery tracking.',
          fullDescription:
            'Reach opted-in customers with timely announcements, seasonal offers, payment reminders, and event updates using template-compliant messaging workflows and clear campaign delivery reports.',
          features: [
            'Approved template management with image, PDF, and CTA buttons',
            'Audience segmentation by tag, service interest, or geography',
            'Scheduled campaign dispatches with delivery and read visibility',
            'Opt-out compliance and structured contact list hygiene',
          ],
          benefits: [
            'Immediate visibility where customers already communicate',
            'Targeted announcements without manual copy-paste work',
            'Clear visibility into campaign engagement and replies',
          ],
          useCases: [
            { title: 'Product & Offer Broadcasts', description: 'Segmented updates sent to opted-in customers with one-tap inquiry buttons.' },
            { title: 'Renewal & Appointment Reminders', description: 'Automated scheduled reminders that reduce missed commitments.' },
          ],
          iconName: 'Send',
          displayOrder: 1,
          isFeatured: true,
        },
        {
          slug: 'whatsapp-business-api',
          name: 'WhatsApp Business API',
          shortDescription: 'Official Meta Cloud API onboarding, webhook architecture, and transactional messaging integration.',
          fullDescription:
            'Move beyond single-phone WhatsApp limitations with Official WhatsApp Business API infrastructure—supporting multi-agent inbox access, verified business profiles, automated notifications, and ERP/CRM webhooks.',
          features: [
            'Official Meta Business verification and API provisioning support',
            'Automated transactional alerts for orders, invoices, and OTPs',
            'Webhook integration with websites, ecommerce stores, and CRMs',
            'Multi-agent shared team inbox with role-based permissions',
          ],
          benefits: [
            'Reliable enterprise-grade messaging infrastructure',
            'Zero dependency on a single physical mobile handset',
            'Seamless synchronization between website events and customer chats',
          ],
          useCases: [
            { title: 'Order & Support Alerts', description: 'Instant automated confirmations triggered directly from your backend.' },
            { title: 'Centralized Team Inbox', description: 'Multiple sales and support staff handling one official business number.' },
          ],
          iconName: 'MessageSquare',
          displayOrder: 2,
          isFeatured: true,
        },
        {
          slug: 'whatsapp-automation-bots',
          name: 'WhatsApp Automation / Bots',
          shortDescription: 'Interactive menu flows, instant FAQ resolution, lead capture, and intelligent human handoff.',
          fullDescription:
            'Design structured conversational journeys on WhatsApp that greet every inquiry instantly, capture customer details, share brochures or catalogs, answer common questions, and route hot leads directly to your team.',
          features: [
            'Interactive list menus, quick-reply buttons, and WhatsApp Flows',
            'Automated lead qualification and catalog delivery',
            'Keyword and intent routing with seamless human agent takeover',
            'After-hours auto-responses with scheduled follow-up triggers',
          ],
          benefits: [
            'Instant responses day and night without manual delay',
            'Consistent qualification of every incoming WhatsApp message',
            'Reduced repetitive workload for customer-facing teams',
          ],
          useCases: [
            { title: 'Automated Inquiry Capture', description: 'Collect name, service interest, and city right inside WhatsApp.' },
            { title: 'Self-Service Support', description: 'Deliver brochures, pricing guides, and order status automatically.' },
          ],
          iconName: 'Bot',
          displayOrder: 3,
          isFeatured: true,
        },
        {
          slug: 'whatsapp-crm-hosting',
          name: 'WhatsApp CRM Hosting',
          shortDescription: 'Dedicated managed hosting for your WhatsApp CRM workspace with security, backups, and uptime care.',
          fullDescription:
            'Run your WhatsApp CRM on dedicated, managed cloud infrastructure configured by GKNIT—giving your team a fast, secure workspace for contact history, chat assignments, labels, and automated pipelines.',
          features: [
            'Managed cloud deployment with SSL, firewalling, and daily backups',
            'Centralized contact profiles linked to conversation history',
            'Agent assignment rules, internal notes, and SLA tracking',
            'Ongoing updates, monitoring, and technical support from GKNIT',
          ],
          benefits: [
            'Predictable hosted infrastructure without DevOps overhead',
            'Complete ownership of your customer conversation records',
            'Fast collaboration across sales and support teams',
          ],
          useCases: [
            { title: 'Multi-Agent Sales Desk', description: 'Assign incoming WhatsApp chats to sales executives with complete context.' },
            { title: 'Managed Enterprise Deployment', description: 'Isolated hosted instance tailored to organizational compliance needs.' },
          ],
          iconName: 'Server',
          displayOrder: 4,
          isFeatured: true,
        },
      ],
    },
    {
      slug: 'cloud-voice',
      name: 'Cloud Voice',
      tagline: 'Enterprise Telephony. Anywhere.',
      headline: 'Every Conversation. Connected.',
      description:
        'Powerful cloud communication infrastructure for modern businesses.',
      heroTheme: 'navy',
      accentColor: '#0ea5a4',
      heroImageUrl: '/images/v2027-cloud-telephony.jpg',
      displayOrder: 3,
      seoTitle: 'Cloud Telephony, IVR & SIP Trunk Infrastructure | GKNIT',
      seoDescription:
        'Cloud Telephony / CCaaS, Interactive Voice Response (IVR), Bulk Voice Calls, and SIP Trunk Infrastructure engineered by GKNIT.',
      services: [
        {
          slug: 'cloud-telephony-ccaas',
          name: 'Cloud Telephony / CCaaS',
          shortDescription: 'Unified cloud contact center platform with smart call routing, recording, and live team dashboards.',
          fullDescription:
            'Replace legacy PBX hardware with flexible cloud telephony and Contact Center as a Service (CCaaS). Enable your teams to handle inbound and outbound calls from anywhere with full recording, analytics, and CRM integration.',
          features: [
            'Virtual business numbers with concurrent multi-channel capacity',
            'Skill-based, round-robin, and time-based call routing',
            'Automatic call recording, missed-call alerts, and call logs',
            'Browser softphone and mobile forwarding for distributed teams',
          ],
          benefits: [
            'Zero on-premise PBX maintenance or hardware lock-in',
            'Every customer call tracked, logged, and accountable',
            'Rapid scaling as your sales or support team grows',
          ],
          useCases: [
            { title: 'Sales & Support Contact Centers', description: 'Structured queues, call monitoring, and CRM pop-ups for agents.' },
            { title: 'Multi-Branch Call Routing', description: 'Single unified brand number routing callers to the right department.' },
          ],
          iconName: 'PhoneCall',
          displayOrder: 1,
          isFeatured: true,
        },
        {
          slug: 'interactive-voice-response-ivr',
          name: 'Interactive Voice Response (IVR)',
          shortDescription: 'Multi-level multilingual IVR menus that greet callers professionally and route them instantly.',
          fullDescription:
            'Create polished caller journeys with studio-clear voice greetings, department selection menus, regional language prompts, business-hour rules, and instant voicemail-to-CRM capture.',
          features: [
            'Multi-level DTMF keypad menus and regional language options',
            'Custom professional greetings and hold music',
            'Business-hour, holiday, and after-hours routing logic',
            'Instant missed-call callbacks and WhatsApp follow-up triggers',
          ],
          benefits: [
            'Consistent, professional first impression on every incoming call',
            'Callers reach the right specialist without manual transfers',
            'Never miss after-hours business inquiries',
          ],
          useCases: [
            { title: 'Department Self-Routing', description: 'Direct callers seamlessly to Sales, Support, Billing, or Appointments.' },
            { title: 'Regional Language Menus', description: 'Serve Tamil, English, and multilingual callers comfortably.' },
          ],
          iconName: 'GitBranch',
          displayOrder: 2,
          isFeatured: true,
        },
        {
          slug: 'bulk-voice-calls',
          name: 'Bulk Voice Calls',
          shortDescription: 'Automated voice broadcasts for alerts, reminders, announcements, and interactive keypad surveys.',
          fullDescription:
            'Deliver clear pre-recorded or synthesized voice notifications to thousands of recipients simultaneously—ideal for payment due reminders, service updates, event announcements, and keypress-based confirmation flows.',
          features: [
            'High-throughput automated outbound voice broadcasting',
            'Interactive keypress responses (e.g., Press 1 to speak with sales)',
            'Scheduled delivery windows respecting business calling hours',
            'Detailed call disposition logs (answered, busy, retry)',
          ],
          benefits: [
            'High reach across mobile and landline numbers without internet dependency',
            'Clear communication in the recipient’s preferred spoken language',
            'Immediate lead capture via interactive keypress transfer',
          ],
          useCases: [
            { title: 'Service & Payment Reminders', description: 'Timely automated voice reminders for appointments, renewals, or EMIs.' },
            { title: 'Community & Event Broadcasts', description: 'Instant voice updates for institutions, retail networks, and local enterprises.' },
          ],
          iconName: 'Megaphone',
          displayOrder: 3,
          isFeatured: true,
        },
        {
          slug: 'sip-trunk-infrastructure',
          name: 'SIP Trunk Infrastructure',
          shortDescription: 'Carrier-grade SIP trunking connecting your IP-PBX, contact center, or AI voice stack directly to telecom networks.',
          fullDescription:
            'Power high-volume business voice operations with resilient SIP trunk provisioning, clear audio codecs, flexible channel concurrency, and clean integration with IP-PBX systems and modern AI voice gateways.',
          features: [
            'Scalable concurrent voice channels tailored to call volume',
            'Interoperability with IP-PBX, Asterisk, FreeSWITCH, and cloud platforms',
            'Redundant failover routing and call quality monitoring',
            'Dedicated DID numbering and compliance-ready caller ID setup',
          ],
          benefits: [
            'Lower long-term telephony cost compared to legacy PRI lines',
            'Instant channel scaling during seasonal call peaks',
            'Ready foundation for AI voice agents and cloud contact centers',
          ],
          useCases: [
            { title: 'Enterprise PBX Modernization', description: 'Transition legacy office telephony to elastic IP voice trunks.' },
            { title: 'AI Voice & CCaaS Connectivity', description: 'Low-latency telecom bridge for automated voice workflows.' },
          ],
          iconName: 'Network',
          displayOrder: 4,
          isFeatured: true,
        },
      ],
    },
    {
      slug: 'crm-lead-management',
      name: 'CRM & Lead Management',
      tagline: 'Pipeline Intelligence. Unified.',
      headline: 'Every Lead. A Smarter Opportunity.',
      description:
        'Bring customer relationships, lead generation and sales intelligence together.',
      heroTheme: 'light',
      accentColor: '#0071e3',
      heroImageUrl: '/images/card-crm-growth.jpg',
      displayOrder: 4,
      seoTitle: 'CRM Integration, LeadMithra & Lead Management | GKNIT',
      seoDescription:
        'LeadMithra CRM Integration, Meta / Facebook Ads Engine, Automated Lead Generation, and Real-time Sales Analytics by GKNIT.',
      services: [
        {
          slug: 'leadmithra-crm-integration',
          name: 'LeadMithra CRM Integration',
          shortDescription: 'End-to-end LeadMithra CRM setup, pipeline customization, and real-time integration with web, voice, and WhatsApp.',
          fullDescription:
            'Connect your entire customer acquisition stack into LeadMithra CRM. We configure custom lead stages, automated assignment rules, WhatsApp and telephony sync, and structured team workflows so every lead is captured and followed up cleanly.',
          features: [
            'Custom pipeline stages, lead fields, and assignment automation',
            'Real-time webhook sync from websites, forms, and ad platforms',
            'Unified WhatsApp and Cloud Voice activity logging inside LeadMithra',
            'Role-based permissions and team onboarding training',
          ],
          benefits: [
            'Single source of truth for every customer inquiry and deal',
            'Eliminates manual spreadsheet entry and missed handoffs',
            'Clear accountability across sales managers and executives',
          ],
          useCases: [
            { title: 'Unified Lead Desk', description: 'Route website, WhatsApp, and phone inquiries into one structured pipeline.' },
            { title: 'Automated Follow-up Governance', description: 'Track response times, activity notes, and stage progression in real time.' },
          ],
          iconName: 'Database',
          displayOrder: 1,
          isFeatured: true,
        },
        {
          slug: 'meta-facebook-ads-engine',
          name: 'Meta / Facebook Ads Engine',
          shortDescription: 'Conversion-focused Meta & Instagram lead campaigns wired directly into your CRM and instant WhatsApp follow-up.',
          fullDescription:
            'Pair precision Meta & Facebook campaign architecture with instant backend automation. We structure targeted lead ads, creative testing, Conversions API tracking, and immediate CRM/WhatsApp ingestion so no ad click goes cold.',
          features: [
            'Targeted Meta & Instagram lead generation campaign architecture',
            'Instant Lead Form webhook sync directly to CRM and WhatsApp',
            'Meta Pixel and Conversions API event implementation',
            'Clear lead-source attribution from ad creative to closed deal',
          ],
          benefits: [
            'Immediate automated engagement the moment a prospect submits an ad form',
            'Transparent visibility into which campaigns produce qualified inquiries',
            'Coordinated creative, targeting, and sales follow-up in one system',
          ],
          useCases: [
            { title: 'Click-to-WhatsApp Campaigns', description: 'Turn Instagram and Facebook discovery directly into automated WhatsApp chats.' },
            { title: 'Instant Lead Form Sync', description: 'Push Meta lead forms straight into LeadMithra CRM with zero manual CSV downloads.' },
          ],
          iconName: 'Target',
          displayOrder: 2,
          isFeatured: true,
        },
        {
          slug: 'automated-lead-generation',
          name: 'Automated Lead Generation',
          shortDescription: 'Connected multi-channel capture funnels linking landing pages, chat flows, voice callbacks, and CRM nurturing.',
          fullDescription:
            'Architect a repeatable digital acquisition engine where high-converting landing pages, smart inquiry forms, WhatsApp flows, and automated nurturing work in concert to turn visitors into qualified conversations.',
          features: [
            'Dedicated conversion landing pages and multi-step inquiry capture',
            'Automated lead deduplication, tagging, and round-robin assignment',
            'Instant acknowledgement via WhatsApp, email, or AI callback',
            'UTM source tracking across organic, paid, and referral channels',
          ],
          benefits: [
            'Predictable, structured inbound lead intake',
            'Zero leakage between marketing channels and sales execution',
            'Faster progression from first touch to discovery call',
          ],
          useCases: [
            { title: 'Service Launch Funnels', description: 'Dedicated pages wired to instant qualification and booking.' },
            { title: 'Multi-Channel Lead Capture', description: 'Consolidate web, WhatsApp, voice, and ad leads in one intake stream.' },
          ],
          iconName: 'Zap',
          displayOrder: 3,
          isFeatured: true,
        },
        {
          slug: 'real-time-sales-analytics',
          name: 'Real-time Sales Analytics',
          shortDescription: 'Executive visibility into pipeline health, lead sources, response velocity, and conversion stages.',
          fullDescription:
            'Make confident commercial decisions backed by live operational data. We implement clean reporting views covering lead intake volume, stage conversion, channel attribution, team response times, and revenue pipeline visibility.',
          features: [
            'Live funnel conversion and stage-by-stage drop-off visibility',
            'Channel and campaign attribution reporting',
            'Team activity, follow-up cadence, and response-time tracking',
            'Exportable executive summaries in INR currency format',
          ],
          benefits: [
            'Immediate clarity on where leads accelerate or stall',
            'Data-backed budget allocation across acquisition channels',
            'Real-time operational transparency without manual spreadsheet reports',
          ],
          useCases: [
            { title: 'Leadership Review Dashboards', description: 'Daily and weekly visibility into inquiries, proposals, and pipeline value.' },
            { title: 'Sales Team Coaching', description: 'Identify high-performing outreach patterns and follow-up bottlenecks.' },
          ],
          iconName: 'BarChart3',
          displayOrder: 4,
          isFeatured: true,
        },
        {
          slug: 'custom-software-development',
          name: 'Custom Software Development',
          shortDescription: 'Tailored internal tools, API integrations, and full-stack business software built to match your exact operations.',
          fullDescription:
            'When off-the-shelf software does not fit your workflow, GKNIT designs and builds bespoke web applications, backend APIs, database architectures, and cross-system integrations engineered for long-term reliability.',
          features: [
            'Bespoke full-stack web applications and REST API engineering',
            'Normalized PostgreSQL database architecture and migrations',
            'Third-party ERP, billing, WhatsApp, and telephony integrations',
            'Containerized deployment, security hardening, and documentation',
          ],
          benefits: [
            'Software shaped around your exact operational model',
            'Clean ownership of source code, data, and infrastructure',
            'Scalable engineering built for evolving business requirements',
          ],
          useCases: [
            { title: 'Operational Workflow Platforms', description: 'Custom internal dashboards, approvals, and inventory/order systems.' },
            { title: 'API & Integration Bridges', description: 'Connect disparate business tools into one automated data flow.' },
          ],
          iconName: 'Cpu',
          displayOrder: 5,
          isFeatured: true,
        },
      ],
    },
  ];

  for (const catData of catalog) {
    const { services: svcList, ...catFields } = catData;
    const category = await prisma.serviceCategory.upsert({
      where: { slug: catFields.slug },
      update: {
        name: catFields.name,
        tagline: catFields.tagline,
        headline: catFields.headline,
        description: catFields.description,
        heroTheme: catFields.heroTheme,
        accentColor: catFields.accentColor,
        heroImageUrl: catFields.heroImageUrl,
        displayOrder: catFields.displayOrder,
        seoTitle: catFields.seoTitle,
        seoDescription: catFields.seoDescription,
      },
      create: catFields,
    });

    for (const svc of svcList) {
      await prisma.service.upsert({
        where: { slug: svc.slug },
        update: {
          categoryId: category.id,
          name: svc.name,
          shortDescription: svc.shortDescription,
          fullDescription: svc.fullDescription,
          features: svc.features,
          benefits: svc.benefits,
          useCases: svc.useCases,
          iconName: svc.iconName,
          displayOrder: svc.displayOrder,
          isFeatured: svc.isFeatured,
        },
        create: {
          ...svc,
          categoryId: category.id,
        },
      });
    }
  }

  // 9. CMS Pages & Sections (Editable from Admin without touching source code)
  const cmsPages = [
    {
      slug: 'home',
      title: 'GKNIT — Global Knowledge Network Info Technologies',
      subtitle: 'Technology. Reimagined for Business.',
      seoTitle: 'GKNIT — Global Knowledge Network Info Technologies',
      seoDescription:
        'Intelligent automation, digital experiences, WhatsApp automation, cloud voice, and CRM solutions for modern businesses.',
      sections: [
        {
          sectionKey: 'hero',
          title: 'Technology.\nReimagined for Business.',
          subtitle: 'Intelligent automation, digital experiences and connected solutions that move your business forward.',
          ctaLabel: 'Explore Solutions',
          ctaHref: '#solutions',
          secondaryCtaLabel: 'Talk to GKNIT',
          secondaryCtaHref: '/contact',
          theme: 'dark',
          mediaUrl: '/images/v2027-hero-flagship.jpg',
          displayOrder: 1,
        },
        {
          sectionKey: 'why_gknit',
          title: 'Technology that works for your business.',
          subtitle:
            'Every system we engineer is built to simplify operations, unify customer communication, and scale reliably alongside your ambitions.',
          theme: 'light',
          displayOrder: 2,
          metadata: {
            pillars: [
              { title: 'Intelligent solutions', description: 'Purpose-built automation and AI workflows grounded in real operational requirements.' },
              { title: 'Connected experiences', description: 'Web, mobile, WhatsApp, voice, and CRM unified into one seamless customer journey.' },
              { title: 'Business process automation', description: 'Eliminate repetitive manual handoffs so teams focus on high-value customer work.' },
              { title: 'Modern digital infrastructure', description: 'Clean, maintainable architecture designed for speed, security, and dependability.' },
              { title: 'Integrated communication', description: 'Bring inbound calls, IVR, WhatsApp messaging, and follow-ups into one clear flow.' },
              { title: 'Scalable technology', description: 'Modular systems that evolve smoothly as your team, inquiry volume, and markets expand.' },
            ],
          },
        },
        {
          sectionKey: 'final_cta',
          title: "Let's build what's next.",
          subtitle: 'Have an idea, a challenge or a business goal? Let’s turn it into a powerful digital solution.',
          ctaLabel: 'Start a Project',
          ctaHref: '/contact',
          secondaryCtaLabel: 'Contact Our Team',
          secondaryCtaHref: '/contact#direct-contact',
          theme: 'dark',
          displayOrder: 3,
        },
      ],
    },
    {
      slug: 'about',
      title: 'About GKNIT',
      subtitle: 'Global Knowledge Network Info Technologies — Engineering Clarity for Modern Businesses.',
      seoTitle: 'About GKNIT — Global Knowledge Network Info Technologies',
      seoDescription:
        'Learn how Global Knowledge Network Info Technologies (GKNIT) in Dharmapuri, Tamil Nadu engineers digital platforms, automation, cloud voice, and CRM systems.',
      sections: [
        {
          sectionKey: 'about_hero',
          title: 'Built with engineering discipline.\nDesigned for business clarity.',
          subtitle:
            'Global Knowledge Network Info Technologies (GKNIT) partners with ambitious organizations to design and deploy intelligent automation, digital platforms, and connected communication systems.',
          theme: 'dark',
          displayOrder: 1,
        },
        {
          sectionKey: 'about_mission',
          title: 'One technology partner across digital presence, communication, and automation.',
          body: 'Modern businesses rarely struggle from a lack of tools—they struggle from disconnected tools. Websites fail to talk to CRMs, WhatsApp chats live on personal phones, calls go unanswered after hours, and leads lose momentum waiting for follow-up. GKNIT bridges these gaps with cohesive, thoughtfully designed technology systems engineered from the ground up.',
          theme: 'light',
          displayOrder: 2,
        },
      ],
    },
    {
      slug: 'privacy-policy',
      title: 'Privacy Policy',
      subtitle: 'How Global Knowledge Network Info Technologies collects, uses, and safeguards your information.',
      seoTitle: 'Privacy Policy | GKNIT',
      seoDescription: 'Privacy policy for GKNIT — Global Knowledge Network Info Technologies.',
      sections: [
        {
          sectionKey: 'policy_body',
          title: 'Data Collection & Protection',
          body: 'Global Knowledge Network Info Technologies (GKNIT) respects your privacy. Information submitted through our contact forms, consultation requests, or newsletter subscriptions—such as your name, company name, phone number, email address, and project requirements—is used solely to respond to your inquiry, prepare requested proposals, and deliver contracted services. We do not sell personal data to third parties. Access to inquiry records is restricted to authorized GKNIT personnel under role-based access controls and audit logging. To request correction or removal of your contact details, email sales@gknit.co.in.',
          theme: 'light',
          displayOrder: 1,
        },
      ],
    },
    {
      slug: 'terms-and-conditions',
      title: 'Terms and Conditions',
      subtitle: 'Terms governing use of the GKNIT website and technology services.',
      seoTitle: 'Terms and Conditions | GKNIT',
      seoDescription: 'Terms and conditions for GKNIT — Global Knowledge Network Info Technologies.',
      sections: [
        {
          sectionKey: 'terms_body',
          title: 'Website & Service Terms',
          body: 'By accessing gknit.co.in or engaging Global Knowledge Network Info Technologies (GKNIT), you agree to use this website lawfully and refrain from automated abuse, unauthorized access attempts, or misuse of inquiry channels. Interactive product demonstrations shown on this website illustrate platform capabilities with representative sample data and are distinct from live client deployments. Specific deliverables, commercial pricing in INR, timelines, and service-level terms are governed by written project proposals or master service agreements executed between GKNIT and the client. All original branding, visual assets, and software code authored by GKNIT remain protected under applicable intellectual property laws.',
          theme: 'light',
          displayOrder: 1,
        },
      ],
    },
  ];

  for (const pageDef of cmsPages) {
    const { sections, ...pageFields } = pageDef;
    const page = await prisma.page.upsert({
      where: { slug: pageFields.slug },
      update: {
        title: pageFields.title,
        subtitle: pageFields.subtitle,
        seoTitle: pageFields.seoTitle,
        seoDescription: pageFields.seoDescription,
      },
      create: {
        ...pageFields,
        status: 'published',
      },
    });

    for (const sec of sections) {
      await prisma.pageSection.upsert({
        where: { pageId_sectionKey: { pageId: page.id, sectionKey: sec.sectionKey } },
        update: {},
        create: {
          ...sec,
          pageId: page.id,
        },
      });
    }
  }

  console.log('GKNIT database seed completed successfully.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
