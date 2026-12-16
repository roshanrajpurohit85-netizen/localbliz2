export type PlanId = 'free' | 'growth' | 'professional';

export interface PlanEntitlements {
  maxBusinesses: number;
  monthlyMarketScans: number;
  dailyConsultantMessages: number;
  executionCentreAccess: boolean;
  kpiHistoryMonths: number;
  pdfReportExport: boolean;
  savedReportSnapshots: boolean;
  multiBranchComparison: boolean;
}

export interface SaaSPlanDefinition {
  id: PlanId;
  name: string;
  badge: string;
  tagline: string;
  monthlyPriceInr: number;
  annualMonthlyPriceInr: number;
  isPopular?: boolean;
  pricingNote: string;
  highlights: string[];
  entitlements: PlanEntitlements;
}

export const SAAS_PLANS: Record<PlanId, SaaSPlanDefinition> = {
  free: {
    id: 'free',
    name: 'Explore',
    badge: 'Free Tier',
    tagline: 'For solo shopkeepers validating margins and local competition.',
    monthlyPriceInr: 0,
    annualMonthlyPriceInr: 0,
    pricingNote: 'Free to start · No card required',
    highlights: [
      '1 active business workspace with cloud save',
      'Full 5-pillar Health Score & unit-economics diagnosis',
      '2 live local competitor discovery scans / month',
      '10 AI Business Consultant prompts / day',
      'Core Growth Execution tasks & 17-section PDF report',
    ],
    entitlements: {
      maxBusinesses: 1,
      monthlyMarketScans: 2,
      dailyConsultantMessages: 10,
      executionCentreAccess: true,
      kpiHistoryMonths: 6,
      pdfReportExport: true,
      savedReportSnapshots: true,
      multiBranchComparison: false,
    },
  },
  growth: {
    id: 'growth',
    name: 'Growth',
    badge: 'Most Practical',
    tagline: 'For growing retail stores, cafes, salons, and multi-channel owners.',
    monthlyPriceInr: 1499,
    annualMonthlyPriceInr: 1199,
    isPopular: true,
    pricingNote: 'Introductory SaaS pricing · Billed on activation',
    highlights: [
      'Up to 3 business profiles or store locations',
      '15 live local competitor & area-radius scans / month',
      '60 AI Business Consultant messages / day with persistent history',
      'Unlimited Execution Centre custom tasks & KPI tracking',
      'Saved report snapshots & scenario modeling exports',
    ],
    entitlements: {
      maxBusinesses: 3,
      monthlyMarketScans: 15,
      dailyConsultantMessages: 60,
      executionCentreAccess: true,
      kpiHistoryMonths: 36,
      pdfReportExport: true,
      savedReportSnapshots: true,
      multiBranchComparison: true,
    },
  },
  professional: {
    id: 'professional',
    name: 'Professional',
    badge: 'Multi-Branch & Advisors',
    tagline: 'For multi-outlet operators and local retail advisors managing several clients.',
    monthlyPriceInr: 3499,
    annualMonthlyPriceInr: 2899,
    pricingNote: 'Introductory multi-workspace pricing',
    highlights: [
      'Up to 10 separate business workspaces',
      '50 live area-wise competitor intelligence scans / month',
      '200 AI Business Consultant messages / day',
      'Complete KPI history & comparative branch reporting',
      'Priority onboarding & data export assistance',
    ],
    entitlements: {
      maxBusinesses: 10,
      monthlyMarketScans: 50,
      dailyConsultantMessages: 200,
      executionCentreAccess: true,
      kpiHistoryMonths: 120,
      pdfReportExport: true,
      savedReportSnapshots: true,
      multiBranchComparison: true,
    },
  },
};

export const SAAS_PLAN_LIST: SaaSPlanDefinition[] = [
  SAAS_PLANS.free,
  SAAS_PLANS.growth,
  SAAS_PLANS.professional,
];

export function getPlanDefinition(planId?: string | null): SaaSPlanDefinition {
  if (planId === 'growth' || planId === 'professional') {
    return SAAS_PLANS[planId];
  }
  return SAAS_PLANS.free;
}

export function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getCurrentMonthKey(): string {
  return new Date().toISOString().slice(0, 7);
}
