export interface IndustryItem {
  slug: string;
  name: string;
  shortName: string;
  eyebrow: string;
  headline: string;
  summary: string;
  overview: string;
  imageUrl: string;
  accentColor: string;
  challenges: string[];
  solutions: {
    title: string;
    description: string;
    serviceHref: string;
  }[];
  outcomes: {
    label: string;
    detail: string;
  }[];
  recommendedServiceSlug: string;
}

export type EnterpriseIndustry = IndustryItem;

export interface InsightArticle {
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  type: string;
  publishedDate: string;
  readTime: string;
  author: string;
  authorRole: string;
  imageUrl: string;
  featured?: boolean;
  summary: string;
  keyTakeaways: string[];
  sections: {
    id: string;
    heading: string;
    paragraphs: string[];
  }[];
  relatedServiceSlug: string;
}

export interface CareerRole {
  id: string;
  slug: string;
  title: string;
  department: string;
  location: string;
  workMode: string;
  experience: string;
  employmentType: string;
  summary: string;
  responsibilities: string[];
  requirements: string[];
  skills: string[];
}

export interface HeroSlideItem {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  primaryCta: string;
  primaryHref: string;
  secondaryCta: string;
  secondaryHref: string;
  imageUrl: string;
  tag: string;
}

export const DEFAULT_HERO_SLIDES: HeroSlideItem[] = [
  {
    id: 'enterprise-ai',
    eyebrow: 'GKNIT · Built for Growing Teams',
    title: 'Less busywork.\nMore real growth.',
    subtitle:
      'Websites, WhatsApp automation, cloud voice, and LeadMithra CRM—designed simply so your team spends more time with customers and less time chasing tasks.',
    primaryCta: 'Explore Services',
    primaryHref: '/solutions',
    secondaryCta: 'Talk to Us',
    secondaryHref: '/contact',
    imageUrl: '/images/v2027-hero-flagship.jpg',
    tag: 'Digital Growth',
  },
  {
    id: 'whatsapp-automation',
    eyebrow: 'WhatsApp Business API & Smart Bots',
    title: 'Every message answered.\nEven while you sleep.',
    subtitle:
      'Turn everyday WhatsApp chats into instant replies, catalog shares, and booked orders—from one calm workspace your whole team can share.',
    primaryCta: 'Explore WhatsApp',
    primaryHref: '/solutions/whatsapp-automation',
    secondaryCta: 'Talk to Us',
    secondaryHref: '/contact?service=whatsapp-automation',
    imageUrl: '/images/card-whatsapp-automation.jpg',
    tag: 'WhatsApp & Bots',
  },
  {
    id: 'cloud-voice',
    eyebrow: 'Cloud Telephony · IVR & Voice',
    title: 'Every call connected.\nNever miss a customer.',
    subtitle:
      'Give your entire team one trusted business number with Tamil and English IVR greetings, crystal-clear recording, and instant missed-call alerts.',
    primaryCta: 'Explore Cloud Voice',
    primaryHref: '/solutions/cloud-voice',
    secondaryCta: 'Talk to Us',
    secondaryHref: '/contact',
    imageUrl: '/images/v2027-cloud-telephony.jpg',
    tag: 'Cloud Voice',
  },
  {
    id: 'crm-growth',
    eyebrow: 'LeadMithra CRM & Meta Ads',
    title: 'One calm place\nfor every customer.',
    subtitle:
      'Bring website forms, Meta ads, WhatsApp chats, and phone inquiries together automatically—so no good lead ever slips through the cracks.',
    primaryCta: 'Explore CRM',
    primaryHref: '/solutions/crm-lead-management',
    secondaryCta: 'Check Your Readiness',
    secondaryHref: '#readiness-assessment',
    imageUrl: '/images/card-crm-growth.jpg',
    tag: 'CRM & Leads',
  },
];

export interface HomeSectionConfig {
  key:
    | 'featured_strip'
    | 'industries_explorer'
    | 'capabilities'
    | 'experience_lab'
    | 'readiness_assessment'
    | 'case_studies'
    | 'insights_hub'
    | 'careers_news'
    | 'final_cta';
  label: string;
  description: string;
  enabled: boolean;
}

