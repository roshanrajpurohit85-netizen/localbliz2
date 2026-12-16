import React, { Suspense, lazy, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  CheckSquare,
  ChevronDown,
  MapPin,
  MessageSquareQuote,
  Store,
} from 'lucide-react';
import { SAAS_PLAN_LIST } from '../config/plans';
import { trackProductEvent } from '../services/firestoreSaasService';
import { AppPage } from '../types/business';
import {
  ChallengeFragmentationDiagram,
  CompetitorPositioningGraphic,
  FinancialTrajectoryCrest,
  HeroDataFallbackVisual,
  MarketLayersVisual,
} from './graphics/LocalBizVisuals';
import { MotionReveal } from './ui/DesignSystem';
import { PublicFooter } from './website/PublicFooter';
import { PublicHeader } from './website/PublicHeader';

const HeroIntelligence3D = lazy(() => import('./graphics/HeroIntelligence3D'));

interface LandingPageProps {
  onStartAnalysis: () => void;
  onNavigate: (page: AppPage) => void;
  isAuthenticated: boolean;
  hasSavedProfile: boolean;
  onOpenDashboard: () => void;
  onOpenKpiTracker: () => void;
  onLoadSampleDemo: () => void;
}

const HERO_TRAJECTORY = {
  baseline: {
    revenue: '₹2,00,000',
    surplus: '₹40,000',
    margin: '20.0%',
    curve: 'M0,118 C48,112 96,104 148,96 C204,88 260,84 320,76 C375,70 420,66 480,58',
    area: 'M0,118 C48,112 96,104 148,96 C204,88 260,84 320,76 C375,70 420,66 480,58 L480,140 L0,140 Z',
  },
  projected: {
    revenue: '₹2,58,000',
    surplus: '₹67,500',
    margin: '26.2%',
    curve: 'M0,122 C52,110 104,94 164,80 C228,65 292,52 356,36 C412,23 448,16 480,12',
    area: 'M0,122 C52,110 104,94 164,80 C228,65 292,52 356,36 C412,23 448,16 480,12 L480,140 L0,140 Z',
  },
} as const;

const PILLARS = [
  {
    id: 'business',
    tabLabel: '1. Understand Your Business',
    heading: 'See where money comes in and where profit leaks out',
    summary:
      'Enter your monthly sales and expenses—or upload a simple CSV. Instantly see your true profit, rent share, break-even sales target, and clear reasons behind your score.',
    bullets: [
      'Monthly sales, expenses, profit, and break-even target in plain currency',
      'Shows which numbers you entered versus what was calculated',
      'Track month-to-month progress cleanly without messy spreadsheets',
    ],
    ctaLabel: 'Analyse My Business',
  },
  {
    id: 'market',
    tabLabel: '2. Explore Your Market',
    heading: 'Find nearby competitors around your shop automatically',
    summary:
      'Type your area or drop a pin on the map (500 m to 10 km). LocalBiz AI discovers nearby stores via Google Maps, shows how crowded each block is, and highlights buyer gaps.',
    bullets: [
      'Automatic Google Maps discovery—no typing competitor names by hand',
      'Separates direct competitors from nearby indirect alternatives',
      'Highlights underserved neighborhoods and online listing gaps',
    ],
    ctaLabel: 'Find Nearby Competitors',
  },
  {
    id: 'improve',
    tabLabel: '3. Improve Your Business',
    heading: 'Turn customer feedback and numbers into weekly actions',
    summary:
      'Read grouped customer praise and complaints, pick practical recommendations tailored to your budget, move them into an Action Plan, and ask the AI Business Assistant anytime.',
    bullets: [
      'Clear recommendations with expected effort, cost, and next step',
      'Simple task checklist to track what got done and whether sales rose',
      'One-click downloadable business report to share with partners or banks',
    ],
    ctaLabel: 'Create an Action Plan',
  },
] as const;

const HOW_IT_WORKS_STEPS = [
  {
    num: '01',
    title: 'Add basic business info',
    time: '~30 seconds',
    detail: 'Tell us your shop category, neighborhood, and what you mainly sell. Add sales or costs whenever ready.',
  },
  {
    num: '02',
    title: 'Discover clear insights',
    time: 'Instant',
    detail: 'See nearby Google Maps competitors around your store, your profit breakdown, and what customers care about.',
  },
  {
    num: '03',
    title: 'Take practical action',
    time: 'Weekly habit',
    detail: 'Pick your #1 next move, track simple tasks, compare monthly revenue, and download your full report.',
  },
] as const;

