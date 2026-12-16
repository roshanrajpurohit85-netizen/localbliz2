import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  CheckSquare,
  Compass,
  FileDown,
  Lock,
  MapPin,
  MessageSquareText,
  Scale,
  ShieldCheck,
  Sliders,
  Sparkles,
  Store,
  TrendingUp,
} from 'lucide-react';
import { SAAS_PLAN_LIST, SaaSPlanDefinition } from '../../config/plans';
import { submitCommercialLead, trackProductEvent } from '../../services/firestoreSaasService';
import { AppPage } from '../../types/business';
import { PublicFooter } from './PublicFooter';
import { PublicHeader } from './PublicHeader';

interface CommercialPagesProps {
  page:
    | 'product'
    | 'solutions'
    | 'industries'
    | 'how-it-works'
    | 'pricing'
    | 'about'
    | 'contact'
    | 'signin'
    | 'get-started';
  onNavigate: (page: AppPage) => void;
  isAuthenticated: boolean;
  hasSavedProfile: boolean;
  currentPlanId: string;
  userEmail?: string | null;
  authError?: string | null;
  onGoogleSignIn: () => Promise<void>;
  onOpenWorkspace: () => void;
  onStartQuickSetup: () => void;
  onLoadSampleDemo: () => void;
}

const INDUSTRY_SOLUTIONS = [
  {
    industry: 'Clothing & Fashion Stores',
    typicalChallenges:
      'Seasonal dead stock, online price comparisons, low repeat visits after first purchase.',
    whatLocalBizDelivers:
      'Identifies high-street vs. mall competitors within 2–5 km, models bundle basket uplifts, and builds opt-in WhatsApp new-arrival alerts.',
    keyMetrics: 'Average Bill Size · Rent-to-Revenue % · Repeat Customer Rate',
  },
  {
    industry: 'Restaurants & Cafés',
    typicalChallenges:
      'Aggregator commissions squeezing margins, slow weekday afternoons, unmonitored ingredient costs.',
    whatLocalBizDelivers:
      'Maps dining competitors by radius, evaluates break-even covers, and recommends direct takeaway/combo bundles instead of broad discounting.',
    keyMetrics: 'Operating Margin % · Break-Even Sales · Table / Order Frequency',
  },
  {
    industry: 'Grocery & Convenience Stores',
    typicalChallenges:
      'Quick-commerce pressure, thin item margins, reliance on unmeasured neighborhood walk-ins.',
    whatLocalBizDelivers:
      'Surfaces hyperlocal household demand gaps, weekly essentials subscription packs, and recurring WhatsApp reorder workflows.',
    keyMetrics: 'Monthly Active Households · Gross Operating Surplus · Order Frequency',
  },
  {
    industry: 'Salons & Beauty Businesses',
    typicalChallenges:
      'Empty mid-week slots, low package retention, heavy reliance on one-off discount apps.',
    whatLocalBizDelivers:
      'Finds nearby competing studios, structures 2nd-visit membership perks, and tracks staff utilization against payroll costs.',
    keyMetrics: 'Revenue Per Staff · Rebooking Rate · Service Mix Margin',
  },
  {
    industry: 'Local Service Providers & Clinics',
    typicalChallenges:
      'Inconsistent lead pipelines, weak Google Maps reviews, unclear service pricing online.',
    whatLocalBizDelivers:
      'Audits local Maps positioning, prioritizes review-capture QR workflows, and tracks referral conversion monthly.',
    keyMetrics: 'Google Maps Calls & Directions · Lead Conversion · Client Retention',
  },
];