export const DEFAULT_HOME_SECTIONS: HomeSectionConfig[] = [
  {
    key: 'featured_strip',
    label: 'Featured Service Cards',
    description: 'The 4 visual highlight cards directly below the hero banner.',
    enabled: true,
  },
  {
    key: 'industries_explorer',
    label: 'Industries Explorer',
    description: 'Interactive tabs showcasing industries GKNIT serves (also on /industries).',
    enabled: false,
  },
  {
    key: 'capabilities',
    label: 'Services & Capabilities',
    description: 'Your active service pillars and individual offerings.',
    enabled: true,
  },
  {
    key: 'experience_lab',
    label: 'Interactive Platform Lab',
    description: 'WhatsApp, Cloud Voice, and CRM interactive demo sandbox.',
    enabled: false,
  },
  {
    key: 'readiness_assessment',
    label: 'Digital Readiness Check',
    description: 'Quick interactive self-assessment quiz for visitors.',
    enabled: true,
  },
  {
    key: 'case_studies',
    label: 'Client Success Stories',
    description: 'Featured case studies and verified client outcomes.',
    enabled: true,
  },
  {
    key: 'insights_hub',
    label: 'Insights & Research Hub',
    description: 'Filterable articles, guides, and playbooks (also on /insights).',
    enabled: false,
  },
  {
    key: 'careers_news',
    label: 'Careers & Newsroom',
    description: 'Open job roles spotlight alongside latest company news (also on /careers & /newsroom).',
    enabled: false,
  },
  {
    key: 'final_cta',
    label: 'Final Contact Call-to-Action',
    description: 'Bottom dark banner inviting visitors to start a project or chat on WhatsApp.',
    enabled: true,
  },
];

export interface NewsroomItem {
  id: string;
  slug: string;
  category: string;
  date: string;
  title: string;
  summary: string;
  locationOrFormat: string;
  imageUrl: string;
  ctaLabel: string;
  ctaHref: string;
}

export interface RegionOption {
  code: string;
  label: string;
  country: string;
  language: string;
  timezone: string;
  currency: string;
  hub: string;
  phone: string;
  description: string;
}

export interface EnterpriseCaseHighlight {
  id: string;
  slug: string;
  industry: string;
  title: string;
  clientLabel: string;
  summary: string;
  impactHighlight: string;
  imageUrl: string;
  serviceSlug: string;
}

export const GLOBAL_REGIONS: RegionOption[] = [
  {
    code: 'IN-EN',
    label: 'India (English)',
    country: 'India',
    language: 'English',
    timezone: 'IST (UTC+5:30)',
    currency: 'INR (₹)',
    hub: 'Dharmapuri, Tamil Nadu — Global HQ',
    phone: '+91 9442946688',
    description: 'Headquarters & full-stack engineering hub serving enterprises across India.',
  },
  {
    code: 'IN-TN',
    label: 'South India · Tamil Nadu',
    country: 'India',
    language: 'English / Tamil Support',
    timezone: 'IST (UTC+5:30)',
    currency: 'INR (₹)',
    hub: 'Dharmapuri · Chennai · Bengaluru Corridor',
    phone: '+91 9443531219',
    description: 'Regional consultation desk with multilingual IVR, WhatsApp & on-site discovery.',
  },
  {
    code: 'APAC-EN',
    label: 'Asia-Pacific & Middle East',
    country: 'APAC / MEA',
    language: 'English',
    timezone: 'GST / SGT Overlap',
    currency: 'USD / AED / INR',
    hub: 'Remote Cloud Delivery Desk',
    phone: '+91 9442946688',
    description: 'Cloud web platforms, WhatsApp Business API & CRM architecture for regional growth teams.',
  },
  {
    code: 'GLOBAL-EN',
    label: 'Global Delivery (EN)',
    country: 'Worldwide',
    language: 'English',
    timezone: 'Flexible Overlap Windows',
    currency: 'USD / INR',
    hub: 'GKNIT International Engineering Desk',
    phone: '+91 9442946688',
    description: 'Dedicated TypeScript, Next.js, API & automation engineering pods for global clients.',
  },
];