const FAQS = [
  {
    q: 'How long does it take to start?',
    a: 'About 30 seconds. Sign in with Google, enter your business type, area, and main products—you can add financial figures and customer feedback notes whenever you are ready.',
  },
  {
    q: 'Do I have to look up and type in my competitors myself?',
    a: 'No. Enter your shop neighborhood or pick a point on the map and LocalBiz AI uses Google Maps to find relevant nearby businesses automatically.',
  },
  {
    q: 'What if I do not have exact financial spreadsheets ready?',
    a: 'That is completely fine. Any missing costs stay clearly marked as "Not entered yet"—we never make up fake profit numbers or hidden estimates.',
  },
  {
    q: 'Is my shop data private?',
    a: 'Yes. Your business profile, sales records, customer notes, and tasks are stored privately under your own Google sign-in account, and you can export or delete everything anytime.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartAnalysis,
  onNavigate,
  isAuthenticated,
  hasSavedProfile,
  onOpenDashboard,
  onOpenKpiTracker,
  onLoadSampleDemo,
}) => {
  const prefersReduced = useReducedMotion();
  const [heroMode, setHeroMode] = useState<'baseline' | 'projected'>('projected');
  const [heroInteracted, setHeroInteracted] = useState(false);
  const [activePillar, setActivePillar] = useState<(typeof PILLARS)[number]['id']>('business');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    if (heroInteracted || prefersReduced) return;
    const timer = window.setInterval(() => {
      setHeroMode((m) => (m === 'projected' ? 'baseline' : 'projected'));
    }, 4500);
    return () => window.clearInterval(timer);
  }, [heroInteracted, prefersReduced]);

  const activeCurve = HERO_TRAJECTORY[heroMode];
  const currentPillar = PILLARS.find((p) => p.id === activePillar) || PILLARS[0];

  const handlePrimaryCta = () => {
    void trackProductEvent('hero_primary_cta_click', 'landing');
    if (isAuthenticated && hasSavedProfile) {
      onOpenDashboard();
    } else if (isAuthenticated) {
      onStartAnalysis();
    } else {
      onNavigate('get-started');
    }
  };

  const scrollToHowItWorks = () => {
    const el = document.getElementById('how-it-works-section');
    if (el) {
      el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
    } else {
      onNavigate('how-it-works');
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#171B24]">
      <PublicHeader
        activePage="landing"
        surface="dark"
        onNavigate={onNavigate}
        isAuthenticated={isAuthenticated}
        hasSavedProfile={hasSavedProfile}
        onOpenWorkspace={hasSavedProfile ? onOpenDashboard : onStartAnalysis}
      />

      {/* ==================== 1. HERO (30-SECOND UNDERSTANDING) ==================== */}
      <section className="relative bg-[#10131B] text-white overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 dark-grid-bg opacity-65 pointer-events-none" />
        <div
          className="absolute -top-24 right-[6%] w-[520px] h-[520px] rounded-full pointer-events-none opacity-25 blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(19,184,166,0.42) 0%, rgba(16,19,27,0) 70%)',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-20 lg:pt-20 lg:pb-24">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="type-eyebrow text-[#13B8A6]">
                LocalBiz AI · Understand Your Business. Discover Your Market. Grow Smarter.
              </div>

              <h1 className="type-hero-display text-white text-balance">
                Your business has answers.{' '}
                <span className="block text-[#13B8A6] mt-1">Let&apos;s uncover them.</span>
              </h1>

              <p className="text-[15px] sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                See where money comes in and leaks out, discover both online and offline market
                activity around your store, read customer patterns, and follow clear weekly steps.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={handlePrimaryCta}
                  className="inline-flex items-center gap-2 h-12 px-6 rounded-[10px] bg-[#13B8A6] text-[#10131B] hover:bg-[#22d3be] text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>
                    {isAuthenticated && hasSavedProfile
                      ? 'Open My Business'
                      : 'Analyse My Business'}
                  </span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={scrollToHowItWorks}
                  className="inline-flex items-center gap-2 h-12 px-5 rounded-[10px] border border-white/15 bg-white/[0.04] hover:bg-white/[0.09] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>See How It Works</span>
                </button>
              </div>

              <div className="pt-5 border-t border-white/10 flex flex-wrap items-center gap-5 text-xs text-slate-400">
                <button
                  type="button"
                  onClick={onLoadSampleDemo}
                  className="inline-flex items-center gap-1.5 text-slate-200 hover:text-[#13B8A6] font-medium transition-colors cursor-pointer"
                >
                  <span>Explore a Demo Business (Urban Threads — Sample Clothing Shop)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Right: Selective 3D Visual + Clearly Labelled Sample Preview */}
            <div className="lg:col-span-6 space-y-4">
              <div className="rounded-[20px] bg-[#141821]/85 border border-white/10 overflow-hidden elevation-3">
                <div className="h-[280px] sm:h-[315px] w-full bg-gradient-to-b from-[#131926] to-[#10131B]">
                  <Suspense fallback={<HeroDataFallbackVisual className="p-4 h-full" />}>
                    <HeroIntelligence3D mode={heroMode} />
                  </Suspense>
                </div>

                <div className="border-t border-white/10 bg-[#10131B]/95 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-[11px] font-medium text-slate-400">
                      Illustrative Sample · Urban Threads Clothing Shop
                    </div>
                    <div className="inline-flex items-center p-1 rounded-[8px] bg-[#141821] border border-white/10">
                      <button
                        type="button"
                        onClick={() => {
                          setHeroInteracted(true);
                          setHeroMode('baseline');
                        }}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-[6px] transition-colors cursor-pointer whitespace-nowrap ${
                          heroMode === 'baseline'
                            ? 'bg-white text-[#10131B]'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Current Sales
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setHeroInteracted(true);
                          setHeroMode('projected');
                        }}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-[6px] transition-colors cursor-pointer whitespace-nowrap ${
                          heroMode === 'projected'
                            ? 'bg-[#13B8A6] text-[#10131B]'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        What-If Scenario
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-12 gap-4 items-end">
                    <div className="col-span-5 space-y-1">
                      <motion.div
                        key={activeCurve.revenue}
                        initial={prefersReduced ? false : { opacity: 0.4, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.24 }}
                        className="font-mono-num text-2xl sm:text-3xl font-bold text-white tracking-tight"
                      >
                        {activeCurve.revenue}
                      </motion.div>
                      <div className="text-[11px] text-slate-400 font-mono-num">
                        Profit {activeCurve.surplus} ·{' '}
                        <span className="text-[#13B8A6] font-semibold">{activeCurve.margin}</span>
                      </div>
                    </div>

                    <div className="col-span-7 h-16">
                      <svg
                        viewBox="0 0 480 140"
                        className="w-full h-full overflow-visible"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                      >
                        <defs>
                          <linearGradient id="heroCurveFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#13B8A6" stopOpacity="0.34" />
                            <stop offset="100%" stopColor="#13B8A6" stopOpacity="0.0" />
                          </linearGradient>
                        </defs>
                        <path d={activeCurve.area} fill="url(#heroCurveFill)" />
                        <path
                          d={activeCurve.curve}
                          fill="none"
                          stroke="#13B8A6"
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 1B. FIVE OWNER QUESTIONS ANSWERED ==================== */}
      <section className="bg-[#141821] text-white border-b border-white/10 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { q: '01 · Performance', a: 'True monthly profit, rent share, and break-even target' },
              { q: '02 · Local Market', a: 'Online-listed peers + offline street commercial activity' },
              { q: '03 · Customer Voice', a: 'Praise, complaints, and repeat-visit drivers grouped' },
              { q: '04 · Next Moves', a: 'Ranked practical actions with effort, cost, and KPI' },
              { q: '05 · Measurable Proof', a: 'Monthly revenue tracking to verify what worked' },
            ].map((item) => (
              <div
                key={item.q}
                className="rounded-[12px] bg-[#10131B] border border-white/10 p-4 space-y-1"
              >
                <div className="font-mono-num text-[11px] font-bold text-[#13B8A6]">
                  {item.q}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== 2. THREE EVERYDAY PROBLEMS ==================== */}
      <section className="bg-white border-b border-[#E7E9EE] py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-12 items-center">
          <MotionReveal className="lg:col-span-6 space-y-5">
            <div className="type-eyebrow text-[#0F766E]">The Problem We Solve</div>
            <h2 className="type-section-heading text-[#171B24] text-balance">
              Running a shop is hard when answers live in five separate places.
            </h2>
            <p className="text-[15px] text-[#727987] leading-relaxed">
              Sales numbers sit in one app, rent and staff costs sit in bank statements, nearby
              shops quietly take walk-in buyers, and customer complaints get forgotten. LocalBiz AI
              brings everything into one simple view.
            </p>
            <div className="grid sm:grid-cols-3 gap-4 pt-2">
              {[
                {
                  title: 'Unclear Profit',
                  note: 'Busy sales days can still leave thin profit once rent and discounts add up.',
                },
                {
                  title: 'Unknown Rivals',
                  note: 'New shops within 2 km shift local footfall before you even notice.',
                },
                {
                  title: 'Missed Feedback',
                  note: 'Small billing or wait-time complaints drive repeat buyers away quietly.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="p-4 rounded-[12px] bg-[#F5F6F8] border border-[#E7E9EE] space-y-1.5"
                >
                  <div className="text-sm font-bold text-[#10131B]">{item.title}</div>
                  <p className="text-xs text-[#727987] leading-relaxed">{item.note}</p>
                </div>
              ))}
            </div>
          </MotionReveal>

          <MotionReveal delay={0.08} className="lg:col-span-6">
            <div className="bg-[#F5F6F8] border border-[#E7E9EE] rounded-[20px] p-6 sm:p-8 elevation-1">
              <ChallengeFragmentationDiagram />
            </div>
          </MotionReveal>
        </div>
      </section>

      {/* ==================== 3. THREE CORE PILLARS ==================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-8">
        <div className="max-w-2xl space-y-3">
          <div className="type-eyebrow text-[#0F766E]">What LocalBiz AI Does</div>
          <h2 className="type-section-heading text-[#171B24] text-balance">
            Three clear tools to understand and grow your business
          </h2>
        </div>

        <div className="bg-white border border-[#E7E9EE] rounded-[16px] overflow-hidden elevation-1">
          <div className="flex flex-wrap gap-1 p-2 bg-[#F5F6F8] border-b border-[#E7E9EE]">
            {PILLARS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActivePillar(tab.id)}
                className={`px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-[8px] transition-colors cursor-pointer whitespace-nowrap ${
                  activePillar === tab.id
                    ? 'bg-white text-[#10131B] elevation-1'
                    : 'text-[#727987] hover:text-[#10131B]'
                }`}
              >
                {tab.tabLabel}
              </button>
            ))}
          </div>

          <div className="p-6 sm:p-10 grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <h3 className="font-display font-bold text-xl sm:text-2xl text-[#171B24]">
                {currentPillar.heading}
              </h3>
              <p className="text-sm sm:text-[15px] text-[#727987] leading-relaxed">
                {currentPillar.summary}
              </p>
              <ul className="space-y-2.5 pt-2">
                {currentPillar.bullets.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5 text-sm text-[#171B24]">
                    <Check className="w-4 h-4 text-[#0F766E] mt-0.5 shrink-0" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-3">
                <button
                  type="button"
                  onClick={handlePrimaryCta}
                  className="inline-flex items-center gap-2 h-10 px-5 rounded-[8px] bg-[#10131B] hover:bg-[#18243A] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  <span>{currentPillar.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              {activePillar === 'market' ? (
                <div className="space-y-3">
                  <CompetitorPositioningGraphic peerCount={12} directCount={5} radiusKm="2.0 km" />
                  <MarketLayersVisual />
                </div>
              ) : activePillar === 'business' ? (
                <div className="bg-[#F5F6F8] border border-[#E7E9EE] rounded-[14px] p-5 space-y-4">
                  <div className="text-xs font-semibold text-[#171B24]">
                    Example Business Numbers (Illustrative Sample)
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-white border border-[#E7E9EE] rounded-[10px] p-3.5">
                      <div className="text-[11px] text-[#727987]">Profit Margin</div>
                      <div className="font-mono-num text-lg font-bold text-[#0F766E]">20.0%</div>
                    </div>
                    <div className="bg-white border border-[#E7E9EE] rounded-[10px] p-3.5">
                      <div className="text-[11px] text-[#727987]">Break-Even Sales</div>
                      <div className="font-mono-num text-lg font-bold text-[#10131B]">₹1,42,000</div>
                    </div>
                  </div>
                  <FinancialTrajectoryCrest />
                </div>
              ) : (
                <div className="bg-[#F5F6F8] border border-[#E7E9EE] rounded-[14px] p-5 space-y-3 text-xs">
                  <div className="font-semibold text-[#171B24]">Sample Practical Action Plan</div>
                  {[
                    { icon: BarChart3, text: 'Replace 15% flat discounts with 2-item value bundles' },
                    { icon: MapPin, text: 'Update Google Maps store timings & weekend photos' },
                    { icon: MessageSquareQuote, text: 'Reply to alteration feedback within 24 hours' },
                    { icon: CheckSquare, text: 'Compare repeat customer sales next month' },
                  ].map((row) => {
                    const Icon = row.icon;
                    return (
                      <div
                        key={row.text}
                        className="flex items-center gap-3 p-3 rounded-[8px] bg-white border border-[#E7E9EE]"
                      >
                        <Icon className="w-4 h-4 text-[#0F766E] shrink-0" />
                        <span className="font-medium text-[#171B24]">{row.text}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 4. HOW IT WORKS (3 SIMPLE STEPS) ==================== */}
      <section id="how-it-works-section" className="bg-white border-y border-[#E7E9EE] py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl">
            <div className="type-eyebrow text-[#0F766E]">How It Works</div>
            <h2 className="mt-1.5 type-section-heading text-[#171B24]">
              Three simple steps from sign-up to clear decisions
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {HOW_IT_WORKS_STEPS.map((st) => (
              <div
                key={st.num}
                className="p-6 rounded-[16px] bg-[#F5F6F8] border border-[#E7E9EE] flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-mono-num">
                    <span className="font-bold text-[#0F766E]">Step {st.num}</span>
                    <span className="text-[#727987]">{st.time}</span>
                  </div>
                  <h3 className="font-display font-bold text-xl text-[#10131B]">{st.title}</h3>
                  <p className="text-sm text-[#727987] leading-relaxed">{st.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== 5. REALISTIC CLOTHING SHOP EXAMPLE ==================== */}
      <section className="bg-[#10131B] text-white border-b border-white/10 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div className="type-eyebrow text-[#13B8A6]">
              Walkthrough Example · Illustrative Sample
            </div>
            <h2 className="type-section-heading text-white text-balance">
              See how a clothing store owner uses LocalBiz AI in 5 minutes
            </h2>
            <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed">
              This example shows our built-in sample store (<strong className="text-white">Urban Threads</strong>) so you can inspect the full workspace before entering your own numbers.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onLoadSampleDemo}
                className="inline-flex items-center gap-2 h-11 px-5 rounded-[8px] bg-[#13B8A6] text-[#10131B] hover:bg-[#22d3be] text-sm font-bold transition-colors cursor-pointer"
              >
                <span>Explore This Demo Business</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
            {[
              {
                step: '1. Enters Shop Details',
                text: 'Category: Clothing Store · Area: Vashi, Navi Mumbai · Sales: ₹2,00,000/mo.',
              },
              {
                step: '2. Spots Nearby Shops',
                text: 'LocalBiz finds 12 nearby stores within 2 km and highlights uncrowded side streets.',
              },
              {
                step: '3. Finds Profit Leak',
                text: 'Sees that blanket 15% discounts cut profit faster than footfall grows.',
              },
              {
                step: '4. Tracks Weekly Fix',
                text: 'Launches a 2-piece outfit bundle and logs next month’s revenue to verify results.',
              },
            ].map((card) => (
              <div
                key={card.step}
                className="p-5 rounded-[14px] bg-[#141821] border border-white/10 space-y-1.5"
              >
                <div className="text-xs font-mono-num font-bold text-[#13B8A6]">{card.step}</div>
                <p className="text-sm text-slate-200 leading-relaxed">{card.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== 6. WHO IT HELPS ==================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="type-eyebrow text-[#0F766E]">Who It Helps</div>
            <h2 className="mt-1.5 type-section-heading text-[#171B24]">
              Built for everyday neighborhood businesses
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('industries')}
            className="text-xs sm:text-sm font-semibold text-[#0F766E] hover:text-[#10131B] transition-colors cursor-pointer"
          >
            See examples by business type →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { name: 'Clothing & Fashion', focus: 'Increase average bill size & move slow stock' },
            { name: 'Restaurants & Cafés', focus: 'Improve weekday sales & menu margins' },
            { name: 'Grocery Stores', focus: 'Grow weekly repeat neighborhood baskets' },
            { name: 'Salons & Beauty', focus: 'Fill quiet weekday slots & boost rebooking' },
            { name: 'Local Services', focus: 'Stand out on Google Maps & get more reviews' },
          ].map((ind) => (
            <div
              key={ind.name}
              className="p-5 rounded-[12px] bg-white border border-[#E7E9EE] space-y-2 elevation-1"
            >
              <Store className="w-4 h-4 text-[#0F766E]" />
              <div className="font-display font-bold text-sm text-[#171B24]">{ind.name}</div>
              <div className="text-xs text-[#727987] leading-relaxed">{ind.focus}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ==================== 7. PLANS, FAQ & FINAL CTA ==================== */}
      <section className="bg-white border-t border-[#E7E9EE] py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          {/* Plans */}
          <div>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <div className="type-eyebrow text-[#0F766E]">Simple Pricing</div>
                <h2 className="mt-1.5 type-section-heading text-[#171B24]">
                  Start free. Upgrade only when your shop needs more.
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('pricing')}
                className="text-xs sm:text-sm font-semibold text-[#0F766E] hover:text-[#10131B] cursor-pointer"
              >
                Compare all plan details →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {SAAS_PLAN_LIST.map((p) => (
                <div
                  key={p.id}
                  className={`rounded-[16px] p-6 border flex flex-col justify-between ${
                    p.isPopular
                      ? 'bg-[#10131B] text-white border-[#10131B] elevation-2'
                      : 'bg-[#F5F6F8] text-[#171B24] border-[#E7E9EE]'
                  }`}
                >
                  <div>
                    <div
                      className={`text-xs font-semibold ${
                        p.isPopular ? 'text-[#13B8A6]' : 'text-[#0F766E]'
                      }`}
                    >
                      {p.badge}
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-2">
                      <h3 className="font-display font-bold text-xl">{p.name}</h3>
                      <div className="font-mono-num font-bold text-xl">
                        ₹{p.monthlyPriceInr.toLocaleString('en-IN')}
                        <span className="text-xs font-normal opacity-75">/mo</span>
                      </div>
                    </div>
                    <p
                      className={`mt-2 text-xs leading-relaxed ${
                        p.isPopular ? 'text-slate-300' : 'text-[#727987]'
                      }`}
                    >
                      {p.tagline}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(p.id === 'free' ? 'get-started' : 'pricing')}
                    className={`mt-6 w-full h-10 px-4 rounded-[8px] text-xs font-semibold transition-colors cursor-pointer ${
                      p.isPopular
                        ? 'bg-[#13B8A6] text-[#10131B] hover:bg-[#22d3be]'
                        : 'bg-white text-[#171B24] border border-[#E7E9EE] hover:bg-slate-100'
                    }`}
                  >
                    {p.id === 'free' ? 'Analyse My Business Free' : `See ${p.name} Plan`}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* FAQ */}
          <div className="max-w-4xl mx-auto">
            <h2 className="type-section-heading text-[#171B24]">Common Questions</h2>
            <div className="mt-6 divide-y divide-[#E7E9EE] border border-[#E7E9EE] rounded-[16px] bg-white overflow-hidden">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#F5F6F8] transition-colors cursor-pointer"
                      aria-expanded={isOpen}
                    >
                      <span className="font-display font-semibold text-sm text-[#171B24]">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#727987] shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 text-sm text-[#727987] leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Final CTA */}
          <div className="bg-[#10131B] text-white rounded-[20px] p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-white/10 elevation-2">
            <div className="max-w-xl space-y-2.5">
              <h2 className="type-hero-secondary text-white text-balance">
                Make your next business decision a smarter one.
              </h2>
              <p className="text-sm text-slate-300">
                Start with your shop name and area in 30 seconds, or explore our sample store first.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handlePrimaryCta}
                className="inline-flex items-center gap-2 h-11 px-6 rounded-[10px] bg-[#13B8A6] text-[#10131B] hover:bg-[#22d3be] text-sm font-bold cursor-pointer"
              >
                <span>
                  {isAuthenticated && hasSavedProfile ? 'Open My Business' : 'Analyse My Business'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onLoadSampleDemo}
                className="h-11 px-5 rounded-[10px] text-sm font-semibold text-white border border-white/20 hover:bg-white/10 cursor-pointer"
              >
                Explore a Demo Business
              </button>
              {hasSavedProfile && (
                <button
                  type="button"
                  onClick={onOpenKpiTracker}
                  className="h-11 px-4 text-sm font-semibold text-[#13B8A6] hover:text-white cursor-pointer"
                >
                  Compare Monthly Revenue →
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <PublicFooter onNavigate={onNavigate} />
    </div>
  );
};
