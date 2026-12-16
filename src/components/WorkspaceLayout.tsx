import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  Award,
  BarChart3,
  CalendarCheck,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Clock,
  Command,
  Compass,
  CreditCard,
  Edit3,
  FileDown,
  Globe,
  Home,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  Loader2,
  Menu,
  MessageSquareQuote,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  Plug,
  Plus,
  RotateCcw,
  Scale,
  Search,
  Settings,
  Shield,
  Sliders,
  Star,
  Store,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AppPage, BusinessProfile } from '../types/business';
import { BrandLogo } from './BrandLogo';

interface WorkspaceLayoutProps {
  activePage: AppPage;
  activeProfile: BusinessProfile;
  savedProfiles: BusinessProfile[];
  isResearching?: boolean;
  toastMessage?: string | null;
  onNavigate: (page: AppPage) => void;
  onSelectProfile: (id: string) => void;
  onCreateNew: () => void;
  onEditCurrent: () => void;
  onDeleteProfile: (id: string) => void;
  onResetAll: () => void;
  children: React.ReactNode;
}

interface SubToolDef {
  page: AppPage;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface PrimarySectionDef {
  id: string;
  hubPage: AppPage;
  label: string;
  helper: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPages: AppPage[];
  subTools: SubToolDef[];
}

const SECTIONS: PrimarySectionDef[] = [
  {
    id: 'home',
    hubPage: 'dashboard',
    label: 'Home',
    helper: 'Health score, alerts & top action',
    icon: LayoutDashboard,
    matchPages: ['dashboard'],
    subTools: [],
  },
  {
    id: 'business',
    hubPage: 'section-business',
    label: 'My Business',
    helper: 'Finances, KPIs, SWOT & check-ins',
    icon: BarChart3,
    matchPages: ['section-business', 'financials', 'kpis', 'swot', 'reviews', 'form'],
    subTools: [
      {
        page: 'financials',
        label: 'Finances & Ledger',
        desc: 'Sales, expenses, break-even & CSV import',
        icon: BarChart3,
      },
      {
        page: 'kpis',
        label: 'Compare Monthly Revenue',
        desc: 'Monthly sales, costs & repeat buyer trends',
        icon: Activity,
      },
      {
        page: 'swot',
        label: 'SWOT Matrix',
        desc: 'Strengths, weaknesses & risk pairings',
        icon: LayoutGrid,
      },
      {
        page: 'reviews',
        label: 'Weekly & Monthly Reviews',
        desc: 'Structured progress check-ins',
        icon: CalendarCheck,
      },
      {
        page: 'form',
        label: 'Business Setup & Profile',
        desc: 'Edit revenue, overhead, location & budget',
        icon: Store,
      },
    ],
  },
  {
    id: 'market',
    hubPage: 'section-market',
    label: 'My Market',
    helper: 'Nearby peers, map & visibility',
    icon: Scale,
    matchPages: ['section-market', 'competitors', 'opportunities', 'presence'],
    subTools: [
      {
        page: 'competitors',
        label: 'Nearby Competitors',
        desc: 'Live directory lookup, map & density zones',
        icon: Scale,
      },
      {
        page: 'opportunities',
        label: 'Growth Opportunities',
        desc: 'Underserved neighborhood gaps',
        icon: Compass,
      },
      {
        page: 'presence',
        label: 'Online Listing Check',
        desc: 'Google listing audit & AI copy drafts',
        icon: Globe,
      },
    ],
  },
  {
    id: 'customers',
    hubPage: 'section-customers',
    label: 'My Customers',
    helper: 'Feedback, segments & channels',
    icon: MessageSquareQuote,
    matchPages: ['section-customers', 'voice', 'customers', 'marketing'],
    subTools: [
      {
        page: 'voice',
        label: 'Customer Feedback Lab',
        desc: '9-topic audit, worsening alerts & replies',
        icon: MessageSquareQuote,
      },
      {
        page: 'customers',
        label: 'Customer Segments',
        desc: 'Buyer groups, ticket size & repeat drivers',
        icon: Users,
      },
      {
        page: 'marketing',
        label: 'Marketing Channels',
        desc: 'Budget-fit acquisition & retention channels',
        icon: TrendingUp,
      },
    ],
  },
  {
    id: 'growth',
    hubPage: 'section-growth',
    label: 'Growth Centre',
    helper: 'Priorities, tasks & what-if model',
    icon: Award,
    matchPages: ['section-growth', 'recommendations', 'roadmap', 'simulator', 'comparison'],
    subTools: [
      {
        page: 'recommendations',
        label: 'Practical Recommendations',
        desc: 'Evidence-ranked actions & guardrails',
        icon: Award,
      },
      {
        page: 'roadmap',
        label: 'Action Plan & Tasks',
        desc: 'Weekly task checklist & completion status',
        icon: CheckSquare,
      },
      {
        page: 'simulator',
        label: 'What-If Simulator',
        desc: 'Model price, repeat & cost changes safely',
        icon: Sliders,
      },
      {
        page: 'comparison',
        label: 'Before vs. After',
        desc: 'Compare current baseline vs. target plan',
        icon: Layers,
      },
    ],
  },
  {
    id: 'reports',
    hubPage: 'section-reports',
    label: 'Reports',
    helper: 'Executive brief & PDF export',
    icon: FileDown,
    matchPages: ['section-reports', 'report'],
    subTools: [
      {
        page: 'report',
        label: 'Executive Consulting Report',
        desc: '17-section dossier, focused presets & PDF',
        icon: FileDown,
      },
    ],
  },
  {
    id: 'assistant',
    hubPage: 'ask',
    label: 'AI Business Assistant',
    helper: 'Ask Intelligence Engine 2.0',
    icon: MessageSquareText,
    matchPages: ['ask'],
    subTools: [],
  },
  {
    id: 'settings',
    hubPage: 'section-settings',
    label: 'Settings',
    helper: 'Account, plan & data connections',
    icon: Settings,
    matchPages: ['section-settings', 'connections', 'account', 'pricing', 'admin'],
    subTools: [
      {
        page: 'connections',
        label: 'Data Connections & Health',
        desc: 'Live API status, latency & recovery checks',
        icon: Plug,
      },
      {
        page: 'account',
        label: 'Account & JSON Export',
        desc: 'Workspace profile, billing & portability',
        icon: Settings,
      },
      {
        page: 'pricing',
        label: 'Plans & Billing',
        desc: 'Compare Starter, Growth & Pro tiers',
        icon: CreditCard,
      },
    ],
  },
];

const PAGE_META: Record<AppPage, { sectionLabel: string; sectionPage: AppPage; title: string; subtitle: string }> = {
  landing: { sectionLabel: 'Public', sectionPage: 'landing', title: 'Home', subtitle: 'Public overview' },
  product: { sectionLabel: 'Public', sectionPage: 'landing', title: 'What You Get', subtitle: 'Platform capabilities' },
  solutions: { sectionLabel: 'Public', sectionPage: 'landing', title: 'Industries', subtitle: 'How different shops use LocalBiz AI' },
  industries: { sectionLabel: 'Public', sectionPage: 'landing', title: 'Industries', subtitle: 'Examples by business type' },
  'how-it-works': { sectionLabel: 'Public', sectionPage: 'landing', title: 'How It Works', subtitle: '3-step walkthrough' },
  pricing: { sectionLabel: 'Settings', sectionPage: 'section-settings', title: 'Plans & Billing', subtitle: 'Plans and usage limits' },
  about: { sectionLabel: 'Public', sectionPage: 'landing', title: 'About', subtitle: 'About LocalBiz AI' },
  contact: { sectionLabel: 'Public', sectionPage: 'landing', title: 'Contact', subtitle: 'Questions and support' },
  signin: { sectionLabel: 'Public', sectionPage: 'landing', title: 'Sign In', subtitle: 'Open your saved workspace' },
  'get-started': { sectionLabel: 'Public', sectionPage: 'landing', title: 'Analyse My Business', subtitle: 'Create your workspace' },
  onboarding: { sectionLabel: 'Setup', sectionPage: 'dashboard', title: 'Quick Business Setup', subtitle: '30-second initial setup' },
  form: { sectionLabel: 'My Business', sectionPage: 'section-business', title: 'Business Profile', subtitle: 'Edit sales, costs, and shop details' },
  dashboard: { sectionLabel: 'Home', sectionPage: 'dashboard', title: 'Executive Overview', subtitle: 'Health score, cross-metric signals, and top action' },
  'section-business': { sectionLabel: 'My Business', sectionPage: 'section-business', title: 'My Business Hub', subtitle: 'Finances, ledger, KPIs, and diagnostics' },
  'section-market': { sectionLabel: 'My Market', sectionPage: 'section-market', title: 'My Market Hub', subtitle: 'Competitors, density map, and local gaps' },
  'section-customers': { sectionLabel: 'My Customers', sectionPage: 'section-customers', title: 'My Customers Hub', subtitle: 'Feedback intelligence, segments, and channels' },
  'section-growth': { sectionLabel: 'Growth Centre', sectionPage: 'section-growth', title: 'Growth Centre Hub', subtitle: 'Priorities, execution tasks, and simulations' },
  'section-reports': { sectionLabel: 'Reports', sectionPage: 'section-reports', title: 'Reports Hub', subtitle: 'Consolidated consulting briefs and verification' },
  'section-settings': { sectionLabel: 'Settings', sectionPage: 'section-settings', title: 'Settings Hub', subtitle: 'Account, data connections, and billing' },
  swot: { sectionLabel: 'My Business', sectionPage: 'section-business', title: 'SWOT Matrix', subtitle: 'Strengths, weaknesses, and operational pairings' },
  marketing: { sectionLabel: 'My Customers', sectionPage: 'section-customers', title: 'Marketing Channels', subtitle: 'Practical channels aligned to your monthly budget' },
  financials: { sectionLabel: 'My Business', sectionPage: 'section-business', title: 'Finances & Ledger', subtitle: 'Sales, expenses, break-even target, and CSV import' },
  simulator: { sectionLabel: 'Growth Centre', sectionPage: 'section-growth', title: 'What-If Simulator', subtitle: 'Test revenue, repeat, and cost levers safely' },
  comparison: { sectionLabel: 'Growth Centre', sectionPage: 'section-growth', title: 'Before vs. After', subtitle: 'Compare baseline performance with target plan' },
  customers: { sectionLabel: 'My Customers', sectionPage: 'section-customers', title: 'Customer Segments', subtitle: 'Buyer groups, bill value, and repeat-visit drivers' },
  opportunities: { sectionLabel: 'My Market', sectionPage: 'section-market', title: 'Local Opportunities', subtitle: 'Clear ways to stand out from nearby stores' },
  competitors: { sectionLabel: 'My Market', sectionPage: 'section-market', title: 'Nearby Competitors', subtitle: 'Live directory lookup, map, and commercial density' },
  presence: { sectionLabel: 'My Market', sectionPage: 'section-market', title: 'Online Listing Check', subtitle: 'Audit public visibility and draft local copy' },
  voice: { sectionLabel: 'My Customers', sectionPage: 'section-customers', title: 'Customer Feedback Lab', subtitle: '9-topic clustering, worsening trends, and reply drafts' },
  reviews: { sectionLabel: 'My Business', sectionPage: 'section-business', title: 'Weekly & Monthly Reviews', subtitle: 'Structured check-ins to track steady progress' },
  recommendations: { sectionLabel: 'Growth Centre', sectionPage: 'section-growth', title: 'Practical Recommendations', subtitle: 'Evidence-ranked actions, feedback adaptation, and guardrails' },
  roadmap: { sectionLabel: 'Growth Centre', sectionPage: 'section-growth', title: 'Action Plan & Tasks', subtitle: 'Turn recommendations into tracked weekly execution' },
  kpis: { sectionLabel: 'My Business', sectionPage: 'section-business', title: 'Compare Monthly Revenue', subtitle: 'Log monthly sales, costs, and repeat buyers over time' },
  ask: { sectionLabel: 'AI Business Assistant', sectionPage: 'ask', title: 'AI Business Assistant', subtitle: 'Ask Intelligence Engine 2.0 grounded in your dossier' },
  report: { sectionLabel: 'Reports', sectionPage: 'section-reports', title: 'Executive Consulting Report', subtitle: 'View, print, or download your verified business report' },
  account: { sectionLabel: 'Settings', sectionPage: 'section-settings', title: 'Account & JSON Export', subtitle: 'Account details, current tier, and data portability' },
  connections: { sectionLabel: 'Settings', sectionPage: 'section-settings', title: 'Data Connections & Freshness', subtitle: 'Live telemetry across Maps, OSM, Gemini, and Firebase' },
  admin: { sectionLabel: 'Settings', sectionPage: 'section-settings', title: 'Admin Console', subtitle: 'Lead queue, plans, and activity logs' },
};

const RECENT_TOOLS_KEY = 'localbiz_recent_pages_v1';
const FAV_TOOLS_KEY = 'localbiz_fav_pages_v1';

export const WorkspaceLayout: React.FC<WorkspaceLayoutProps> = ({
  activePage,
  activeProfile,
  savedProfiles,
  isResearching = false,
  toastMessage,
  onNavigate,
  onSelectProfile,
  onCreateNew,
  onEditCurrent,
  onDeleteProfile,
  onResetAll,
  children,
}) => {
  const { user, plan, isAdmin } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const [activeCommandIdx, setActiveCommandIdx] = useState(0);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [recentPages, setRecentPages] = useState<AppPage[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_TOOLS_KEY);
      return raw ? (JSON.parse(raw) as AppPage[]) : [];
    } catch {
      return [];
    }
  });
  const [favPages, setFavPages] = useState<AppPage[]>(() => {
    try {
      const raw = localStorage.getItem(FAV_TOOLS_KEY);
      return raw ? (JSON.parse(raw) as AppPage[]) : ['financials', 'competitors', 'recommendations'];
    } catch {
      return ['financials', 'competitors', 'recommendations'];
    }
  });
  const commandInputRef = useRef<HTMLInputElement | null>(null);

  const meta = PAGE_META[activePage] || {
    sectionLabel: 'Workspace',
    sectionPage: 'dashboard' as AppPage,
    title: 'Workspace',
    subtitle: '',
  };

  // Auto-expand active section & record recent tool visits
  useEffect(() => {
    const activeSec = SECTIONS.find((s) => s.matchPages.includes(activePage));
    if (activeSec && activeSec.subTools.length > 0) {
      setExpandedSections((prev) => ({ ...prev, [activeSec.id]: true }));
    }

    const isSubTool = SECTIONS.some((s) => s.subTools.some((t) => t.page === activePage));
    if (isSubTool) {
      setRecentPages((prev) => {
        const next = [activePage, ...prev.filter((p) => p !== activePage)].slice(0, 4);
        try {
          localStorage.setItem(RECENT_TOOLS_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        return next;
      });
    }
  }, [activePage]);

  const toggleFavourite = (page: AppPage, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavPages((prev) => {
      const next = prev.includes(page)
        ? prev.filter((p) => p !== page)
        : [page, ...prev].slice(0, 5);
      try {
        localStorage.setItem(FAV_TOOLS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const toggleSectionExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const allSubToolsMap = useMemo(() => {
    const map = new Map<AppPage, SubToolDef & { sectionLabel: string }>();
    for (const s of SECTIONS) {
      for (const t of s.subTools) {
        map.set(t.page, { ...t, sectionLabel: s.label });
      }
    }
    return map;
  }, []);

  const commandItems = useMemo(() => {
    const hubs = SECTIONS.map((s) => ({
      id: `hub-${s.id}`,
      group: 'Sections',
      label: s.label,
      desc: s.helper,
      icon: s.icon,
      run: () => onNavigate(s.hubPage),
    }));
    const tools = SECTIONS.flatMap((s) =>
      s.subTools.map((tool) => ({
        id: `tool-${tool.page}`,
        group: s.label,
        label: tool.label,
        desc: tool.desc,
        icon: tool.icon,
        run: () => onNavigate(tool.page),
      }))
    );
    const actions = [
      {
        id: 'act-edit',
        group: 'Quick Actions',
        label: 'Update Business Info',
        desc: 'Edit monthly sales, rent, payroll, or shop details',
        icon: Edit3,
        run: () => onEditCurrent(),
      },
      {
        id: 'act-new',
        group: 'Quick Actions',
        label: 'Add Another Business',
        desc: 'Create a separate saved workspace for another shop',
        icon: Plus,
        run: () => onCreateNew(),
      },
    ];
    return [...hubs, ...tools, ...actions];
  }, [onNavigate, onEditCurrent, onCreateNew]);

  const filteredCommands = useMemo(() => {
    const q = commandQuery.trim().toLowerCase();
    if (!q) return commandItems;
    return commandItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [commandItems, commandQuery]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((open) => !open);
        setCommandQuery('');
        setActiveCommandIdx(0);
        return;
      }
      if (!commandOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        setCommandOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveCommandIdx((idx) =>
          filteredCommands.length === 0 ? 0 : (idx + 1) % filteredCommands.length
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveCommandIdx((idx) =>
          filteredCommands.length === 0
            ? 0
            : (idx - 1 + filteredCommands.length) % filteredCommands.length
        );
      } else if (e.key === 'Enter' && filteredCommands[activeCommandIdx]) {
        e.preventDefault();
        filteredCommands[activeCommandIdx].run();
        setCommandOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [commandOpen, filteredCommands, activeCommandIdx]);

  useEffect(() => {
    if (commandOpen) {
      window.setTimeout(() => commandInputRef.current?.focus(), 30);
    }
  }, [commandOpen]);

  const renderSidebar = (isCompact: boolean) => (
    <div className="flex flex-col h-full bg-[#10131B] text-white border-r border-white/[0.08] select-none">
      {/* Brand + Desktop Collapse Control */}
      <div
        className={`h-16 flex items-center border-b border-white/[0.08] shrink-0 ${
          isCompact ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#13B8A6] rounded-[8px]"
          title="LocalBiz AI Home"
        >
          <BrandLogo variant="light" mode={isCompact ? 'compact' : 'full'} size="sm" />
        </button>

        {!isCompact && (
          <button
            type="button"
            onClick={() => setDesktopCollapsed(true)}
            className="hidden lg:inline-flex p-1.5 rounded-[8px] text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-[8px] text-slate-300 hover:bg-white/10"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {isCompact && (
        <div className="hidden lg:flex justify-center py-2.5 border-b border-white/[0.08]">
          <button
            type="button"
            onClick={() => setDesktopCollapsed(false)}
            className="p-2 rounded-[8px] text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
            title="Expand sidebar"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Active Business Switcher */}
      {!isCompact ? (
        <div className="px-4 py-3 border-b border-white/[0.08] space-y-2">
          <label
            htmlFor="profile-select"
            className="block text-[11px] font-medium text-[#727987]"
          >
            Active Business
          </label>
          <select
            id="profile-select"
            value={activeProfile.id}
            onChange={(e) => onSelectProfile(e.target.value)}
            className="w-full rounded-[8px] bg-[#18243A] border border-white/10 px-2.5 py-1.5 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-[#13B8A6]"
          >
            {savedProfiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.businessName || 'Untitled Business'}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSidebarOpen(false);
                onCreateNew();
              }}
              className="flex-1 inline-flex items-center justify-center gap-1 h-7 px-2 rounded-[8px] bg-[#13B8A6] text-[#10131B] text-[11px] font-bold hover:bg-[#22d3be] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Add Shop</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSidebarOpen(false);
                onEditCurrent();
              }}
              className="inline-flex items-center justify-center gap-1 h-7 px-2.5 rounded-[8px] bg-white/[0.08] text-white text-[11px] font-medium hover:bg-white/[0.14] transition-colors whitespace-nowrap cursor-pointer"
              title="Update your business details"
            >
              <Edit3 className="w-3 h-3" />
              <span>Edit</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="py-3 px-2 border-b border-white/[0.08] flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={onCreateNew}
            title="Add Business"
            className="w-9 h-9 rounded-[8px] bg-[#13B8A6] text-[#10131B] flex items-center justify-center hover:bg-[#22d3be] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 8-Section Organized Navigation Tree (Zero Duplicates) */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
        {SECTIONS.map((sec) => {
          const Icon = sec.icon;
          const active = sec.matchPages.includes(activePage);
          const hasChildren = sec.subTools.length > 0;
          const isExpanded = Boolean(expandedSections[sec.id]);

          return (
            <div key={sec.id} className="space-y-0.5">
              <div
                className={`w-full flex items-center ${
                  isCompact ? 'justify-center px-2 py-2.5' : 'justify-between gap-2 px-2.5 py-2'
                } rounded-[10px] transition-colors ${
                  active
                    ? 'bg-[#18243A] text-white border border-white/12'
                    : 'text-slate-300 hover:bg-white/[0.05] hover:text-white border border-transparent'
                }`}
              >
                <button
                  type="button"
                  title={isCompact ? `${sec.label} — ${sec.helper}` : undefined}
                  onClick={() => {
                    setSidebarOpen(false);
                    if (hasChildren && !isCompact) {
                      setExpandedSections((prev) => ({ ...prev, [sec.id]: true }));
                    }
                    onNavigate(sec.hubPage);
                  }}
                  className="flex-1 flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[#13B8A6]' : 'text-slate-400'
                    }`}
                  />
                  {!isCompact && (
                    <div className="min-w-0">
                      <div className={`text-[13px] truncate ${active ? 'font-semibold' : 'font-medium'}`}>
                        {sec.label}
                      </div>
                    </div>
                  )}
                </button>

                {!isCompact && hasChildren && (
                  <button
                    type="button"
                    onClick={(e) => toggleSectionExpand(sec.id, e)}
                    className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                    aria-label={`Toggle ${sec.label} tools`}
                    aria-expanded={isExpanded}
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>

              {/* Nested Section Tools (only shown when section expanded & sidebar expanded) */}
              {!isCompact && hasChildren && isExpanded && (
                <div className="pl-5 pr-1 py-1 space-y-0.5 border-l border-white/10 ml-4">
                  {sec.subTools.map((tool) => {
                    const isToolActive = activePage === tool.page;
                    const isFav = favPages.includes(tool.page);
                    return (
                      <div
                        key={tool.page}
                        className={`flex items-center justify-between gap-1 rounded-[8px] px-2.5 py-1.5 text-xs transition-colors ${
                          isToolActive
                            ? 'bg-white/10 text-[#5EEAD4] font-semibold'
                            : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSidebarOpen(false);
                            onNavigate(tool.page);
                          }}
                          className="flex-1 text-left truncate cursor-pointer"
                        >
                          {tool.label}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => toggleFavourite(tool.page, e)}
                          className={`p-0.5 rounded cursor-pointer transition-opacity ${
                            isFav
                              ? 'text-[#E7A85C] opacity-100'
                              : 'text-slate-500 opacity-40 hover:opacity-100'
                          }`}
                          title={isFav ? 'Remove from favourites' : 'Pin to favourites'}
                          aria-label={isFav ? `Unpin ${tool.label}` : `Pin ${tool.label}`}
                        >
                          <Star className={`w-3 h-3 ${isFav ? 'fill-[#E7A85C]' : ''}`} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {/* Compact Pinned Favourites & Recent Quick Access (only when expanded) */}
        {!isCompact && (favPages.length > 0 || recentPages.length > 0) && (
          <div className="pt-3 mt-3 border-t border-white/[0.08] space-y-3 px-1">
            {favPages.length > 0 && (
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 px-1.5">
                  <Star className="w-3 h-3 text-[#E7A85C]" />
                  <span>Pinned Tools</span>
                </div>
                {favPages.slice(0, 3).map((pageId) => {
                  const def = allSubToolsMap.get(pageId);
                  if (!def) return null;
                  return (
                    <button
                      key={`fav-${pageId}`}
                      type="button"
                      onClick={() => {
                        setSidebarOpen(false);
                        onNavigate(pageId);
                      }}
                      className={`w-full text-left px-2.5 py-1 rounded-[7px] text-[11px] truncate transition-colors cursor-pointer ${
                        activePage === pageId
                          ? 'text-[#5EEAD4] bg-white/10 font-semibold'
                          : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                      }`}
                    >
                      {def.label}
                    </button>
                  );
                })}
              </div>
            )}

            {recentPages.length > 0 && (
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 px-1.5">
                  <Clock className="w-3 h-3 text-[#13B8A6]" />
                  <span>Recently Used</span>
                </div>
                {recentPages.slice(0, 3).map((pageId) => {
                  const def = allSubToolsMap.get(pageId);
                  if (!def) return null;
                  return (
                    <button
                      key={`rec-${pageId}`}
                      type="button"
                      onClick={() => {
                        setSidebarOpen(false);
                        onNavigate(pageId);
                      }}
                      className={`w-full text-left px-2.5 py-1 rounded-[7px] text-[11px] truncate transition-colors cursor-pointer ${
                        activePage === pageId
                          ? 'text-[#5EEAD4] bg-white/10 font-semibold'
                          : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                      }`}
                    >
                      {def.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </nav>

      {/* Bottom Workspace Footer Controls */}
      <div className="px-2.5 py-3 border-t border-white/[0.08] space-y-1 text-xs">
        {!isCompact && (
          <div className="px-2.5 py-1.5 flex items-center justify-between text-[11px] text-slate-400">
            <span>Workspace Plan</span>
            <span className="font-mono-num text-[#13B8A6] font-semibold">
              {user ? plan.name : 'Demo'}
            </span>
          </div>
        )}

        {isAdmin && (
          <button
            type="button"
            title={isCompact ? 'Admin Console' : undefined}
            onClick={() => {
              setSidebarOpen(false);
              onNavigate('admin');
            }}
            className={`w-full flex items-center ${
              isCompact ? 'justify-center px-2' : 'gap-2 px-2.5'
            } py-2 rounded-[8px] transition-colors cursor-pointer ${
              activePage === 'admin'
                ? 'bg-[#18243A] text-white font-semibold border border-white/10'
                : 'text-slate-300 hover:bg-white/[0.06] hover:text-white border border-transparent'
            }`}
          >
            <Shield className="w-4 h-4 text-[#13B8A6]" />
            {!isCompact && <span>Admin</span>}
          </button>
        )}

        <button
          type="button"
          title={isCompact ? 'Back to Website' : undefined}
          onClick={() => {
            setSidebarOpen(false);
            onNavigate('landing');
          }}
          className={`w-full flex items-center ${
            isCompact ? 'justify-center px-2' : 'gap-2 px-2.5'
          } py-2 rounded-[8px] text-slate-400 hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer`}
        >
          <Home className="w-4 h-4" />
          {!isCompact && <span>Public Website</span>}
        </button>

        {!isCompact && (
          <div className="pt-1.5 border-t border-white/[0.08] flex items-center gap-2">
            {savedProfiles.length > 0 && (
              <button
                type="button"
                onClick={() => onDeleteProfile(activeProfile.id)}
                className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-[6px] text-slate-400 hover:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setConfirmReset((v) => !v)}
              className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-[6px] text-slate-400 hover:text-amber-300 hover:bg-amber-500/10 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        )}

        {!isCompact && confirmReset && (
          <div className="mt-2 p-2.5 rounded-[8px] bg-[#18243A] border border-amber-400/30 space-y-2">
            <p className="text-[11px] text-slate-200">Clear all saved businesses and logs?</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onResetAll();
                }}
                className="flex-1 py-1 rounded-[6px] bg-red-600 text-white font-semibold hover:bg-red-700 cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 py-1 rounded-[6px] bg-white/10 text-slate-200 hover:bg-white/20 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#171B24] flex">
      {/* Persistent Collapsible Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-200 ${
          desktopCollapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderSidebar(desktopCollapsed)}
      </aside>

      {/* Mobile Drawer Navigation */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#10131B]/60 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">{renderSidebar(false)}</div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col pb-16 lg:pb-0">
        {/* Clean 3-Zone Workspace Top Bar with Breadcrumbs */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-[#E7E9EE] h-[68px] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-[8px] text-[#171B24] hover:bg-[#F5F6F8]"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              {/* Crisp Breadcrumb Trail */}
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px] font-medium text-[#727987] truncate">
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="hover:text-[#10131B] transition-colors cursor-pointer truncate"
                >
                  {activeProfile.businessName || 'Business'}
                </button>
                <span aria-hidden="true">›</span>
                {meta.sectionPage !== activePage ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onNavigate(meta.sectionPage)}
                      className="hover:text-[#0F766E] transition-colors cursor-pointer"
                    >
                      {meta.sectionLabel}
                    </button>
                    <span aria-hidden="true">›</span>
                    <span className="text-[#10131B] font-semibold truncate">{meta.title}</span>
                  </>
                ) : (
                  <span className="text-[#0F766E] font-semibold truncate">{meta.sectionLabel}</span>
                )}
              </nav>
              <h1 className="font-display font-bold text-base sm:text-lg text-[#171B24] truncate">
                {meta.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isResearching && (
              <div className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F766E] bg-[#13B8A6]/10 border border-[#13B8A6]/30 rounded-[8px]">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Finding Competitors...</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setCommandOpen(true);
                setCommandQuery('');
                setActiveCommandIdx(0);
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-[#727987] hover:text-[#10131B] bg-[#F5F6F8] hover:bg-white border border-[#E7E9EE] rounded-[8px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Search any section or tool (⌘K / Ctrl+K)"
            >
              <Search className="w-3.5 h-3.5 text-[#0F766E]" />
              <span className="hidden sm:inline">Search Tools</span>
              <span className="hidden md:inline-flex items-center gap-0.5 text-[10px] font-mono-num text-[#727987] border border-[#E7E9EE] bg-white rounded px-1 py-0.5">
                <Command className="w-2.5 h-2.5" />K
              </span>
            </button>

            <button
              type="button"
              onClick={onEditCurrent}
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#171B24] bg-white border border-[#E7E9EE] hover:bg-[#F5F6F8] rounded-[8px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Update Info</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('report')}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#10131B] hover:bg-[#18243A] rounded-[8px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5 text-[#13B8A6]" />
              <span className="hidden sm:inline">Report</span>
            </button>
          </div>
        </header>

        {/* Main Analytical Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeProfile.id}-${activePage}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Compact Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white/95 backdrop-blur-md border-t border-[#E7E9EE] grid grid-cols-5 px-1"
      >
        {[
          { label: 'Home', page: 'dashboard' as AppPage, icon: LayoutDashboard, match: ['dashboard'] },
          {
            label: 'Business',
            page: 'section-business' as AppPage,
            icon: BarChart3,
            match: ['section-business', 'financials', 'kpis', 'swot', 'reviews', 'form'],
          },
          {
            label: 'Market',
            page: 'section-market' as AppPage,
            icon: Scale,
            match: ['section-market', 'competitors', 'opportunities', 'presence'],
          },
          {
            label: 'Growth',
            page: 'section-growth' as AppPage,
            icon: Award,
            match: ['section-growth', 'recommendations', 'roadmap', 'simulator', 'comparison'],
          },
        ].map((item) => {
          const Icon = item.icon;
          const isCurrent = item.match.includes(activePage);
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate(item.page)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer ${
                isCurrent ? 'text-[#0F766E] font-semibold' : 'text-[#727987]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-[#727987] cursor-pointer"
        >
          <Menu className="w-4 h-4" />
          <span>More</span>
        </button>
      </nav>

      {/* Quick Jump Command Palette (Cmd+K / Ctrl+K) */}
      <AnimatePresence>
        {commandOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="fixed inset-0 z-50 bg-[#10131B]/60 backdrop-blur-xs flex items-start justify-center pt-16 px-4"
            onClick={() => setCommandOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-[16px] bg-white border border-[#E7E9EE] elevation-3 overflow-hidden"
              role="dialog"
              aria-label="Quick navigation command palette"
            >
              <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#E7E9EE]">
                <Search className="w-4 h-4 text-[#0F766E] shrink-0" />
                <input
                  ref={commandInputRef}
                  type="text"
                  value={commandQuery}
                  onChange={(e) => {
                    setCommandQuery(e.target.value);
                    setActiveCommandIdx(0);
                  }}
                  placeholder="Jump to My Business, Data Connections, Feedback Lab, Report..."
                  className="w-full text-sm text-[#10131B] placeholder:text-[#727987] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setCommandOpen(false)}
                  className="text-[11px] font-mono-num text-[#727987] hover:text-[#10131B] px-1.5 py-0.5 border border-[#E7E9EE] rounded cursor-pointer"
                >
                  ESC
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto p-2 space-y-1">
                {filteredCommands.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[#727987]">
                    No workspace view matches &ldquo;{commandQuery}&rdquo;.
                  </div>
                ) : (
                  filteredCommands.map((item, idx) => {
                    const Icon = item.icon;
                    const active = idx === activeCommandIdx;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setActiveCommandIdx(idx)}
                        onClick={() => {
                          item.run();
                          setCommandOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-[10px] text-left transition-colors cursor-pointer ${
                          active ? 'bg-[#10131B] text-white' : 'text-[#171B24] hover:bg-[#F5F6F8]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              active ? 'text-[#13B8A6]' : 'text-[#0F766E]'
                            }`}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">{item.label}</div>
                            <div
                              className={`text-[11px] truncate ${
                                active ? 'text-slate-300' : 'text-[#727987]'
                              }`}
                            >
                              {item.desc}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-medium shrink-0 ${
                            active ? 'text-[#5EEAD4]' : 'text-[#727987]'
                          }`}
                        >
                          {item.group}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-16 lg:bottom-5 right-5 z-50 bg-[#10131B] text-white px-4 py-3 rounded-[12px] elevation-2 border border-white/10 flex items-center gap-2.5 text-xs font-medium"
          >
            <CheckCircle2 className="w-4 h-4 text-[#13B8A6] shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