export const ENTERPRISE_INDUSTRIES: IndustryItem[] = [
  {
    slug: 'retail-d2c-commerce',
    name: 'Retail & D2C Commerce',
    shortName: 'Retail & D2C',
    eyebrow: 'Commerce & Customer Loyalty',
    headline: 'Turn every storefront visit and WhatsApp chat into repeat revenue.',
    summary:
      'Unified ecommerce storefronts, UPI checkout, automated WhatsApp order journeys, and Meta Ads lead engines tailored for high-growth Indian retail brands.',
    overview:
      'Modern retail and D2C businesses operate across web, Instagram, WhatsApp, and phone simultaneously. GKNIT connects your storefront catalog, payment checkout, abandoned-cart WhatsApp flows, and LeadMithra CRM into one frictionless commerce backbone.',
    imageUrl: '/images/card-digital-growth.jpg',
    accentColor: '#0071e3',
    challenges: [
      'Fragmented customer data split across website orders, Instagram DMs, and personal WhatsApp phones',
      'High cart abandonment and slow manual order-status inquiries overloading small teams',
      'Disjointed Meta Ad spend with no clear attribution to closed purchases or repeat buyers',
    ],
    solutions: [
      {
        title: 'Conversion-First Ecommerce Platforms',
        description: 'Fast mobile storefronts with Razorpay/UPI checkout, GST invoicing, and real-time catalog controls.',
        serviceHref: '/solutions/digital-growth#ecommerce-development',
      },
      {
        title: 'WhatsApp Catalog & Order Automation',
        description: 'Official WhatsApp Business API alerts for order confirmation, shipping updates, and cart recovery.',
        serviceHref: '/solutions/whatsapp-automation#whatsapp-business-api',
      },
      {
        title: 'Meta Ads to CRM Revenue Attribution',
        description: 'Direct Click-to-WhatsApp and Lead Form ingestion into LeadMithra CRM with live campaign tracking.',
        serviceHref: '/solutions/crm-lead-management#meta-facebook-ads-engine',
      },
    ],
    outcomes: [
      { label: 'Instant Order Visibility', detail: 'Automated WhatsApp confirmations & tracking from checkout to doorstep.' },
      { label: 'Unified Buyer Profiles', detail: 'Every ad click, chat, and call logged under one customer timeline.' },
      { label: 'Mobile-First Speed', detail: 'Clean storefront engineering built for Indian 4G/5G shoppers.' },
    ],
    recommendedServiceSlug: 'digital-growth',
  },
  {
    slug: 'financial-services',
    name: 'Banking, Insurance & Financial Services',
    shortName: 'Financial Services',
    eyebrow: 'Trust, Compliance & Speed',
    headline: 'High-trust customer acquisition and compliant voice-to-CRM workflows.',
    summary:
      'Recorded cloud telephony, SIP trunking, structured WhatsApp renewal reminders, and lead qualification pipelines for NBFCs, insurers, and advisory firms.',
    overview:
      'Financial services demand precision, call accountability, and timely renewal communication. GKNIT implements enterprise-grade cloud voice recording, structured WhatsApp template messaging, and transparent CRM tracking for financial advisors and lending teams.',
    imageUrl: '/images/v2027-web-ecommerce.jpg',
    accentColor: '#0f766e',
    challenges: [
      'Unrecorded advisor calls creating compliance gaps and inconsistent follow-ups',
      'Missed policy renewals and EMI reminders due to manual outreach bottlenecks',
      'Slow qualification of inbound loan, insurance, and wealth management inquiries',
    ],
    solutions: [
      {
        title: 'Recorded Cloud Telephony & SIP Trunks',
        description: 'Carrier-grade telephony with automatic call logging, recordings, and smart agent routing.',
        serviceHref: '/solutions/cloud-voice#cloud-telephony-ccaas',
      },
      {
        title: 'Opt-In Renewal & Document Workflows',
        description: 'Template-compliant WhatsApp reminders for renewals, KYC updates, and appointment confirmations.',
        serviceHref: '/solutions/whatsapp-automation#whatsapp-bulk-messaging',
      },
      {
        title: 'Executive Pipeline & Conversion Analytics',
        description: 'Track lead sources, advisor response times, and conversion velocity in real time.',
        serviceHref: '/solutions/crm-lead-management#real-time-sales-analytics',
      },
    ],
    outcomes: [
      { label: 'Complete Call Accountability', detail: 'Every inbound and outbound advisor call logged against client records.' },
      { label: 'Structured Renewal Cadence', detail: 'Automated reminders reduce lapsed policies and delayed collections.' },
      { label: 'Secure Role Governance', detail: 'RBAC-ready portals and isolated hosted CRM workspaces.' },
    ],
    recommendedServiceSlug: 'cloud-voice',
  },
  {
    slug: 'manufacturing-distribution',
    name: 'Manufacturing & B2B Distribution',
    shortName: 'Manufacturing',
    eyebrow: 'Dealer Networks & Order Flow',
    headline: 'Connect factories, distributors, and field teams on one digital core.',
    summary:
      'B2B wholesale ordering portals, Android field-force applications, custom operational software, and WhatsApp dispatch alerts for industrial enterprises.',
    overview:
      'Industrial manufacturers and regional distributors rely on dependable dealer communication and field visibility. GKNIT engineers custom ordering portals, Android field apps, and automated WhatsApp invoice/dispatch notifications that replace paper and phone tag.',
    imageUrl: '/images/v2027-web-ecommerce.jpg',
    accentColor: '#1d4ed8',
    challenges: [
      'Dealer orders collected through unstructured phone calls and scattered chat messages',
      'Limited real-time visibility into field sales visits and regional distributor demand',
      'Legacy internal tools disconnected from customer communication and billing workflows',
    ],
    solutions: [
      {
        title: 'Bespoke B2B Software & Dealer Portals',
        description: 'Custom web platforms and REST APIs tailored to tiered pricing, quotes, and dispatch workflows.',
        serviceHref: '/solutions/crm-lead-management#custom-software-development',
      },
      {
        title: 'Android Field Operations Apps',
        description: 'Offline-resilient Android apps for field reps to capture dealer orders and visit logs.',
        serviceHref: '/solutions/digital-growth#android-app-development',
      },
      {
        title: 'Automated Dispatch & Payment Alerts',
        description: 'Trigger WhatsApp Business API updates automatically when orders ship or invoices post.',
        serviceHref: '/solutions/whatsapp-automation#whatsapp-business-api',
      },
    ],
    outcomes: [
      { label: 'Zero Order Ambiguity', detail: 'Structured digital order capture synced directly with backend records.' },
      { label: 'Live Field Visibility', detail: 'Daily distributor activity and order velocity visible to leadership.' },
      { label: 'Faster Dealer Support', detail: 'Centralized WhatsApp CRM desk serving your entire dealer network.' },
    ],
    recommendedServiceSlug: 'crm-lead-management',
  },
  {
    slug: 'real-estate-infrastructure',
    name: 'Real Estate & Infrastructure',
    shortName: 'Real Estate',
    eyebrow: 'Property Discovery & Site Visits',
    headline: 'Convert property inquiries into scheduled site visits faster.',
    summary:
      'High-converting project landing pages, Meta Lead Ad sync, instant WhatsApp floor-plan bots, and cloud voice routing for developers and brokerages.',
    overview:
      'In real estate, response speed separates booked site visits from cold leads. GKNIT connects your Meta and web campaigns directly to automated WhatsApp brochure sharing, LeadMithra CRM assignment, and recorded sales follow-ups.',
    imageUrl: '/images/v2027-innovation-hub.jpg',
    accentColor: '#0284c7',
    challenges: [
      'Property ad leads waiting hours for callbacks while buyers inquire with competitors',
      'Sales teams manually sending brochures, location pins, and pricing sheets repeatedly',
      'No unified tracking across multiple residential or commercial project launches',
    ],
    solutions: [
      {
        title: 'Instant Meta Ads to WhatsApp Sync',
        description: 'Send project brochures, video walkthroughs, and site-visit slots within seconds of form submission.',
        serviceHref: '/solutions/crm-lead-management#meta-facebook-ads-engine',
      },
      {
        title: 'AI Video Walkthroughs & Brand Launch Kits',
        description: 'Studio-grade promotional reels and visual identity systems for new property launches.',
        serviceHref: '/solutions/digital-growth#ai-video-creation',
      },
      {
        title: 'LeadMithra Multi-Project CRM',
        description: 'Auto-assign buyers to project specialists with call recordings and follow-up reminders.',
        serviceHref: '/solutions/crm-lead-management#leadmithra-crm-integration',
      },
    ],
    outcomes: [
      { label: 'Sub-Minute First Response', detail: 'Every ad lead greeted instantly on WhatsApp with project details.' },
      { label: 'Higher Site-Visit Bookings', detail: 'Structured nurturing keeps buyers engaged until visit day.' },
      { label: 'Clear Campaign ROI', detail: 'See exactly which creatives and channels drive qualified site visits.' },
    ],
    recommendedServiceSlug: 'whatsapp-automation',
  },
];

