import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Building2,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  Compass,
  Home,
  LogIn,
  LogOut,
  MessageSquare,
  Mic,
  PanelLeftClose,
  PanelLeftOpen,
  Palette,
  Plug,
  Plus,
  Search,
  Shield,
  Store,
  User,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../contexts/AuthContext';
import { AppLocale, DICTIONARIES } from '../i18n/strings';
import {
  ParsedRoute,
  PrimarySection,
  routeToPrimarySection,
} from '../routing/routes';
import type {
  AnalysisResult,
  BusinessProfile,
  CustomerFeedbackRecord,
  ExecutionTask,
} from '../types/business';
import { BrandLogo } from './BrandLogo';
import { Modal, Toast } from './ds';
import { MOTION_EASE, MOTION_EASE_MOVE } from './motion';

interface WorkspaceLayoutProps {
  route: ParsedRoute;
  activeProfile: BusinessProfile | null;
  savedProfiles: BusinessProfile[];
  analysis?: AnalysisResult | null;
  executionTasks?: ExecutionTask[];
  feedbackRecords?: CustomerFeedbackRecord[];
  toastMessage: string | null;
  onDismissToast?: () => void;
  locale: AppLocale;
  onToggleLocale: (next: AppLocale) => void;
  onNavigatePath: (path: string) => void;
  onSelectProfile: (id: string) => void;
  onCreateNew: () => void;
  children: React.ReactNode;
}

const ROUTE_TITLES: Record<ParsedRoute['kind'], string> = {
  landing: 'LocalBiz AI',
  pricing: 'Pricing',
  contact: 'Contact',
  privacy: 'Privacy',
  terms: 'Terms',
  'data-sources': 'Data sources',
  signin: 'Sign in',
  design: 'Design system',
  onboarding: 'Setup',
  home: 'Business Overview',
  'my-business': 'My Business',
  'my-market': 'My Market',
  assistant: 'AI Assistant',
  actions: 'Growth & Actions',
  'smart-entry': 'Smart Entry',
  settings: 'Settings',
  admin: 'Admin console',
};

interface SearchResultItem {
  id: string;
  group: 'Pages' | 'Competitors' | 'Recommendations' | 'Tasks' | 'Feedback';
  title: string;
  subtitle?: string;
  path: string;
}

interface LiveNotification {
  id: string;
  tone: 'warning' | 'info' | 'danger';
  title: string;
  detail: string;
  path: string;
}

const STATIC_PAGES: SearchResultItem[] = [
  { id: 'pg-home', group: 'Pages', title: 'Business Overview', subtitle: 'Home dashboard & KPIs', path: '/home' },
  { id: 'pg-biz-ov', group: 'Pages', title: 'My Business — Overview', subtitle: 'Monthly KPI log & CSV import', path: '/my-business/overview' },
  { id: 'pg-biz-rev', group: 'Pages', title: 'My Business — Revenue', subtitle: 'Sales breakdown & ledger', path: '/my-business/revenue' },
  { id: 'pg-biz-exp', group: 'Pages', title: 'My Business — Expenses', subtitle: 'Rent, staff, and cost mix', path: '/my-business/expenses' },
  { id: 'pg-biz-prof', group: 'Pages', title: 'My Business — Profitability', subtitle: 'Margins & growth simulator', path: '/my-business/profitability' },
  { id: 'pg-biz-health', group: 'Pages', title: 'My Business — Health & SWOT', subtitle: 'Score breakdown & SWOT matrix', path: '/my-business/health-swot' },
  { id: 'pg-biz-rep', group: 'Pages', title: 'My Business — Reports', subtitle: 'Executive PDF report export', path: '/my-business/reports' },
  { id: 'pg-mkt-comp', group: 'Pages', title: 'My Market — Competitors', subtitle: 'Nearby peers & local map', path: '/my-market/competitors' },
  { id: 'pg-mkt-cust', group: 'Pages', title: 'My Market — Customers', subtitle: 'Logged feedback & themes', path: '/my-market/customers' },
  { id: 'pg-mkt-rep', group: 'Pages', title: 'My Market — Market Analysis', subtitle: '11-section local market report', path: '/my-market/market-analysis' },
  { id: 'pg-actions', group: 'Pages', title: 'Growth & Actions', subtitle: 'Priority steps & task tracker', path: '/actions' },
  { id: 'pg-smart-entry', group: 'Pages', title: 'Smart Entry — Speak. Scan. Done.', subtitle: 'Voice, photo & PDF financial entry', path: '/smart-entry' },
  { id: 'pg-ai', group: 'Pages', title: 'AI Assistant', subtitle: 'Ask questions about your shop', path: '/assistant' },
  { id: 'pg-set-prof', group: 'Pages', title: 'Settings — Business profile', subtitle: 'Edit shop details & category', path: '/settings/profile' },
  { id: 'pg-set-conn', group: 'Pages', title: 'Settings — Data connections', subtitle: 'API status & freshness', path: '/settings/connections' },
  { id: 'pg-set-acct', group: 'Pages', title: 'Settings — Account & data', subtitle: 'Export or delete workspace data', path: '/settings/account' },
];

