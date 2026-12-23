import type {
  CareerRole,
  EnterpriseIndustry,
  HeroSlideItem,
  HomeSectionConfig,
  InsightArticle,
  NewsroomItem,
} from './enterprise-data';

export interface CompanySettingsDto {
  id: string;
  brandName: string;
  legalName: string;
  domain: string;
  primaryPhone: string;
  secondaryPhone: string | null;
  email: string;
  whatsappNumber: string | null;
  addressLine: string | null;
  city: string;
  state: string;
  country: string;
  postalCode: string | null;
  currency: string;
  timezone: string;
  businessHours: string | null;
  aboutSummary: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
}

export interface SocialLinkDto {
  id: string;
  platform: string;
  label: string;
  url: string;
  displayOrder: number;
  isActive: boolean;
}

export interface ServiceUseCase {
  title: string;
  description: string;
}

export interface ServiceDto {
  id: string;
  categoryId: string;
  slug: string;
  name: string;
  shortDescription: string;
  fullDescription: string;
  features: string[];
  benefits: string[];
  useCases: ServiceUseCase[];
  iconName: string | null;
  imageUrl: string | null;
  displayOrder: number;
  isFeatured: boolean;
  isActive: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export interface ServiceCategoryDto {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  headline: string;
  description: string;
  heroTheme: string;
  accentColor: string;
  heroImageUrl: string | null;
  displayOrder: number;
  isFeatured: boolean;
  isActive: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
  services: ServiceDto[];
}

export interface BudgetRangeDto {
  id: string;
  label: string;
  minAmountInr: number | null;
  maxAmountInr: number | null;
  displayOrder: number;
}

export interface PageSectionDto {
  id: string;
  pageId: string;
  sectionKey: string;
  title: string | null;
  subtitle: string | null;
  body: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  secondaryCtaLabel: string | null;
  secondaryCtaHref: string | null;
  theme: string;
  mediaUrl: string | null;
  metadata?: Record<string, unknown> | null;
  displayOrder: number;
  isVisible: boolean;
}

export interface PageDto {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  status: string;
  seoTitle: string | null;
  seoDescription: string | null;
  canonicalUrl: string | null;
  sections: PageSectionDto[];
}

export interface TestimonialDto {
  id: string;
  authorName: string;
  authorRole: string | null;
  companyName: string | null;
  quote: string;
  rating: number | null;
  avatarUrl: string | null;
  isFeatured: boolean;
  isPublished: boolean;
}

export interface CaseStudyDto {
  id: string;
  slug: string;
  title: string;
  clientName: string;
  industry: string;
  summary: string;
  challenge: string;
  solution: string;
  outcome: string;
  coverImageUrl: string | null;
  serviceCategory?: { id: string; name: string; slug: string } | null;
}

export interface NavMenuConfigItem {
  id: string;
  label: string;
  href: string;
  enabled: boolean;
}

export interface PublicBootstrapData {
  companySettings: CompanySettingsDto;
  socialLinks: SocialLinkDto[];
  serviceCategories: ServiceCategoryDto[];
  budgetRanges: BudgetRangeDto[];
  homePage: PageDto | null;
  testimonials: TestimonialDto[];
  caseStudies: CaseStudyDto[];
  siteModules?: {
    careersRoles?: CareerRole[] | null;
    industries?: EnterpriseIndustry[] | null;
    insights?: InsightArticle[] | null;
    newsroom?: NewsroomItem[] | null;
    heroSlides?: HeroSlideItem[] | null;
    homeSections?: HomeSectionConfig[] | null;
    navMenus?: NavMenuConfigItem[] | null;
  };
}