export const ENTERPRISE_INSIGHTS: InsightArticle[] = [
  {
    slug: 'bridging-whatsapp-api-and-crm-pipelines',
    title: 'From Personal Phones to Enterprise Architecture: Scaling WhatsApp Business API with CRM',
    subtitle: 'Why growing Indian businesses are replacing unmanaged chats with automated multi-agent workflows and real-time pipeline sync.',
    category: 'AI & Automation',
    type: 'Research Report',
    publishedDate: 'December 2026',
    readTime: '6 min read',
    author: 'GKNIT Automation Practice',
    authorRole: 'Systems Architecture Group',
    imageUrl: '/images/card-whatsapp-automation.jpg',
    featured: true,
    summary:
      'Discover how combining Official Meta Cloud API, interactive qualification flows, and LeadMithra CRM eliminates lead leakage and builds repeatable customer communication.',
    keyTakeaways: [
      'Single-handset WhatsApp accounts create operational risk whenever staff rotate or inquiry volume surges.',
      'Structured WhatsApp Flows capture name, intent, and location before routing high-intent buyers to human specialists.',
      'Bi-directional CRM webhooks turn chat transcripts into measurable sales pipeline stages.',
    ],
    sections: [
      {
        id: 'challenge',
        heading: 'The Hidden Cost of Informal Messaging',
        paragraphs: [
          'Across India, WhatsApp has become the primary storefront, support desk, and deal room for businesses of every size. Yet many organizations still operate on personal smartphones or unmanaged single-device apps.',
          'When inquiries arrive after business hours, get buried under dozens of chats, or stay trapped on an individual employee’s phone, businesses lose visibility into both customer expectations and sales conversion.',
        ],
      },
      {
        id: 'architecture',
        heading: 'Designing a Connected WhatsApp Backbone',
        paragraphs: [
          'Transitioning to the Official WhatsApp Business API establishes one verified business identity accessible to your entire sales and support team through role-based shared inboxes.',
          'By layering deterministic interactive menus and automated greeting flows on top of the API, every prospect receives immediate clarity—whether they need a service brochure, appointment slot, or order status—while complex requests escalate seamlessly to a specialist.',
        ],
      },
      {
        id: 'crm-sync',
        heading: 'Closing the Loop with LeadMithra CRM',
        paragraphs: [
          'Messaging automation delivers its full value when connected directly to your CRM. Each new WhatsApp conversation automatically creates or updates a contact record, tags the originating Meta Ad or website page, and schedules follow-up reminders.',
          'Leadership gains real-time visibility into response speed, active conversations, and conversion rates—turning everyday chats into a disciplined growth engine.',
        ],
      },
    ],
    relatedServiceSlug: 'whatsapp-automation',
  },
  {
    slug: 'modernizing-enterprise-telephony-cloud-voice-ivr',
    title: 'Modernizing Enterprise Telephony: Designing Multilingual Cloud Voice & SIP Architectures',
    subtitle: 'How organizations replace rigid legacy PBX hardware with elastic CCaaS, regional IVR, and unified call analytics.',
    category: 'Cloud Voice',
    type: 'Playbook',
    publishedDate: 'November 2026',
    readTime: '5 min read',
    author: 'GKNIT Cloud Voice Team',
    authorRole: 'Telecom Infrastructure Engineering',
    imageUrl: '/images/v2027-cloud-telephony.jpg',
    featured: true,
    summary:
      'A practical architectural blueprint for migrating multi-branch phone operations to cloud telephony, multilingual IVR, and automated missed-call recovery.',
    keyTakeaways: [
      'Cloud telephony removes hardware lock-in and enables distributed teams to answer business numbers from anywhere.',
      'Multilingual IVR menus (English, Tamil, Hindi) elevate first-call clarity and shorten caller wait times.',
      'Integrating missed-call triggers with WhatsApp API ensures zero unanswered inquiries slip away.',
    ],
    sections: [
      {
        id: 'legacy-limits',
        heading: 'Why Legacy Desk Phones Slow Modern Teams',
        paragraphs: [
          'Traditional on-premise PBX boxes and fixed PRI lines were built for static offices. They struggle when teams expand across branches, work hybrid schedules, or face sudden seasonal call surges.',
          'Even worse, legacy lines rarely record call outcomes cleanly into a CRM, leaving managers blind to missed calls and peak-hour bottlenecks.',
        ],
      },
      {
        id: 'cloud-blueprint',
        heading: 'Building an Elastic Cloud Voice Stack',
        paragraphs: [
          'Modern Cloud Telephony and SIP Trunk infrastructure run over resilient IP channels that scale concurrency on demand. Smart routing rules distribute calls by department, skill, or business hours.',
          'Combined with crisp multilingual IVR prompts and automatic call recording, every customer experiences consistent, enterprise-grade service from the very first ring.',
        ],
      },
    ],
    relatedServiceSlug: 'cloud-voice',
  },
  {
    slug: 'unified-digital-core-web-ecommerce-mobile',
    title: 'Engineering a Unified Digital Core: Web, Ecommerce, and Android Without Silos',
    subtitle: 'Why high-performing brands treat design systems, server-rendered web speed, and mobile apps as one cohesive product ecosystem.',
    category: 'Digital Commerce',
    type: 'Perspective',
    publishedDate: 'November 2026',
    readTime: '5 min read',
    author: 'GKNIT Digital Studio',
    authorRole: 'Product & Engineering Practice',
    imageUrl: '/images/card-digital-growth.jpg',
    summary:
      'Explore how cohesive visual design, Core Web Vitals performance, Indian UPI checkout, and companion Android apps reinforce brand credibility and conversion.',
    keyTakeaways: [
      'Editorial clarity and fast server-rendered pages immediately differentiate trustworthy enterprises online.',
      'Shared API layers allow websites, ecommerce stores, and Android apps to stay synchronized on one PostgreSQL core.',
      'Localized AI video storytelling accelerates product education across web and social channels.',
    ],
    sections: [
      {
        id: 'first-impressions',
        heading: 'Design Clarity as a Competitive Advantage',
        paragraphs: [
          'Before a customer ever speaks with your sales team, they experience your digital presence. Cluttered pages, slow mobile loads, and inconsistent branding quietly erode trust.',
          'Applying disciplined typography, generous whitespace, and clear navigation patterns makes complex B2B and retail offerings immediately understandable.',
        ],
      },
      {
        id: 'connected-stack',
        heading: 'One Architecture Across Every Screen',
        paragraphs: [
          'When your flagship website, ecommerce catalog, Android app, and admin CMS share normalized APIs and database models, teams update content once and publish everywhere cleanly.',
          'Paired with Indian payment flows and automated WhatsApp order updates, digital channels become effortless for both customers and operators.',
        ],
      },
    ],
    relatedServiceSlug: 'digital-growth',
  },
  {
    slug: 'closing-the-lead-response-gap-meta-ads-crm',
    title: 'Closing the Lead Response Gap: Connecting Meta Ads Directly to Real-Time Sales Intelligence',
    subtitle: 'How automated lead capture, deduplication, and instant multi-channel follow-up transform paid acquisition efficiency.',
    category: 'CRM Strategy',
    type: 'Case Brief',
    publishedDate: 'October 2026',
    readTime: '4 min read',
    author: 'GKNIT Growth Systems',
    authorRole: 'Revenue Operations & Analytics',
    imageUrl: '/images/card-crm-growth.jpg',
    summary:
      'Manual CSV exports kill ad momentum. Learn how instant webhook ingestion into LeadMithra CRM drives faster first contact and transparent INR ROI reporting.',
    keyTakeaways: [
      'Downloading Meta Lead Form CSVs at the end of the day leaves high-intent prospects waiting hours.',
      'Automated round-robin assignment and instant WhatsApp greetings cut first-response time to seconds.',
      'Stage-level analytics reveal which ad creatives generate actual revenue—not just clicks.',
    ],
    sections: [
      {
        id: 'speed-to-lead',
        heading: 'Why Minutes Decide Conversion',
        paragraphs: [
          'When a prospect fills out a Meta Lead Form or website inquiry, their interest is at its peak. Waiting even a few hours for manual spreadsheet distribution drastically reduces answer rates.',
          'Direct webhook integrations capture every inquiry immediately, deduplicate repeat entries, and route the lead to the right specialist alongside instant WhatsApp acknowledgement.',
        ],
      },
      {
        id: 'visibility',
        heading: 'Real-Time Leadership Visibility',
        paragraphs: [
          'With LeadMithra CRM and live funnel dashboards, business owners can monitor daily lead intake, team follow-up discipline, and campaign attribution in one place—making every marketing rupee accountable.',
        ],
      },
    ],
    relatedServiceSlug: 'crm-lead-management',
  },
];

