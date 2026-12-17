import React, { Suspense, lazy, useState } from 'react';
import { ArrowRight, Calculator, ChevronDown, Database, Lock } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { SAAS_PLAN_LIST } from '../config/plans';
import type { AppPage } from '../types/business';
import boutiqueImg from '../assets/images/indian_boutique_shop_1797522535559.jpg';
import cafeImg from '../assets/images/indian_specialty_cafe_1797522536569.jpg';
import groceryImg from '../assets/images/indian_modern_grocery_1797522536605.jpg';
import salonImg from '../assets/images/indian_boutique_salon_1797522553060.jpg';
import { Badge, Button, Card, InsightCard } from './ds';
import {
  ActionTimelineGraphic,
  ChallengeFragmentationDiagram,
  FinancialCompositionGraphic,
  HeroDataFallbackVisual,
  MarketLayersVisual,
  SentimentNetworkGraphic,
} from './graphics/LocalBizVisuals';
import { MOTION_EASE, Reveal, StaggerGroup, StaggerItem } from './motion';
import { PublicFooter } from './website/PublicFooter';
import { PublicHeader } from './website/PublicHeader';

const HeroIntelligence3D = lazy(() => import('./graphics/HeroIntelligence3D'));

interface LandingPageProps {
  onStartAnalysis: () => void;
  onNavigate?: (page: AppPage) => void;
  onNavigatePath?: (path: string) => void;
  isAuthenticated: boolean;
  hasSavedProfile: boolean;
  onOpenDashboard: () => void;
  onOpenKpiTracker?: () => void;
  onLoadSampleDemo: () => void;
}

const BUSINESS_TYPES = [
  {
    title: 'Clothing & boutiques',
    note: 'Watch slow stock, festive spikes, and discount erosion.',
    image: boutiqueImg,
    alt: 'Warm architectural interior of an independent Indian clothing boutique',
  },
  {
    title: 'Restaurants & cafés',
    note: 'Track food cost share, rent load, and peak staffing.',
    image: cafeImg,
    alt: 'Quiet editorial interior of an independent Indian specialty café',
  },
  {
    title: 'Grocery & kirana',
    note: 'Protect thin margins against bulk-buy surprises.',
    image: groceryImg,
    alt: 'Organised shelves inside a modern Indian grocery store',
  },
  {
    title: 'Salons & services',
    note: 'Compare bill value, repeat visits, and local ratings.',
    image: salonImg,
    alt: 'Clean studio interior of an independent Indian boutique salon',
  },
];

const PAINS = [
  {
    num: '01',
    title: 'Busy month, less cash left',
    body: 'Totals tell you what happened, not whether stock, rent, staff pay, or discounts cut the margin.',
  },
  {
    num: '02',
    title: 'Facts split across four tools',
    body: 'Sales in a billing app, bills in notes, peers on Maps, and complaints on WhatsApp—never joined.',
  },
  {
    num: '03',
    title: 'Advice that ignores your budget',
    body: 'Skip generic calls to spend more on ads. Get one practical step that fits your team and margin.',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Share shop basics',
    body: 'Category, neighbourhood, team size, and main goal in under two minutes.',
  },
  {
    num: '02',
    title: 'Add monthly numbers',
    body: 'Enter last month’s totals, upload a CSV, or open the fictional sample shop.',
  },
  {
    num: '03',
    title: 'Act on one clear step',
    body: 'Review why profit moved, inspect nearby peers, and track one concrete task.',
  },
];

type PreviewTab = 'overview' | 'market' | 'customers' | 'actions';

const PREVIEW_TABS: Array<{ id: PreviewTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'market', label: 'My Market' },
  { id: 'customers', label: 'Customers' },
  { id: 'actions', label: 'Actions' },
];

