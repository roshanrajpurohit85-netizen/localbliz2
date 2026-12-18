import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Compass,
  FileSpreadsheet,
  Globe2,
  Lightbulb,
  MapPin,
  Sparkles,
  Store,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { SAAS_PLAN_LIST } from '../config/plans';
import type { AppPage } from '../types/business';
import heroBgImg from '../assets/images/hero_indian_business_1797591781220.jpg';
import retailImg from '../assets/images/industry_retail_store_1797591783086.jpg';
import restaurantImg from '../assets/images/industry_restaurant_cafe_1797591782839.jpg';
import apparelImg from '../assets/images/industry_apparel_shop_1797591809557.jpg';
import {
  ExpenseDonutChart,
  ProfitWaterfallChart,
  TrendLineChart,
  type DonutSlice,
  type WaterfallStep,
} from './charts';
import { Button } from './ds';
import { CountUpValue, MOTION_DURATIONS, MOTION_EASE, Reveal } from './motion';
import { PublicFooter } from './website/PublicFooter';
import { PublicHeader } from './website/PublicHeader';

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

const BASELINE_WATERFALL: WaterfallStep[] = [
  { label: 'Sales', amount: 210000, kind: 'start' },
  { label: 'Stock', amount: 98200, kind: 'subtract' },
  { label: 'Rent', amount: 42000, kind: 'subtract' },
  { label: 'Staff', amount: 40000, kind: 'subtract' },
  { label: 'Profit', amount: 29800, kind: 'total' },
];

const ACTION_WATERFALL: WaterfallStep[] = [
  { label: 'Sales', amount: 210000, kind: 'start' },
  { label: 'Stock', amount: 86200, kind: 'subtract' },
  { label: 'Rent', amount: 42000, kind: 'subtract' },
  { label: 'Staff', amount: 36000, kind: 'subtract' },
  { label: 'Profit', amount: 45800, kind: 'total' },
];

const BASELINE_DONUT: DonutSlice[] = [
  { label: 'Stock', amount: 98200, color: '#D49A56' },
  { label: 'Rent', amount: 42000, color: '#16B8A6' },
  { label: 'Staff', amount: 40000, color: '#4B647F' },
];

const ACTION_DONUT: DonutSlice[] = [
  { label: 'Stock', amount: 86200, color: '#D49A56' },
  { label: 'Rent', amount: 42000, color: '#16B8A6' },
  { label: 'Staff', amount: 36000, color: '#4B647F' },
];

const SAMPLE_TREND_BASELINE = [
  { label: 'Sep 2026', revenue: 178000, expenses: 141000, profit: 37000 },
  { label: 'Oct 2026', revenue: 185000, expenses: 148000, profit: 37000 },
  { label: 'Nov 2026', revenue: 192000, expenses: 156000, profit: 36000 },
  { label: 'Dec 2026', revenue: 210000, expenses: 180200, profit: 29800 },
];

const SAMPLE_TREND_ACTION = [
  { label: 'Sep 2026', revenue: 178000, expenses: 141000, profit: 37000 },
  { label: 'Oct 2026', revenue: 185000, expenses: 148000, profit: 37000 },
  { label: 'Nov 2026', revenue: 192000, expenses: 156000, profit: 36000 },
  { label: 'Dec 2026', revenue: 210000, expenses: 164200, profit: 45800 },
];

const INDUSTRY_CARDS = [
  {
    title: 'Retail and grocery',
    insight: 'Protect thin daily margins when bulk restocking and supplier bills fluctuate.',
    image: retailImg,
    alt: 'Neatly stocked independent Indian grocery and general merchandise shop with warm daylight',
    fallbackBg: 'from-[#1B2B3A] to-[#0C1420]',
  },
  {
    title: 'Restaurants and cafés',
    insight: 'Watch food cost share, rent pressure, and weekend staffing side by side.',
    image: restaurantImg,
    alt: 'Warm wooden counter inside an independent Indian specialty café and neighborhood restaurant',
    fallbackBg: 'from-[#2A2622] to-[#0C1420]',
  },
  {
    title: 'Clothing and apparel',
    insight: 'Spot slow-moving inventory, festive stock build-up, and discount drift early.',
    image: apparelImg,
    alt: 'Organized racks of cotton and handloom garments inside an independent Indian clothing boutique',
    fallbackBg: 'from-[#1E2A36] to-[#0C1420]',
  },
];

const DATA_SOURCES = [
  {
    name: 'Google Places API',
    detail: 'Public nearby listings and ratings on search',
    Icon: MapPin,
  },
  {
    name: 'Google Geocoding API',
    detail: 'Exact neighbourhood and city area boundaries',
    Icon: Compass,
  },
  {
    name: 'OpenStreetMap',
    detail: 'Overpass and Nominatim directory fallback',
    Icon: Globe2,
  },
  {
    name: 'Owner CSV & Ledger',
    detail: 'Your uploaded spreadsheets and manual totals',
    Icon: FileSpreadsheet,
  },
  {
    name: 'Gemini AI (server-side)',
    detail: 'Plain-English explanations from calculated math',
    Icon: Sparkles,
  },
];

const FAQS = [
  {
    q: 'Do I need accounting software or Tally to start?',
    a: 'No. Enter one month of rough totals for sales, stock, rent, and staff in two minutes, or upload a simple CSV file.',
  },
  {
    q: 'Are calculations done by AI or exact formulas?',
    a: 'Profit, margin, expense share, break-even, and health score use deterministic formulas. AI is only used to explain calculated figures in plain language.',
  },
  {
    q: 'Can I explore before entering my own numbers?',
    a: 'Yes. Choose Explore sample business to inspect Urban Threads, a fictional clothing store clearly marked as illustrative data. You can clear it in one click.',
  },
  {
    q: 'Where does local competitor information come from?',
    a: 'Public listings fetched on demand from Google Places (with OpenStreetMap fallback), filtered strictly to your selected area boundary and stamped with the retrieval date.',
  },
  {
    q: 'Do you store Google Maps customer reviews?',
    a: 'No. Public review snippets stay inside your active browser session and are never saved to your database or sent to the AI assistant.',
  },
  {
    q: 'Is my financial data private?',
    a: 'Before signing in, records remain in your browser. After signing in with Google, data is isolated to your account with one-click JSON export or deletion.',
  },
];