export const ENTERPRISE_CASE_HIGHLIGHTS: EnterpriseCaseHighlight[] = [
  {
    id: 'cs-retail-omnichannel',
    slug: 'omnichannel-retail-whatsapp-commerce',
    industry: 'Retail & D2C Commerce',
    title: 'Unified Storefront, UPI Checkout & WhatsApp Order Automation',
    clientLabel: 'Regional Apparel & Lifestyle Retailer',
    summary:
      'Replaced disconnected catalog spreadsheets and manual WhatsApp replies with a high-speed ecommerce platform synced to Official WhatsApp Business API order alerts and LeadMithra CRM.',
    impactHighlight: 'Automated 24/7 order confirmations & unified buyer tracking across web and WhatsApp.',
    imageUrl: '/images/card-digital-growth.jpg',
    serviceSlug: 'digital-growth',
  },
  {
    id: 'cs-finance-cloud-voice',
    slug: 'financial-advisory-multilingual-cloud-ivr',
    industry: 'Financial Services & Advisory',
    title: 'Multilingual Cloud IVR & Compliant Call-to-CRM Routing Desk',
    clientLabel: 'Regional Financial Advisory & Lending Group',
    summary:
      'Deployed Tamil & English IVR branch routing, recorded cloud telephony, and instant missed-call WhatsApp callback triggers to streamline advisory operations.',
    impactHighlight: 'Eliminated unanswered peak-hour calls with instant automated callback journeys.',
    imageUrl: '/images/v2027-cloud-telephony.jpg',
    serviceSlug: 'cloud-voice',
  },
  {
    id: 'cs-realestate-lead-engine',
    slug: 'real-estate-meta-ads-crm-pipeline',
    industry: 'Real Estate & Infrastructure',
    title: 'Instant Meta Lead Sync, Brochure Bot & Sales Pipeline Visibility',
    clientLabel: 'Residential Property Developer',
    summary:
      'Connected Meta Lead Ads directly to LeadMithra CRM and an automated WhatsApp brochure bot that shares floor plans and schedules site visits immediately.',
    impactHighlight: 'Sub-minute prospect engagement with end-to-end ad-to-visit attribution.',
    imageUrl: '/images/card-crm-growth.jpg',
    serviceSlug: 'crm-lead-management',
  },
];

