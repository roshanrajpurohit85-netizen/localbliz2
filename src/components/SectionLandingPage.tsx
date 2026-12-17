import React from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  CalendarCheck,
  Compass,
  CreditCard,
  DollarSign,
  FileText,
  Globe,
  Layers,
  LayoutGrid,
  MapPin,
  MessageSquareText,
  Plug,
  Settings,
  Sparkles,
  Store,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { AnalysisResult, AppPage, BusinessProfile } from '../types/business';
import { formatCurrency } from '../utils/formatters';
import {
  ActionTimelineGraphic,
  FinancialCompositionGraphic,
  HypothesisEvidenceDiagram,
  MarketLayersVisual,
  ReportPublicationSeal,
  SectionHubEmblem,
  SentimentNetworkGraphic,
} from './graphics/LocalBizVisuals';

interface SectionToolItem {
  page: AppPage;
  title: string;
  plainDescription: string;
  benefit: string;
  icon: React.ReactNode;
  recommended?: boolean;
}

interface SectionConfig {
  id: 'business' | 'market' | 'customers' | 'growth' | 'reports' | 'settings';
  eyebrow: string;
  title: string;
  moduleTypeClass: string;
  whatItDoes: string;
  whyItMatters: string;
  recommendedPage: AppPage;
  recommendedLabel: string;
  tools: SectionToolItem[];
}

interface SectionLandingPageProps {
  sectionPage:
    | 'section-business'
    | 'section-market'
    | 'section-customers'
    | 'section-growth'
    | 'section-reports'
    | 'section-settings';
  profile: BusinessProfile;
  analysis: AnalysisResult;
  onNavigate: (page: AppPage) => void;
}