function formatInr(n: number): string {
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartAnalysis,
  onNavigate,
  onNavigatePath,
  isAuthenticated,
  hasSavedProfile,
  onOpenDashboard,
  onLoadSampleDemo,
}) => {
  const reduced = Boolean(useReducedMotion());
  const [demoMode, setDemoMode] = useState<'baseline' | 'action'>('baseline');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [isDesktop, setIsDesktop] = useState(false);

  const howRef = useRef<HTMLDivElement | null>(null);
  const howInView = useInView(howRef, { once: true, amount: 0.2 });

  const heroX = useMotionValue(0);
  const heroY = useMotionValue(0);
  const smoothHeroX = useSpring(heroX, { stiffness: 120, damping: 24, mass: 0.65 });
  const smoothHeroY = useSpring(heroY, { stiffness: 120, damping: 24, mass: 0.65 });
  const heroRotateY = useTransform(smoothHeroX, [-0.5, 0.5], [-1.6, 1.6]);
  const heroRotateX = useTransform(smoothHeroY, [-0.5, 0.5], [1.6, -1.6]);

  useEffect(() => {
    const check = () => setIsDesktop(window.innerWidth >= 1024);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const handleHeroPointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDesktop || reduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    heroX.set((e.clientX - rect.left) / rect.width - 0.5);
    heroY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleHeroPointerLeave = () => {
    heroX.set(0);
    heroY.set(0);
  };

  const handlePrimaryCta = () => {
    if (isAuthenticated && hasSavedProfile) onOpenDashboard();
    else onStartAnalysis();
  };

  const isAction = demoMode === 'action';

  return (
    <div className="min-h-screen bg-[#F5F6F2] text-[#17222D] flex flex-col">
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
        {/* ================================================================
            1. HERO — Cinematic #0C1420 stage, 5/7 split, Stitch composition
               (No preserve-3d — clean z-index + shadow depth avoids clipping)
           ================================================================ */}
        <section className="relative overflow-hidden bg-[#0C1420] text-[#F5F6F2] border-b border-[#26313D]/70">
          {/* Atmospheric background textures */}
          <div className="pointer-events-none absolute inset-0 hero-grid-bg" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-0 hero-radial-teal" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-0 hero-noise" aria-hidden="true" />

          <div className="relative max-w-[1280px] mx-auto px-5 sm:px-7 lg:px-9 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
            {/* Left column (5 cols) */}
            <div className="lg:col-span-5 text-left flex flex-col items-start">
              <motion.div
                initial={reduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: MOTION_DURATIONS.card, delay: 0, ease: MOTION_EASE }}
                className="inline-flex items-center gap-2 rounded-full border border-[#26313D] bg-[#111C2B]/85 px-3.5 py-1.5"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#16B8A6] shrink-0" aria-hidden="true" />
                <span className="font-mono text-[10.5px] font-medium tracking-[0.09em] uppercase text-[#16B8A6]">
                  FOR INDEPENDENT INDIAN BUSINESSES
                </span>
              </motion.div>

              <motion.h1
                initial={reduced ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: MOTION_DURATIONS.large, delay: 0, ease: MOTION_EASE }}
                className="type-hero text-[#F5F6F2] max-w-[520px] mt-6"
              >
                Know why your shop&apos;s profit moved.
              </motion.h1>

              <motion.p
                initial={reduced ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: MOTION_DURATIONS.card, delay: 0.12, ease: MOTION_EASE }}
                className="font-sans text-[16px] sm:text-[17px] leading-[1.6] text-[#A1ACBB] max-w-[460px] mt-5"
              >
                LocalBiz AI turns your shop&apos;s sales, expenses, and local competitors into clear
                monthly profit decisions.
              </motion.p>

              <motion.div
                initial={reduced ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: MOTION_DURATIONS.card, delay: 0.2, ease: MOTION_EASE }}
                className="flex flex-wrap items-center gap-3 mt-8"
              >
                <button
                  type="button"
                  onClick={handlePrimaryCta}
                  className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-[8px] bg-[#16B8A6] text-[#00201C] font-sans text-[14.5px] font-semibold cursor-pointer transition-[transform,background-color,box-shadow] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-[2px] hover:bg-[#1BC4B1] hover:shadow-[0_10px_26px_rgba(22,184,166,0.3)] active:scale-[0.98]"
                >
                  <span>Open your workspace</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onLoadSampleDemo}
                  className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-[8px] bg-[#111C2B] border border-[#26313D] text-[#F5F6F2] font-sans text-[14.5px] font-medium cursor-pointer transition-[transform,background-color,border-color] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-[2px] hover:bg-[#182538] hover:border-[#3A4A5E] active:scale-[0.98]"
                >
                  <span>View sample shop</span>
                </button>
              </motion.div>

              {/* Honest factual product pillars (zero fabricated traction counts) */}
              <motion.div
                initial={reduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: MOTION_DURATIONS.card, delay: 0.3, ease: MOTION_EASE }}
                className="w-full max-w-[460px] grid grid-cols-3 gap-5 pt-7 mt-9 border-t border-[#26313D]"
              >
                <div>
                  <div className="font-mono text-[19px] sm:text-[21px] font-semibold text-[#F5F6F2] tracking-[-0.02em] tabular-nums">
                    3 min
                  </div>
                  <div className="text-[12px] text-[#A1ACBB] mt-1 leading-snug">
                    First monthly snapshot
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[19px] sm:text-[21px] font-semibold text-[#16B8A6] tracking-[-0.02em] tabular-nums">
                    100%
                  </div>
                  <div className="text-[12px] text-[#A1ACBB] mt-1 leading-snug">
                    Formula-driven math
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[19px] sm:text-[21px] font-semibold text-[#D49A56] tracking-[-0.02em]">
                    Zero
                  </div>
                  <div className="text-[12px] text-[#A1ACBB] mt-1 leading-snug">
                    Fabricated listings
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Right column (7 cols) — Interactive Stitch dashboard preview over warm shop photo */}
            <div
              className="lg:col-span-7 w-full [perspective:1400px]"
              onMouseMove={handleHeroPointerMove}
              onMouseLeave={handleHeroPointerLeave}
            >
              <motion.div
                style={isDesktop && !reduced ? { rotateX: heroRotateX, rotateY: heroRotateY } : undefined}
                initial={reduced ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: MOTION_DURATIONS.heroVisual, ease: MOTION_EASE }}
                className="relative w-full rounded-[22px] bg-[#0F1926] border border-[#26313D] p-5 sm:p-6 shadow-[0_24px_48px_-12px_rgba(4,9,17,0.65)] overflow-hidden text-left"
              >
                {!failedImages['hero-bg'] && (
                  <img
                    src={heroBgImg}
                    alt=""
                    aria-hidden="true"
                    onError={() => setFailedImages((prev) => ({ ...prev, 'hero-bg': true }))}
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-[0.22]"
                  />
                )}
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#0C1420]/90 via-[#0C1420]/76 to-[#0C1420]/60"
                  aria-hidden="true"
                />

                <div className="relative z-10 grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
                  {/* Top-left: Main Urban Threads summary + 4M sparkline */}
                  <motion.div
                    initial={reduced ? false : { opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: MOTION_DURATIONS.card, delay: 0.14, ease: MOTION_EASE }}
                    className="sm:col-span-8 rounded-[16px] bg-[#0E1824]/92 backdrop-blur-sm border border-[#26313D] p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2.5">
                      <div className="space-y-1">
                        <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.09em] text-[#16B8A6]">
                          SAMPLE DATA · CLOTHING SHOP
                        </div>
                        <div className="text-[15.5px] font-semibold text-[#F5F6F2] leading-tight">
                          Urban Threads · Dec 2026
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-4 text-[11.5px] font-medium"
                        role="tablist"
                        aria-label="Hero preview mode"
                      >
                        {(
                          [
                            { id: 'baseline', label: 'Current baseline' },
                            { id: 'action', label: 'With top action' },
                          ] as const
                        ).map((tab) => {
                          const on = demoMode === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              role="tab"
                              aria-selected={on}
                              onClick={() => setDemoMode(tab.id)}
                              className={`pb-1.5 border-b-2 transition-colors duration-[160ms] cursor-pointer whitespace-nowrap ${
                                on
                                  ? 'border-[#16B8A6] text-[#F5F6F2]'
                                  : 'border-transparent text-[#A1ACBB] hover:text-[#F5F6F2]'
                              }`}
                            >
                              {tab.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-[11px] bg-[#0B131E]/90 border border-[#26313D] px-3.5 sm:px-4 py-3 min-w-0">
                        <div className="text-[11px] text-[#A1ACBB] leading-tight">Monthly Sales</div>
                        <div className="font-mono text-[18px] lg:text-[17px] xl:text-[21px] font-semibold text-[#F5F6F2] tracking-[-0.02em] tabular-nums mt-1.5 whitespace-nowrap">
                          ₹2,10,000
                        </div>
                      </div>
                      <div className="rounded-[11px] bg-[#0B131E]/90 border border-[#26313D] px-3.5 sm:px-4 py-3 min-w-0">
                        <div className="text-[11px] text-[#A1ACBB] leading-tight">Operating Profit</div>
                        <div className="font-mono text-[18px] lg:text-[17px] xl:text-[21px] font-semibold text-[#16B8A6] tracking-[-0.02em] tabular-nums mt-1.5 whitespace-nowrap">
                          <CountUpValue
                            value={isAction ? 45800 : 29800}
                            format={formatInr}
                            sessionKey="landing-hero-profit"
                            durationMs={750}
                            animateOnChange
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 text-[10.5px] text-[#A1ACBB] mb-2">
                        <span>Sales vs. Expenses (4M)</span>
                        <span className="inline-flex items-center gap-3">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-[#16B8A6]" aria-hidden="true" />
                            Sales
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-[#D49A56]" aria-hidden="true" />
                            Expenses
                          </span>
                        </span>
                      </div>

                      <svg
                        viewBox="0 0 320 56"
                        className="w-full h-[56px] overflow-visible block"
                        role="img"
                        aria-label="Four-month sales versus expenses trend for Urban Threads sample shop"
                      >
                        <defs>
                          <linearGradient id="heroSparkArea" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#16B8A6" stopOpacity="0.22" />
                            <stop offset="100%" stopColor="#16B8A6" stopOpacity="0" />
                          </linearGradient>
                          <clipPath id="heroSparkClip">
                            <motion.rect
                              x="0"
                              y="0"
                              height="60"
                              initial={reduced ? { width: 324 } : { width: 0 }}
                              animate={{ width: 324 }}
                              transition={{ duration: MOTION_DURATIONS.line, delay: 0.25, ease: MOTION_EASE }}
                            />
                          </clipPath>
                        </defs>
                        {[14, 30, 46].map((y) => (
                          <line
                            key={y}
                            x1="0"
                            y1={y}
                            x2="320"
                            y2={y}
                            stroke="rgba(255,255,255,0.06)"
                            strokeWidth="1"
                          />
                        ))}
                        <g clipPath="url(#heroSparkClip)">
                          <path
                            d="M 4 38 L 108 32 L 212 26 L 312 10 L 312 52 L 4 52 Z"
                            fill="url(#heroSparkArea)"
                          />
                          <path
                            d="M 4 38 L 108 32 L 212 26 L 312 10"
                            fill="none"
                            stroke="#16B8A6"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <circle cx="312" cy="10" r="3" fill="#16B8A6" />
                          <motion.path
                            d={
                              isAction
                                ? 'M 4 46 L 108 42 L 212 37 L 312 33'
                                : 'M 4 46 L 108 42 L 212 37 L 312 27'
                            }
                            animate={{
                              d: isAction
                                ? 'M 4 46 L 108 42 L 212 37 L 312 33'
                                : 'M 4 46 L 108 42 L 212 37 L 312 27',
                            }}
                            transition={{ duration: MOTION_DURATIONS.normal, ease: MOTION_EASE }}
                            fill="none"
                            stroke="#D49A56"
                            strokeWidth="1.75"
                            strokeDasharray="4 3"
                            strokeLinecap="round"
                          />
                          <motion.circle
                            cx="312"
                            cy={isAction ? 33 : 27}
                            animate={{ cy: isAction ? 33 : 27 }}
                            transition={{ duration: MOTION_DURATIONS.normal, ease: MOTION_EASE }}
                            r="3"
                            fill="#D49A56"
                          />
                        </g>
                      </svg>
                    </div>
                  </motion.div>

                  {/* Top-right: Crisp white profit alert card */}
                  <motion.div
                    initial={reduced ? false : { opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: MOTION_DURATIONS.card, delay: 0.24, ease: MOTION_EASE }}
                    className="sm:col-span-4 self-start rounded-[16px] bg-white text-[#17222D] p-4 sm:p-5 shadow-[0_18px_40px_rgba(3,7,14,0.45)] flex flex-col justify-between min-h-[212px]"
                  >
                    <div>
                      <div
                        className={`inline-flex items-center gap-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em] ${
                          isAction ? 'text-[#006B5F]' : 'text-[#835416]'
                        }`}
                      >
                        {isAction ? (
                          <TrendingUp className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                        ) : (
                          <TrendingDown className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                        )}
                        <span>{isAction ? 'ESTIMATED LIFT' : 'PROFIT ALERT'}</span>
                      </div>
                      <div className="text-[15px] font-semibold text-[#0C1420] leading-[1.3] mt-2 tabular-nums">
                        {isAction ? '+₹16,000 vs baseline' : '−₹6,200 vs Nov (−17.2%)'}
                      </div>
                      <p className="text-[11.5px] text-[#545F6C] leading-[1.45] mt-2">
                        {isAction
                          ? '21.8% operating margin after pausing slow stock reorders and overtime.'
                          : '14.2% operating margin on ₹2,10,000 sales due to stock restocking.'}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-[#E2E5DF] flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono font-semibold text-[#0C1420] tabular-nums">
                        {isAction ? '₹45,800' : '₹29,800'}
                      </span>
                      <span className="font-semibold text-[#006B5F]">Net profit</span>
                    </div>
                  </motion.div>

                  {/* Bottom-left: Profit Movement Waterfall */}
                  <motion.div
                    initial={reduced ? false : { opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: MOTION_DURATIONS.card, delay: 0.3, ease: MOTION_EASE }}
                    className="sm:col-span-7 rounded-[16px] bg-[#0E1824]/92 backdrop-blur-sm border border-[#26313D] p-4 sm:p-5"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span className="text-[13.5px] font-semibold text-[#F5F6F2]">
                        Profit Movement Waterfall
                      </span>
                      <span className="font-mono text-[11px] font-medium text-[#16B8A6] tabular-nums">
                        {isAction ? '21.8% Margin' : '14.2% Margin'}
                      </span>
                    </div>
                    <ProfitWaterfallChart
                      steps={isAction ? ACTION_WATERFALL : BASELINE_WATERFALL}
                      currency="INR"
                      height={152}
                      compact
                      theme="dark"
                    />
                  </motion.div>

                  {/* Bottom-right: One clear next step */}
                  <motion.div
                    initial={reduced ? false : { opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: MOTION_DURATIONS.card, delay: 0.38, ease: MOTION_EASE }}
                    className="sm:col-span-5 rounded-[16px] bg-[#0E1824]/92 backdrop-blur-sm border border-[#D49A56]/35 p-4 sm:p-5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="inline-flex items-center gap-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em] text-[#D49A56]">
                        <Lightbulb className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                        <span>ONE CLEAR NEXT STEP</span>
                      </div>
                      <p className="text-[14.5px] font-semibold text-[#F5F6F2] leading-snug mt-2">
                        Trim slow-moving stock
                      </p>
                      <p className="text-[12px] text-[#A1ACBB] leading-[1.5] mt-2">
                        Pausing ₹12,000 in slow stock reorders and ₹4,000 in overtime keeps more cash.
                      </p>
                    </div>
                    <div className="mt-5 pt-3 border-t border-[#26313D] flex items-center justify-between gap-2">
                      <span className="font-mono text-[11.5px] font-semibold text-[#16B8A6] tabular-nums">
                        +₹16,000 est.
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setDemoMode('action');
                          document.querySelector('#example')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="text-[11.5px] font-semibold text-[#F5F6F2] underline underline-offset-4 hover:text-[#16B8A6] transition-colors duration-[160ms] cursor-pointer"
                      >
                        Simulate Action
                      </button>
                    </div>
                  </motion.div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ================================================================
            1B. THREE LENSES — Dark editorial value strip (Stitch 01)
           ================================================================ */}
        <section className="bg-[#0C1420] text-[#F5F6F2] border-b border-[#26313D] py-16 lg:py-20">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-7 lg:px-9 space-y-10">
            <Reveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 text-left">
              <div className="space-y-2.5 max-w-xl">
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.09em] text-[#16B8A6]">
                  DESIGNED FOR OWNERS, NOT ACCOUNTANTS
                </p>
                <h2 className="type-section-display text-[#F5F6F2]">
                  Three lenses on every rupee.
                </h2>
              </div>
              <p className="text-[14.5px] text-[#A1ACBB] leading-[1.6] max-w-md">
                Enter monthly totals directly or import a simple CSV spreadsheet — every margin,
                ratio, and break-even line is calculated cleanly in code.
              </p>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-left">
              {[
                {
                  title: 'True Operating Profit',
                  body: 'Track monthly gross sales alongside stock, rent, payroll, and operating expenses in one calm view.',
                  Icon: Wallet,
                  iconTone: 'bg-[#003731] border-[#16B8A6]/30 text-[#16B8A6]',
                },
                {
                  title: 'Hyperlocal Market Radar',
                  body: 'Inspect verified nearby listings, public ratings, and saved customer notes strictly inside your area boundary.',
                  Icon: Store,
                  iconTone: 'bg-[#2B1700] border-[#D49A56]/30 text-[#D49A56]',
                },
                {
                  title: 'Conversational AI Advisor',
                  body: 'Ask plain questions about margin dips, inventory spend, or cash flow and get grounded, numeric answers.',
                  Icon: Sparkles,
                  iconTone: 'bg-[#003731] border-[#16B8A6]/30 text-[#16B8A6]',
                },
              ].map(({ title, body, Icon, iconTone }, idx) => (
                <motion.div
                  key={title}
                  initial={reduced ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: MOTION_DURATIONS.card, delay: idx * 0.08, ease: MOTION_EASE }}
                  className="rounded-[16px] border border-[#26313D] bg-[#111C2B] p-6 space-y-4 hover:-translate-y-[3px] hover:border-[#344558] transition-[transform,border-color] duration-[180ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                >
                  <div className={`w-10 h-10 rounded-[10px] border inline-flex items-center justify-center ${iconTone}`}>
                    <Icon className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-[17px] font-semibold text-[#F5F6F2] leading-snug">{title}</h3>
                    <p className="text-[14px] text-[#A1ACBB] leading-[1.6]">{body}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================
            2. HOW IT WORKS — 3 distinct illustrated stages + animated SVG line
           ================================================================ */}
        <section id="how-it-works" className="bg-[#F5F6F2] py-20 lg:py-24">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-7 lg:px-9 space-y-12">
            <Reveal className="max-w-2xl text-left space-y-3">
              <p className="type-label text-[#0C7A6E]">HOW IT WORKS</p>
              <h2 className="type-section-display text-[#17222D]">
                From business numbers to better decisions.
              </h2>
              <p className="text-[16px] text-[#566374] leading-[1.6]">
                Understand what changed, identify the reason and decide what to do next.
              </p>
            </Reveal>

            <div ref={howRef} className="relative">
              {/* Connecting teal horizontal SVG line on desktop */}
              <svg
                className="hidden lg:block pointer-events-none absolute top-[108px] left-[16%] w-[68%] h-4 z-0 overflow-visible"
                viewBox="0 0 800 16"
                fill="none"
                aria-hidden="true"
              >
                <line
                  x1="0"
                  y1="8"
                  x2="800"
                  y2="8"
                  stroke="#D4DCD6"
                  strokeWidth="1.5"
                  strokeDasharray="4 6"
                />
                <motion.line
                  x1="0"
                  y1="8"
                  x2="800"
                  y2="8"
                  stroke="#16B8A6"
                  strokeWidth="2"
                  strokeLinecap="round"
                  initial={reduced ? { pathLength: 1 } : { pathLength: 0 }}
                  animate={reduced || howInView ? { pathLength: 1 } : { pathLength: 0 }}
                  transition={{ duration: MOTION_DURATIONS.line, ease: MOTION_EASE }}
                />
              </svg>

              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Stage 1: Browser-like monthly entry form */}
                <motion.div
                  initial={reduced ? false : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: MOTION_DURATIONS.card, delay: 0, ease: MOTION_EASE }}
                  className="rounded-[18px] border border-[#E3E8E3] bg-white p-6 ds-elevation-sm flex flex-col justify-between gap-6 text-left card-lifted-hover"
                >
                  <div className="rounded-[12px] border border-[#E3E8E3] bg-[#F5F6F2] p-4 space-y-3" aria-hidden="true">
                    <div className="flex items-center gap-1.5 pb-2 border-b border-[#E3E8E3]">
                      <span className="w-2 h-2 rounded-full bg-[#D4DCD6]" />
                      <span className="w-2 h-2 rounded-full bg-[#D4DCD6]" />
                      <span className="w-2 h-2 rounded-full bg-[#16B8A6]" />
                      <span className="ml-2 font-mono text-[10px] text-[#687586]">monthly-entry</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        { label: 'Sales', val: '₹2,10,000' },
                        { label: 'Inventory', val: '₹98,200' },
                        { label: 'Rent', val: '₹42,000' },
                        { label: 'Staff', val: '₹40,000' },
                      ].map((field) => (
                        <div key={field.label} className="rounded-[8px] bg-white border border-[#E3E8E3] px-2.5 py-2">
                          <div className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-[#687586]">
                            {field.label}
                          </div>
                          <div className="text-[13px] font-semibold text-[#17222D] tabular-nums mt-0.5">
                            {field.val}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <span className="font-mono text-[11px] font-medium text-[#0C7A6E]">01 — ENTER</span>
                    <h3 className="type-card text-[#17222D]">Add monthly figures</h3>
                    <p className="text-[14.5px] text-[#566374] leading-[1.6]">
                      Record rough totals for sales, stock, rent, and staff in two minutes, or import
                      an existing CSV sheet.
                    </p>
                  </div>
                </motion.div>

                {/* Stage 2: Animated mini waterfall */}
                <motion.div
                  initial={reduced ? false : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: MOTION_DURATIONS.card, delay: 0.14, ease: MOTION_EASE }}
                  className="rounded-[18px] border border-[#E3E8E3] bg-white p-6 ds-elevation-sm flex flex-col justify-between gap-6 text-left card-lifted-hover"
                >
                  <div className="rounded-[12px] border border-[#E3E8E3] bg-[#F5F6F2] p-4 flex flex-col justify-between h-[170px]" aria-hidden="true">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-[#566374]">
                        Profit bridge
                      </span>
                      <span className="font-mono text-[10px] text-[#0C7A6E]">Calculated</span>
                    </div>
                    <div className="grid grid-cols-5 gap-2 items-end h-[108px] pt-2">
                      {[
                        { h: '92%', mb: '0%', color: '#172538', label: 'Sal' },
                        { h: '44%', mb: '48%', color: '#D49A56', label: 'Stk' },
                        { h: '20%', mb: '28%', color: '#D49A56', label: 'Rnt' },
                        { h: '16%', mb: '12%', color: '#D49A56', label: 'Stf' },
                        { h: '20%', mb: '0%', color: '#16B8A6', label: 'Prf' },
                      ].map((bar, i) => (
                        <div key={bar.label} className="flex flex-col items-center justify-end h-full gap-1.5">
                          <div className="relative w-full flex-1 flex items-end">
                            <motion.div
                              className="w-full rounded-[4px]"
                              style={{ backgroundColor: bar.color, marginBottom: bar.mb }}
                              initial={reduced ? { height: bar.h } : { height: '0%' }}
                              animate={reduced || howInView ? { height: bar.h } : { height: '0%' }}
                              transition={{ duration: MOTION_DURATIONS.card, delay: 0.22 + i * 0.06, ease: MOTION_EASE }}
                            />
                          </div>
                          <span className="font-mono text-[9.5px] text-[#687586]">{bar.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <span className="font-mono text-[11px] font-medium text-[#0C7A6E]">02 — DIAGNOSE</span>
                    <h3 className="type-card text-[#17222D]">See what moved profit</h3>
                    <p className="text-[14.5px] text-[#566374] leading-[1.6]">
                      Exact formulas map every rupee from sales through each cost line so you see
                      where margin widened or tightened.
                    </p>
                  </div>
                </motion.div>

                {/* Stage 3: Recommendation card with highlighted action */}
                <motion.div
                  initial={reduced ? false : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: MOTION_DURATIONS.card, delay: 0.28, ease: MOTION_EASE }}
                  className="rounded-[18px] border border-[#E3E8E3] bg-white p-6 ds-elevation-sm flex flex-col justify-between gap-6 text-left card-lifted-hover"
                >
                  <div className="rounded-[12px] border border-[#22354A] bg-[#0C1420] p-4 flex flex-col justify-between h-[170px]" aria-hidden="true">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#16B8A6]">
                        Priority action
                      </span>
                      <span className="font-mono text-[10px] text-[#AEBBC8]">30 min</span>
                    </div>
                    <p className="text-[14px] font-medium text-[#F5F6F2] leading-[1.4]">
                      Pause reorders on the 5 slowest-moving SKUs before next supplier cycle.
                    </p>
                    <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#0C1420] bg-[#16B8A6] px-3 py-1.5 rounded-[7px] w-fit">
                      <span>Track task</span>
                      <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <span className="font-mono text-[11px] font-medium text-[#0C7A6E]">03 — ACT</span>
                    <h3 className="type-card text-[#17222D]">Take one concrete step</h3>
                    <p className="text-[14.5px] text-[#566374] leading-[1.6]">
                      Move straight from the diagnosis to a prioritized action, compare nearby
                      competitors, and track progress next month.
                    </p>
                  </div>
                </motion.div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            3. INDUSTRY SHOWCASE — 3 large 4:3 photographic cards
           ================================================================ */}
        <section className="bg-white border-y border-[#E2E5DF] py-20 lg:py-24">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-7 lg:px-9 space-y-12">
            <Reveal className="max-w-2xl text-left space-y-3">
              <p className="type-label text-[#0C7A6E]">WHO IT SERVES</p>
              <h2 className="type-section-display text-[#17222D]">
                Built around the reality of independent businesses.
              </h2>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {INDUSTRY_CARDS.map((card, idx) => (
                <motion.button
                  key={card.title}
                  type="button"
                  onClick={handlePrimaryCta}
                  initial={reduced ? false : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: MOTION_DURATIONS.card, delay: idx * 0.08, ease: MOTION_EASE }}
                  className="group relative aspect-[4/3] w-full rounded-[18px] overflow-hidden border border-[#E3E8E3] text-left cursor-pointer transition-transform duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1"
                >
                  {!failedImages[card.title] ? (
                    <img
                      src={card.image}
                      alt={card.alt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [card.title]: true }))
                      }
                      className="w-full h-full object-cover transition-transform duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035]"
                    />
                  ) : (
                    <div
                      className={`w-full h-full bg-gradient-to-br ${card.fallbackBg}`}
                      aria-hidden="true"
                    />
                  )}
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0C1420]/92 via-[#0C1420]/35 to-transparent"
                    aria-hidden="true"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-6 flex items-end justify-between gap-4">
                    <div className="space-y-1.5">
                      <h3 className="text-[21px] font-semibold text-[#F5F6F2] leading-tight">
                        {card.title}
                      </h3>
                      <p className="text-[14px] text-[#DCE3EB] leading-[1.45] max-w-[34ch]">
                        {card.insight}
                      </p>
                    </div>
                    <span className="w-9 h-9 rounded-[9px] bg-white/15 border border-white/25 text-[#F5F6F2] inline-flex items-center justify-center shrink-0 transition-transform duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1">
                      <ArrowRight className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================
            4. PRODUCT DEMONSTRATION — Dark #0C1420 split + animated toggle
           ================================================================ */}
        <section
          id="example"
          className="relative overflow-hidden bg-[#0C1420] text-[#F5F6F2] py-20 lg:py-28 border-b border-[#26313D]"
        >
          <div className="pointer-events-none absolute inset-0 hero-radial-teal" aria-hidden="true" />

          <div className="relative max-w-[1280px] mx-auto px-5 sm:px-7 lg:px-9 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left controls */}
            <Reveal className="lg:col-span-5 space-y-6 text-left">
              <p className="type-label text-[#16B8A6]">INTERACTIVE EXAMPLE</p>
              <h2 className="type-section-display text-[#F5F6F2]">
                See the story behind your numbers.
              </h2>
              <p className="text-[16px] text-[#AEBBC8] leading-[1.6]">
                Compare Urban Threads&apos; December baseline against trimming slow reorders and
                excess weekend overtime. Every figure updates from fixed formulas.
              </p>

              {/* Toggle */}
              <div
                role="tablist"
                aria-label="Sample scenario"
                className="inline-flex p-1.5 rounded-[12px] bg-[#111C2B] border border-[#22354A]"
              >
                {(
                  [
                    { id: 'baseline', label: 'Current baseline' },
                    { id: 'action', label: 'With top action' },
                  ] as const
                ).map((tab) => {
                  const active = demoMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setDemoMode(tab.id)}
                      className={`relative px-4 py-2.5 rounded-[9px] text-[14px] font-semibold cursor-pointer transition-colors duration-200 ${
                        active ? 'text-[#0C1420]' : 'text-[#AEBBC8] hover:text-[#F5F6F2]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="landing-demo-pill"
                          transition={{ duration: MOTION_DURATIONS.normal, ease: MOTION_EASE }}
                          className="absolute inset-0 rounded-[9px] bg-[#16B8A6]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Active headline metric */}
              <div className="rounded-[16px] bg-[#111C2B] border border-[#22354A] p-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#929CA5]">
                    {isAction ? 'Illustrative estimate' : 'December 2026 baseline'}
                  </span>
                  <span className="font-mono text-[11px] text-[#16B8A6] tabular-nums">
                    {isAction ? '21.8% margin' : '14.2% margin'}
                  </span>
                </div>
                <div className="flex items-baseline gap-4">
                  <span className="font-mono text-[34px] font-semibold tracking-[-0.03em] text-[#F5F6F2] tabular-nums leading-none">
                    <CountUpValue
                      value={isAction ? 45800 : 29800}
                      format={formatInr}
                      sessionKey="landing-demo-profit"
                      durationMs={750}
                      animateOnChange
                    />
                  </span>
                  <span className={`text-[13.5px] font-medium tabular-nums ${isAction ? 'text-[#16B8A6]' : 'text-[#D49A56]'}`}>
                    {isAction ? '+₹16,000 illustrative lift' : '−₹6,200 vs Nov (−17.2%)'}
                  </span>
                </div>
                <p className="text-[13.5px] text-[#AEBBC8] leading-[1.5]">
                  {isAction
                    ? 'Pausing ₹12,000 of slow stock reorders and ₹4,000 of extra overtime restores margin without raising prices.'
                    : 'Sales rose ₹18,000 in December, while stock purchases and extra weekend staff added ₹24,200.'}
                </p>
              </div>

              <p className="font-mono text-[11px] text-[#929CA5]">
                Illustrative data · Fictional sample shop (Urban Threads)
              </p>
            </Reveal>

            {/* Right layered realistic dashboard preview */}
            <Reveal delay={0.1} className="lg:col-span-7">
              <div className="rounded-[20px] bg-[#111C2B] border border-[#22354A] p-5 sm:p-6 shadow-[0_28px_70px_rgba(4,9,16,0.5)] space-y-5 text-left">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
                  <div>
                    <div className="text-[14.5px] font-semibold text-[#F5F6F2]">
                      Urban Threads · Workspace preview
                    </div>
                    <div className="font-mono text-[10.5px] text-[#929CA5]">
                      Sep – Dec 2026 · Sample business
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onLoadSampleDemo}
                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#16B8A6] hover:underline cursor-pointer"
                  >
                    <span>Open full sample</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                {/* Trend line */}
                <motion.div
                  initial={reduced ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{ duration: MOTION_DURATIONS.card, delay: 0, ease: MOTION_EASE }}
                  className="rounded-[14px] bg-[#0C1420]/70 border border-white/[0.06] p-4"
                >
                  <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#AEBBC8] mb-2">
                    Revenue vs expenses trend
                  </div>
                  <TrendLineChart
                    data={isAction ? SAMPLE_TREND_ACTION : SAMPLE_TREND_BASELINE}
                    currency="INR"
                    height={176}
                    showPeriodToggle={false}
                    showProfit={false}
                    theme="dark"
                  />
                </motion.div>

                {/* Bottom row: Waterfall + Expense Donut */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <motion.div
                    initial={reduced ? false : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.12 }}
                    transition={{ duration: MOTION_DURATIONS.card, delay: 0.08, ease: MOTION_EASE }}
                    className="md:col-span-7 rounded-[14px] bg-[#0C1420]/70 border border-white/[0.06] p-4"
                  >
                    <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#AEBBC8] mb-2">
                      Profit movement
                    </div>
                    <ProfitWaterfallChart
                      steps={isAction ? ACTION_WATERFALL : BASELINE_WATERFALL}
                      currency="INR"
                      height={170}
                      compact
                      theme="dark"
                    />
                  </motion.div>
                  <motion.div
                    initial={reduced ? false : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.12 }}
                    transition={{ duration: MOTION_DURATIONS.card, delay: 0.16, ease: MOTION_EASE }}
                    className="md:col-span-5 rounded-[14px] bg-[#0C1420]/70 border border-white/[0.06] p-4"
                  >
                    <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#AEBBC8] mb-2">
                      Expense split
                    </div>
                    <ExpenseDonutChart
                      slices={isAction ? ACTION_DONUT : BASELINE_DONUT}
                      currency="INR"
                      size={112}
                      thickness={14}
                      theme="dark"
                      centerLabel="Costs"
                    />
                  </motion.div>
                </div>

                {/* Insight + Action strip */}
                <motion.div
                  initial={reduced ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{ duration: MOTION_DURATIONS.card, delay: 0.24, ease: MOTION_EASE }}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  <div className="rounded-[12px] bg-[#172538] border border-white/[0.07] px-4 py-3">
                    <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#D49A56]">
                      Insight
                    </div>
                    <p className="text-[13px] text-[#DCE3EB] mt-1 leading-[1.45]">
                      {isAction
                        ? 'Stock drops from 46.8% to 41.0% of monthly sales.'
                        : 'Stock is 54.5% of total outgoing costs this month.'}
                    </p>
                  </div>
                  <div className="rounded-[12px] bg-[#172538] border border-[#16B8A6]/30 px-4 py-3">
                    <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#16B8A6]">
                      Next action
                    </div>
                    <p className="text-[13px] text-[#F5F6F2] mt-1 leading-[1.45]">
                      Review the 5 slowest-moving categories before next reorder.
                    </p>
                  </div>
                </motion.div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ================================================================
            5. PRICING — Real SAAS_PLAN_LIST prices on #F5F6F2
           ================================================================ */}
        <section id="pricing" className="bg-[#F5F6F2] py-20 lg:py-24">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-7 lg:px-9 space-y-12">
            <Reveal className="max-w-2xl text-left space-y-3">
              <p className="type-label text-[#0C7A6E]">PRICING</p>
              <h2 className="type-section-display text-[#17222D]">
                Simple pricing for growing businesses.
              </h2>
              <p className="text-[16px] text-[#566374]">
                Start free with one shop during beta. No credit card required.
              </p>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {SAAS_PLAN_LIST.map((plan, idx) => {
                const isFeatured = plan.id === 'free';
                return (
                  <motion.div
                    key={plan.id}
                    initial={reduced ? false : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: MOTION_DURATIONS.card, delay: idx * 0.08, ease: MOTION_EASE }}
                    className={`rounded-[18px] border p-7 flex flex-col justify-between gap-7 text-left card-lifted-hover ${
                      isFeatured
                        ? 'bg-white border-[#109889] ring-1 ring-[#16B8A6]/30 ds-elevation-md'
                        : 'bg-white border-[#E3E8E3] ds-elevation-sm'
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[20px] font-semibold text-[#17222D]">{plan.name}</h3>
                        <span
                          className={`font-mono text-[10.5px] uppercase tracking-[0.07em] px-2.5 py-1 rounded-[6px] ${
                            isFeatured
                              ? 'bg-[#EDFAF7] text-[#0C7A6E] border border-[#DDF5F0]'
                              : 'bg-[#EEF1EE] text-[#566374]'
                          }`}
                        >
                          {isFeatured ? 'Available now' : 'Planned'}
                        </span>
                      </div>

                      <div className="font-mono text-[34px] font-semibold tracking-[-0.03em] tabular-nums text-[#0C1420] leading-none">
                        {plan.monthlyPriceInr === 0
                          ? '₹0'
                          : `₹${plan.monthlyPriceInr.toLocaleString('en-IN')}`}
                        <span className="font-sans text-[14px] font-normal text-[#545F6C]"> / month</span>
                      </div>

                      <p className="text-[14.5px] text-[#566374] leading-[1.5]">{plan.tagline}</p>

                      <ul className="space-y-2.5 pt-4 border-t border-[#E3E8E3] text-[14px] text-[#17222D]">
                        {plan.highlights.slice(0, 5).map((h) => (
                          <li key={h} className="flex items-start gap-2.5 leading-[1.45]">
                            <Check className="w-4 h-4 text-[#109889] shrink-0 mt-0.5" strokeWidth={2} aria-hidden="true" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Button
                      variant={isFeatured ? 'primary' : 'secondary'}
                      size="lg"
                      fullWidth
                      onClick={() =>
                        isFeatured
                          ? handlePrimaryCta()
                          : onNavigatePath
                            ? onNavigatePath('/pricing')
                            : onNavigate?.('pricing')
                      }
                    >
                      {isFeatured ? 'Open your workspace' : 'See plan details'}
                    </Button>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================================================================
            6. DATA SOURCES — Horizontal strip of real supported integrations
           ================================================================ */}
        <section id="data-sources" className="bg-white border-y border-[#E2E5DF] py-16 lg:py-20">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-7 lg:px-9 space-y-8">
            <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 text-left">
              <div className="space-y-2">
                <p className="type-label text-[#0C7A6E]">DATA SOURCES</p>
                <h2 className="type-page text-[#17222D]">
                  Grounded in verifiable inputs only.
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  onNavigatePath ? onNavigatePath('/data-sources') : onNavigate?.('data-sources')
                }
                className="inline-flex items-center gap-1.5 text-[14.5px] font-medium text-[#0C7A6E] hover:underline cursor-pointer shrink-0"
              >
                <span>Read full data policy</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </Reveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {DATA_SOURCES.map(({ name, detail, Icon }, idx) => (
                <motion.div
                  key={name}
                  initial={reduced ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.55, delay: idx * 0.06, ease: MOTION_EASE }}
                  className="rounded-[14px] border border-[#E3E8E3] bg-[#F5F6F2] p-5 text-left space-y-3"
                >
                  <div className="w-9 h-9 rounded-[9px] bg-white border border-[#E3E8E3] text-[#109889] inline-flex items-center justify-center">
                    <Icon className="w-4.5 h-4.5" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <div>
                    <div className="text-[14.5px] font-semibold text-[#17222D]">{name}</div>
                    <p className="text-[13px] text-[#566374] leading-[1.45] mt-1">{detail}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================
            7. FAQ + Final quiet CTA
           ================================================================ */}
        <section className="bg-[#F5F6F2] py-20">
          <div className="max-w-4xl mx-auto px-5 sm:px-7 space-y-8">
            <Reveal className="space-y-2 text-left">
              <p className="type-label text-[#0C7A6E]">QUESTIONS</p>
              <h2 className="type-page text-[#17222D]">Common questions.</h2>
            </Reveal>

            <div className="rounded-[16px] border border-[#E3E8E3] bg-white divide-y divide-[#E3E8E3] overflow-hidden ds-elevation-sm">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-6 py-4.5 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-[#F5F6F2]/60 transition-colors"
                    >
                      <span className="text-[15.5px] font-semibold text-[#17222D]">{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#687586] shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#0C7A6E]' : ''
                        }`}
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: MOTION_DURATIONS.normal, ease: MOTION_EASE }}
                          className="overflow-hidden"
                        >
                          <p className="px-6 pb-5 text-[15px] text-[#566374] leading-[1.6] max-w-[65ch] text-left">
                            {item.a}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-[#111C2B] text-[#F5F6F2] border-t border-[#26313D]">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-7 lg:px-9 py-16 flex flex-col md:flex-row md:items-center justify-between gap-6 text-left">
            <div className="space-y-2 max-w-xl">
              <h2 className="type-page text-[#F5F6F2]">
                Check your shop&apos;s last month in two minutes.
              </h2>
              <p className="text-[15.5px] text-[#A1ACBB]">
                Start with rough totals, or explore the fictional Urban Threads shop first.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Button variant="primary-bright" size="lg" onClick={handlePrimaryCta}>
                <span>Open your workspace</span>
                <ArrowRight className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              </Button>
              <Button variant="outline-light" size="lg" onClick={onLoadSampleDemo}>
                Explore sample business
              </Button>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter onNavigate={onNavigate} onNavigatePath={onNavigatePath} />
    </div>
  );
};