export const CAREER_OPENINGS: CareerRole[] = [
  {
    id: 'role-1',
    slug: 'full-stack-typescript-engineer',
    title: 'Full-Stack TypeScript Engineer (Next.js & Node.js)',
    department: 'Engineering',
    location: 'Dharmapuri, Tamil Nadu / Hybrid',
    workMode: 'Hybrid (Tamil Nadu)',
    experience: 'Mid-Level (2–5 yrs)',
    employmentType: 'Full-time',
    summary:
      'Architect and deliver high-performance corporate web platforms, ecommerce storefronts, REST APIs, and PostgreSQL schemas for GKNIT clients.',
    responsibilities: [
      'Build responsive, accessible Next.js App Router interfaces with clean component architecture',
      'Design and maintain TypeScript/Fastify backend APIs and normalized PostgreSQL/Prisma models',
      'Collaborate directly with solution architects to ship reliable, well-tested client deployments',
    ],
    requirements: [
      'Strong proficiency in TypeScript, React/Next.js, and Node.js backend engineering',
      'Hands-on experience with relational databases (PostgreSQL) and REST API design',
      'Commitment to clean UI craft, security best practices, and maintainable code',
    ],
    skills: ['TypeScript', 'Next.js', 'React', 'Node.js', 'PostgreSQL', 'Tailwind CSS'],
  },
  {
    id: 'role-2',
    slug: 'whatsapp-automation-solutions-engineer',
    title: 'WhatsApp Business API & Automation Specialist',
    department: 'Automation & AI',
    location: 'Dharmapuri, Tamil Nadu',
    workMode: 'On-site (Dharmapuri)',
    experience: 'Early Career (0–2 yrs)',
    employmentType: 'Full-time',
    summary:
      'Configure Official Meta Cloud API deployments, build conversational automation flows, and integrate WhatsApp CRM workspaces for business clients.',
    responsibilities: [
      'Onboard client business accounts to Official WhatsApp Business API and manage template approvals',
      'Design interactive WhatsApp chatbot flows, webhook integrations, and CRM sync pipelines',
      'Train client teams and maintain high-uptime hosted WhatsApp CRM deployments',
    ],
    requirements: [
      'Understanding of REST webhooks, JSON payloads, and conversational workflow design',
      'Strong client communication skills in English and Tamil',
      'Eagerness to master modern AI and business process automation tools',
    ],
    skills: ['WhatsApp Business API', 'Webhooks', 'Chatbot Flows', 'CRM Sync', 'Client Onboarding'],
  },
  {
    id: 'role-3',
    slug: 'cloud-voice-telephony-engineer',
    title: 'Cloud Telephony & SIP Infrastructure Engineer',
    department: 'Cloud Telephony',
    location: 'Dharmapuri, Tamil Nadu / Hybrid',
    workMode: 'Hybrid (Tamil Nadu)',
    experience: 'Mid-Level (2–5 yrs)',
    employmentType: 'Full-time',
    summary:
      'Engineer carrier-grade SIP trunking, CCaaS contact center routing, and multilingual IVR solutions for enterprise clients.',
    responsibilities: [
      'Provision and troubleshoot SIP trunks, DID numbers, and multi-level IVR call flows',
      'Integrate cloud telephony webhooks with CRM dashboards and WhatsApp callback automations',
      'Monitor call quality, failover routing, and compliance documentation',
    ],
    requirements: [
      'Practical experience with VoIP, SIP protocols, Asterisk/FreeSWITCH, or CCaaS platforms',
      'Solid networking fundamentals and structured troubleshooting discipline',
      'Ability to translate business call-flow needs into reliable telecom architectures',
    ],
    skills: ['SIP Trunking', 'CCaaS', 'IVR Design', 'VoIP', 'Webhook Integration'],
  },
  {
    id: 'role-4',
    slug: 'digital-brand-ai-media-designer',
    title: 'Brand Designer & AI Video Creative Producer',
    department: 'Design & Media',
    location: 'Dharmapuri, Tamil Nadu',
    workMode: 'On-site (Dharmapuri)',
    experience: 'Early Career (0–2 yrs)',
    employmentType: 'Full-time',
    summary:
      'Craft crisp brand identities, campaign graphics, and modern AI-assisted promotional videos for growing Indian enterprises.',
    responsibilities: [
      'Design cohesive brand systems, social ad creatives, and web visual assets',
      'Produce multilingual product explainers and promotional reels using modern AI video workflows',
      'Maintain high visual polish aligned with clean, minimalist design standards',
    ],
    requirements: [
      'Strong portfolio in graphics design, visual storytelling, or motion editing',
      'Proficiency with Figma, Adobe Creative Suite, and modern AI media tools',
      'Sharp eye for typography, layout balance, and brand consistency',
    ],
    skills: ['Figma', 'Brand Design', 'AI Video Production', 'Motion Graphics', 'Ad Creatives'],
  },
  {
    id: 'role-5',
    slug: 'crm-growth-solutions-consultant',
    title: 'CRM & Meta Performance Solutions Consultant',
    department: 'Growth & CRM',
    location: 'Remote (India)',
    workMode: 'Remote (India)',
    experience: 'Mid-Level (2–5 yrs)',
    employmentType: 'Full-time',
    summary:
      'Lead LeadMithra CRM onboarding, Meta Lead Ads architecture, and sales analytics enablement for client leadership teams.',
    responsibilities: [
      'Architect conversion-focused Meta & Instagram lead campaigns with Conversions API tracking',
      'Configure LeadMithra CRM stages, round-robin rules, and automated WhatsApp follow-ups',
      'Deliver clear executive analytics reviews focused on qualified pipeline growth',
    ],
    requirements: [
      'Proven experience managing Meta Ads Manager and CRM pipeline implementations',
      'Analytical mindset comfortable interpreting funnel conversion metrics',
      'Consultative communication style suited for business owners and sales leaders',
    ],
    skills: ['LeadMithra CRM', 'Meta Ads', 'Conversions API', 'Sales Analytics', 'Funnel Design'],
  },
];

