import type { AppPage, BusinessProfile, ExecutionTask } from '../types/business';
import type { StepperStep } from '../components/ds';

export type PrimarySection = 'home' | 'my-business' | 'my-market' | 'actions' | 'assistant' | 'other';

export type BusinessTab =
  | 'overview'
  | 'revenue'
  | 'expenses'
  | 'profitability'
  | 'health-swot'
  | 'reports';

export type MarketTab = 'competitors' | 'customers' | 'market-analysis';

export type SettingsTab = 'profile' | 'connections' | 'notifications' | 'security' | 'account';

export type ParsedRoute =
  | { kind: 'landing' }
  | { kind: 'pricing' }
  | { kind: 'contact' }
  | { kind: 'privacy' }
  | { kind: 'terms' }
  | { kind: 'data-sources' }
  | { kind: 'signin' }
  | { kind: 'design' }
  | { kind: 'onboarding' }
  | { kind: 'home' }
  | { kind: 'my-business'; tab: BusinessTab }
  | { kind: 'my-market'; tab: MarketTab }
  | { kind: 'assistant' }
  | { kind: 'actions' }
  | { kind: 'smart-entry' }
  | { kind: 'settings'; tab: SettingsTab }
  | { kind: 'admin' };

const TAB_MEMORY_PREFIX = 'localbiz_last_tab_';

export function getRememberedTab<T extends string>(
  section: 'my-business' | 'my-market' | 'settings',
  allowed: readonly T[],
  fallback: T
): T {
  try {
    const saved = sessionStorage.getItem(`${TAB_MEMORY_PREFIX}${section}`);
    if (saved && (allowed as readonly string[]).includes(saved)) {
      return saved as T;
    }
  } catch {
    // ignore in non-browser/test environments
  }
  return fallback;
}

export function rememberTab(
  section: 'my-business' | 'my-market' | 'settings',
  tab: string
): void {
  try {
    sessionStorage.setItem(`${TAB_MEMORY_PREFIX}${section}`, tab);
  } catch {
    // ignore
  }
}

export const BUSINESS_TABS: readonly BusinessTab[] = [
  'overview',
  'revenue',
  'expenses',
  'profitability',
  'health-swot',
  'reports',
];

export const MARKET_TABS: readonly MarketTab[] = [
  'competitors',
  'customers',
  'market-analysis',
];

export const SETTINGS_TABS: readonly SettingsTab[] = [
  'profile',
  'connections',
  'notifications',
  'security',
  'account',
];

export function parsePathname(pathname: string): ParsedRoute {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';

  switch (clean) {
    case '/':
    case '/product':
    case '/solutions':
    case '/industries':
    case '/how-it-works':
    case '/about':
      return { kind: 'landing' };
    case '/pricing':
      return { kind: 'pricing' };
    case '/contact':
      return { kind: 'contact' };
    case '/privacy':
      return { kind: 'privacy' };
    case '/terms':
      return { kind: 'terms' };
    case '/data-sources':
      return { kind: 'data-sources' };
    case '/signin':
    case '/get-started':
      return { kind: 'signin' };
    case '/design':
      return { kind: 'design' };
    case '/onboarding':
      return { kind: 'onboarding' };
    case '/home':
    case '/dashboard':
      return { kind: 'home' };
    case '/assistant':
    case '/ask':
      return { kind: 'assistant' };
    case '/actions':
    case '/recommendations':
    case '/roadmap':
      return { kind: 'actions' };
    case '/smart-entry':
      return { kind: 'smart-entry' };
    case '/admin':
      return { kind: 'admin' };
    default:
      break;
  }

  if (clean === '/my-business') {
    return {
      kind: 'my-business',
      tab: getRememberedTab('my-business', BUSINESS_TABS, 'overview'),
    };
  }
  if (clean.startsWith('/my-business/')) {
    const seg = clean.slice('/my-business/'.length) as BusinessTab;
    return {
      kind: 'my-business',
      tab: BUSINESS_TABS.includes(seg) ? seg : 'overview',
    };
  }

  if (clean === '/my-market') {
    return {
      kind: 'my-market',
      tab: getRememberedTab('my-market', MARKET_TABS, 'competitors'),
    };
  }
  if (clean.startsWith('/my-market/')) {
    const seg = clean.slice('/my-market/'.length) as MarketTab;
    return {
      kind: 'my-market',
      tab: MARKET_TABS.includes(seg) ? seg : 'competitors',
    };
  }

  if (clean === '/settings') {
    return {
      kind: 'settings',
      tab: getRememberedTab('settings', SETTINGS_TABS, 'profile'),
    };
  }
  if (clean.startsWith('/settings/')) {
    const seg = clean.slice('/settings/'.length) as SettingsTab;
    return {
      kind: 'settings',
      tab: SETTINGS_TABS.includes(seg) ? seg : 'profile',
    };
  }

  return { kind: 'landing' };
}