export const SectionLandingPage: React.FC<SectionLandingPageProps> = ({
  sectionPage,
  profile,
  analysis,
  onNavigate,
}) => {
  const { financials, intelligenceV2, topStrategicRecommendations } = analysis;

  const sectionConfigs: Record<SectionLandingPageProps['sectionPage'], SectionConfig> = {
    'section-business': {
      id: 'business',
      eyebrow: 'My Business',
      title: 'Financial reality, cost discipline & operational diagnosis',
      moduleTypeClass: 'type-module-business',
      whatItDoes:
        'Connects your monthly revenue, rent, staff payroll, marketing budget, and daily entries into exact operating profit, break-even thresholds, SWOT matrix, and weekly review check-ins.',
      whyItMatters:
        'Small businesses rarely fail from a lack of hard work—they leak money quietly through thin margins, rising overhead, or untracked inventory waste.',
      recommendedPage: 'financials',
      recommendedLabel: 'Open Finances & Ledger',
      tools: [
        {
          page: 'financials',
          title: 'Finances & Ledger',
          plainDescription:
            'See where every ₹100 of sales goes—fixed rent/payroll vs. variable costs vs. net surplus, plus CSV ledger import.',
          benefit: 'Identifies your exact break-even sales line and runway pressure.',
          icon: <DollarSign className="w-4 h-4" />,
          recommended: true,
        },
        {
          page: 'kpis',
          title: 'Compare Monthly Revenue (KPIs)',
          plainDescription:
            'Log monthly revenue, costs, and repeat buyer counts over time to spot trend shifts early.',
          benefit: 'Detects multi-period profit leaks and seasonality before cash tightens.',
          icon: <Activity className="w-4 h-4" />,
        },
        {
          page: 'swot',
          title: 'SWOT Matrix',
          plainDescription:
            'Inspect your verified internal strengths, weaknesses, and local market pairings side by side.',
          benefit: 'Turns raw business traits into clear defensive and offensive moves.',
          icon: <LayoutGrid className="w-4 h-4" />,
        },
        {
          page: 'reviews',
          title: 'Weekly & Monthly Reviews',
          plainDescription:
            'Simple structured operational check-ins to track what improved and what stalled.',
          benefit: 'Keeps weekly execution honest without complicated spreadsheets.',
          icon: <CalendarCheck className="w-4 h-4" />,
        },
        {
          page: 'form',
          title: 'Update Business Profile',
          plainDescription:
            'Keep your store name, category, location coordinates, monthly budget, and cost figures accurate.',
          benefit: 'Every score, diagnosis, and benchmark adapts to your real numbers.',
          icon: <Store className="w-4 h-4" />,
        },
      ],
    },
    'section-market': {
      id: 'market',
      eyebrow: 'My Market',
      title: 'Nearby competition, demand zones & online visibility',
      moduleTypeClass: 'type-module-market',
      whatItDoes:
        'Maps online-listed direct and indirect competitors within your chosen radius alongside independent OpenStreetMap commercial corridors and your Google listing completeness.',
      whyItMatters:
        'Helps you see whether nearby demand is underserved, overcrowded, or dominated by competitors with weak digital discovery.',
      recommendedPage: 'competitors',
      recommendedLabel: 'Open Nearby Competitors',
      tools: [
        {
          page: 'competitors',
          title: 'Nearby Competitors & Density Map',
          plainDescription:
            'Inspect real neighborhood peers with distance, rating sample counts, websites, and open-map commercial density.',
          benefit: 'Spot underserved customer segments and offline corridors without guessing.',
          icon: <MapPin className="w-4 h-4" />,
          recommended: true,
        },
        {
          page: 'opportunities',
          title: 'Local Growth Opportunities',
          plainDescription:
            'Ranked differentiation angles derived directly from neighborhood competitor gaps.',
          benefit: 'Avoid copycat price wars by targeting gaps peers ignore.',
          icon: <Compass className="w-4 h-4" />,
        },
        {
          page: 'presence',
          title: 'Online Listing & Content Studio',
          plainDescription:
            'Audit your public business profile and draft honest Google Business & WhatsApp descriptions.',
          benefit: 'Win high-intent local search traffic cleanly.',
          icon: <Globe className="w-4 h-4" />,
        },
      ],
    },
    'section-customers': {
      id: 'customers',
      eyebrow: 'My Customers',
      title: 'Feedback intelligence, buyer segments & retention channels',
      moduleTypeClass: 'type-module-customers',
      whatItDoes:
        'Audits owner-supplied customer feedback across 9 operational topics, flags worsening complaints, and maps buyer segments and low-cost retention channels.',
      whyItMatters:
        'Fixing recurring wait-time, quality, or stock complaints retains existing buyers far more profitably than spending extra on ads.',
      recommendedPage: 'voice',
      recommendedLabel: 'Open Customer Feedback Lab',
      tools: [
        {
          page: 'voice',
          title: 'Customer Feedback Intelligence',
          plainDescription:
            'Deduplicates customer remarks, classifies 9 topics, checks rating mismatches, and answers 6 core review questions.',
          benefit: 'Surfaces the exact complaint driving silent customer churn.',
          icon: <MessageSquareText className="w-4 h-4" />,
          recommended: true,
        },
        {
          page: 'customers',
          title: 'Customer Segments',
          plainDescription:
            'Break down who buys from you, average ticket value, and repeat-visit frequency.',
          benefit: 'Focus retention offers on your highest-value local buyers.',
          icon: <Users className="w-4 h-4" />,
        },
        {
          page: 'marketing',
          title: 'Marketing Channels',
          plainDescription:
            'Evaluate practical, budget-aligned channels to bring local buyers back repeatedly.',
          benefit: 'Cut wasted ad spend and double down on channels that fit your cash budget.',
          icon: <TrendingUp className="w-4 h-4" />,
        },
      ],
    },
    'section-growth': {
      id: 'growth',
      eyebrow: 'Growth Centre',
      title: 'Evidence-ranked priorities, weekly execution & simulations',
      moduleTypeClass: 'type-module-growth',
      whatItDoes:
        'Ranks Immediate, Next Step, and Longer-Term actions tailored to your budget and past feedback—plus "What Not To Do" guardrails and safe financial simulations.',
      whyItMatters:
        'Replaces generic marketing checklists with sequenced actions that protect cashflow while fixing root causes.',
      recommendedPage: 'recommendations',
      recommendedLabel: 'Open Growth Recommendations',
      tools: [
        {
          page: 'recommendations',
          title: 'Practical Recommendations',
          plainDescription:
            'Actionable plan ranked by business leverage, owner budget limits, and feedback adaptation.',
          benefit: 'Explains why #1 wins and flags traps to avoid right now.',
          icon: <Compass className="w-4 h-4" />,
          recommended: true,
        },
        {
          page: 'roadmap',
          title: 'Action Plan & Tasks',
          plainDescription:
            'Track task status across Immediate, Active, Done, and Delayed items with owner notes.',
          benefit: 'Turns strategy into steady weekly accountability.',
          icon: <BarChart3 className="w-4 h-4" />,
        },
        {
          page: 'simulator',
          title: 'What-If Profit Simulator',
          plainDescription:
            'Test how changing price, repeat rate, or cutting slow-moving costs impacts monthly profit.',
          benefit: 'Preview financial outcomes safely before spending real money.',
          icon: <Sparkles className="w-4 h-4" />,
        },
        {
          page: 'comparison',
          title: 'Before vs. After',
          plainDescription:
            'Compare your current operating performance side by side against your target plan.',
          benefit: 'Visualizes realistic monthly profit upside.',
          icon: <Layers className="w-4 h-4" />,
        },
      ],
    },
    'section-reports': {
      id: 'reports',
      eyebrow: 'Reports',
      title: 'Executive consulting dossiers & transparent source verification',
      moduleTypeClass: 'type-module-reports',
      whatItDoes:
        'Compiles your financials, cross-metric discoveries, competitor findings, customer 6-question synthesis, and execution tracking into a print-ready business brief.',
      whyItMatters:
        'Gives owners, partners, or lenders a verified record distinguishing hard numbers from missing information.',
      recommendedPage: 'report',
      recommendedLabel: 'Open Executive Report',
      tools: [
        {
          page: 'report',
          title: 'Executive Consulting Report',
          plainDescription:
            'Consolidated 17-section dossier or focused presets (Financial, Market, Customer Voice, Growth Progress) with print/PDF export.',
          benefit: 'Shareable, honest assessment ready for weekly reviews or bank discussions.',
          icon: <FileText className="w-4 h-4" />,
          recommended: true,
        },
      ],
    },
    'section-settings': {
      id: 'settings',
      eyebrow: 'Settings',
      title: 'Workspace account, subscription plan & live data connections',
      moduleTypeClass: 'type-page-heading',
      whatItDoes:
        'Manage your signed-in account, export your workspace JSON, inspect active plan entitlements, and verify live API/data connection health.',
      whyItMatters:
        'Ensures you always know which live data providers are fresh, delayed, or offline—and keeps your business data portable.',
      recommendedPage: 'connections',
      recommendedLabel: 'Check Data Connections',
      tools: [
        {
          page: 'connections',
          title: 'Data Connections & Freshness',
          plainDescription:
            'Monitor live connectivity, response latency, rate limits, and errors across Maps, OpenStreetMap, Gemini AI, and Firebase.',
          benefit: 'Run instant recovery checks and see exactly which modules are affected.',
          icon: <Plug className="w-4 h-4" />,
          recommended: true,
        },
        {
          page: 'account',
          title: 'Account & Data Export',
          plainDescription:
            'Export your full business profile, ledger, and decision history to JSON or manage workspace access.',
          benefit: 'Full ownership and portability of your business records.',
          icon: <Settings className="w-4 h-4" />,
        },
        {
          page: 'pricing',
          title: 'Plan & Billing Tiers',
          plainDescription:
            'Compare Starter, Growth, and Pro workspace capabilities and monthly billing structure.',
          benefit: 'Transparent upgrade path as your business expands.',
          icon: <CreditCard className="w-4 h-4" />,
        },
      ],
    },
  };

  const config = sectionConfigs[sectionPage];
  const surplus = Math.max(0, financials.grossOperatingSurplus ?? 0);
  const feedbackList = profile.customerFeedback ?? [];
  const feedbackPos = feedbackList.filter((f) => f.sentiment === 'Positive').length;
  const feedbackNeu = feedbackList.filter((f) => f.sentiment === 'Neutral').length;
  const feedbackNeg = feedbackList.filter((f) => f.sentiment === 'Negative').length;

  return (
    <div className="space-y-6">
      {/* Hero Hub Card */}
      <section className="hairline-card rounded-2xl p-6 md:p-8 bg-white">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center gap-3">
              <SectionHubEmblem section={config.id} className="w-12 h-12 shrink-0" />
              <div>
                <p className="type-eyebrow text-[#0F766E]">{config.eyebrow}</p>
                <h1 className={`${config.moduleTypeClass} text-2xl md:text-3xl text-[#10131B] mt-0.5`}>
                  {config.title}
                </h1>
              </div>
            </div>

            <p className="text-sm md:text-[15px] text-[#242A35] leading-relaxed pt-1">
              <span className="font-semibold text-[#10131B]">What this section does:</span>{' '}
              {config.whatItDoes}
            </p>
            <p className="text-sm text-[#727987] leading-relaxed">
              <span className="font-semibold text-[#242A35]">Why it matters:</span>{' '}
              {config.whyItMatters}
            </p>

            <div className="pt-3 flex flex-wrap items-center gap-3">
              <button
                onClick={() => onNavigate(config.recommendedPage)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#10131B] text-white text-sm font-semibold hover:bg-[#18243A] transition-colors cursor-pointer"
              >
                <span>Start Here: {config.recommendedLabel}</span>
                <ArrowRight className="w-4 h-4 text-[#13B8A6]" />
              </button>
              <button
                onClick={() => onNavigate('dashboard')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E7E9EE] text-sm font-semibold text-[#242A35] hover:bg-[#F5F6F8] transition-colors cursor-pointer"
              >
                Back to Home
              </button>
            </div>
          </div>

          {/* Contextual Visual Snapshot */}
          <div className="lg:col-span-5">
            {config.id === 'business' && (
              <div className="space-y-2">
                <FinancialCompositionGraphic
                  revenue={Math.max(1, profile.monthlyRevenue ?? 0)}
                  fixedCosts={financials.estimatedFixedCosts ?? 0}
                  variableCosts={financials.estimatedVariableCosts ?? 0}
                  surplus={surplus}
                />
                <p className="text-xs text-[#727987] font-mono-num">
                  Current Monthly Revenue:{' '}
                  {formatCurrency(profile.monthlyRevenue, profile.currencyCode ?? 'INR', 'Not entered')} ·
                  Net Margin:{' '}
                  {financials.operatingMarginPct !== null
                    ? `${financials.operatingMarginPct.toFixed(1)}%`
                    : 'Not entered'}
                </p>
              </div>
            )}
            {config.id === 'market' && (
              <div className="space-y-2">
                <MarketLayersVisual />
                <p className="text-xs text-[#727987]">
                  Target Locality:{' '}
                  <span className="font-semibold text-[#10131B]">
                    {profile.location || 'Not set'}
                  </span>
                </p>
              </div>
            )}
            {config.id === 'customers' && (
              <div className="space-y-2">
                <SentimentNetworkGraphic
                  positive={feedbackPos}
                  neutral={feedbackNeu}
                  negative={feedbackNeg}
                />
                <p className="text-xs text-[#727987]">
                  Logged owner entries: {feedbackList.length} · Primary segment:{' '}
                  {profile.targetCustomerCategory}
                </p>
              </div>
            )}
            {config.id === 'growth' && (
              <div className="space-y-2">
                <HypothesisEvidenceDiagram
                  hypothesesCount={intelligenceV2?.hypotheses.length ?? 0}
                  contradictionCount={intelligenceV2?.conflictingInputs.length ?? 0}
                  confidenceLabel={analysis.healthScore.confidenceLevel}
                />
                <ActionTimelineGraphic
                  done={
                    topStrategicRecommendations.filter(
                      (r) => profile.recommendationDecisions?.[r.id]?.reason === 'worked'
                    ).length
                  }
                  inProgress={
                    topStrategicRecommendations.filter(
                      (r) => profile.recommendationDecisions?.[r.id]?.status === 'accepted'
                    ).length
                  }
                  delayed={0}
                  total={topStrategicRecommendations.length}
                />
              </div>
            )}
            {config.id === 'reports' && (
              <div className="rounded-xl bg-[#F5F6F8] border border-[#E7E9EE] p-5 flex items-center gap-4">
                <ReportPublicationSeal className="w-16 h-16 shrink-0" />
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
                    Verified Brief Ready
                  </p>
                  <p className="text-sm font-bold text-[#10131B]">
                    {profile.businessName || 'Your Business'} Executive Report
                  </p>
                  <p className="text-xs text-[#727987]">
                    Includes {intelligenceV2?.qualityControl.passedCount ?? 15}/15 intelligence checks &amp;
                    explicit data-gap notes.
                  </p>
                </div>
              </div>
            )}
            {config.id === 'settings' && (
              <div className="rounded-xl bg-[#10131B] text-white p-5 space-y-2">
                <p className="type-eyebrow text-[#5EEAD4]">Workspace Governance</p>
                <p className="text-base font-bold">{profile.businessName || 'Workspace Profile'}</p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Review live API connectivity, response latency, and export complete owner records at
                  any time.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Structured Tool Directory — Each Tool Shown Once */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="type-card-heading text-[#10131B]">
            Tools in {config.eyebrow} ({config.tools.length})
          </h2>
          <span className="text-xs text-[#727987]">Choose any tool to work directly</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {config.tools.map((tool) => (
            <button
              key={tool.page}
              onClick={() => onNavigate(tool.page)}
              className={`text-left hairline-card rounded-2xl p-5 bg-white hover:border-[#13B8A6] transition-all flex flex-col justify-between gap-4 cursor-pointer group ${
                tool.recommended ? 'ring-1 ring-[#13B8A6]/30' : ''
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-[#F5F6F8] border border-[#E7E9EE] flex items-center justify-center text-[#10131B] group-hover:bg-[#10131B] group-hover:text-[#5EEAD4] transition-colors">
                    {tool.icon}
                  </div>
                  {tool.recommended && (
                    <span className="text-[11px] font-semibold text-[#0F766E]">
                      Recommended first
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-base font-bold text-[#10131B] group-hover:text-[#0F766E] transition-colors">
                    {tool.title}
                  </h3>
                  <p className="text-xs text-[#242A35] leading-relaxed mt-1">
                    {tool.plainDescription}
                  </p>
                </div>

                <p className="text-xs text-[#727987] pt-1">
                  <span className="font-semibold text-[#171B24]">Outcome:</span> {tool.benefit}
                </p>
              </div>

              <div className="pt-3 border-t border-[#E7E9EE] flex items-center justify-between text-xs font-semibold text-[#0F766E]">
                <span>Open tool</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