const FAQS = [
  {
    q: 'Do I need accounting software or Tally to start?',
    a: 'No. Enter one month of rough totals (sales, expenses, rent, staff pay) in two minutes, or upload a simple CSV.',
  },
  {
    q: 'Are calculations done by AI or exact formulas?',
    a: 'Profit, margin, expense share, break-even, and your 0–100 health score use exact deterministic formulas. AI is reserved for plain-English explanations, always labelled “AI explanation.”',
  },
  {
    q: 'Can I test the app before entering my own numbers?',
    a: 'Yes. Select “View sample shop” to open Urban Threads, a fictional clothing store clearly marked “Sample data.” Remove it anytime in one click.',
  },
  {
    q: 'What if I only have one month of data?',
    a: 'It works with one month or twelve. When a prior month is missing, we show “No previous month” instead of guessing a trend.',
  },
  {
    q: 'Where does competitor information come from?',
    a: 'Public directory listings fetched when you run a search (Google Places and OpenStreetMap), stamped with source and date. We never invent competitor revenue or profit.',
  },
  {
    q: 'Do you store Google Maps reviews?',
    a: 'No. Public review snippets remain in your active browser session only and are never saved to your database or sent to the AI assistant.',
  },
  {
    q: 'Is my shop’s financial data private?',
    a: 'Before signing in, data stays in your browser. After signing in with Google, records are isolated under your own account ID with one-click JSON export or deletion.',
  },
  {
    q: 'How much does it cost?',
    a: 'Explore is free during beta with no card required—one workspace, health score, competitor checks, and PDF report export.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartAnalysis,
  onNavigate,
  onNavigatePath,
  isAuthenticated,
  hasSavedProfile,
  onOpenDashboard,
  onLoadSampleDemo,
}) => {
  const [heroMode, setHeroMode] = useState<'baseline' | 'projected'>('projected');
  const [activePain, setActivePain] = useState<number>(0);
  const [previewTab, setPreviewTab] = useState<PreviewTab>('overview');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const handlePrimaryCta = () => {
    if (isAuthenticated && hasSavedProfile) onOpenDashboard();
    else onStartAnalysis();
  };

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#171B24] flex flex-col">
      <PublicHeader
        surface="dark"
        isAuthenticated={isAuthenticated}
        hasSavedProfile={hasSavedProfile}
        onNavigate={onNavigate}
        onNavigatePath={onNavigatePath}
        onStart={onStartAnalysis}
        onOpenWorkspace={onOpenDashboard}
      />

      <main className="flex-1">
        {/* Midnight Hero Stage — Monumental Instrument Serif H1 + Live 3D Sculpture */}
        <section className="ds-stage-midnight text-white border-b border-white/10 overflow-hidden">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-16 lg:pt-20 lg:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6 text-left">
              <p className="type-annotation text-[#5EEAD4]">
                For independent Indian businesses
              </p>
              <h1 className="type-hero text-white">
                Know why your shop&apos;s profit moved.
              </h1>
              <p className="text-[16px] sm:text-[17px] leading-[1.6] text-[#A8B0BE] max-w-lg">
                Connect monthly numbers, nearby competitors, and customer feedback in one calm
                workspace—then act on one clear next step.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {/* STRICTLY THE ONLY PRIMARY TEAL CTA ON THIS PAGE */}
                <Button variant="primary" size="lg" onClick={handlePrimaryCta}>
                  <span>
                    {isAuthenticated && hasSavedProfile
                      ? 'Open your workspace'
                      : 'Check your business free'}
                  </span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </Button>
                <Button variant="outline-light" size="lg" onClick={onLoadSampleDemo}>
                  View sample shop
                </Button>
              </div>
              <p className="text-[12.5px] text-[#A8B0BE]">
                Free during beta · No credit card · Works with one month of rough figures
              </p>
            </div>

            {/* Right Column: Live 3D WebGL Sculpture (NO overlays or backdrop-blur over the canvas) */}
            <div className="lg:col-span-6 space-y-3">
              <div className="rounded-[14px] border border-white/10 bg-[#0D1119] h-[300px] sm:h-[380px] lg:h-[410px] overflow-hidden">
                <Suspense
                  fallback={
                    <div className="w-full h-full flex items-center justify-center p-4">
                      <HeroDataFallbackVisual className="max-w-[440px]" />
                    </div>
                  }
                >
                  <HeroIntelligence3D mode={heroMode} />
                </Suspense>
              </div>

              {/* Clean interactive switcher BELOW the WebGL canvas */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                <div
                  role="tablist"
                  aria-label="Preview sculpture state"
                  className="inline-flex items-center p-1 rounded-[8px] bg-[#18243A]/70 border border-white/10"
                >
                  {(
                    [
                      { id: 'baseline', label: 'Current baseline' },
                      { id: 'projected', label: 'With top action' },
                    ] as const
                  ).map((opt) => {
                    const active = heroMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setHeroMode(opt.id)}
                        className={`px-3 py-1.5 rounded-[6px] font-display text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          active ? 'bg-white text-[#10131B]' : 'text-[#A8B0BE] hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <span className="text-[12px] text-[#A8B0BE]">
                  Sales · Market · Outcome
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* The Problem — Asymmetric connected story */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
          <Reveal>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-5 space-y-6 text-left">
                <div className="space-y-2">
                  <p className="type-annotation text-[#0B7A6F]">The problem</p>
                  <h2 className="type-page text-[#10131B]">
                    Why running a shop still feels like guesswork.
                  </h2>
                </div>

                <div className="divide-y divide-[#E7E9EE] border-y border-[#E7E9EE]">
                  {PAINS.map((p, idx) => {
                    const active = activePain === idx;
                    return (
                      <button
                        key={p.num}
                        type="button"
                        onClick={() => setActivePain(idx)}
                        className={`w-full py-4 text-left grid grid-cols-12 gap-3 transition-colors cursor-pointer ${
                          active ? 'text-[#10131B]' : 'text-[#575E6B] hover:text-[#171B24]'
                        }`}
                      >
                        <span
                          className={`col-span-2 text-[13px] font-semibold ds-num pt-0.5 ${
                            active ? 'text-[#0B7A6F]' : 'text-[#575E6B]'
                          }`}
                        >
                          {p.num}
                        </span>
                        <span className="col-span-10 space-y-1">
                          <span className="block type-card text-[#10131B]">{p.title}</span>
                          <span className="block text-[14px] text-[#575E6B] leading-[1.5]">
                            {p.body}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-7 space-y-4">
                <Card padding="md" className="bg-white">
                  <ChallengeFragmentationDiagram activeIndex={activePain} />
                </Card>

                {/* Compact clearly labelled sample snapshot */}
                <Card padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1 text-left">
                    <div className="flex items-center gap-2">
                      <span className="type-card text-[#10131B]">Urban Threads · Indiranagar</span>
                      <Badge variant="sample" />
                    </div>
                    <p className="text-[13.5px] text-[#575E6B]">
                      Dec sales ₹2,10,000 (+9.4%) · Profit ₹29,800 (−17.2%) — stock &amp; weekend
                      pay rose faster than sales.
                    </p>
                  </div>
                  <Button variant="secondary" size="sm" onClick={onLoadSampleDemo}>
                    Open sample
                  </Button>
                </Card>
              </div>
            </div>
          </Reveal>
        </section>

        {/* Interactive 4-Tab Product Stage */}
        <section className="bg-white border-y border-[#E7E9EE]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 space-y-8">
            <Reveal>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-2 max-w-xl text-left">
                  <p className="type-annotation text-[#0B7A6F]">Inside the workspace</p>
                  <h2 className="type-page text-[#10131B]">Four views. Zero clutter.</h2>
                </div>
                <div
                  role="tablist"
                  aria-label="Workspace preview tabs"
                  className="inline-flex items-center p-1 rounded-[8px] bg-[#ECEEF2] border border-[#E7E9EE] overflow-x-auto no-scrollbar"
                >
                  {PREVIEW_TABS.map((tab) => {
                    const active = previewTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setPreviewTab(tab.id)}
                        className={`relative px-3.5 py-2 rounded-[6px] font-display text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          active ? 'text-[#10131B]' : 'text-[#575E6B] hover:text-[#171B24]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="landing-preview-pill"
                            transition={{ duration: 0.22, ease: MOTION_EASE }}
                            className="absolute inset-0 rounded-[6px] bg-white border border-[#E7E9EE] ds-elevation-sm"
                            aria-hidden="true"
                          />
                        )}
                        <span className="relative z-10">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </Reveal>

            <div className="rounded-[14px] border border-[#E7E9EE] bg-[#F5F6F8] p-5 sm:p-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={previewTab}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.24, ease: MOTION_EASE }}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
                >
                  {previewTab === 'overview' && (
                    <>
                      <div className="lg:col-span-5 space-y-3 text-left">
                        <p className="type-annotation text-[#0B7A6F]">Business overview</p>
                        <h3 className="type-section text-[#10131B]">
                          See where every ₹100 of sales goes.
                        </h3>
                        <p className="text-[14px] text-[#575E6B] leading-[1.6]">
                          Track revenue, profit, margin, and trends in one screen. Every figure is
                          computed by exact formula and clearly marked as entered or calculated.
                        </p>
                        <p className="text-[12px] text-[#575E6B] pt-1">
                          Sample data shown · Urban Threads
                        </p>
                      </div>
                      <div className="lg:col-span-7 space-y-4">
                        <div className="grid grid-cols-3 gap-3">
                          {[
                            { label: 'Sales', val: '₹2,10,000', tone: 'text-[#10131B]' },
                            { label: 'Profit', val: '₹29,800', tone: 'text-[#067647]' },
                            { label: 'Margin', val: '14.2%', tone: 'text-[#8A4F0B]' },
                          ].map((m) => (
                            <Card key={m.label} padding="sm" className="space-y-1">
                              <div className="text-[12px] text-[#575E6B]">{m.label}</div>
                              <div className={`type-figure ${m.tone}`}>{m.val}</div>
                            </Card>
                          ))}
                        </div>
                        <FinancialCompositionGraphic
                          revenue={210000}
                          fixedCosts={82000}
                          variableCosts={98200}
                          surplus={29800}
                        />
                      </div>
                    </>
                  )}

                  {previewTab === 'market' && (
                    <>
                      <div className="lg:col-span-5 space-y-3 text-left">
                        <p className="type-annotation text-[#0B7A6F]">My market</p>
                        <h3 className="type-section text-[#10131B]">
                          Three layers of local context.
                        </h3>
                        <p className="text-[14px] text-[#575E6B] leading-[1.6]">
                          Combine public online listings, open-map retail corridors, and your own
                          street observations—stamped with source and date.
                        </p>
                      </div>
                      <div className="lg:col-span-7">
                        <MarketLayersVisual activeLayer={2} />
                      </div>
                    </>
                  )}

                  {previewTab === 'customers' && (
                    <>
                      <div className="lg:col-span-5 space-y-3 text-left">
                        <p className="type-annotation text-[#0B7A6F]">Customer voice</p>
                        <h3 className="type-section text-[#10131B]">
                          Spot repeat friction early.
                        </h3>
                        <p className="text-[14px] text-[#575E6B] leading-[1.6]">
                          Log WhatsApp messages, counter remarks, or pasted notes. Group praises and
                          complaints into clear themes without storing copied Maps reviews.
                        </p>
                      </div>
                      <div className="lg:col-span-7">
                        <SentimentNetworkGraphic positive={18} neutral={6} negative={5} />
                      </div>
                    </>
                  )}

                  {previewTab === 'actions' && (
                    <>
                      <div className="lg:col-span-5 space-y-3 text-left">
                        <p className="type-annotation text-[#0B7A6F]">Growth &amp; actions</p>
                        <h3 className="type-section text-[#10131B]">
                          Turn findings into finished tasks.
                        </h3>
                        <p className="text-[14px] text-[#575E6B] leading-[1.6]">
                          Every recommendation lists effort, estimated cost, and how to judge
                          success. Convert any step into a tracked task in one click.
                        </p>
                      </div>
                      <div className="lg:col-span-7 space-y-3">
                        <ActionTimelineGraphic done={3} inProgress={2} delayed={0} total={5} />
                        <Card padding="sm" className="flex items-center justify-between gap-4">
                          <div className="text-left">
                            <div className="type-card text-[#10131B]">
                              Audit top 5 supplier bills before January reorder
                            </div>
                            <div className="text-[12.5px] text-[#575E6B] mt-0.5">
                              Low effort · 30 min · Zero ad spend
                            </div>
                          </div>
                          <Badge variant="calculated">Top step</Badge>
                        </Card>
                      </div>
                    </>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* Who It's For — 4 Bespoke Editorial Shop Photographs */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20 space-y-10">
          <Reveal>
            <div className="max-w-xl space-y-2 text-left">
              <p className="type-annotation text-[#0B7A6F]">Who it&apos;s for</p>
              <h2 className="type-page text-[#10131B]">
                Built for real storefronts and service businesses.
              </h2>
            </div>
          </Reveal>

          <StaggerGroup className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {BUSINESS_TYPES.map((item) => (
              <StaggerItem key={item.title}>
                <div className="group rounded-[12px] overflow-hidden border border-[#E7E9EE] bg-[#10131B] h-full flex flex-col">
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#18243A]">
                    {!failedImages[item.title] ? (
                      <img
                        src={item.image}
                        alt={item.alt}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [item.title]: true }))
                        }
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="w-full h-full ds-stage-midnight" aria-hidden="true" />
                    )}
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-[#10131B]/75 via-[#10131B]/10 to-transparent"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="p-4 bg-white flex-1 space-y-1 text-left">
                    <h3 className="type-card text-[#10131B]">{item.title}</h3>
                    <p className="text-[13.5px] text-[#575E6B] leading-[1.45]">{item.note}</p>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </section>

        {/* How It Works — Clean editorial hairline row */}
        <section id="how-it-works" className="bg-white border-y border-[#E7E9EE]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 space-y-10">
            <Reveal>
              <div className="max-w-xl space-y-2 text-left">
                <p className="type-annotation text-[#0B7A6F]">How it works</p>
                <h2 className="type-page text-[#10131B]">
                  Rough totals in. Clear action out.
                </h2>
              </div>
            </Reveal>

            <ol className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E7E9EE] border-y border-[#E7E9EE]">
              {STEPS.map((s) => (
                <li key={s.num} className="py-6 md:py-8 md:px-6 first:md:pl-0 last:md:pr-0 text-left space-y-2">
                  <span className="text-[13px] font-semibold ds-num text-[#0B7A6F]">{s.num}</span>
                  <h3 className="type-subsection text-[#10131B]">{s.title}</h3>
                  <p className="text-[14px] text-[#575E6B] leading-[1.55]">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Worked Example */}
        <section id="example" className="max-w-4xl mx-auto px-4 sm:px-6 py-20 space-y-6 text-left">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="space-y-1.5">
                <p className="type-annotation text-[#0B7A6F]">Worked example</p>
                <h2 className="type-page text-[#10131B]">What happened, why, and next step.</h2>
              </div>
              <Badge variant="sample">Sample data · Fictional shop</Badge>
            </div>
          </Reveal>

          <InsightCard
            defaultExpanded
            whatHappened="Sales rose ₹18,000 in December, while profit fell ₹6,200."
            whyAndAction="Expenses grew ₹24,200 (+15.5%), led by festive stock and extra weekend staff. Hold ad spend until margin recovers above 16%."
            badge={{ variant: 'sample' }}
            actionLabel="Explore this sample shop"
            onAction={onLoadSampleDemo}
            details={
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-[13.5px]">
                <div>
                  <div className="ds-label text-[#575E6B]">Evidence for</div>
                  <p className="mt-1.5 text-[#171B24]">
                    Sales ₹1,92,000 → ₹2,10,000. Expenses ₹1,56,000 → ₹1,80,200. Margin 18.8% → 14.2%.
                  </p>
                </div>
                <div>
                  <div className="ds-label text-[#575E6B]">Still to check</div>
                  <p className="mt-1.5 text-[#171B24]">
                    Whether extra stock sells at full price in January or was already discounted.
                  </p>
                </div>
                <div>
                  <div className="ds-label text-[#575E6B]">Concrete action</div>
                  <p className="mt-1.5 text-[#171B24]">
                    Pause reorders on the 5 slowest categories for 21 days and review invoices above
                    ₹15,000.
                  </p>
                </div>
              </div>
            }
          />
        </section>

        {/* Trust & Pricing */}
        <section className="bg-white border-y border-[#E7E9EE]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 space-y-20">
            <div className="space-y-8">
              <div className="max-w-xl space-y-2 text-left">
                <p className="type-annotation text-[#0B7A6F]">Trust &amp; accuracy</p>
                <h2 className="type-page text-[#10131B]">
                  Numbers stay honest. Missing facts stay blank.
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
                {[
                  {
                    Icon: Calculator,
                    title: 'Formulas for math',
                    body: 'Profit, margins, and scores use fixed formulas. AI paragraphs always carry an “AI explanation” label.',
                  },
                  {
                    Icon: Database,
                    title: 'Sources stamped with date',
                    body: 'Public directory lookups show source and date. When data is missing, we state it plainly.',
                  },
                  {
                    Icon: Lock,
                    title: 'Private by default',
                    body: 'Per-owner account isolation, no stored Maps review text, and one-click JSON export or deletion.',
                  },
                ].map(({ Icon, title, body }) => (
                  <div key={title} className="space-y-2.5 pt-4 border-t border-[#E7E9EE]">
                    <Icon className="w-5 h-5 text-[#10131B]" strokeWidth={1.75} aria-hidden="true" />
                    <h3 className="type-card text-[#10131B]">{title}</h3>
                    <p className="text-[14px] text-[#575E6B] leading-[1.55]">{body}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-8">
              <div className="max-w-xl space-y-2 text-left">
                <p className="type-annotation text-[#0B7A6F]">Pricing · Free beta</p>
                <h2 className="type-page text-[#10131B]">Start free with one shop.</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {SAAS_PLAN_LIST.map((plan) => (
                  <Card
                    key={plan.id}
                    padding="md"
                    tone={plan.id === 'free' ? 'default' : 'subtle'}
                    className="h-full flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="type-card text-[#10131B]">{plan.name}</h3>
                        <span className="text-[12px] font-medium text-[#575E6B]">
                          {plan.id === 'free' ? 'Free beta' : 'Planned'}
                        </span>
                      </div>
                      <div className="type-kpi text-[#10131B]">
                        {plan.monthlyPriceInr === 0
                          ? '₹0'
                          : `₹${plan.monthlyPriceInr.toLocaleString('en-IN')}`}
                        <span className="text-[13px] font-normal text-[#575E6B]"> / month</span>
                      </div>
                      <p className="text-[13.5px] text-[#575E6B]">{plan.tagline}</p>
                      <ul className="space-y-1.5 pt-3 border-t border-[#E7E9EE] text-[13.5px] text-[#171B24]">
                        {plan.highlights.slice(0, 4).map((h) => (
                          <li key={h} className="leading-[1.45]">
                            · {h}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <Button
                      variant={plan.id === 'free' ? 'dark' : 'secondary'}
                      fullWidth
                      onClick={() =>
                        plan.id === 'free'
                          ? handlePrimaryCta()
                          : onNavigatePath
                            ? onNavigatePath('/pricing')
                            : onNavigate?.('pricing')
                      }
                    >
                      {plan.id === 'free' ? 'Start free' : 'See details'}
                    </Button>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 py-20 space-y-6">
          <div className="space-y-1.5 text-left">
            <p className="type-annotation text-[#0B7A6F]">Questions</p>
            <h2 className="type-page text-[#10131B]">Common questions.</h2>
          </div>

          <div className="rounded-[12px] border border-[#E7E9EE] bg-white divide-y divide-[#E7E9EE]">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#F9FAFB] cursor-pointer"
                  >
                    <span className="font-display text-[14.5px] font-semibold text-[#10131B]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#575E6B] shrink-0 transition-transform duration-150 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-[14px] text-[#575E6B] leading-[1.6] text-left">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Midnight Final CTA — crisp white button so hero keeps the single Teal CTA */}
        <section className="ds-stage-midnight text-white border-t border-white/10">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 flex flex-col md:flex-row md:items-center justify-between gap-6 text-left">
            <div className="space-y-2 max-w-xl">
              <h2 className="type-report text-white">
                Check your shop&apos;s last month in two minutes.
              </h2>
              <p className="text-[14.5px] text-[#A8B0BE]">
                Start with rough totals, or explore the fictional Urban Threads shop first.
              </p>
            </div>
            <div className="shrink-0">
              <Button variant="secondary" size="lg" onClick={handlePrimaryCta}>
                <span>Check your business free</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </Button>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter onNavigate={onNavigate} onNavigatePath={onNavigatePath} />
    </div>
  );
};