export function routeToPath(route: ParsedRoute): string {
  switch (route.kind) {
    case 'landing':
      return '/';
    case 'my-business':
      return `/my-business/${route.tab}`;
    case 'my-market':
      return `/my-market/${route.tab}`;
    case 'settings':
      return `/settings/${route.tab}`;
    default:
      return `/${route.kind}`;
  }
}

export function routeToPrimarySection(route: ParsedRoute): PrimarySection {
  if (route.kind === 'home') return 'home';
  if (route.kind === 'my-business') return 'my-business';
  if (route.kind === 'my-market') return 'my-market';
  if (route.kind === 'actions') return 'actions';
  if (route.kind === 'assistant') return 'assistant';
  return 'other';
}

export function isPublicRoute(route: ParsedRoute): boolean {
  return (
    route.kind === 'landing' ||
    route.kind === 'pricing' ||
    route.kind === 'contact' ||
    route.kind === 'privacy' ||
    route.kind === 'terms' ||
    route.kind === 'data-sources' ||
    route.kind === 'signin' ||
    route.kind === 'design'
  );
}

/**
 * Maps legacy AppPage identifiers emitted by preserved sub-components to v2 URL paths.
 */
export function appPageToPath(page: AppPage): string {
  switch (page) {
    case 'landing':
    case 'product':
    case 'solutions':
    case 'industries':
    case 'how-it-works':
    case 'about':
      return '/';
    case 'pricing':
      return '/pricing';
    case 'contact':
      return '/contact';
    case 'privacy':
      return '/privacy';
    case 'terms':
      return '/terms';
    case 'data-sources':
      return '/data-sources';
    case 'signin':
    case 'get-started':
      return '/signin';
    case 'design':
      return '/design';
    case 'onboarding':
      return '/onboarding';
    case 'dashboard':
      return '/home';
    case 'section-business':
    case 'business-overview':
    case 'kpis':
    case 'reviews':
      return '/my-business/overview';
    case 'business-revenue':
    case 'financials':
      return '/my-business/revenue';
    case 'business-expenses':
      return '/my-business/expenses';
    case 'business-profitability':
    case 'simulator':
    case 'comparison':
      return '/my-business/profitability';
    case 'business-health':
    case 'swot':
      return '/my-business/health-swot';
    case 'section-reports':
    case 'report':
      return '/my-business/reports';
    case 'section-market':
    case 'competitors':
    case 'presence':
      return '/my-market/competitors';
    case 'section-customers':
    case 'voice':
    case 'customers':
    case 'marketing':
      return '/my-market/customers';
    case 'market-analysis':
    case 'opportunities':
      return '/my-market/market-analysis';
    case 'ask':
      return '/assistant';
    case 'section-growth':
    case 'recommendations':
    case 'roadmap':
    case 'actions':
      return '/actions';
    case 'form':
    case 'settings-profile':
    case 'section-settings':
      return '/settings/profile';
    case 'connections':
      return '/settings/connections';
    case 'settings-notifications':
      return '/settings/notifications';
    case 'settings-security':
      return '/settings/security';
    case 'account':
      return '/settings/account';
    case 'admin':
      return '/admin';
    default:
      return '/home';
  }
}

