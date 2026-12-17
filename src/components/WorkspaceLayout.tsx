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
  PanelLeftClose,
  PanelLeftOpen,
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
import { MOTION_EASE } from './motion';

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
  const [collapsed, setCollapsed] = useState(false);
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
    { id: 'actions', label: t.nav.actions, mobileLabel: t.nav.actions, path: '/actions', Icon: CheckSquare },
    { id: 'assistant', label: t.nav.assistant, mobileLabel: locale === 'en' ? 'Ask AI' : t.nav.assistant, path: '/assistant', Icon: MessageSquare },
  ];

  const userInitial = (user?.displayName || user?.email || activeProfile?.businessName || 'L')
    .charAt(0)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#171B24] flex">
      {/* Desktop Sidebar — Midnight #10131B */}
      <aside
        aria-label="Primary navigation"
        className={`hidden lg:flex flex-col shrink-0 bg-[#10131B] text-white border-r border-[#242A35] sticky top-0 h-screen transition-[width] duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[240px]'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#242A35]">
          <button
            type="button"
            onClick={() => onNavigatePath('/home')}
            className="cursor-pointer focus-visible:outline-2 focus-visible:outline-[#13B8A6] rounded-[8px]"
            aria-label="Go to Home"
          >
            <BrandLogo variant="light" mode={collapsed ? 'compact' : 'full'} size="sm" />
          </button>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="w-8 h-8 rounded-[8px] inline-flex items-center justify-center text-[#A8B0BE] hover:text-white hover:bg-[#18243A] cursor-pointer"
            >
              <PanelLeftClose className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Business switcher */}
        {activeProfile && (
          <div className="px-3 pt-4 pb-2 relative" ref={bizMenuRef}>
            <button
              type="button"
              onClick={() => setBizMenuOpen((o) => !o)}
              aria-expanded={bizMenuOpen}
              aria-haspopup="listbox"
              title={activeProfile.businessName}
              className={`w-full rounded-[8px] border border-[#242A35] bg-[#18243A]/70 hover:bg-[#18243A] transition-colors flex items-center gap-2.5 cursor-pointer ${
                collapsed ? 'justify-center p-2' : 'px-3 py-2 text-left'
              }`}
            >
              <Building2 className="w-4 h-4 text-[#13B8A6] shrink-0" strokeWidth={1.75} aria-hidden="true" />
              {!collapsed && (
                <>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-[13.5px] font-semibold text-white truncate">
                      {activeProfile.businessName}
                    </div>
                    <div className="text-[11.5px] text-[#A8B0BE] truncate">
                      {activeProfile.isDemo ? 'Sample data' : activeProfile.location || 'Shop'}
                    </div>
                  </div>
                  <ChevronDown className="w-4 h-4 text-[#A8B0BE] shrink-0" strokeWidth={1.75} aria-hidden="true" />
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
                  className="absolute left-3 right-3 mt-1.5 min-w-[216px] rounded-[8px] bg-[#18243A] border border-[#2E3B52] ds-elevation-md py-1.5 z-40"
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
                        className="w-full px-3 py-2 text-left flex items-center justify-between gap-2 text-[13.5px] text-white hover:bg-[#10131B]/60 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium">{prof.businessName}</div>
                          <div className="text-[11.5px] text-[#A8B0BE] truncate">
                            {prof.isDemo ? 'Sample data' : prof.location || prof.category}
                          </div>
                        </div>
                        {selected && <Check className="w-4 h-4 text-[#13B8A6] shrink-0" strokeWidth={2} />}
                      </button>
                    );
                  })}
                  <div className="my-1 border-t border-[#2E3B52]" />
                  <button
                    type="button"
                    onClick={() => {
                      setBizMenuOpen(false);
                      onCreateNew();
                    }}
                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-[13.5px] text-[#5EEAD4] hover:bg-[#10131B]/60 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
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
            const isAi = id === 'assistant';
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigatePath(path)}
                aria-current={active ? 'page' : undefined}
                title={collapsed ? label : undefined}
                className={`relative w-full h-11 rounded-[8px] flex items-center gap-3 transition-colors duration-150 cursor-pointer ${
                  collapsed ? 'justify-center px-2' : 'px-3 text-left'
                } ${
                  active
                    ? 'bg-[#18243A] text-white font-semibold'
                    : 'text-[#A8B0BE] hover:text-white hover:bg-[#18243A]/60 font-medium'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-indicator"
                    transition={{ duration: 0.22, ease: MOTION_EASE }}
                    className={`absolute left-0 top-2 bottom-2 w-[3px] rounded-r-[4px] ${
                      isAi ? 'bg-[#B9A0F5]' : 'bg-[#13B8A6]'
                    }`}
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${
                    active ? (isAi ? 'text-[#B9A0F5]' : 'text-[#13B8A6]') : ''
                  }`}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                {!collapsed && <span className="type-nav truncate">{label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Expand toggle when collapsed */}
        {collapsed && (
          <div className="p-3 border-t border-[#242A35] flex justify-center">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              className="w-9 h-9 rounded-[8px] inline-flex items-center justify-center text-[#A8B0BE] hover:text-white hover:bg-[#18243A] cursor-pointer"
            >
              <PanelLeftOpen className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        )}
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Minimal sticky frosted top bar (non-WebGL) */}
        <header className="h-16 ds-glass-bar border-b border-[#E7E9EE] sticky top-0 z-30 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => onNavigatePath('/home')}
              className="lg:hidden cursor-pointer shrink-0"
              aria-label="Go to Home"
            >
              <BrandLogo variant="dark" mode="compact" size="sm" />
            </button>
            <span className="font-display text-[14.5px] font-semibold text-[#10131B] truncate">
              {ROUTE_TITLES[route.kind]}
            </span>
            {activeProfile?.isDemo && (
              <span className="hidden sm:inline text-[12px] font-medium text-[#8A4F0B] whitespace-nowrap">
                · {t.provenance.sample}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Global Search Trigger (⌘K) */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search workspace"
              className="h-9 px-2.5 sm:px-3 rounded-[8px] border border-[#E7E9EE] bg-white hover:bg-[#F0F2F5] text-[#575E6B] hover:text-[#171B24] inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="hidden md:inline text-[13px] text-[#575E6B] pr-3">Search…</span>
              <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded-[4px] border border-[#E7E9EE] bg-[#F5F6F8] text-[10.5px] font-medium text-[#575E6B]">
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
                className="relative w-9 h-9 rounded-[8px] border border-[#E7E9EE] bg-white hover:bg-[#F0F2F5] text-[#575E6B] hover:text-[#10131B] inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                {notifications.length > 0 && (
                  <span
                    className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-[5px] bg-[#10131B] text-white text-[10px] font-semibold ds-num inline-flex items-center justify-center"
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
                    className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-[12px] bg-white border border-[#E7E9EE] ds-elevation-md overflow-hidden z-50"
                  >
                    <div className="px-4 py-3 border-b border-[#E7E9EE] flex items-center justify-between gap-2">
                      <span className="font-display text-[13.5px] font-semibold text-[#10131B]">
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
                          className="text-[11.5px] font-medium text-[#0B7A6F] hover:underline cursor-pointer"
                        >
                          Clear all
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <div className="px-4 py-6 text-left flex items-start gap-3">
                        <CheckCircle2 className="w-4 h-4 text-[#0B7A6F] shrink-0 mt-0.5" strokeWidth={1.75} />
                        <div>
                          <div className="text-[13.5px] font-medium text-[#10131B]">All caught up</div>
                          <div className="text-[12px] text-[#575E6B] mt-0.5">
                            No open alerts or delayed tasks in this workspace.
                          </div>
                        </div>
                      </div>
                    ) : (
                      <ul className="divide-y divide-[#E7E9EE] max-h-80 overflow-y-auto">
                        {notifications.map((n) => (
                          <li key={n.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setNotifOpen(false);
                                onNavigatePath(n.path);
                              }}
                              className="w-full px-4 py-3 text-left hover:bg-[#F9FAFB] flex items-start gap-2.5 transition-colors cursor-pointer"
                            >
                              <AlertTriangle
                                className={`w-4 h-4 shrink-0 mt-0.5 ${
                                  n.tone === 'danger'
                                    ? 'text-[#B42318]'
                                    : n.tone === 'warning'
                                      ? 'text-[#8A4F0B]'
                                      : 'text-[#0B7A6F]'
                                }`}
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                              <div className="min-w-0">
                                <div className="text-[13px] font-semibold text-[#10131B] leading-[1.35]">
                                  {n.title}
                                </div>
                                <div className="text-[12px] text-[#575E6B] leading-[1.4] mt-0.5 line-clamp-2">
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
              className="h-9 px-2.5 rounded-[8px] border border-[#E7E9EE] bg-white text-[12px] font-semibold text-[#171B24] hover:bg-[#F0F2F5] cursor-pointer whitespace-nowrap shrink-0"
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
                className="h-9 pl-2 pr-2.5 rounded-[8px] border border-[#E7E9EE] bg-white hover:bg-[#F0F2F5] flex items-center gap-2 cursor-pointer"
              >
                <span className="w-6 h-6 rounded-[6px] bg-[#10131B] text-white text-[11.5px] font-semibold inline-flex items-center justify-center shrink-0">
                  {userInitial}
                </span>
                <span className="hidden sm:inline text-[13.5px] font-medium text-[#171B24] max-w-[130px] truncate">
                  {user?.displayName || activeProfile?.businessName || 'Menu'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#575E6B]" strokeWidth={1.75} aria-hidden="true" />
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
                    className="absolute right-0 mt-2 w-60 rounded-[12px] bg-white border border-[#E7E9EE] ds-elevation-md py-1.5 z-50"
                  >
                    <div className="px-3.5 py-2 border-b border-[#E7E9EE] text-left">
                      <div className="text-[13.5px] font-semibold text-[#10131B] truncate">
                        {user?.displayName || 'Guest workspace'}
                      </div>
                      <div className="text-[12px] text-[#575E6B] truncate">
                        {user?.email || 'Saved in this browser'}
                      </div>
                    </div>

                    {savedProfiles.length > 0 && (
                      <div className="lg:hidden py-1 border-b border-[#E7E9EE]">
                        <div className="px-3.5 py-1 ds-label text-[#575E6B]">Businesses</div>
                        {savedProfiles.map((prof) => (
                          <button
                            key={prof.id}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              onSelectProfile(prof.id);
                              setProfileMenuOpen(false);
                            }}
                            className="w-full px-3.5 py-1.5 text-left text-[13.5px] text-[#171B24] hover:bg-[#F5F6F8] flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <span className="truncate">{prof.businessName}</span>
                            {prof.id === activeProfile?.id && (
                              <Check className="w-4 h-4 text-[#0B7A6F] shrink-0" strokeWidth={2} />
                            )}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="py-1">
                      {[
                        { label: t.nav.profile, path: '/settings/profile', Icon: Building2 },
                        { label: t.nav.dataConnections, path: '/settings/connections', Icon: Plug },
                        { label: t.nav.notifications, path: '/settings/notifications', Icon: Bell },
                        { label: t.nav.security, path: '/settings/security', Icon: Shield },
                        { label: t.nav.account, path: '/settings/account', Icon: User },
                      ].map(({ label, path, Icon }) => (
                        <button
                          key={path}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            onNavigatePath(path);
                          }}
                          className="w-full px-3.5 py-2 text-left text-[13.5px] text-[#171B24] hover:bg-[#F5F6F8] flex items-center gap-2.5 cursor-pointer"
                        >
                          <Icon className="w-4 h-4 text-[#575E6B]" strokeWidth={1.75} aria-hidden="true" />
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
                          className="w-full px-3.5 py-2 text-left text-[13.5px] text-[#171B24] hover:bg-[#F5F6F8] flex items-center gap-2.5 cursor-pointer"
                        >
                          <Shield className="w-4 h-4 text-[#575E6B]" strokeWidth={1.75} aria-hidden="true" />
                          <span>Admin console</span>
                        </button>
                      )}
                    </div>

                    <div className="py-1 border-t border-[#E7E9EE]">
                      {user ? (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            void signOut().then(() => onNavigatePath('/'));
                          }}
                          className="w-full px-3.5 py-2 text-left text-[13.5px] text-[#B42318] hover:bg-[#FEF3F2] flex items-center gap-2.5 cursor-pointer"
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
                          className="w-full px-3.5 py-2 text-left text-[13.5px] text-[#0B7A6F] font-medium hover:bg-[#E6F8F5] flex items-center gap-2.5 cursor-pointer"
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
        <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation — 5 compact destinations */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#10131B] border-t border-[#242A35] grid grid-cols-5 h-16 no-print"
      >
        {navItems.map(({ id, mobileLabel, path, Icon }) => {
          const active = activeSection === id;
          const isAi = id === 'assistant';
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigatePath(path)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 cursor-pointer ${
                active ? (isAi ? 'text-[#B9A0F5]' : 'text-[#13B8A6]') : 'text-[#A8B0BE]'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
              <span className="text-[11px] font-medium leading-none truncate max-w-[68px]">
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
              className="w-4 h-4 text-[#575E6B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Jump to a page, competitor, task, recommendation, or remark…"
              className="w-full h-10 pl-9 pr-3 rounded-[8px] border border-[#CBD1DC] bg-white text-[14px] text-[#171B24] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#13B8A6]/40 focus:border-[#0B7A6F]"
            />
          </div>

          {searchResults.length === 0 ? (
            <p className="text-[13.5px] text-[#575E6B] py-4">
              No matches for “{searchQuery}”.
            </p>
          ) : (
            <ul className="divide-y divide-[#E7E9EE] max-h-72 overflow-y-auto border border-[#E7E9EE] rounded-[8px]">
              {searchResults.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      onNavigatePath(item.path);
                    }}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-[#F9FAFB] flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-medium text-[#10131B] truncate">
                        {item.title}
                      </div>
                      <div className="text-[11.5px] text-[#575E6B] truncate">
                        {item.group}
                        {item.subtitle ? ` · ${item.subtitle}` : ''}
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#575E6B] shrink-0" strokeWidth={1.75} aria-hidden="true" />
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
