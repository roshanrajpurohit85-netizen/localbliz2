import {
  BeforeAfterComparison,
  BusinessProfile,
  CurrencyCode,
  FinancialMetrics,
  GrowthScenarioResult,
} from '../types/business';
import { formatCurrency } from '../utils/formatters';

export function buildGrowthScenarios(
  profile: BusinessProfile,
  metrics: FinancialMetrics
): GrowthScenarioResult[] {
  const currency: CurrencyCode = profile.currencyCode ?? 'INR';
  const baseRev = metrics.monthlyRevenue ?? 0;
  const baseExp = metrics.monthlyOperatingExpenses ?? 0;
  const baseSurplus = baseRev - baseExp;
  const baseMkt = metrics.monthlyMarketingBudget ?? 0;
  const baseAtv =
    metrics.calculatedAvgTransactionValue ?? metrics.reportedAvgTransactionValue ?? 500;

  const compute = (
    id: GrowthScenarioResult['id'],
    label: string,
    salesGrowthPct: number,
    expenseReductionPct: number,
    marketingBudget: number,
    customerGrowthPct: number,
    retentionBoostPct: number,
    avgTransactionValue: number,
    assumptionsSummary: string
  ): GrowthScenarioResult => {
    const scenarioRevenue = Math.round(baseRev * (1 + salesGrowthPct / 100));
    const nonMktBase = Math.max(0, baseExp - baseMkt);
    const reducedNonMkt = Math.round(nonMktBase * (1 - expenseReductionPct / 100));
    const scenarioExpenses = reducedNonMkt + marketingBudget;
    const scenarioSurplus = scenarioRevenue - scenarioExpenses;
    const scenarioMarginPct =
      scenarioRevenue > 0 ? (scenarioSurplus / scenarioRevenue) * 100 : null;

    return {
      id,
      label,
      salesGrowthPct,
      expenseReductionPct,
      marketingBudget,
      customerGrowthPct,
      retentionBoostPct,
      avgTransactionValue,
      scenarioRevenue,
      scenarioExpenses,
      scenarioSurplus,
      scenarioMarginPct,
      revenueDiff: scenarioRevenue - baseRev,
      surplusDiff: scenarioSurplus - baseSurplus,
      assumptionsSummary,
    };
  };

  const conservativeMkt = baseMkt > 0 ? baseMkt : Math.round(baseRev * 0.02);
  const moderateMkt =
    baseMkt > 0 ? Math.round(baseMkt * 1.25) : Math.round(baseRev * 0.04);
  const ambitiousMkt =
    baseMkt > 0 ? Math.round(baseMkt * 1.6) : Math.round(baseRev * 0.06);

  return [
    compute(
      'conservative',
      'Conservative Scenario',
      8,
      2,
      conservativeMkt,
      4,
      5,
      Math.round(baseAtv * 1.03),
      `Assumes +8% illustrative revenue (+4% traffic, +5% repeat frequency, +3% basket), 2% overhead trim, and ${formatCurrency(conservativeMkt, currency)} marketing spend.`
    ),
    compute(
      'moderate',
      'Moderate Scenario',
      15,
      4,
      moderateMkt,
      8,
      10,
      Math.round(baseAtv * 1.05),
      `Assumes +15% illustrative revenue (+8% traffic, +10% retention lift, +5% bundled basket), 4% cost discipline, and ${formatCurrency(moderateMkt, currency)} marketing budget.`
    ),
    compute(
      'aggressive',
      'Ambitious Scenario',
      25,
      6,
      ambitiousMkt,
      14,
      15,
      Math.round(baseAtv * 1.08),
      `Assumes +25% illustrative revenue from full Google Maps + WhatsApp loyalty + bundle execution, 6% operating cost trim, and ${formatCurrency(ambitiousMkt, currency)} marketing spend.`
    ),
  ];
}