export const WorkspaceLayout: React.FC<WorkspaceLayoutProps> = ({
  route,
  activeProfile,
  savedProfiles,
  analysis,
  executionTasks = [],
  feedbackRecords,
  toastMessage,
  onDismissToast,
  locale,
  onToggleLocale,
  onNavigatePath,
  onSelectProfile,
  onCreateNew,
  children,
}) => {
  const { user, signOut, isAdmin } = useAuth();
  const [collapsed, setCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 && window.innerWidth < 1100 : false
  );
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [bizMenuOpen, setBizMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [dismissedNotifs, setDismissedNotifs] = useState<string[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const bizMenuRef = useRef<HTMLDivElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const t = DICTIONARIES[locale];
  const activeSection: PrimarySection = routeToPrimarySection(route);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (profileMenuRef.current && !profileMenuRef.current.contains(target)) {
        setProfileMenuOpen(false);
      }
      if (bizMenuRef.current && !bizMenuRef.current.contains(target)) {
        setBizMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
        setProfileMenuOpen(false);
        setNotifOpen(false);
      } else if (e.key === 'Escape') {
        setProfileMenuOpen(false);
        setBizMenuOpen(false);
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 768 && window.innerWidth < 1024) {
        setCollapsed(true);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      const timer = window.setTimeout(() => searchInputRef.current?.focus(), 40);
      return () => window.clearTimeout(timer);
    }
    setSearchQuery('');
  }, [searchOpen]);

  // Real, live-computed notifications only (zero fake alerts)
  const notifications = useMemo<LiveNotification[]>(() => {
    const items: LiveNotification[] = [];
    if (!activeProfile) return items;

    const hasNumbers =
      activeProfile.monthlyRevenue !== null ||
      activeProfile.monthlyOperatingExpenses !== null ||
      (activeProfile.kpiHistory?.length ?? 0) > 0;

    if (!activeProfile.isDemo && !hasNumbers) {
      items.push({
        id: `missing-numbers-${activeProfile.id}`,
        tone: 'info',
        title: 'Add your first month of numbers',
        detail: 'Enter sales and expenses to compute margin and your health score.',
        path: '/my-business/overview',
      });
    }

    if (analysis?.financials.isDeficit) {
      items.push({
        id: `deficit-${activeProfile.id}`,
        tone: 'danger',
        title: 'Operating deficit detected',
        detail: 'Expenses exceed sales in the current figures. Inspect cost breakdown.',
        path: '/my-business/expenses',
      });
    }

    const alerts = analysis?.financialAlerts?.filter(
      (a) => a.severity === 'critical' || a.severity === 'warning'
    ) ?? [];
    for (const a of alerts.slice(0, 2)) {
      items.push({
        id: `alert-${a.id}`,
        tone: a.severity === 'critical' ? 'danger' : 'warning',
        title: a.title,
        detail: a.detail,
        path: '/my-business/profitability',
      });
    }

    const delayed = executionTasks.filter((task) => task.status === 'Delayed');
    if (delayed.length > 0) {
      items.push({
        id: `delayed-tasks-${delayed.length}`,
        tone: 'warning',
        title: `${delayed.length} delayed ${delayed.length === 1 ? 'task' : 'tasks'}`,
        detail: delayed[0].title,
        path: '/actions',
      });
    }

    const conflicts = analysis?.intelligenceV2?.conflictingInputs ?? [];
    if (conflicts.length > 0) {
      items.push({
        id: `conflict-${conflicts[0].id}`,
        tone: 'warning',
        title: conflicts[0].title,
        detail: conflicts[0].whatToVerify,
        path: '/my-business/profitability',
      });
    }

    const allFeedback = feedbackRecords ?? activeProfile.customerFeedback ?? [];
    const unrepliedNeg = allFeedback.filter((f) => f.sentiment === 'Negative' && !f.replied);
    if (unrepliedNeg.length > 0) {
      items.push({
        id: `neg-fb-${unrepliedNeg.length}`,
        tone: 'info',
        title: `${unrepliedNeg.length} negative ${unrepliedNeg.length === 1 ? 'remark' : 'remarks'} logged`,
        detail: 'Review customer friction themes and draft a response.',
        path: '/my-market/customers',
      });
    }

    return items.filter((item) => !dismissedNotifs.includes(item.id));
  }, [activeProfile, analysis, executionTasks, feedbackRecords, dismissedNotifs]);

  // Global search corpus built from live workspace records
  const searchResults = useMemo<SearchResultItem[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    const corpus: SearchResultItem[] = [...STATIC_PAGES];

    if (activeProfile) {
      for (const comp of activeProfile.discoveredResearch?.competitors ?? []) {
        corpus.push({
          id: `comp-d-${comp.id}`,
          group: 'Competitors',
          title: comp.name,
          subtitle: `${comp.competitorType} · ${comp.location}`,
          path: '/my-market/competitors',
        });
      }
      for (const comp of activeProfile.competitors ?? []) {
        corpus.push({
          id: `comp-u-${comp.id}`,
          group: 'Competitors',
          title: comp.name,
          subtitle: `${comp.priceRange} · ${comp.offerings}`,
          path: '/my-market/competitors',
        });
      }
    }

    for (const rec of analysis?.topStrategicRecommendations ?? []) {
      corpus.push({
        id: `rec-${rec.id}`,
        group: 'Recommendations',
        title: rec.title,
        subtitle: `${rec.priority} priority · ${rec.difficulty} effort`,
        path: '/actions',
      });
    }

    for (const task of executionTasks) {
      corpus.push({
        id: `task-${task.id}`,
        group: 'Tasks',
        title: task.title,
        subtitle: task.status,
        path: '/actions',
      });
    }

    const fb = feedbackRecords ?? activeProfile?.customerFeedback ?? [];
    for (const item of fb.slice(0, 40)) {
      corpus.push({
        id: `fb-${item.id}`,
        group: 'Feedback',
        title: item.customerText.slice(0, 72) + (item.customerText.length > 72 ? '…' : ''),
        subtitle: `${item.sentiment} · ${item.sourceLabel}`,
        path: '/my-market/customers',
      });
    }

    if (!q) return corpus.slice(0, 8);
    return corpus
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
          item.group.toLowerCase().includes(q)
      )
      .slice(0, 14);
  }, [searchQuery, activeProfile, analysis, executionTasks, feedbackRecords]);

  const navItems: Array<{
    id: Exclude<PrimarySection, 'other'>;
    label: string;
    mobileLabel: string;
    path: string;
    Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }> = [
    { id: 'home', label: t.nav.home, mobileLabel: t.nav.home, path: '/home', Icon: Home },
    { id: 'my-business', label: t.nav.myBusiness, mobileLabel: locale === 'en' ? 'Business' : t.nav.myBusiness, path: '/my-business', Icon: Store },
    { id: 'my-market', label: t.nav.myMarket, mobileLabel: locale === 'en' ? 'Market' : t.nav.myMarket, path: '/my-market', Icon: Compass },
    { id: 'assistant', label: locale === 'en' ? 'Assistant' : t.nav.assistant, mobileLabel: locale === 'en' ? 'Assistant' : t.nav.assistant, path: '/assistant', Icon: MessageSquare },
  ];

  const openTaskCount = useMemo(
    () =>
      executionTasks.filter(
        (task) => task.status !== 'Completed' && task.status !== 'Archived'
      ).length,
    [executionTasks]
  );

  const hasCoreNumbers = Boolean(
    activeProfile &&
      (activeProfile.monthlyRevenue !== null ||
        activeProfile.monthlyOperatingExpenses !== null ||
        (activeProfile.kpiHistory?.length ?? 0) > 0)
  );

  const latestKpi =
    activeProfile?.kpiHistory && activeProfile.kpiHistory.length > 0
      ? activeProfile.kpiHistory[activeProfile.kpiHistory.length - 1]
      : null;

  const topbarStamp = useMemo(() => {
    if (!activeProfile) return null;
    if (route.kind === 'home') {
      return latestKpi?.monthLabel || (hasCoreNumbers ? 'Baseline' : 'Awaiting Data');
    }
    if (route.kind === 'my-business') return activeProfile.category || 'Operations';
    if (route.kind === 'my-market') return activeProfile.location || 'Local Area';
    if (route.kind === 'assistant') return 'Financial Advisor';
    if (route.kind === 'actions') return `${openTaskCount} open`;
    return null;
  }, [activeProfile, route.kind, latestKpi, hasCoreNumbers, openTaskCount]);

  const userInitial = (user?.displayName || user?.email || activeProfile?.businessName || 'L')
    .charAt(0)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#10131B] flex">
      {/* Desktop & Tablet Sidebar — #10131B (256px / 76px collapsed) */}
      <div
        className={`hidden md:block shrink-0 bg-[#10131B] border-r border-[#26313D]/80 ${
          collapsed ? 'w-[76px]' : 'w-[256px]'
        }`}
      >
        <aside
          aria-label="Primary navigation"
          className="sticky top-0 h-screen overflow-y-auto flex flex-col text-[#F5F6F8]"
        >
        <div
          className={`h-[64px] flex items-center border-b border-[#26313D]/80 ${
            collapsed ? 'justify-center px-3' : 'justify-between px-4'
          }`}
        >
          <button
            type="button"
            onClick={() => onNavigatePath('/home')}
            className="cursor-pointer focus-visible:outline-2 focus-visible:outline-[#13B8A6] rounded-[10px]"
            aria-label="Go to Home"
          >
            <BrandLogo variant="light" mode={collapsed ? 'compact' : 'full'} size="sidebar" />
          </button>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="w-8 h-8 rounded-[8px] inline-flex items-center justify-center text-[#A1ACBB] hover:text-white hover:bg-[#18243A] cursor-pointer transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Active store switcher */}
        {activeProfile && (
          <div className="px-3 pt-4 pb-2 relative" ref={bizMenuRef}>
            <button
              type="button"
              onClick={() => setBizMenuOpen((o) => !o)}
              aria-expanded={bizMenuOpen}
              aria-haspopup="listbox"
              title={activeProfile.businessName}
              className={`w-full rounded-[12px] border border-[#26313D] bg-[#18243A] hover:bg-[#18243A] transition-colors flex items-center gap-3 cursor-pointer ${
                collapsed ? 'justify-center p-2.5' : 'p-3.5 text-left'
              }`}
            >
              {collapsed ? (
                <Building2 className="w-[18px] h-[18px] text-[#13B8A6] shrink-0" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <>
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-[10px] font-medium tracking-[0.09em] uppercase text-[#13B8A6] leading-none">
                      ACTIVE STORE
                    </div>
                    <div className="font-sans text-[14.5px] font-semibold text-[#F5F6F8] truncate leading-tight mt-1.5">
                      {activeProfile.businessName}
                    </div>
                    <div className="text-[12.5px] text-[#A1ACBB] truncate mt-0.5 leading-tight">
                      {activeProfile.isDemo ? 'Sample data · illustrative' : activeProfile.location || 'Shop'}
                    </div>
                  </div>
                  <ChevronDown className="w-4 h-4 text-[#A1ACBB] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                </>
              )}
            </button>

            <AnimatePresence>
              {bizMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.16, ease: MOTION_EASE }}
                  role="listbox"
                  aria-label="Switch business"
                  className="absolute left-3 mt-1.5 min-w-[224px] rounded-[12px] bg-[#18243A] border border-[#22354A] ds-elevation-md py-1.5 z-40"
                >
                  {savedProfiles.map((prof) => {
                    const selected = prof.id === activeProfile.id;
                    return (
                      <button
                        key={prof.id}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          onSelectProfile(prof.id);
                          setBizMenuOpen(false);
                        }}
                        className="w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 text-[14px] text-[#F5F6F8] hover:bg-[#10131B]/60 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium">{prof.businessName}</div>
                          <div className="text-[12px] text-[#AEBBC8] truncate">
                            {prof.isDemo ? 'Sample data' : prof.location || prof.category}
                          </div>
                        </div>
                        {selected && <Check className="w-4 h-4 text-[#13B8A6] shrink-0" strokeWidth={2} />}
                      </button>
                    );
                  })}
                  <div className="my-1 border-t border-white/[0.08]" />
                  <button
                    type="button"
                    onClick={() => {
                      setBizMenuOpen(false);
                      onCreateNew();
                    }}
                    className="w-full px-3.5 py-2.5 text-left flex items-center gap-2 text-[14px] font-medium text-[#13B8A6] hover:bg-[#10131B]/60 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" strokeWidth={1.9} aria-hidden="true" />
                    <span>Add a business</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Primary Links */}
        <nav className="flex-1 px-3 py-3 space-y-1">
          {navItems.map(({ id, label, path, Icon }) => {
            const active = activeSection === id;
            const badgeCount = id === 'assistant' ? openTaskCount : 0;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigatePath(path)}
                aria-current={active ? 'page' : undefined}
                title={collapsed ? label : undefined}
                className={`relative w-full h-11 rounded-[8px] flex items-center gap-3 cursor-pointer ${
                  collapsed ? 'justify-center px-2' : 'px-3 text-left'
                } ${
                  active
                    ? 'bg-[#18243A] text-white font-medium'
                    : 'text-[#A1ACBB] hover:text-white hover:bg-[#18243A]/60 font-medium'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-indicator"
                    transition={{ duration: 0.22, ease: MOTION_EASE_MOVE }}
                    className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-[3px] bg-[#13B8A6]"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-[#13B8A6]' : 'text-[#A1ACBB]'}`}
                  strokeWidth={1.7}
                  aria-hidden="true"
                />
                {!collapsed && <span className="text-[14px] truncate flex-1">{label}</span>}
                {!collapsed && badgeCount > 0 && (
                  <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#13B8A6] text-[#10131B] font-mono text-[10.5px] font-semibold tabular-nums inline-flex items-center justify-center shrink-0">
                    {badgeCount > 9 ? '9+' : badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom user profile footer + expand toggle when collapsed */}
        <div className="mt-auto border-t border-[#26313D]/80 p-3 space-y-2">
          {collapsed && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                aria-label="Expand sidebar"
                className="w-10 h-10 rounded-[8px] inline-flex items-center justify-center text-[#A1ACBB] hover:text-white hover:bg-[#18243A] cursor-pointer transition-colors"
              >
                <PanelLeftOpen className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => onNavigatePath(user ? '/settings/account' : '/signin')}
            title={user?.displayName || 'Guest owner'}
            className={`w-full rounded-[10px] hover:bg-[#18243A] transition-colors flex items-center gap-3 cursor-pointer ${
              collapsed ? 'justify-center p-1.5' : 'p-1.5 text-left'
            }`}
          >
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt=""
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border border-[#26313D] shrink-0"
              />
            ) : (
              <span className="w-9 h-9 rounded-full bg-[#18243A] border border-[#26313D] text-[#F5F6F8] text-[13px] font-semibold inline-flex items-center justify-center shrink-0">
                {userInitial}
              </span>
            )}
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-semibold text-[#F5F6F8] truncate leading-tight">
                  {user?.displayName || 'Guest owner'}
                </div>
                <div className="text-[11.5px] text-[#A1ACBB] truncate mt-0.5 leading-tight">
                  {user ? 'Owner · Synced account' : 'Owner · Local workspace'}
                </div>
              </div>
            )}
          </button>
        </div>
        </aside>
      </div>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar — 64px white */}
        <header className="h-[64px] bg-white border-b border-[#E2E5DF] sticky top-0 z-30 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onNavigatePath('/home')}
              className="md:hidden cursor-pointer shrink-0"
              aria-label="Go to Home"
            >
              <BrandLogo variant="dark" mode="compact" size="sm" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-sans text-[14.5px] font-semibold text-[#10131B] truncate">
                {ROUTE_TITLES[route.kind]}
              </span>
              {topbarStamp && (
                <>
                  <span className="hidden sm:inline text-[#D5D9D2] text-[14px]" aria-hidden="true">/</span>
                  <span className="hidden sm:inline font-mono text-[12px] text-[#545F6C] truncate">
                    {topbarStamp}
                  </span>
                </>
              )}
              {activeProfile?.isDemo && (
                <span className="hidden md:inline font-mono text-[10px] uppercase tracking-[0.07em] px-2 py-0.5 rounded-full bg-[#FFEEDF] text-[#835416] whitespace-nowrap">
                  {t.provenance.sample}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Global Search Trigger (⌘K) */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search workspace"
              className="h-10 px-3 lg:w-[220px] rounded-[8px] border border-[#E2E5DF] bg-[#F5F6F8] hover:bg-[#EAECE6] hover:border-[#D5D9D2] text-[#545F6C] hover:text-[#10131B] inline-flex items-center justify-between gap-2 transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <Search className="w-4 h-4 shrink-0 text-[#545F6C]" strokeWidth={1.75} aria-hidden="true" />
                <span className="hidden md:inline text-[13px] text-[#545F6C] truncate">Search…</span>
              </span>
              <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded-[5px] border border-[#E2E5DF] bg-white font-mono text-[10px] font-medium text-[#545F6C]">
                ⌘K
              </kbd>
            </button>

            {/* Real-data Notifications Popover */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileMenuOpen(false);
                }}
                aria-expanded={notifOpen}
                aria-label={
                  notifications.length > 0
                    ? `Notifications (${notifications.length})`
                    : 'Notifications'
                }
                className="relative w-10 h-10 rounded-[8px] border border-[#E2E5DF] bg-white hover:bg-[#F5F6F8] text-[#545F6C] hover:text-[#10131B] inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <Bell className="w-[17px] h-[17px]" strokeWidth={1.75} aria-hidden="true" />
                {notifications.length > 0 && (
                  <span
                    className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#10131B] text-[#F5F6F8] font-mono text-[10px] font-semibold ds-num inline-flex items-center justify-center"
                    aria-hidden="true"
                  >
                    {notifications.length}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.16, ease: MOTION_EASE }}
                    role="region"
                    aria-label="Workspace notifications"
                    className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-[14px] bg-white border border-[#E3E8E3] ds-elevation-md overflow-hidden z-50"
                  >
                    <div className="px-4 py-3 border-b border-[#E3E8E3] flex items-center justify-between gap-2">
                      <span className="font-sans text-[14px] font-semibold text-[#10131B]">
                        Notifications
                      </span>
                      {notifications.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setDismissedNotifs((prev) => [
                              ...prev,
                              ...notifications.map((n) => n.id),
                            ])
                          }
                          className="text-[11.5px] font-medium text-[#0B7A6E] hover:underline cursor-pointer"
                        >
                          Clear all
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <div className="px-4 py-6 text-left flex items-start gap-3">
                        <CheckCircle2 className="w-4 h-4 text-[#0B7A6E] shrink-0 mt-0.5" strokeWidth={1.75} />
                        <div>
                          <div className="text-[13.5px] font-medium text-[#10131B]">All caught up</div>
                          <div className="text-[12px] text-[#566374] mt-0.5">
                            No open alerts or delayed tasks in this workspace.
                          </div>
                        </div>
                      </div>
                    ) : (
                      <ul className="divide-y divide-[#E3E8E3] max-h-80 overflow-y-auto">
                        {notifications.map((n) => (
                          <li key={n.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setNotifOpen(false);
                                onNavigatePath(n.path);
                              }}
                              className="w-full px-4 py-3 text-left hover:bg-[#F5F6F8] flex items-start gap-2.5 transition-colors cursor-pointer"
                            >
                              <AlertTriangle
                                className={`w-4 h-4 shrink-0 mt-0.5 ${
                                  n.tone === 'danger'
                                    ? 'text-[#9F3C38]'
                                    : n.tone === 'warning'
                                      ? 'text-[#8F5A16]'
                                      : 'text-[#0B7A6E]'
                                }`}
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                              <div className="min-w-0">
                                <div className="text-[13px] font-semibold text-[#10131B] leading-[1.35]">
                                  {n.title}
                                </div>
                                <div className="text-[12px] text-[#566374] leading-[1.4] mt-0.5 line-clamp-2">
                                  {n.detail}
                                </div>
                              </div>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Compact EN / हिं language switcher */}
            <button
              type="button"
              onClick={() => onToggleLocale(locale === 'en' ? 'hi' : 'en')}
              aria-label={locale === 'en' ? 'Switch language to Hindi' : 'Switch language to English'}
              className="h-10 px-3 rounded-[8px] border border-[#E2E5DF] bg-white text-[12.5px] font-semibold text-[#10131B] hover:bg-[#F5F6F8] cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              {locale === 'en' ? 'हिं' : 'EN'}
            </button>

            {/* Top-right Profile menu */}
            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((o) => !o);
                  setNotifOpen(false);
                }}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                className="h-10 pl-1.5 pr-3 rounded-full border border-[#E2E5DF] bg-white hover:bg-[#F5F6F8] flex items-center gap-2 cursor-pointer transition-colors"
              >
                <span className="w-7 h-7 rounded-full bg-[#10131B] text-[#F5F6F8] text-[12px] font-semibold inline-flex items-center justify-center shrink-0">
                  {userInitial}
                </span>
                <span className="hidden sm:inline text-[13px] font-medium text-[#10131B] max-w-[140px] truncate">
                  {user?.displayName || activeProfile?.businessName || 'Menu'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#545F6C]" strokeWidth={1.75} aria-hidden="true" />
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.16, ease: MOTION_EASE }}
                    role="menu"
                    aria-label="Account and settings menu"
                    className="absolute right-0 mt-2 w-64 rounded-[14px] bg-white border border-[#E3E8E3] ds-elevation-md py-1.5 z-50"
                  >
                    <div className="px-4 py-2.5 border-b border-[#E3E8E3] text-left">
                      <div className="text-[14px] font-semibold text-[#10131B] truncate">
                        {user?.displayName || 'Guest workspace'}
                      </div>
                      <div className="text-[12.5px] text-[#566374] truncate">
                        {user?.email || 'Saved in this browser'}
                      </div>
                    </div>

                    {savedProfiles.length > 0 && (
                      <div className="md:hidden py-1 border-b border-[#E3E8E3]">
                        <div className="px-3.5 py-1 ds-label text-[#566374]">Businesses</div>
                        {savedProfiles.map((prof) => (
                          <button
                            key={prof.id}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              onSelectProfile(prof.id);
                              setProfileMenuOpen(false);
                            }}
                            className="w-full px-3.5 py-1.5 text-left text-[13.5px] text-[#10131B] hover:bg-[#F5F6F8] flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <span className="truncate">{prof.businessName}</span>
                            {prof.id === activeProfile?.id && (
                              <Check className="w-4 h-4 text-[#0B7A6E] shrink-0" strokeWidth={2} />
                            )}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="py-1">
                      {[
                        { label: 'Smart Entry (Speak / Scan)', path: '/smart-entry', Icon: Mic },
                        { label: 'Actions & tasks', path: '/actions', Icon: CheckSquare },
                        { label: t.nav.profile, path: '/settings/profile', Icon: Building2 },
                        { label: t.nav.dataConnections, path: '/settings/connections', Icon: Plug },
                        { label: t.nav.notifications, path: '/settings/notifications', Icon: Bell },
                        { label: t.nav.security, path: '/settings/security', Icon: Shield },
                        { label: t.nav.account, path: '/settings/account', Icon: User },
                        { label: 'Design system', path: '/design', Icon: Palette },
                      ].map(({ label, path, Icon }) => (
                        <button
                          key={path}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            onNavigatePath(path);
                          }}
                          className="w-full px-3.5 py-2 text-left text-[13.5px] text-[#10131B] hover:bg-[#F5F6F8] flex items-center gap-2.5 cursor-pointer"
                        >
                          <Icon className="w-4 h-4 text-[#566374]" strokeWidth={1.75} aria-hidden="true" />
                          <span>{label}</span>
                        </button>
                      ))}
                      {isAdmin && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            onNavigatePath('/admin');
                          }}
                          className="w-full px-3.5 py-2 text-left text-[13.5px] text-[#10131B] hover:bg-[#F5F6F8] flex items-center gap-2.5 cursor-pointer"
                        >
                          <Shield className="w-4 h-4 text-[#566374]" strokeWidth={1.75} aria-hidden="true" />
                          <span>Admin console</span>
                        </button>
                      )}
                    </div>

                    <div className="py-1 border-t border-[#E3E8E3]">
                      {user ? (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            void signOut().then(() => onNavigatePath('/'));
                          }}
                          className="w-full px-3.5 py-2 text-left text-[13.5px] text-[#9F3C38] hover:bg-[#F9E8E5] flex items-center gap-2.5 cursor-pointer"
                        >
                          <LogOut className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                          <span>{t.nav.signOut}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            onNavigatePath('/signin');
                          }}
                          className="w-full px-3.5 py-2 text-left text-[13.5px] text-[#0B7A6E] font-medium hover:bg-[#EDFAF7] flex items-center gap-2.5 cursor-pointer"
                        >
                          <LogIn className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                          <span>{t.nav.signIn}</span>
                        </button>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 pb-24 md:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation — 4 primary destinations (<768px) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#10131B] border-t border-white/[0.08] grid grid-cols-4 h-[58px] no-print"
      >
        {navItems.map(({ id, mobileLabel, path, Icon }) => {
          const active = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigatePath(path)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                active ? 'text-[#13B8A6]' : 'text-[#A6B2BE]'
              }`}
            >
              {active && (
                <span className="absolute top-0 inset-x-5 h-[2px] rounded-b bg-[#13B8A6]" aria-hidden="true" />
              )}
              <Icon className="w-[19px] h-[19px]" strokeWidth={1.7} aria-hidden="true" />
              <span className="text-[11px] font-medium leading-none truncate max-w-[76px]">
                {mobileLabel}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Global Command Search Modal */}
      <Modal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="Search workspace"
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#566374] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Jump to a page, competitor, task, recommendation, or remark…"
              className="w-full h-12 pl-10 pr-3.5 rounded-[10px] border border-[#E3E8E3] bg-white text-[15px] text-[#10131B] placeholder:text-[#929CA5] focus:outline-none focus:ring-2 focus:ring-[#13B8A6]/30 focus:border-[#109889]"
            />
          </div>

          {searchResults.length === 0 ? (
            <p className="text-[13.5px] text-[#566374] py-4">
              No matches for “{searchQuery}”.
            </p>
          ) : (
            <ul className="divide-y divide-[#E3E8E3] max-h-72 overflow-y-auto border border-[#E3E8E3] rounded-[8px]">
              {searchResults.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      onNavigatePath(item.path);
                    }}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-[#F5F6F8] flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-medium text-[#10131B] truncate">
                        {item.title}
                      </div>
                      <div className="text-[11.5px] text-[#566374] truncate">
                        {item.group}
                        {item.subtitle ? ` · ${item.subtitle}` : ''}
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#566374] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Modal>

      <Toast message={toastMessage} onDismiss={onDismissToast} />
    </div>
  );
};