export const CommercialPages: React.FC<CommercialPagesProps> = ({
  page,
  onNavigate,
  isAuthenticated,
  hasSavedProfile,
  currentPlanId,
  userEmail,
  authError,
  onGoogleSignIn,
  onOpenWorkspace,
  onStartQuickSetup,
  onLoadSampleDemo,
}) => {
  const [annualBilling, setAnnualBilling] = useState(false);
  const [selectedPlanForEnquiry, setSelectedPlanForEnquiry] =
    useState<SaaSPlanDefinition | null>(null);

  const [leadType, setLeadType] = useState<'contact' | 'demo' | 'waitlist' | 'plan_upgrade'>(
    page === 'pricing' ? 'plan_upgrade' : 'contact'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState(userEmail || '');
  const [businessName, setBusinessName] = useState('');
  const [city, setCity] = useState('');
  const [category] = useState('Clothing and fashion');
  const [message, setMessage] = useState('');
  const [submittingLead, setSubmittingLead] = useState(false);
  const [leadSubmittedId, setLeadSubmittedId] = useState<string | null>(null);
  const [leadError, setLeadError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const handleLeadSubmit = async (
    e: React.FormEvent,
    overrideType?: 'contact' | 'demo' | 'waitlist' | 'plan_upgrade',
    requestedPlan?: string
  ) => {
    e.preventDefault();
    setLeadError(null);
    if (!name.trim() || !email.trim() || !email.includes('@')) {
      setLeadError('Please enter your name and a valid business email address.');
      return;
    }
    setSubmittingLead(true);
    try {
      const typeToSave = overrideType || leadType;
      const id = await submitCommercialLead({
        type: typeToSave,
        name,
        email,
        businessName,
        city,
        category,
        requestedPlan,
        message,
      });
      await trackProductEvent('lead_submitted', page, { planId: requestedPlan || typeToSave });
      setLeadSubmittedId(id);
      setMessage('');
    } catch {
      setLeadError('Could not save your enquiry right now. Please try again in a moment.');
    } finally {
      setSubmittingLead(false);
    }
  };

  const handleSignInClick = async () => {
    setSigningIn(true);
    await trackProductEvent('google_signin_initiated', page);
    await onGoogleSignIn();
    setSigningIn(false);
  };

  const inputClass =
    'w-full rounded-[10px] border border-[#E7E9EE] bg-white px-3.5 py-2.5 text-sm text-[#171B24] placeholder:text-[#727987] focus:outline-none focus:ring-2 focus:ring-[#13B8A6]/30 focus:border-[#13B8A6]';

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#171B24] flex flex-col">
      <PublicHeader
        activePage={page}
        surface="dark"
        onNavigate={onNavigate}
        isAuthenticated={isAuthenticated}
        hasSavedProfile={hasSavedProfile}
        onOpenWorkspace={onOpenWorkspace}
      />

      <main className="flex-1">
        {/* ==================== PRODUCT PAGE ==================== */}
        {page === 'product' && (
          <div>
            <section className="bg-[#10131B] text-white py-16 border-b border-white/10">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="max-w-3xl">
                  <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#13B8A6]">
                    Platform Overview
                  </div>
                  <h1 className="mt-3 font-editorial text-4xl sm:text-5xl text-white leading-[1.08]">
                    One commercial workspace connecting financials, local competition, and weekly execution.
                  </h1>
                  <p className="mt-5 text-base text-[#8E96A4] leading-relaxed">
                    Most small business software gives you disconnected spreadsheets or generic
                    chatbot answers. LocalBiz AI pairs deterministic financial math with live Google
                    Maps area intelligence and converts every diagnosis into trackable execution tasks.
                  </p>
                </div>
              </div>
            </section>

            <div className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                  {
                    icon: BarChart3,
                    title: 'Unit-Economics & Health Score',
                    desc: 'Measures operating surplus, expense ratio, rent burden, payroll ratio, and estimated break-even across a transparent 100-point rubric—marking missing inputs honestly.',
                  },
                  {
                    icon: MapPin,
                    title: 'Local Market Intelligence (Google Maps)',
                    desc: 'Select any locality, street address, or map pin with an adjustable 500m–10km radius. Automatically classifies direct, indirect, and related nearby peers.',
                  },
                  {
                    icon: Compass,
                    title: '14-Point Strategic Recommendations',
                    desc: 'Ranks concrete priorities with supporting evidence, assumptions, required resources, confidence level, potential risks, and one-click Convert to Task.',
                  },
                  {
                    icon: CheckSquare,
                    title: 'Growth Execution Centre',
                    desc: 'Turn strategy into action with custom tasks, deadlines, 5 execution statuses (Not Started to Needs Review), KPI links, and completion notes.',
                  },
                  {
                    icon: Sliders,
                    title: '6-Lever Growth Simulator',
                    desc: 'Model Conservative, Moderate, Ambitious, or custom changes across ticket size, volume, retention, and cost discipline before spending money.',
                  },
                  {
                    icon: MessageSquareText,
                    title: 'Context-Grounded AI Consultant',
                    desc: 'Ask follow-up questions backed by your profile, KPI history, active tasks, and nearby competitors—with one-click Convert Advice to Task.',
                  },
                  {
                    icon: Activity,
                    title: 'Monthly KPI History Tracker',
                    desc: 'Log actual monthly revenue, operating costs, customer counts, and retention so you verify whether operational changes lift surplus.',
                  },
                  {
                    icon: FileDown,
                    title: '17-Section Consulting PDF Reports',
                    desc: 'Generate clean executive consulting deliverables covering diagnosis, financial math, market findings, 30/60/90 plans, and data provenance.',
                  },
                  {
                    icon: ShieldCheck,
                    title: 'Multi-Tenant Security & Data Control',
                    desc: 'Private per-owner workspaces in Firebase Firestore with role isolation, JSON data export, and full workspace deletion controls.',
                  },
                ].map((mod) => {
                  const Icon = mod.icon;
                  return (
                    <div
                      key={mod.title}
                      className="bg-white border border-[#E7E9EE] rounded-[16px] p-6 space-y-3 elevation-1"
                    >
                      <div className="w-9 h-9 rounded-[10px] bg-[#F5F6F8] border border-[#E7E9EE] flex items-center justify-center">
                        <Icon className="w-4 h-4 text-[#0F766E]" />
                      </div>
                      <h2 className="font-display font-bold text-lg text-[#10131B]">{mod.title}</h2>
                      <p className="text-sm text-[#727987] leading-relaxed">{mod.desc}</p>
                    </div>
                  );
                })}
              </div>

              <div className="bg-[#10131B] text-white rounded-[20px] p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-[#18243A] elevation-2">
                <div>
                  <h2 className="font-editorial text-3xl text-white">
                    Ready to inspect your own store or café?
                  </h2>
                  <p className="mt-2 text-sm text-[#8E96A4]">
                    Start on the free Explore tier in under 30 seconds and enrich details progressively.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigate(isAuthenticated ? 'onboarding' : 'get-started')}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#10131B] bg-[#13B8A6] hover:bg-[#22d3be] rounded-full cursor-pointer transition-colors"
                  >
                    <span>Start Free Workspace</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('pricing')}
                    className="px-5 py-3 text-sm font-semibold text-white border border-white/20 hover:bg-white/10 rounded-full cursor-pointer transition-colors"
                  >
                    Compare Plans
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== SOLUTIONS PAGE ==================== */}
        {page === 'solutions' && (
          <div>
            <section className="bg-[#10131B] text-white py-16 border-b border-white/10">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="max-w-3xl">
                  <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#13B8A6]">
                    Industry Solutions
                  </div>
                  <h1 className="mt-3 font-editorial text-4xl sm:text-5xl text-white leading-[1.08]">
                    Built around the real unit economics of local businesses.
                  </h1>
                  <p className="mt-5 text-base text-[#8E96A4] leading-relaxed">
                    A neighbourhood clothing boutique, a quick-service café, and a unisex salon face
                    very different margin structures and local competition. LocalBiz AI adapts its
                    category benchmarks, competitor discovery queries, and recommendations automatically.
                  </p>
                </div>
              </div>
            </section>

            <div className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
              <div className="space-y-5">
                {INDUSTRY_SOLUTIONS.map((sol) => (
                  <div
                    key={sol.industry}
                    className="bg-white border border-[#E7E9EE] rounded-[16px] p-6 grid md:grid-cols-12 gap-6 items-start elevation-1"
                  >
                    <div className="md:col-span-4 space-y-2">
                      <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F766E]">
                        <Store className="w-4 h-4" />
                        <span>Sector Playbook</span>
                      </div>
                      <h2 className="font-display font-bold text-xl text-[#10131B]">
                        {sol.industry}
                      </h2>
                      <div className="text-xs font-mono-num text-[#727987] pt-1">
                        {sol.keyMetrics}
                      </div>
                    </div>
                    <div className="md:col-span-4">
                      <div className="text-xs font-semibold text-[#727987]">Common Bottlenecks</div>
                      <p className="mt-1.5 text-sm text-[#171B24] leading-relaxed">
                        {sol.typicalChallenges}
                      </p>
                    </div>
                    <div className="md:col-span-4">
                      <div className="text-xs font-semibold text-[#0F766E]">
                        How LocalBiz AI Helps
                      </div>
                      <p className="mt-1.5 text-sm text-[#171B24] leading-relaxed">
                        {sol.whatLocalBizDelivers}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-[#E7E9EE] rounded-[20px] p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 elevation-1">
                <div>
                  <h2 className="font-editorial text-2xl text-[#10131B]">
                    Want a tailored walkthrough for your category?
                  </h2>
                  <p className="mt-1 text-sm text-[#727987]">
                    Create a free workspace or request a guided consultation with our team.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('contact')}
                    className="px-4 py-2.5 text-sm font-semibold text-[#10131B] border border-[#E7E9EE] hover:bg-[#F5F6F8] rounded-[10px] cursor-pointer"
                  >
                    Request Industry Demo
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(isAuthenticated ? 'onboarding' : 'get-started')}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#10131B] hover:bg-[#18243A] rounded-[10px] cursor-pointer"
                  >
                    Get Started Free
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== HOW IT WORKS PAGE ==================== */}
        {page === 'how-it-works' && (
          <div>
            <section className="bg-[#10131B] text-white py-16 border-b border-white/10">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="max-w-3xl">
                  <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#13B8A6]">
                    Workflow &amp; Methodology
                  </div>
                  <h1 className="mt-3 font-editorial text-4xl sm:text-5xl text-white leading-[1.08]">
                    Start small. Discover more. Turn insight into weekly execution.
                  </h1>
                  <p className="mt-5 text-base text-[#8E96A4] leading-relaxed">
                    You never have to complete a 40-field tax form just to see value. LocalBiz AI
                    starts with essentials in 30 seconds and sharpens every diagnosis as you layer
                    in real expenses, area competitors, and monthly KPIs.
                  </p>
                </div>
              </div>
            </section>

            <div className="py-16 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[
                  {
                    step: '01',
                    title: '30-Second Quick Setup',
                    detail:
                      'Enter business name, category, locality, and main offerings. Immediately receive a Preliminary Diagnostic Report separating known facts from missing data.',
                  },
                  {
                    step: '02',
                    title: 'Area-Wise Local Competitor Scan',
                    detail:
                      'Drop a pin or search your street/locality with a 500m–10km radius. LocalBiz AI fetches real nearby Google Maps businesses and scores relevance without fabricating private revenues.',
                  },
                  {
                    step: '03',
                    title: 'Progressive Financial & Strategy Enrichment',
                    detail:
                      'Add revenue, rent, payroll, and marketing spend at your pace to unlock break-even analysis, 5-pillar Health Score, SWOT/TOWS, and 14-point strategic recommendations.',
                  },
                  {
                    step: '04',
                    title: 'Execution Centre & Monthly KPI Verification',
                    detail:
                      'Convert any recommendation or AI Consultant insight directly into an execution task with deadlines, then log monthly actuals to verify real business impact.',
                  },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="bg-white border border-[#E7E9EE] rounded-[16px] p-6 space-y-2.5 elevation-1"
                  >
                    <div className="font-mono-num text-xs font-bold tracking-wider uppercase text-[#0F766E]">
                      Step {item.step}
                    </div>
                    <h2 className="font-display font-bold text-xl text-[#10131B]">{item.title}</h2>
                    <p className="text-sm text-[#727987] leading-relaxed">{item.detail}</p>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-[#E7E9EE] rounded-[20px] p-8 space-y-5 elevation-1">
                <h2 className="font-editorial text-2xl sm:text-3xl text-[#10131B]">
                  5-Pillar 100-Point Business Health Rubric
                </h2>
                <p className="text-sm text-[#727987] max-w-3xl">
                  Every score discloses exact calculation weights and completeness. Missing data is
                  excluded from the available denominator rather than silently treated as zero.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-2">
                  {[
                    { label: 'Financial Health', pts: '30 pts' },
                    { label: 'Marketing Strength', pts: '20 pts' },
                    { label: 'Customer Retention', pts: '20 pts' },
                    { label: 'Digital Visibility', pts: '15 pts' },
                    { label: 'Strategic Readiness', pts: '15 pts' },
                  ].map((p) => (
                    <div
                      key={p.label}
                      className="p-4 rounded-[12px] bg-[#F5F6F8] border border-[#E7E9EE]"
                    >
                      <div className="font-mono-num font-bold text-lg text-[#0F766E]">{p.pts}</div>
                      <div className="mt-1 text-xs font-semibold text-[#10131B]">{p.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== PRICING PAGE ==================== */}
        {page === 'pricing' && (
          <div>
            <section className="bg-[#10131B] text-white py-16 border-b border-white/10">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="max-w-2xl">
                  <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#13B8A6]">
                    Transparent SaaS Pricing
                  </div>
                  <h1 className="mt-3 font-editorial text-4xl sm:text-5xl text-white leading-[1.08]">
                    Start free. Upgrade only when your team needs more scans and locations.
                  </h1>
                  <p className="mt-4 text-base text-[#8E96A4]">
                    Every plan includes encrypted cloud workspaces, honest financial modeling, and
                    full data export. Paid tiers are currently activated via verified upgrade request
                    while automated INR billing rolls out.
                  </p>
                </div>

                <div className="inline-flex items-center gap-1 p-1 bg-[#18243A] border border-white/10 rounded-[12px] shrink-0">
                  <button
                    type="button"
                    onClick={() => setAnnualBilling(false)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-[8px] cursor-pointer transition-colors ${
                      !annualBilling
                        ? 'bg-[#13B8A6] text-[#10131B]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnnualBilling(true)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-[8px] cursor-pointer transition-colors ${
                      annualBilling
                        ? 'bg-[#13B8A6] text-[#10131B]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Annual (Save ~20%)
                  </button>
                </div>
              </div>
            </section>

            <div className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
                {SAAS_PLAN_LIST.map((plan) => {
                  const displayPrice = annualBilling
                    ? plan.annualMonthlyPriceInr
                    : plan.monthlyPriceInr;
                  const isCurrent = isAuthenticated && currentPlanId === plan.id;

                  return (
                    <div
                      key={plan.id}
                      className={`rounded-[20px] p-7 flex flex-col justify-between border elevation-1 ${
                        plan.isPopular
                          ? 'bg-[#10131B] text-white border-[#18243A] elevation-2'
                          : 'bg-white text-[#10131B] border-[#E7E9EE]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-semibold ${
                              plan.isPopular ? 'text-[#13B8A6]' : 'text-[#0F766E]'
                            }`}
                          >
                            {plan.badge}
                          </span>
                          {isCurrent && (
                            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-[6px] bg-[#13B8A6]/20 text-[#5EEAD4]">
                              Active Plan
                            </span>
                          )}
                        </div>

                        <h2 className="mt-2 font-display font-bold text-2xl">{plan.name}</h2>
                        <p
                          className={`mt-1.5 text-sm leading-relaxed ${
                            plan.isPopular ? 'text-[#8E96A4]' : 'text-[#727987]'
                          }`}
                        >
                          {plan.tagline}
                        </p>

                        <div className="mt-6 flex items-baseline gap-1.5">
                          <span className="font-mono-num font-bold text-3xl">
                            ₹{displayPrice.toLocaleString('en-IN')}
                          </span>
                          <span
                            className={`text-xs ${
                              plan.isPopular ? 'text-[#8E96A4]' : 'text-[#727987]'
                            }`}
                          >
                            / month
                          </span>
                        </div>
                        <div
                          className={`mt-1 text-[11px] ${
                            plan.isPopular ? 'text-[#8E96A4]' : 'text-[#727987]'
                          }`}
                        >
                          {plan.pricingNote}
                        </div>

                        <ul className="mt-6 space-y-3 text-sm">
                          {plan.highlights.map((h) => (
                            <li key={h} className="flex items-start gap-2.5">
                              <Check
                                className={`w-4 h-4 mt-0.5 shrink-0 ${
                                  plan.isPopular ? 'text-[#13B8A6]' : 'text-[#0F766E]'
                                }`}
                              />
                              <span
                                className={plan.isPopular ? 'text-slate-200' : 'text-[#171B24]'}
                              >
                                {h}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div
                        className={`mt-8 pt-5 border-t ${
                          plan.isPopular ? 'border-white/10' : 'border-[#E7E9EE]'
                        }`}
                      >
                        {plan.id === 'free' ? (
                          <button
                            type="button"
                            onClick={() =>
                              onNavigate(isAuthenticated ? 'dashboard' : 'get-started')
                            }
                            className="w-full py-3 px-4 rounded-[10px] text-sm font-semibold text-white bg-[#10131B] hover:bg-[#18243A] cursor-pointer transition-colors"
                          >
                            {isAuthenticated ? 'Open Explore Workspace' : 'Start Free on Explore'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPlanForEnquiry(plan);
                              setLeadSubmittedId(null);
                            }}
                            className={`w-full py-3 px-4 rounded-[10px] text-sm font-semibold cursor-pointer transition-colors ${
                              plan.isPopular
                                ? 'bg-[#13B8A6] text-[#10131B] hover:bg-[#22d3be]'
                                : 'bg-[#10131B] text-white hover:bg-[#18243A]'
                            }`}
                          >
                            Request {plan.name} Plan Activation
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {selectedPlanForEnquiry && (
                <div className="bg-white border border-[#13B8A6] rounded-[20px] p-6 sm:p-8 max-w-2xl mx-auto space-y-5 elevation-2">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold text-[#0F766E]">
                        Plan Activation Request
                      </div>
                      <h3 className="mt-1 font-display font-bold text-xl text-[#10131B]">
                        Request {selectedPlanForEnquiry.name} Plan (₹
                        {(annualBilling
                          ? selectedPlanForEnquiry.annualMonthlyPriceInr
                          : selectedPlanForEnquiry.monthlyPriceInr
                        ).toLocaleString('en-IN')}
                        /mo)
                      </h3>
                      <p className="mt-1 text-xs text-[#727987]">
                        No fake card checkout—submit your details and our team activates your
                        upgraded limits and sends an official GST-ready invoice.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedPlanForEnquiry(null)}
                      className="text-xs font-semibold text-[#727987] hover:text-[#10131B] cursor-pointer"
                    >
                      Close
                    </button>
                  </div>

                  {leadSubmittedId ? (
                    <div className="p-4 rounded-[12px] bg-[#13B8A6]/10 border border-[#13B8A6]/35 text-sm text-[#10131B] flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
                      <div>
                        <div className="font-semibold">Upgrade enquiry recorded</div>
                        <p className="mt-1 text-xs text-[#727987]">
                          Reference ID{' '}
                          <span className="font-mono-num text-[#10131B]">{leadSubmittedId}</span>.
                          We will follow up at {email} shortly.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) =>
                        void handleLeadSubmit(e, 'plan_upgrade', selectedPlanForEnquiry.id)
                      }
                      className="space-y-4"
                    >
                      <div className="grid sm:grid-cols-2 gap-4">
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Your full name *"
                          className={inputClass}
                        />
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="Work email *"
                          className={inputClass}
                        />
                      </div>
                      <div className="grid sm:grid-cols-2 gap-4">
                        <input
                          type="text"
                          value={businessName}
                          onChange={(e) => setBusinessName(e.target.value)}
                          placeholder="Business / Store name"
                          className={inputClass}
                        />
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="City & locality"
                          className={inputClass}
                        />
                      </div>
                      <textarea
                        rows={3}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Number of store locations or questions about onboarding..."
                        className={inputClass}
                      />
                      {leadError && <div className="text-xs text-red-700 font-medium">{leadError}</div>}
                      <button
                        type="submit"
                        disabled={submittingLead}
                        className="px-5 py-2.5 text-sm font-semibold text-white bg-[#10131B] hover:bg-[#18243A] rounded-[10px] cursor-pointer disabled:opacity-60"
                      >
                        {submittingLead
                          ? 'Submitting...'
                          : `Submit ${selectedPlanForEnquiry.name} Enquiry`}
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== ABOUT PAGE ==================== */}
        {page === 'about' && (
          <div>
            <section className="bg-[#10131B] text-white py-16 border-b border-white/10">
              <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
                <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#13B8A6]">
                  About LocalBiz AI
                </div>
                <h1 className="font-editorial text-4xl sm:text-5xl text-white leading-[1.08]">
                  Practical business intelligence designed for independent store owners—not enterprise finance teams.
                </h1>
                <p className="text-base text-[#8E96A4] leading-relaxed max-w-3xl">
                  LocalBiz AI was built around a straightforward observation: neighborhood clothing
                  stores, cafés, salons, groceries, and local service firms rarely fail from lack
                  of effort. They struggle because margin pressure, rent commitments, and nearby
                  competitor shifts are hard to see clearly until cash gets tight.
                </p>
              </div>
            </section>

            <div className="py-16 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="bg-white border border-[#E7E9EE] rounded-[20px] p-6 sm:p-8 grid md:grid-cols-12 gap-8 items-center elevation-1">
                <div className="md:col-span-5 rounded-[14px] overflow-hidden border border-[#E7E9EE]">
                  <img
                    src="/src/assets/images/about_retail_craft_1797270357029.jpg"
                    alt="Independent retail owner desk and inventory planning workspace"
                    referrerPolicy="no-referrer"
                    className="w-full h-64 object-cover"
                  />
                </div>
                <div className="md:col-span-7 space-y-4">
                  <h2 className="font-editorial text-2xl sm:text-3xl text-[#10131B]">
                    Our Engineering &amp; Consulting Principles
                  </h2>
                  <ul className="space-y-3.5 text-sm text-[#727987]">
                    <li className="flex items-start gap-2.5">
                      <ShieldCheck className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-[#10131B]">Zero Fabricated Numbers:</strong> Every
                        metric distinguishes User-Provided inputs, Verified Google Maps records,
                        Deterministic Formulas, and Unavailable fields.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <TrendingUp className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-[#10131B]">Profit Before Ad Spend:</strong> Our
                        logic explicitly warns against paid advertising when operating margins are
                        thin or customer retention is leaking.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Lock className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-[#10131B]">Private Customer Ownership:</strong>{' '}
                        Your business data stays isolated to your verified account with JSON export
                        and instant deletion anytime.
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== CONTACT PAGE ==================== */}
        {page === 'contact' && (
          <div>
            <section className="bg-[#10131B] text-white py-14 border-b border-white/10">
              <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#13B8A6]">
                  Contact &amp; Walkthroughs
                </div>
                <h1 className="mt-2 font-editorial text-4xl text-white">
                  Talk with our product team.
                </h1>
              </div>
            </section>

            <div className="py-14 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-12 gap-10 items-start">
              <div className="md:col-span-5 space-y-5">
                <p className="text-sm text-[#727987] leading-relaxed">
                  Questions about multi-branch onboarding, local market data coverage in your city,
                  or Growth/Professional plan activation? Submit an enquiry and it logs directly to
                  our customer operations queue.
                </p>

                <div className="bg-white border border-[#E7E9EE] rounded-[16px] p-5 space-y-3 text-xs text-[#727987] elevation-1">
                  <div className="font-semibold text-[#10131B] text-sm">What we can help with</div>
                  <div>• Guided 15-minute product demo for your store or café</div>
                  <div>• Multi-outlet or advisor workspace setup</div>
                  <div>• Plan activation &amp; custom onboarding support</div>
                </div>
              </div>

              <div className="md:col-span-7 bg-white border border-[#E7E9EE] rounded-[20px] p-6 sm:p-8 elevation-1">
                {leadSubmittedId ? (
                  <div className="p-6 rounded-[14px] bg-[#13B8A6]/10 border border-[#13B8A6]/35 text-[#10131B] space-y-2">
                    <div className="flex items-center gap-2 font-display font-bold text-lg">
                      <CheckCircle2 className="w-5 h-5 text-[#0F766E]" />
                      <span>Thank you — enquiry received</span>
                    </div>
                    <p className="text-sm text-[#171B24]">
                      Your request (ref{' '}
                      <span className="font-mono-num font-semibold">{leadSubmittedId}</span>) has
                      been stored securely. We will respond to <strong>{email}</strong>.
                    </p>
                    <button
                      type="button"
                      onClick={() => setLeadSubmittedId(null)}
                      className="mt-3 text-xs font-semibold text-[#0F766E] underline cursor-pointer"
                    >
                      Send another message
                    </button>
                  </div>
                ) : (
                  <form onSubmit={(e) => void handleLeadSubmit(e)} className="space-y-4">
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'contact', label: 'General Enquiry' },
                        { id: 'demo', label: 'Request Demo' },
                        { id: 'waitlist', label: 'Early Partner' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setLeadType(opt.id as 'contact' | 'demo' | 'waitlist')}
                          className={`py-2 px-3 rounded-[10px] text-xs font-semibold border cursor-pointer transition-colors ${
                            leadType === opt.id
                              ? 'bg-[#10131B] text-white border-[#10131B]'
                              : 'bg-[#F5F6F8] text-[#727987] border-[#E7E9EE] hover:text-[#10131B]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#727987] mb-1">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#727987] mb-1">
                          Email *
                        </label>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#727987] mb-1">
                          Business Name
                        </label>
                        <input
                          type="text"
                          value={businessName}
                          onChange={(e) => setBusinessName(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#727987] mb-1">
                          City &amp; Category
                        </label>
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="e.g., Pune · Clothing Store"
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#727987] mb-1">
                        How can we help your business?
                      </label>
                      <textarea
                        rows={4}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Tell us about your store, outlets, or what you want to evaluate..."
                        className={inputClass}
                      />
                    </div>

                    {leadError && <div className="text-xs font-medium text-red-700">{leadError}</div>}

                    <button
                      type="submit"
                      disabled={submittingLead}
                      className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#10131B] hover:bg-[#18243A] rounded-[10px] cursor-pointer disabled:opacity-60"
                    >
                      {submittingLead ? 'Sending Enquiry...' : 'Submit Enquiry'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================== SIGN IN / GET STARTED PAGE ==================== */}
        {(page === 'signin' || page === 'get-started') && (
          <div className="py-16 max-w-xl mx-auto px-4 sm:px-6">
            <div className="bg-white border border-[#E7E9EE] rounded-[20px] p-8 sm:p-10 space-y-6 elevation-2">
              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0F766E]">
                  {page === 'signin' ? 'Welcome Back' : 'Create Your Private Workspace'}
                </div>
                <h1 className="font-editorial text-3xl sm:text-4xl text-[#10131B]">
                  {page === 'signin' ? 'Sign in to LocalBiz AI' : 'Get started free in 30 seconds'}
                </h1>
                <p className="text-sm text-[#727987] leading-relaxed">
                  {page === 'signin'
                    ? 'Access your saved business profiles, execution roadmap tasks, monthly KPIs, and consulting reports securely.'
                    : 'Start on the free Explore plan with private cloud storage, live Google Maps competitor discovery, and deterministic financial analysis.'}
                </p>
              </div>

              {isAuthenticated ? (
                <div className="p-4 rounded-[12px] bg-[#13B8A6]/10 border border-[#13B8A6]/35 space-y-3">
                  <div className="text-sm font-semibold text-[#10131B]">
                    Signed in as {userEmail}
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={hasSavedProfile ? onOpenWorkspace : onStartQuickSetup}
                      className="px-4 py-2.5 text-sm font-semibold text-white bg-[#10131B] rounded-[10px] cursor-pointer"
                    >
                      {hasSavedProfile ? 'Open My Workspace' : 'Create First Business Profile'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={() => void handleSignInClick()}
                    className="w-full py-3.5 px-5 rounded-[12px] bg-[#10131B] hover:bg-[#18243A] text-white font-semibold text-sm flex items-center justify-center gap-3 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Sparkles className="w-4 h-4 text-[#13B8A6]" />
                    <span>
                      {signingIn
                        ? 'Opening Google Sign-In...'
                        : page === 'signin'
                          ? 'Continue with Google'
                          : 'Continue with Google (Free Explore Plan)'}
                    </span>
                  </button>

                  {authError && (
                    <div className="p-3 rounded-[10px] bg-red-50 border border-red-200 text-xs text-red-800">
                      {authError}
                    </div>
                  )}

                  <div className="pt-4 border-t border-[#E7E9EE] space-y-3">
                    <div className="text-xs font-semibold text-[#727987]">
                      Want to inspect the interface before signing in?
                    </div>
                    <button
                      type="button"
                      onClick={onLoadSampleDemo}
                      className="w-full py-2.5 px-4 rounded-[10px] border border-[#E7E9EE] hover:bg-[#F5F6F8] text-xs font-semibold text-[#10131B] flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <Scale className="w-4 h-4 text-[#0F766E]" />
                      <span>Preview Interactive Fictional Demo (Local Session)</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-[#E7E9EE] text-xs text-[#727987] space-y-1.5">
                <div className="flex items-center gap-2 font-medium text-[#10131B]">
                  <ShieldCheck className="w-4 h-4 text-[#0F766E]" />
                  <span>Tenant-Isolated Security</span>
                </div>
                <p>
                  Only you can read or edit your business records. Export your full JSON data or
                  delete your workspace permanently at any time inside Account Settings.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ==================== INDUSTRIES PAGE ==================== */}
        {page === 'industries' && (
          <div>
            <section className="bg-[#10131B] text-white py-16 border-b border-white/10">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="max-w-3xl space-y-3">
                  <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#13B8A6]">
                    Industry Verticals
                  </div>
                  <h1 className="font-editorial text-4xl sm:text-5xl text-white leading-[1.08]">
                    Structured local intelligence by business vertical.
                  </h1>
                  <p className="text-base text-[#8E96A4] leading-relaxed">
                    Every sector tracks distinct unit economics, margin bottlenecks, and local
                    search patterns. Select your vertical to launch a tailored consulting workspace
                    or inspect a realistic local benchmark.
                  </p>
                </div>
              </div>
            </section>

            <div className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {INDUSTRY_SOLUTIONS.map((sol) => (
                  <div
                    key={sol.industry}
                    className="bg-white border border-[#E7E9EE] rounded-[16px] p-6 flex flex-col justify-between space-y-4 elevation-1"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 font-display font-bold text-base text-[#10131B]">
                        <Store className="w-4 h-4 text-[#0F766E] shrink-0" />
                        <span>{sol.industry}</span>
                      </div>
                      <div className="text-xs text-[#727987] leading-relaxed">
                        <strong className="text-[#10131B]">Common Margin Leaks: </strong>
                        {sol.typicalChallenges}
                      </div>
                      <div className="text-xs text-[#171B24] leading-relaxed p-3 rounded-[10px] bg-[#F5F6F8] border border-[#E7E9EE]">
                        <strong className="text-[#10131B]">Engine Focus: </strong>
                        {sol.whatLocalBizDelivers}
                      </div>
                    </div>
                    <div className="pt-3 border-t border-[#E7E9EE] flex items-center justify-between gap-2 text-[11px] font-mono-num text-[#0F766E]">
                      <span>{sol.keyMetrics}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-[#10131B] text-white rounded-[20px] p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6 border border-[#18243A] elevation-2">
                <div className="space-y-1.5 max-w-xl">
                  <h2 className="font-editorial text-3xl text-white">
                    Run your 30-second vertical diagnosis
                  </h2>
                  <p className="text-sm text-[#8E96A4]">
                    Start on the free Explore plan with multi-currency unit economics, Google Maps
                    area grid scans, and itemized ledger CSV import.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={onStartQuickSetup}
                    className="px-5 py-3 text-sm font-semibold bg-[#13B8A6] text-[#10131B] hover:bg-[#22d3be] rounded-full cursor-pointer whitespace-nowrap"
                  >
                    Launch Free Workspace
                  </button>
                  <button
                    type="button"
                    onClick={onLoadSampleDemo}
                    className="px-5 py-3 text-sm font-semibold border border-white/20 hover:bg-white/10 rounded-full cursor-pointer whitespace-nowrap"
                  >
                    Explore Fictional Demo
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <PublicFooter onNavigate={onNavigate} />
    </div>
  );
};