export function computeCustomScenario(
  metrics: FinancialMetrics,
  params: {
    salesGrowthPct: number;
    expenseReductionPct: number;
    marketingBudget: number;
    customerGrowthPct: number;
    retentionBoostPct: number;
    avgTransactionValue: number;
    currencyCode?: CurrencyCode;
  }
): GrowthScenarioResult {
  const currency: CurrencyCode = params.currencyCode ?? 'INR';
  const baseRev = metrics.monthlyRevenue ?? 0;
  const baseExp = metrics.monthlyOperatingExpenses ?? 0;
  const baseMkt = metrics.monthlyMarketingBudget ?? 0;
  const baseSurplus = baseRev - baseExp;

  const baseAtv =
    metrics.calculatedAvgTransactionValue ?? metrics.reportedAvgTransactionValue ?? 500;
  const retentionVolumeFactor = 1 + params.retentionBoostPct / 200; // Conservative half-weight on total visits
  const impliedVolumeAtvFactor =
    baseAtv > 0
      ? (1 + params.customerGrowthPct / 100) *
          retentionVolumeFactor *
          (params.avgTransactionValue / baseAtv) -
        1
      : params.customerGrowthPct / 100;

  // Transparently blend direct sales slider unless user moves volume/retention sliders cleanly
  const effectiveGrowthPct =
    params.salesGrowthPct !== 0
      ? params.salesGrowthPct
      : Math.round(impliedVolumeAtvFactor * 100);

  const scenarioRevenue = Math.round(baseRev * (1 + effectiveGrowthPct / 100));
  const nonMktBase = Math.max(0, baseExp - baseMkt);
  const reducedNonMkt = Math.round(nonMktBase * (1 - params.expenseReductionPct / 100));
  const scenarioExpenses = reducedNonMkt + params.marketingBudget;
  const scenarioSurplus = scenarioRevenue - scenarioExpenses;
  const scenarioMarginPct =
    scenarioRevenue > 0 ? (scenarioSurplus / scenarioRevenue) * 100 : null;

  return {
    id: 'custom',
    label: 'Custom Interactive Scenario',
    salesGrowthPct: effectiveGrowthPct,
    expenseReductionPct: params.expenseReductionPct,
    marketingBudget: params.marketingBudget,
    customerGrowthPct: params.customerGrowthPct,
    retentionBoostPct: params.retentionBoostPct,
    avgTransactionValue: params.avgTransactionValue,
    scenarioRevenue,
    scenarioExpenses,
    scenarioSurplus,
    scenarioMarginPct,
    revenueDiff: scenarioRevenue - baseRev,
    surplusDiff: scenarioSurplus - baseSurplus,
    assumptionsSummary: `Transparent formula: ${effectiveGrowthPct >= 0 ? '+' : ''}${effectiveGrowthPct}% revenue assumption (+${params.customerGrowthPct}% new customers, +${params.retentionBoostPct}% repeat lift, ${formatCurrency(params.avgTransactionValue, currency)} basket), ${params.expenseReductionPct}% non-marketing cost reduction, and ${formatCurrency(params.marketingBudget, currency)} marketing spend.`,
  };
}

export function buildBeforeAfterComparison(
  profile: BusinessProfile,
  metrics: FinancialMetrics
): BeforeAfterComparison {
  const rev = metrics.monthlyRevenue;
  const exp = metrics.monthlyOperatingExpenses;
  const surplus = metrics.grossOperatingSurplus;
  const mkt = metrics.monthlyMarketingBudget;
  const cust = profile.estimatedMonthlyCustomers;

  const isDeficitOrHighCost =
    metrics.isDeficit || (metrics.expenseRatioPct !== null && metrics.expenseRatioPct > 85);

  const revenueLiftPct = isDeficitOrHighCost ? 10 : 12;
  const nonMktCostChangePct = isDeficitOrHighCost ? -6 : 0;
  const addedMktBudget =
    mkt !== null
      ? isDeficitOrHighCost
        ? Math.min(2000, Math.round(mkt * 0.25))
        : Math.max(2000, Math.round(mkt * 0.35))
      : rev !== null
        ? Math.round(rev * 0.03)
        : 3000;

  const afterRev = rev !== null ? Math.round(rev * (1 + revenueLiftPct / 100)) : null;

  let afterExp: number | null = null;
  let afterMkt: number | null = null;
  if (exp !== null) {
    const baseMkt = mkt ?? 0;
    const nonMkt = Math.max(0, exp - baseMkt);
    const adjNonMkt = Math.round(nonMkt * (1 + nonMktCostChangePct / 100));
    afterMkt = baseMkt + addedMktBudget;
    afterExp = adjNonMkt + afterMkt;
  } else if (mkt !== null) {
    afterMkt = mkt + addedMktBudget;
  }

  const afterSurplus = afterRev !== null && afterExp !== null ? afterRev - afterExp : null;
  const afterMarginPct =
    afterRev !== null && afterRev > 0 && afterSurplus !== null
      ? (afterSurplus / afterRev) * 100
      : null;

  const afterCustomers =
    cust !== null ? Math.round(cust * (isDeficitOrHighCost ? 1.08 : 1.12)) : null;

  const currentRetentionLabel = profile.challenges.includes('Low customer retention')
    ? 'Low (Retention challenge flagged)'
    : profile.customerRetentionChallenges.trim()
      ? 'Moderate with friction'
      : 'Baseline';

  const currentDigital = profile.socialMediaPresence;
  const afterDigital =
    currentDigital === 'Strong & Active'
      ? 'Strong & Active + Optimized GBP & WhatsApp Loop'
      : 'Consistent (2–3x/wk) + Verified Google Business Profile';

  const currency: CurrencyCode = profile.currencyCode ?? 'INR';
  const assumptions: string[] = [
    `Revenue Scenario Assumption (+${revenueLiftPct}%): Driven by higher local search discovery, curated value bundles lifting average basket size, and systematic repeat follow-ups.`,
    isDeficitOrHighCost
      ? `Cost Discipline Assumption (${nonMktCostChangePct}% on non-marketing overhead): Assumes trimming slow-moving stock, vendor renegotiation, or off-peak staffing optimization.`
      : 'Operating Overhead Assumption: Non-marketing fixed costs (rent/payroll) held stable as existing capacity absorbs incremental volume.',
    `Marketing Budget Adjustment (+${formatCurrency(addedMktBudget, currency)}/month): Reinvested selectively into local discovery, in-store review QR capture, and WhatsApp catalogue campaigns.`,
    'Important Disclaimer: This "After" view is an illustrative scenario built strictly on the stated mathematical assumptions—not a guaranteed future outcome.',
  ];

  return {
    assumptions,
    current: {
      revenue: rev,
      expenses: exp,
      surplus,
      marginPct: metrics.operatingMarginPct,
      marketingSpend: mkt,
      monthlyCustomers: cust,
      retentionLevel: currentRetentionLabel,
      digitalPresence: currentDigital,
    },
    afterScenario: {
      revenue: afterRev,
      expenses: afterExp,
      surplus: afterSurplus,
      marginPct: afterMarginPct,
      marketingSpend: afterMkt,
      monthlyCustomers: afterCustomers,
      retentionLevel: 'Structured WhatsApp & 2nd-Visit Loyalty Loop',
      digitalPresence: afterDigital,
    },
  };
}