export const NEWSROOM_ITEMS: NewsroomItem[] = [
  {
    id: 'news-1',
    slug: 'gknit-enterprise-platform-launch',
    category: 'Product Update',
    date: 'December 2026',
    title: 'GKNIT Unveils Unified Enterprise Platform Connecting Web, WhatsApp API, Cloud Voice & LeadMithra CRM',
    summary:
      'Our flagship integrated architecture helps growing Indian organizations replace disconnected point tools with one cohesive digital and communication core.',
    locationOrFormat: 'Dharmapuri, Tamil Nadu',
    imageUrl: '/images/v2027-innovation-hub.jpg',
    ctaLabel: 'Explore Solutions',
    ctaHref: '/solutions',
  },
  {
    id: 'news-3',
    slug: 'multilingual-cloud-ivr-expansion',
    category: 'Press Release',
    date: 'November 2026',
    title: 'GKNIT Expands Multilingual Cloud Telephony & SIP Infrastructure Practice Across Tamil Nadu',
    summary:
      'New CCaaS and regional IVR deployment blueprints help financial institutions, retail networks, and growing enterprises eliminate missed customer calls.',
    locationOrFormat: 'Dharmapuri · Tamil Nadu',
    imageUrl: '/images/v2027-cloud-telephony.jpg',
    ctaLabel: 'Explore Cloud Voice',
    ctaHref: '/solutions/cloud-voice',
  },
];

export function getIndustryBySlug(slug: string): IndustryItem | undefined {
  return ENTERPRISE_INDUSTRIES.find((item) => item.slug === slug);
}

export function getInsightBySlug(slug: string): InsightArticle | undefined {
  return ENTERPRISE_INSIGHTS.find((item) => item.slug === slug);
}
