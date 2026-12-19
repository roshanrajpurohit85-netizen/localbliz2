import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runBusinessAnalysis } from '../src/engine/businessAnalysisEngine';
import { analyzeCustomerVoice } from '../src/engine/customerVoiceEngine';
import { calculateFinancialMetrics } from '../src/engine/financialCalculations';
import { calculateHealthScore } from '../src/engine/healthScoreEngine';
import {
  ADDRESS_NOT_LISTED,
  buildPlacesCacheKey,
  checkAddressConsistency,
  filterPlacesByLocation,
  formatAreaSummaryLine,
  getSuburbDisambiguationQueries,
  haversineKm,
  isPointInBounds,
  pinCodeToCanonicalCity,
  type ResolvedLocation,
} from '../src/engine/locationBoundary';
import { URBAN_THREADS_DEMO } from '../src/data/demoBusiness';
import {
  appPageToPath,
  parsePathname,
  routeToPath,
} from '../src/routing/routes';
import type { BusinessProfile, CustomerFeedbackRecord, MonthlyKpiRecord } from '../src/types/business';
import {
  escapeCsvCell,
  parseCsvText,
  parseNumericCell,
} from '../src/utils/csv';
import {
  formatCurrency,
  formatCurrencyCompact,
  formatDeltaPct,
  formatSignedCurrency,
  safeNumber,
} from '../src/utils/formatters';
import {
  detectNonOperatingFlags,
  mapToLocalBizCategory,
  normalizeBalanceSheet,
  parseIndianAmount,
  validateSmartEntry,
} from '../src/utils/smartEntryValidation';
import type { FinancialLedgerEntry } from '../src/types/business';
import type { SmartEntryCandidate } from '../src/types/smartEntry';

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
}

const results: TestResult[] = [];