export interface CompetitorScenarioPreset {
  id: string;
  label: string;
  rationale: string;
  salesGrowthPct: number;
  expenseReductionPct: number;
  marketingBudget: number;
  customerGrowthPct: number;
  retentionBoostPct: number;
  avgTransactionValue: number;
}

export function getCompetitorInformedPresets(
  profile: BusinessProfile,
  metrics: FinancialMetrics
): CompetitorScenarioPreset[] {
  const discovered = profile.discoveredResearch?.connected
    ? profile.discoveredResearch.competitors
    : [];
  if (discovered.length === 0) return [];

  const baseRev = metrics.monthlyRevenue ?? 0;
  const baseMkt = metrics.monthlyMarketingBudget ?? 0;
  const baseAtv =
    metrics.calculatedAvgTransactionValue ?? metrics.reportedAvgTransactionValue ?? 500;

  const noWebsiteCount = discovered.filter((c) => !c.websiteUrl).length;
  const directCount = discovered.filter((c) => c.competitorType === 'direct').length;
  const areaName = profile.discoveredResearch?.searchArea?.locality || profile.location || 'your area';

  const presets: CompetitorScenarioPreset[] = [
    {
      id: 'maps-visibility',
      label: 'Maps & Digital Discovery Capture',
      rationale: `Illustrative assumption: ${noWebsiteCount} of ${discovered.length} nearby peers in ${areaName} lack a website—prioritizing Google Business Profile + WhatsApp catalog visibility.`,
      salesGrowthPct: 14,
      expenseReductionPct: 2,
      marketingBudget: baseMkt > 0 ? Math.round(baseMkt * 1.15) : Math.max(1500, Math.round(baseRev * 0.03)),
      customerGrowthPct: 12,
      retentionBoostPct: 6,
      avgTransactionValue: Math.round(baseAtv * 1.03),
    },
    {
      id: 'niche-differentiation',
      label: 'Niche Differentiation & Repeat Loyalty',
      rationale: `Illustrative assumption: With ${directCount} direct nearby competitors, lifting repeat visits and curated basket size protects margin better than price cuts.`,
      salesGrowthPct: 18,
      expenseReductionPct: 4,
      marketingBudget: baseMkt > 0 ? Math.round(baseMkt * 1.25) : Math.max(2000, Math.round(baseRev * 0.04)),
      customerGrowthPct: 8,
      retentionBoostPct: 14,
      avgTransactionValue: Math.round(baseAtv * 1.08),
    },
  ];

  return presets;
}