export function routeToLegacyAppPage(route: ParsedRoute): AppPage {
  switch (route.kind) {
    case 'my-business':
      if (route.tab === 'overview') return 'business-overview';
      if (route.tab === 'revenue') return 'business-revenue';
      if (route.tab === 'expenses') return 'business-expenses';
      if (route.tab === 'profitability') return 'business-profitability';
      if (route.tab === 'health-swot') return 'business-health';
      return 'report';
    case 'my-market':
      if (route.tab === 'competitors') return 'competitors';
      if (route.tab === 'customers') return 'voice';
      return 'market-analysis';
    case 'settings':
      if (route.tab === 'profile') return 'settings-profile';
      if (route.tab === 'connections') return 'connections';
      if (route.tab === 'notifications') return 'settings-notifications';
      if (route.tab === 'security') return 'settings-security';
      return 'account';
    case 'home':
      return 'dashboard';
    case 'assistant':
      return 'ask';
    default:
      return route.kind as AppPage;
  }
}

export interface FirstRunProgress {
  hasProfile: boolean;
  hasNumbers: boolean;
  viewedHealth: boolean;
  hasCompetitors: boolean;
  hasAction: boolean;
  allComplete: boolean;
  completedCount: number;
  buildSteps: (navigate: (path: string) => void) => StepperStep[];
}

export function markHealthViewed(businessId: string): void {
  try {
    localStorage.setItem(`localbiz_viewed_health_${businessId}`, '1');
  } catch {
    // ignore
  }
}

export function hasViewedHealth(businessId: string): boolean {
  try {
    return localStorage.getItem(`localbiz_viewed_health_${businessId}`) === '1';
  } catch {
    return false;
  }
}

export function computeFirstRunProgress(
  profile: BusinessProfile,
  tasks: ExecutionTask[]
): FirstRunProgress {
  const isDemo = Boolean(profile.isDemo);
  const hasProfile = isDemo || Boolean(profile.businessName.trim() && profile.location.trim());
  const hasNumbers =
    isDemo ||
    profile.monthlyRevenue !== null ||
    profile.monthlyOperatingExpenses !== null ||
    (profile.kpiHistory && profile.kpiHistory.length > 0);
  const viewedHealth = isDemo || hasViewedHealth(profile.id);
  const hasCompetitors =
    isDemo ||
    (profile.discoveredResearch?.competitors?.length ?? 0) > 0 ||
    (profile.competitors?.length ?? 0) > 0;
  const hasAction =
    isDemo ||
    tasks.length > 0 ||
    (profile.completedTaskIds?.length ?? 0) > 0 ||
    Object.keys(profile.recommendationDecisions ?? {}).length > 0;

  const flags = [hasProfile, hasNumbers, viewedHealth, hasCompetitors, hasAction];
  const completedCount = flags.filter(Boolean).length;
  const allComplete = completedCount === 5;

  const buildSteps = (navigate: (path: string) => void): StepperStep[] => {
    const firstIncomplete = flags.findIndex((f) => !f);
    const statusFor = (idx: number): 'completed' | 'current' | 'locked' => {
      if (isDemo || flags[idx]) return 'completed';
      if (idx === firstIncomplete) return 'current';
      return 'locked';
    };

    return [
      {
        id: 'profile',
        label: 'Business profile',
        status: statusFor(0),
        onClick: () => navigate('/settings/profile'),
      },
      {
        id: 'numbers',
        label: 'Add your numbers',
        status: statusFor(1),
        onClick: () => navigate('/my-business/overview'),
      },
      {
        id: 'health',
        label: 'See your health score',
        status: statusFor(2),
        onClick: () => navigate('/my-business/health-swot'),
      },
      {
        id: 'competitors',
        label: 'Meet your competitors',
        status: statusFor(3),
        onClick: () => navigate('/my-market/competitors'),
      },
      {
        id: 'action',
        label: 'Take your first action',
        status: statusFor(4),
        onClick: () => navigate('/actions'),
      },
    ];
  };

  return {
    hasProfile,
    hasNumbers,
    viewedHealth,
    hasCompetitors,
    hasAction,
    allComplete,
    completedCount,
    buildSteps,
  };
}