function test(name: string, fn: () => void) {
  try {
    fn();
    results.push({ name, passed: true });
    console.log(`PASS  ${name}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    results.push({ name, passed: false, error: msg });
    console.error(`FAIL  ${name}\n      ${msg}`);
  }
}

function makeBaseProfile(overrides: Partial<BusinessProfile> = {}): BusinessProfile {
  return {
    id: 'test-biz',
    updatedAt: '2026-12-17T00:00:00.000Z',
    businessName: 'Test Shop',
    category: 'Clothing and fashion',
    industry: 'Apparel',
    location: 'Indiranagar, Bengaluru',
    country: 'India',
    currencyCode: 'INR',
    yearsInOperation: 3,
    employees: 4,
    businessType: 'Retail Storefront',
    monthlyRevenue: 200000,
    monthlyOperatingExpenses: 160000,
    monthlyMarketingBudget: 10000,
    monthlyRent: 30000,
    employeeExpenses: 40000,
    otherOperatingCosts: 80000,
    marketingChannels: ['Instagram', 'Google Business Profile'],
    socialMediaPresence: 'Moderate / Occasional',
    advertisingExpenditure: 10000,
    customerAcquisitionMethods: ['Walk-in traffic'],
    marketingChallenges: '',
    targetAgeGroup: 'Young Adults (25–35)',
    targetCustomerCategory: 'Middle-Income Everyday Buyers',
    averageTransactionValue: 1000,
    estimatedMonthlyCustomers: 200,
    customerRetentionChallenges: '',
    challenges: [],
    customChallenge: '',
    objectives: ['Improve profit margins'],
    targetGrowthPercentage: 15,
    competitors: [],
    completedTaskIds: [],
    kpiHistory: [],
    recommendationDecisions: {},
    ...overrides,
  };
}

function makeMonths(count: number, startRev = 150000, startExp = 120000): MonthlyKpiRecord[] {
  const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return Array.from({ length: count }, (_, i) => ({
    id: `m-${i}`,
    monthLabel: `${labels[i % 12]} 2026`,
    revenue: startRev + i * 5000,
    expenses: startExp + i * 4000,
    customers: 180 + i * 4,
    marketingSpend: 8000,
    retentionRatePct: 32,
  }));
}

/* ============================================================================
   1. Unit Tests — Formatters
   ============================================================================ */
test('formatCurrency uses Indian grouping & handles negatives/nulls', () => {
  assert.equal(formatCurrency(125000, 'INR'), '₹1,25,000');
  assert.equal(formatCurrency(-45000, 'INR'), '−₹45,000');
  assert.equal(formatCurrency(0, 'INR'), '₹0');
  assert.equal(formatCurrency(null, 'INR'), 'Not entered');
  assert.equal(formatSignedCurrency(1200, 'INR'), '+₹1,200');
  assert.equal(formatSignedCurrency(-1200, 'INR'), '−₹1,200');
});

test('formatCurrencyCompact outputs ₹1.25L, ₹2.4Cr without stray spaces', () => {
  assert.equal(formatCurrencyCompact(125000, 'INR'), '₹1.25L');
  assert.equal(formatCurrencyCompact(200000, 'INR'), '₹2L');
  assert.equal(formatCurrencyCompact(24000000, 'INR'), '₹2.4Cr');
  assert.equal(formatCurrencyCompact(48500, 'INR'), '₹48.5k');
  assert.equal(formatCurrencyCompact(950, 'INR'), '₹950');
  assert.equal(formatCurrencyCompact(null, 'INR'), '—');
});

test('formatDeltaPct & safeNumber edge cases', () => {
  const up = formatDeltaPct(220, 200);
  assert.equal(up?.label, '+10%');
  assert.equal(up?.direction, 'up');
  const down = formatDeltaPct(180, 200);
  assert.equal(down?.label, '−10%');
  assert.equal(formatDeltaPct(100, 0), null);
  assert.equal(safeNumber(-5), null);
  assert.equal(safeNumber(''), null);
  assert.equal(safeNumber('4200'), 4200);
});

/* ============================================================================
   2. Unit Tests — CSV parser & formula injection neutralization
   ============================================================================ */
test('parseCsvText handles quoted commas, CRLF, and BOM', () => {
  const raw = '\uFEFFmonth,revenue,notes\r\n"Dec, 2026",210000,"Good, ""festive"" month"\r\n';
  const parsed = parseCsvText(raw);
  assert.deepEqual(parsed.headers, ['month', 'revenue', 'notes']);
  assert.equal(parsed.rows.length, 1);
  assert.equal(parsed.rows[0][0], 'Dec, 2026');
  assert.equal(parsed.rows[0][2], 'Good, "festive" month');
  assert.equal(parsed.truncated, false);
});

test('parseCsvText truncates past 2000 rows', () => {
  const lines = ['month,revenue', ...Array.from({ length: 2050 }, (_, i) => `M${i},${i}`)];
  const parsed = parseCsvText(lines.join('\n'));
  assert.equal(parsed.rows.length, 2000);
  assert.equal(parsed.truncated, true);
});

test('escapeCsvCell neutralizes spreadsheet formula injection', () => {
  assert.equal(escapeCsvCell('=CMD()'), "'=CMD()");
  assert.equal(escapeCsvCell('+1+1'), "'+1+1");
  assert.equal(escapeCsvCell('-1'), "'-1");
  assert.equal(escapeCsvCell('@SUM(A1)'), "'@SUM(A1)");
  assert.equal(parseNumericCell('₹1,25,000'), 125000);
});

/* ============================================================================
   3. Unit Tests — Financial Calculations
   ============================================================================ */
test('financialCalculations: normal profitable shop', () => {
  const m = calculateFinancialMetrics(makeBaseProfile());
  assert.equal(m.grossOperatingSurplus, 40000);
  assert.equal(Math.round(m.operatingMarginPct ?? 0), 20);
  assert.equal(Math.round(m.expenseRatioPct ?? 0), 80);
  assert.equal(Math.round(m.rentToRevenuePct ?? 0), 15);
  assert.equal(Math.round(m.employeeCostToRevenuePct ?? 0), 20);
  assert.equal(m.revenuePerEmployee, 50000);
  assert.equal(m.calculatedAvgTransactionValue, 1000);
  assert.equal(m.isDeficit, false);
  assert.equal(m.hasCoreFinancials, true);
  assert.ok(m.estimatedBreakEvenRevenue !== null && m.estimatedBreakEvenRevenue > 0);
});

test('financialCalculations: operating deficit', () => {
  const m = calculateFinancialMetrics(makeBaseProfile({ monthlyRevenue: 120000, monthlyOperatingExpenses: 150000 }));
  assert.equal(m.grossOperatingSurplus, -30000);
  assert.equal(m.isDeficit, true);
});

test('financialCalculations: zero revenue & missing expenses', () => {
  const zero = calculateFinancialMetrics(makeBaseProfile({ monthlyRevenue: 0, monthlyOperatingExpenses: 50000 }));
  assert.equal(zero.operatingMarginPct, null);
  assert.equal(zero.isDeficit, true);

  const missing = calculateFinancialMetrics(
    makeBaseProfile({
      monthlyRevenue: 150000,
      monthlyOperatingExpenses: null,
      monthlyRent: null,
      employeeExpenses: null,
      monthlyMarketingBudget: null,
      otherOperatingCosts: null,
    })
  );
  assert.equal(missing.hasCoreFinancials, false);
  assert.equal(missing.grossOperatingSurplus, null);
  assert.equal(missing.operatingMarginPct, null);
});

test('financialCalculations: unstable break-even when variable costs >= revenue', () => {
  const m = calculateFinancialMetrics(
    makeBaseProfile({
      monthlyRevenue: 100000,
      monthlyOperatingExpenses: 140000,
      monthlyRent: 20000,
      employeeExpenses: 10000,
      otherOperatingCosts: 110000,
    })
  );
  assert.equal(m.estimatedBreakEvenRevenue, null);
});

/* ============================================================================
   4. Unit Tests — Health Score Engine
   ============================================================================ */
test('healthScoreEngine: weights sum to 100 and missing inputs excluded', () => {
  const full = makeBaseProfile();
  const fullM = calculateFinancialMetrics(full);
  const fullH = calculateHealthScore(full, fullM);
  const weightSum = fullH.components.reduce((s, c) => s + c.weightPct, 0);
  assert.equal(weightSum, 100);
  assert.ok(fullH.overallScore >= 0 && fullH.overallScore <= 100);

  const sparse = makeBaseProfile({
    monthlyRevenue: null,
    monthlyOperatingExpenses: null,
    monthlyRent: null,
    employeeExpenses: null,
    monthlyMarketingBudget: null,
    otherOperatingCosts: null,
    marketingChannels: [],
    estimatedMonthlyCustomers: null,
    averageTransactionValue: null,
  });
  const sparseH = calculateHealthScore(sparse, calculateFinancialMetrics(sparse));
  assert.ok(sparseH.unavailableFields.length > 0);
  assert.equal(sparseH.components.find((c) => c.key === 'financial')?.status, 'Insufficient data');
});

/* ============================================================================
   5. Integration — Onboarding horizons (0, 1, 3, 12 months) & sample demo
   ============================================================================ */
test('onboarding works cleanly across 0, 1, 3, and 12 months', () => {
  for (const count of [0, 1, 3, 12]) {
    const p = makeBaseProfile({
      monthlyRevenue: count === 0 ? null : 150000 + (count - 1) * 5000,
      monthlyOperatingExpenses: count === 0 ? null : 120000 + (count - 1) * 4000,
      kpiHistory: makeMonths(count),
    });
    const res = runBusinessAnalysis(p);
    assert.ok(res.healthScore.overallScore >= 0);
    assert.ok(res.intelligenceV2);
    assert.ok(res.topStrategicRecommendations.length >= 1);
  }
});

test('sample demo Urban Threads analyzes cleanly and is marked isDemo', () => {
  assert.equal(URBAN_THREADS_DEMO.isDemo, true);
  const res = runBusinessAnalysis(URBAN_THREADS_DEMO);
  assert.ok(res.healthScore.overallScore > 0);
});

/* ============================================================================
   6. 12-Case Intelligence Engine 2.0 & Customer Voice 2.0 Suite
   ============================================================================ */
const CASES: Array<{ name: string; run: () => void }> = [
  {
    name: 'Case 1: Revenue up, profit down detects squeeze relationship',
    run: () => {
      const p = makeBaseProfile({
        monthlyRevenue: 210000,
        monthlyOperatingExpenses: 185000,
        kpiHistory: [
          { id: '1', monthLabel: 'Nov 2026', revenue: 180000, expenses: 140000, customers: 200, marketingSpend: 8000, retentionRatePct: 30 },
          { id: '2', monthLabel: 'Dec 2026', revenue: 210000, expenses: 185000, customers: 220, marketingSpend: 12000, retentionRatePct: 28 },
        ],
      });
      const v2 = runBusinessAnalysis(p).intelligenceV2!;
      assert.ok(v2.relationships.length >= 1);
      assert.ok(v2.hypotheses.length >= 1);
    },
  },
  {
    name: 'Case 2: Worsening customer reviews flagged by Customer Voice 2.0',
    run: () => {
      const records: CustomerFeedbackRecord[] = [
        { id: '1', sourceType: 'manual', sourceLabel: 'WA', feedbackDate: '2026-09-01', rating: 5, customerText: 'Fast delivery and polite staff.', sentiment: 'Positive' },
        { id: '2', sourceType: 'manual', sourceLabel: 'WA', feedbackDate: '2026-09-10', rating: 5, customerText: 'Great product quality and fresh taste.', sentiment: 'Positive' },
        { id: '3', sourceType: 'manual', sourceLabel: 'WA', feedbackDate: '2026-11-20', rating: 2, customerText: 'Delivery was very late and delayed.', sentiment: 'Negative' },
        { id: '4', sourceType: 'manual', sourceLabel: 'WA', feedbackDate: '2026-12-01', rating: 1, customerText: 'Late delivery again, order arrived cold.', sentiment: 'Negative' },
        { id: '5', sourceType: 'manual', sourceLabel: 'WA', feedbackDate: '2026-12-01', rating: 1, customerText: 'Late delivery again, order arrived cold.', sentiment: 'Negative' }, // duplicate
      ];
      const cv = analyzeCustomerVoice(records, 'Spice Kitchen', 'Restaurant and cafe');
      assert.equal(cv.duplicateCount, 1);
      assert.equal(cv.uniqueSamples, 4);
      const delivery = cv.topicBreakdown?.find((t) => t.topic === 'Delivery');
      assert.ok(delivery && delivery.negativeCount >= 2);
      assert.equal(delivery?.worseningOverTime, true);
    },
  },
  {
    name: 'Case 3: Dense competition surfaces discovery hypothesis',
    run: () => {
      const p = makeBaseProfile({
        challenges: ['Strong competition'],
        socialMediaPresence: 'Minimal / Inactive',
        marketingChannels: ['Referrals'],
      });
      const v2 = runBusinessAnalysis(p).intelligenceV2!;
      assert.ok(v2.hypotheses.some((h) => h.id === 'hyp-discovery-positioning-gap'));
    },
  },
  {
    name: 'Case 4: Sparse new business reports provisional/low confidence',
    run: () => {
      const p = makeBaseProfile({
        yearsInOperation: 0,
        monthlyRevenue: null,
        monthlyOperatingExpenses: null,
        monthlyRent: null,
        employeeExpenses: null,
        monthlyMarketingBudget: null,
        otherOperatingCosts: null,
        estimatedMonthlyCustomers: null,
        marketingChannels: [],
      });
      const res = runBusinessAnalysis(p);
      assert.ok(res.intelligenceV2!.hypotheses.some((h) => h.confidence === 'Provisional' || h.confidence === 'Low'));
      assert.ok(res.intelligenceV2!.whatWeStillNeedToKnow.length > 0);
    },
  },
  {
    name: 'Case 5: Tight capital warns against paid ads (thin and healthy margin, qc-10 PASS)',
    run: () => {
      const thin = runBusinessAnalysis(
        makeBaseProfile({
          monthlyRevenue: 150000,
          monthlyOperatingExpenses: 138000,
          monthlyMarketingBudget: 2000,
          advertisingExpenditure: 2000,
        })
      ).intelligenceV2!;
      assert.equal(thin.qualityControl.checks.find((c) => c.id === 'qc-10')?.passed, true);

      const healthy = runBusinessAnalysis(
        makeBaseProfile({
          monthlyRevenue: 200000,
          monthlyOperatingExpenses: 160000,
          monthlyMarketingBudget: 2000,
          advertisingExpenditure: 2000,
        })
      ).intelligenceV2!;
      assert.equal(healthy.qualityControl.checks.find((c) => c.id === 'qc-10')?.passed, true);
      assert.ok(healthy.whatNotToDo.some((w) => /tight marketing capital/i.test(w.whyAvoid)));
    },
  },
  {
    name: 'Case 6: Restaurant industry framework applied',
    run: () => {
      const p = makeBaseProfile({ category: 'Restaurant and cafe', industry: 'Cafe' });
      const v2 = runBusinessAnalysis(p).intelligenceV2!;
      assert.ok(v2.industryFrameworkApplied.length > 0);
      assert.ok(v2.industryDiagnosticFocus.length > 0);
    },
  },
  {
    name: 'Case 7: Fashion slow-stock thin margin avoids buzzword "unlock"',
    run: () => {
      const p = makeBaseProfile({
        category: 'Clothing and fashion',
        monthlyRevenue: 200000,
        monthlyOperatingExpenses: 185000,
      });
      const recs = runBusinessAnalysis(p).topStrategicRecommendations;
      assert.ok(recs.every((r) => !/\bunlock\b/i.test(r.title)));
    },
  },
  {
    name: 'Case 8: Deficit shop with sales-growth goal gets guardrail against paid ads',
    run: () => {
      const p = makeBaseProfile({
        monthlyRevenue: 100000,
        monthlyOperatingExpenses: 115000,
        objectives: ['Increase monthly sales'],
      });
      const v2 = runBusinessAnalysis(p).intelligenceV2!;
      assert.ok(v2.whatNotToDo.some((w) => /paid/i.test(w.option)));
    },
  },
  {
    name: 'Case 9: Conflicting inputs flagged when itemized costs exceed total expenses',
    run: () => {
      const p = makeBaseProfile({
        monthlyOperatingExpenses: 50000,
        monthlyRent: 40000,
        employeeExpenses: 35000,
        monthlyMarketingBudget: 10000,
        otherOperatingCosts: 15000,
      });
      const res = runBusinessAnalysis(p);
      assert.ok(res.intelligenceV2!.conflictingInputs.length >= 1);
    },
  },
  {
    name: 'Case 10: Multi-period KPI shifts compute smoothly',
    run: () => {
      const p = makeBaseProfile({ kpiHistory: makeMonths(6, 180000, 140000) });
      const v2 = runBusinessAnalysis(p).intelligenceV2!;
      assert.ok(v2.qualityControl.passedCount >= 12);
    },
  },
  {
    name: 'Case 11: Uncertainty honesty — no NaN in any numeric output',
    run: () => {
      const p = makeBaseProfile({ employees: 0, estimatedMonthlyCustomers: 0, monthlyRevenue: 0 });
      const m = calculateFinancialMetrics(p);
      for (const [, val] of Object.entries(m)) {
        if (typeof val === 'number') assert.ok(Number.isFinite(val));
      }
    },
  },
  {
    name: 'Case 12: Rejection feedback recorded in feedbackMemorySummary',
    run: () => {
      const base = makeBaseProfile();
      const firstRec = runBusinessAnalysis(base).topStrategicRecommendations[0];
      const withReject = makeBaseProfile({
        recommendationDecisions: {
          [firstRec.id]: {
            status: 'rejected',
            reason: 'too_expensive',
            updatedAt: '2026-12-16T00:00:00.000Z',
          },
        },
      });
      const v2 = runBusinessAnalysis(withReject).intelligenceV2!;
      assert.ok(v2.feedbackMemorySummary.length >= 1);
    },
  },
];

for (const c of CASES) test(c.name, c.run);

/* ============================================================================
   7. Routing & Buzzword Regression Checks
   ============================================================================ */
test('routing: parsePathname, aliases, deep links, and fallback', () => {
  assert.deepEqual(parsePathname('/'), { kind: 'landing' });
  assert.deepEqual(parsePathname('/dashboard'), { kind: 'home' });
  assert.deepEqual(parsePathname('/home'), { kind: 'home' });
  assert.deepEqual(parsePathname('/my-business/profitability'), { kind: 'my-business', tab: 'profitability' });
  assert.deepEqual(parsePathname('/my-business/unknown'), { kind: 'my-business', tab: 'overview' });
  assert.deepEqual(parsePathname('/my-market/market-analysis'), { kind: 'my-market', tab: 'market-analysis' });
  assert.deepEqual(parsePathname('/settings/security'), { kind: 'settings', tab: 'security' });
  assert.deepEqual(parsePathname('/design'), { kind: 'design' });
  assert.deepEqual(parsePathname('/does-not-exist'), { kind: 'landing' });
  assert.equal(routeToPath({ kind: 'my-business', tab: 'health-swot' }), '/my-business/health-swot');
  assert.equal(appPageToPath('report'), '/my-business/reports');
  assert.equal(appPageToPath('ask'), '/assistant');
  assert.equal(appPageToPath('roadmap'), '/actions');
});

const NAVI_MUMBAI_TARGET: ResolvedLocation = {
  placeId: 'ChIJ_navi_mumbai',
  name: 'Navi Mumbai',
  displayName: 'Navi Mumbai, Maharashtra, India',
  type: 'city',
  center: { lat: 19.033, lng: 73.0297 },
  bounds: { south: 18.96, west: 72.97, north: 19.19, east: 73.1 },
  pinCodes: [],
  parentRegion: 'Maharashtra',
  locality: 'Navi Mumbai',
  sublocality: null,
  adminArea2: 'Thane',
  state: 'Maharashtra',
  country: 'India',
  recommendedRadiusMeters: 6000,
  provider: 'google-geocoding',
};

test('locationBoundary: haversineKm & isPointInBounds have zero hidden buffer', () => {
  assert.equal(haversineKm(19.033, 73.0297, 19.033, 73.0297), 0);
  const vashiToBandra = haversineKm(19.0771, 72.9986, 19.0596, 72.8295);
  assert.ok(vashiToBandra > 15 && vashiToBandra < 20, `expected ~17.9 km, got ${vashiToBandra}`);
  assert.equal(isPointInBounds(19.0771, 72.9986, NAVI_MUMBAI_TARGET.bounds), true);
  assert.equal(isPointInBounds(19.0596, 72.8295, NAVI_MUMBAI_TARGET.bounds), false);
});

test('locationBoundary: pinCodeToCanonicalCity maps 400614 CBD Belapur to navi mumbai', () => {
  assert.equal(pinCodeToCanonicalCity('400614'), 'navi mumbai');
  assert.equal(pinCodeToCanonicalCity('400703'), 'navi mumbai');
  assert.equal(pinCodeToCanonicalCity('400050'), 'mumbai');
  assert.equal(pinCodeToCanonicalCity('400601'), 'thane');
});

test('locationBoundary: checkAddressConsistency rejects Mumbai inside Navi Mumbai', () => {
  const mumbaiRes = checkAddressConsistency(NAVI_MUMBAI_TARGET, {
    formattedAddress: '12 Hill Road, Bandra West, Mumbai, Maharashtra 400050',
    locality: 'Mumbai',
    postalCode: '400050',
  });
  assert.equal(mumbaiRes.consistent, false);
  assert.ok(mumbaiRes.reason === 'address_mismatch' || mumbaiRes.reason === 'pin_mismatch');

  const vashiRes = checkAddressConsistency(NAVI_MUMBAI_TARGET, {
    formattedAddress: 'Sector 17, Vashi, Navi Mumbai, Maharashtra 400703',
    locality: 'Navi Mumbai',
    sublocality: 'Vashi',
    postalCode: '400703',
  });
  assert.equal(vashiRes.consistent, true);
});

test('locationBoundary: highway segment Mumbai-Pune Hwy does not misclassify Navi Mumbai', () => {
  const hwyRes = checkAddressConsistency(NAVI_MUMBAI_TARGET, {
    formattedAddress: 'Plot 4, Sion Panvel / Mumbai-Pune Hwy, Kharghar, Navi Mumbai 410210',
    locality: 'Navi Mumbai',
    postalCode: '410210',
  });
  assert.equal(hwyRes.consistent, true);
});

test('locationBoundary: Panvel nested under Navi Mumbai locality accepts 410206 and rejects Vashi/Mumbai', () => {
  const panvelTarget: ResolvedLocation = {
    placeId: 'ChIJ_panvel',
    name: 'Panvel',
    displayName: 'Panvel, Navi Mumbai, Maharashtra, India',
    type: 'suburb',
    center: { lat: 18.9894, lng: 73.1175 },
    bounds: { south: 18.95, west: 73.08, north: 19.02, east: 73.15 },
    pinCodes: [],
    parentRegion: 'Navi Mumbai',
    locality: 'Navi Mumbai',
    sublocality: 'Panvel',
    adminArea2: 'Raigad',
    state: 'Maharashtra',
    country: 'India',
    recommendedRadiusMeters: 4000,
    provider: 'google-geocoding',
  };
  const okPanvel = checkAddressConsistency(panvelTarget, {
    formattedAddress: 'Old Panvel, Panvel, Navi Mumbai, Maharashtra 410206',
    locality: 'Navi Mumbai',
    sublocality: 'Panvel',
    postalCode: '410206',
  });
  assert.equal(okPanvel.consistent, true);

  const rejectVashi = checkAddressConsistency(panvelTarget, {
    formattedAddress: 'Sector 17, Vashi, Navi Mumbai, Maharashtra 400703',
    locality: 'Navi Mumbai',
    sublocality: 'Vashi',
    postalCode: '400703',
  });
  assert.equal(rejectVashi.consistent, false);
  assert.equal(rejectVashi.reason, 'pin_mismatch');

  const rejectMumbai = checkAddressConsistency(panvelTarget, {
    formattedAddress: 'Hill Road, Bandra West, Mumbai, Maharashtra 400050',
    locality: 'Mumbai',
    postalCode: '400050',
  });
  assert.equal(rejectMumbai.consistent, false);
});

test('locationBoundary: Seawoods 400706 with noisy Mumbai locality accepted for Navi Mumbai, real 400050 rejected', () => {
  const seawoods = checkAddressConsistency(NAVI_MUMBAI_TARGET, {
    formattedAddress: 'Grand Central Mall, Seawoods, Mumbai, Navi Mumbai, Maharashtra 400706',
    locality: 'Mumbai',
    sublocality: 'Seawoods',
    postalCode: '400706',
  });
  assert.equal(seawoods.consistent, true);

  const fakeMumbai = checkAddressConsistency(NAVI_MUMBAI_TARGET, {
    formattedAddress: 'Near Navi Mumbai Ferry, Bandra, Mumbai, Maharashtra 400050',
    locality: 'Mumbai',
    postalCode: '400050',
  });
  assert.equal(fakeMumbai.consistent, false);
});

test('locationBoundary: getSuburbDisambiguationQueries qualifies bare metro suburbs only', () => {
  assert.deepEqual(getSuburbDisambiguationQueries('Vashi'), ['Vashi, Navi Mumbai']);
  assert.deepEqual(getSuburbDisambiguationQueries('andheri'), ['Andheri West, Mumbai', 'Andheri East, Mumbai']);
  assert.deepEqual(getSuburbDisambiguationQueries('Vashi, Navi Mumbai'), []);
  assert.deepEqual(getSuburbDisambiguationQueries('Navi Mumbai'), []);
});

test('locationBoundary: filterPlacesByLocation separates inArea and outsideArea with reasons', () => {
  const res = filterPlacesByLocation(
    NAVI_MUMBAI_TARGET,
    [
      {
        id: 'p1',
        name: 'Vashi Spice',
        lat: 19.0771,
        lng: 72.9986,
        formattedAddress: 'Sector 17, Vashi, Navi Mumbai 400703',
        locality: 'Navi Mumbai',
        postalCode: '400703',
      },
      {
        id: 'p2',
        name: 'Chembur Cafe',
        lat: 19.06,
        lng: 72.98, // deliberately inside western edge of bounds but Mumbai address
        formattedAddress: 'Trombay Rd, Chembur, Mumbai 400071',
        locality: 'Mumbai',
        postalCode: '400071',
      },
      {
        id: 'p3',
        name: 'Bandra Bistro',
        lat: 19.0596,
        lng: 72.8295,
        formattedAddress: 'Pali Hill, Bandra, Mumbai 400050',
        locality: 'Mumbai',
        postalCode: '400050',
      },
      {
        id: 'p4',
        name: 'My Own Shop',
        lat: 19.035,
        lng: 73.03,
        formattedAddress: 'CBD Belapur, Navi Mumbai 400614',
      },
      {
        id: 'p5',
        name: 'No Coords Place',
        lat: null,
        lng: null,
        formattedAddress: ADDRESS_NOT_LISTED,
      },
      {
        id: 'p6',
        name: 'Far North Outpost',
        lat: 19.25,
        lng: 73.03, // north of bounds.north (19.19) with neutral unlisted address
        formattedAddress: ADDRESS_NOT_LISTED,
      },
    ],
    { scopeMode: 'bounds', ownerName: 'My Own Shop' }
  );
  assert.equal(res.inArea.length, 1);
  assert.equal(res.inArea[0].item.name, 'Vashi Spice');
  assert.equal(res.report.keptCount, 1);
  assert.equal(res.report.droppedByReason.owner_self, 1);
  assert.equal(res.report.droppedByReason.missing_coords, 1);
  assert.equal(res.report.droppedByReason.outside_bounds, 1);
  assert.equal(
    res.report.droppedByReason.address_mismatch + res.report.droppedByReason.pin_mismatch,
    2
  );
  assert.ok(res.outsideArea.some((o) => o.item.name === 'Bandra Bistro'));
  assert.ok(res.outsideArea.some((o) => o.item.name === 'Chembur Cafe'));
  assert.ok(res.outsideArea.some((o) => o.item.name === 'Far North Outpost'));
});

test('locationBoundary: buildPlacesCacheKey and formatAreaSummaryLine', () => {
  const k1 = buildPlacesCacheKey({
    placeId: 'ChIJ_nm',
    category: 'Restaurant and cafe',
    scopeMode: 'bounds',
    radiusMeters: 6000,
  });
  const k2 = buildPlacesCacheKey({
    placeId: 'ChIJ_nm',
    category: 'Restaurant and cafe',
    scopeMode: 'radius',
    radiusMeters: 3000,
  });
  assert.notEqual(k1, k2);
  assert.ok(k1.includes('ChIJ_nm') && k1.includes('bounds'));
  assert.ok(k2.includes('3000m'));

  const line = formatAreaSummaryLine({
    count: 14,
    category: 'Restaurant and cafe',
    areaName: 'Navi Mumbai',
    updatedAtIso: '2026-12-17T10:00:00.000Z',
    providerLabel: 'Google Places',
  });
  assert.ok(line.startsWith('14 restaurants & cafes in Navi Mumbai · updated '));
  assert.ok(line.endsWith(' · source: Google Places'));
});

test('regression: zero banned buzzwords in active UI & engine', () => {
  const filesToScan = [
    'src/components/LandingPage.tsx',
    'src/components/DashboardOverview.tsx',
    'src/components/QuickOnboardingPage.tsx',
    'src/components/MyBusinessSection.tsx',
    'src/components/GrowthSimulatorPage.tsx',
    'src/components/MyMarketSection.tsx',
    'src/components/CompetitorsPage.tsx',
    'src/components/MarketAnalysisReport.tsx',
    'src/components/ReportPreviewPage.tsx',
    'src/components/AskLocalBizPage.tsx',
    'src/components/ActionsPage.tsx',
    'src/components/SettingsSection.tsx',
    'src/components/WorkspaceLayout.tsx',
    'src/components/DesignSystemPage.tsx',
    'src/components/DataConnectionsPage.tsx',
    'src/components/ds/index.tsx',
    'src/components/website/PublicHeader.tsx',
    'src/components/website/PublicFooter.tsx',
    'src/components/website/PublicInfoPage.tsx',
    'src/components/smart-entry/SmartEntryPage.tsx',
    'src/components/smart-entry/VoiceRecorderPanel.tsx',
    'src/components/smart-entry/DocumentUploadPanel.tsx',
    'src/components/smart-entry/SmartEntryReviewScreen.tsx',
    ...fs
      .readdirSync('src/engine')
      .filter((f) => f.endsWith('.ts'))
      .map((f) => path.join('src/engine', f)),
  ];
  const hits: string[] = [];
  for (const rel of filesToScan) {
    const content = fs.readFileSync(rel, 'utf8');
    // Strip JS line/block comments and Card `elevated` boolean prop before checking user-facing copy
    const stripped = content
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*/g, '')
      .replace(/\belevated\??\s*[:=?]/g, 'prop_');
    const m = stripped.match(
      /\b(unlock|unlocks|unlocked|unlocking|supercharge|supercharges|supercharged|seamless|seamlessly|powerful|revolutionary|leverage|leverages|leveraging|empower|empowers|empowering|elevate|elevates|elevated|elevating)\b/gi
    );
    if (m) hits.push(`${rel}: ${m.join(', ')}`);
  }
  assert.deepEqual(hits, [], `Found banned buzzwords: ${hits.join('; ')}`);
});

test('smartEntry: routing parses /smart-entry cleanly', () => {
  const parsed = parsePathname('/smart-entry');
  assert.equal(parsed.kind, 'smart-entry');
  assert.equal(routeToPath(parsed), '/smart-entry');
});

test('smartEntry: parseIndianAmount handles symbols, words, Hinglish, Devanagari, shorthand, and parens', () => {
  assert.equal(parseIndianAmount('₹1,20,000'), 120000);
  assert.equal(parseIndianAmount('one lakh twenty thousand'), 120000);
  assert.equal(parseIndianAmount('do lakh bees hazaar'), 220000);
  assert.equal(parseIndianAmount('पाँच हजार'), 5000);
  assert.equal(parseIndianAmount('2.5 lakh'), 250000);
  assert.equal(parseIndianAmount('45k'), 45000);
  assert.equal(parseIndianAmount('(15,000)'), -15000);
  assert.equal(parseIndianAmount('not a number'), null);
});

test('smartEntry: mapToLocalBizCategory maps LocalBiz taxonomy and flags unclear items', () => {
  assert.equal(mapToLocalBizCategory('', 'revenue', 'Counter sales').category, 'Sales');
  assert.equal(mapToLocalBizCategory('Kiraya', 'expense', 'Shop rent').category, 'Rent');
  assert.equal(mapToLocalBizCategory('', 'expense', 'Staff salary April').category, 'Payroll');
  assert.equal(mapToLocalBizCategory('', 'expense', 'Instagram ads').category, 'Marketing');
  assert.equal(mapToLocalBizCategory('', 'expense', 'Wholesale stock purchase').category, 'Inventory / COGS');
  assert.equal(mapToLocalBizCategory('', 'expense', 'Electricity bill').category, 'Utilities & Other');
  const unclear = mapToLocalBizCategory('', 'expense', 'Misc payment xyz');
  assert.equal(unclear.matchedClearly, false);
});

test('smartEntry: normalizeBalanceSheet validates equation A = L + E accurately', () => {
  const balanced = normalizeBalanceSheet({
    assets: [{ id: 'a1', group: 'asset', label: 'Cash', amount: 100000, confidence: 98 }],
    liabilities: [{ id: 'l1', group: 'liability', label: 'Loan', amount: 40000, confidence: 95 }],
    equity: [{ id: 'e1', group: 'equity', label: 'Owner Equity', amount: 60000, confidence: 95 }],
  });
  assert.ok(balanced);
  assert.equal(balanced.equationBalanced, true);
  assert.equal(balanced.equationDifference, 0);

  const unbalanced = normalizeBalanceSheet({
    assets: [{ id: 'a1', group: 'asset', label: 'Cash', amount: 100000, confidence: 98 }],
    liabilities: [{ id: 'l1', group: 'liability', label: 'Loan', amount: 25000, confidence: 95 }],
    equity: [{ id: 'e1', group: 'equity', label: 'Owner Equity', amount: 60000, confidence: 95 }],
  });
  assert.ok(unbalanced);
  assert.equal(unbalanced.equationBalanced, false);
  assert.equal(unbalanced.equationDifference, 15000);
});

test('smartEntry: detectNonOperatingFlags flags transfers, loans, capital, refunds', () => {
  assert.ok(detectNonOperatingFlags('Self transfer to HDFC own account').includes('ambiguous_transfer'));
  assert.ok(detectNonOperatingFlags('Term loan EMI principal repayment').includes('possible_loan'));
  assert.ok(detectNonOperatingFlags('Owner capital introduced').includes('possible_owner_capital'));
  assert.ok(detectNonOperatingFlags('UPI refund reversal').includes('refund_or_reversal'));
});

test('smartEntry: validateSmartEntry reconciles P&L, bank statement, unpaid invoices, duplicates & voice provisional flag', () => {
  const existingLedger: FinancialLedgerEntry[] = [
    {
      id: 'led-existing-1',
      businessId: 'b1',
      date: '2026-05-10',
      monthLabel: 'May 2026',
      entryType: 'expense',
      category: 'Rent',
      costBehavior: 'Fixed',
      amount: 45000,
      notes: 'Shop rent Inv INV-101',
      source: 'manual',
    },
  ];

  // 1. P&L mismatch warning
  const pnlRes = validateSmartEntry({
    documentType: 'profit_loss',
    reportingPeriod: 'May 2026',
    documentHash: 'hash-1',
    entries: [
      {
        id: 'e1',
        date: '2026-05-01',
        monthLabel: 'May 2026',
        description: 'Sales',
        entryType: 'revenue',
        category: 'Sales',
        incomeAmount: 100000,
        expenseAmount: 0,
        sourceKind: 'pdf',
        sourceRef: 'Page 1',
        confidence: 96,
        confidenceBand: 'high',
        flags: [],
        reviewStatus: 'ready',
        includeInImport: true,
      },
    ],
    balanceSheet: null,
    reportedTotals: { totalIncome: 120000, totalExpenses: 0, netProfitOrLoss: 120000 },
    bankMeta: null,
    existingLedger,
    existingKpis: [],
    existingDocs: [],
  });
  assert.ok(pnlRes.validation.issues.some((i) => i.code === 'INCOME_TOTAL_MISMATCH'));

  // 2. Bank reconciliation + excluded transfer
  const bankEntries: SmartEntryCandidate[] = [
    {
      id: 'b1',
      date: '2026-05-02',
      monthLabel: 'May 2026',
      description: 'UPI sales settlement',
      entryType: 'revenue',
      category: 'Sales',
      incomeAmount: 50000,
      expenseAmount: 0,
      sourceKind: 'pdf',
      sourceRef: 'Page 1',
      confidence: 97,
      confidenceBand: 'high',
      flags: [],
      reviewStatus: 'ready',
      includeInImport: true,
    },
    {
      id: 'b2',
      date: '2026-05-03',
      monthLabel: 'May 2026',
      description: 'Self transfer own account',
      entryType: 'non_operating',
      category: 'Utilities & Other',
      incomeAmount: 0,
      expenseAmount: 10000,
      sourceKind: 'pdf',
      sourceRef: 'Page 1',
      confidence: 90,
      confidenceBand: 'attention',
      flags: ['ambiguous_transfer', 'non_operating_item'],
      reviewStatus: 'manual_verify',
      includeInImport: false,
    },
  ];
  const bankRes = validateSmartEntry({
    documentType: 'bank_statement',
    reportingPeriod: 'May 2026',
    documentHash: 'hash-bank',
    entries: bankEntries,
    balanceSheet: null,
    reportedTotals: { totalIncome: null, totalExpenses: null, netProfitOrLoss: null },
    bankMeta: {
      accountName: 'HDFC Current',
      openingBalance: 10000,
      closingBalance: 50000,
      totalCredits: 50000,
      totalDebits: 10000,
      reconciled: null,
      reconciliationDifference: null,
    },
    existingLedger,
    existingKpis: [],
    existingDocs: [{ hash: 'hash-bank', fileName: 'stmt.pdf', documentType: 'bank_statement', reportingPeriod: 'May 2026', importedAt: '2026-05-31', entryCount: 2 }],
  });
  assert.equal(bankRes.bankMeta?.reconciled, true);
  assert.equal(bankRes.validation.computedTotalIncome, 50000);
  assert.equal(bankRes.validation.computedTotalExpenses, 0);
  assert.equal(bankRes.validation.duplicateDocumentFound, true);
  assert.ok(bankRes.validation.issues.some((i) => i.code === 'BANK_NON_OPERATING_ITEMS'));

  // 3. Unpaid invoice exclusion + duplicate invoice match
  const invRes = validateSmartEntry({
    documentType: 'purchase_invoice',
    reportingPeriod: 'May 2026',
    documentHash: 'hash-inv',
    entries: [
      {
        id: 'i1',
        date: '2026-05-10',
        monthLabel: 'May 2026',
        description: 'Shop rent',
        invoiceNumber: 'INV-101',
        entryType: 'expense',
        category: 'Rent',
        incomeAmount: 0,
        expenseAmount: 45000,
        sourceKind: 'image',
        sourceRef: 'Page 1',
        confidence: 96,
        confidenceBand: 'high',
        flags: ['unpaid_invoice'],
        reviewStatus: 'manual_verify',
        includeInImport: true,
      },
    ],
    balanceSheet: null,
    reportedTotals: { totalIncome: null, totalExpenses: null, netProfitOrLoss: null },
    bankMeta: null,
    existingLedger,
    existingKpis: [],
    existingDocs: [],
  });
  assert.equal(invRes.validation.computedTotalExpenses, 0);
  assert.equal(invRes.validation.duplicateCount, 1);
  assert.ok(invRes.validation.issues.some((i) => i.code === 'UNPAID_INVOICE'));

  // 4. Voice provisional profit flag
  const voiceRes = validateSmartEntry({
    documentType: 'other_financial_document',
    reportingPeriod: 'May 2026',
    documentHash: null,
    isVoice: true,
    entries: [
      {
        id: 'v1',
        date: null,
        monthLabel: 'May 2026',
        description: 'Total sales',
        entryType: 'revenue',
        category: 'Sales',
        incomeAmount: 120000,
        expenseAmount: 0,
        sourceKind: 'voice',
        sourceRef: 'Voice note',
        confidence: 95,
        confidenceBand: 'high',
        flags: [],
        reviewStatus: 'ready',
        includeInImport: true,
      },
      {
        id: 'v2',
        date: null,
        monthLabel: 'May 2026',
        description: 'Spent',
        entryType: 'expense',
        category: 'Utilities & Other',
        incomeAmount: 0,
        expenseAmount: 50000,
        sourceKind: 'voice',
        sourceRef: 'Voice note',
        confidence: 82,
        confidenceBand: 'attention',
        flags: ['missing_category'],
        reviewStatus: 'needs_attention',
        includeInImport: true,
      },
    ],
    balanceSheet: null,
    reportedTotals: { totalIncome: null, totalExpenses: null, netProfitOrLoss: null },
    bankMeta: null,
    existingLedger: [],
    existingKpis: [],
    existingDocs: [],
  });
  assert.equal(voiceRes.validation.isProvisionalProfit, true);
  assert.ok(voiceRes.validation.missingExpenseWarning);

  // 5. Balance sheet notice
  const bsRes = validateSmartEntry({
    documentType: 'balance_sheet',
    reportingPeriod: 'FY 2025-26',
    documentHash: 'hash-bs',
    entries: [],
    balanceSheet: normalizeBalanceSheet({
      assets: [{ id: 'a1', group: 'asset', label: 'Cash', amount: 100000, confidence: 98 }],
      liabilities: [{ id: 'l1', group: 'liability', label: 'Loan', amount: 40000, confidence: 95 }],
      equity: [{ id: 'e1', group: 'equity', label: 'Capital', amount: 60000, confidence: 95 }],
    }),
    reportedTotals: { totalIncome: null, totalExpenses: null, netProfitOrLoss: null },
    bankMeta: null,
    existingLedger: [],
    existingKpis: [],
    existingDocs: [],
  });
  assert.equal(bsRes.validation.computedTotalIncome, 0);
  assert.ok(bsRes.validation.issues.some((i) => i.code === 'BALANCE_SHEET_NOTICE'));
});

const failed = results.filter((r) => !r.passed);
console.log(`\nSummary: ${results.length - failed.length}/${results.length} passed, ${failed.length} failed.`);
if (failed.length > 0) process.exit(1);
