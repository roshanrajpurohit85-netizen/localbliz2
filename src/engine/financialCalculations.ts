import { BusinessProfile, FinancialAlert, FinancialMetrics } from '../types/business';
import { formatCurrency, formatPercent } from '../utils/formatters';

export function calculateFinancialMetrics(profile: BusinessProfile): FinancialMetrics {
  const currency = profile.currencyCode ?? 'INR';
  const rev =
    profile.monthlyRevenue !== null && profile.monthlyRevenue >= 0
      ? profile.monthlyRevenue
      : null;
  const exp =
    profile.monthlyOperatingExpenses !== null && profile.monthlyOperatingExpenses >= 0
      ? profile.monthlyOperatingExpenses
      : null;
  const mkt =
    profile.monthlyMarketingBudget !== null && profile.monthlyMarketingBudget >= 0
      ? profile.monthlyMarketingBudget
      : null;
  const rent =
    profile.monthlyRent !== null && profile.monthlyRent >= 0 ? profile.monthlyRent : null;
  const emp =
    profile.employeeExpenses !== null && profile.employeeExpenses >= 0
      ? profile.employeeExpenses
      : null;
  const other =
    profile.otherOperatingCosts !== null && profile.otherOperatingCosts >= 0
      ? profile.otherOperatingCosts
      : null;
  const adSpend =
    profile.advertisingExpenditure !== null && profile.advertisingExpenditure >= 0
      ? profile.advertisingExpenditure
      : null;
  const customers =
    profile.estimatedMonthlyCustomers !== null && profile.estimatedMonthlyCustomers > 0
      ? profile.estimatedMonthlyCustomers
      : null;

  const hasCoreFinancials = rev !== null && exp !== null;
  const grossOperatingSurplus = hasCoreFinancials ? rev - exp : null;

  const operatingMarginPct =
    rev !== null && rev > 0 && exp !== null ? ((rev - exp) / rev) * 100 : null;

  const expenseRatioPct =
    rev !== null && rev > 0 && exp !== null ? (exp / rev) * 100 : null;

  const marketingBudgetRatioPct =
    rev !== null && rev > 0 && mkt !== null ? (mkt / rev) * 100 : null;

  const rentToRevenuePct =
    rev !== null && rev > 0 && rent !== null ? (rent / rev) * 100 : null;

  const employeeCostToRevenuePct =
    rev !== null && rev > 0 && emp !== null ? (emp / rev) * 100 : null;

  const calculatedAvgTransactionValue =
    rev !== null && rev > 0 && customers !== null ? rev / customers : null;

  const growthPct = Number.isFinite(profile.targetGrowthPercentage)
    ? profile.targetGrowthPercentage
    : 15;
  const monthlyRevenueTarget =
    rev !== null && rev > 0 ? rev * (1 + growthPct / 100) : null;

  const expenseBreakdownSum = (rent ?? 0) + (emp ?? 0) + (mkt ?? 0) + (other ?? 0);
  const unallocatedOperatingCost =
    exp !== null ? Math.max(0, exp - expenseBreakdownSum) : 0;

  // Break-even estimation only when both revenue and at least rent or payroll fixed costs are provided
  let estimatedFixedCosts: number | null = null;
  let estimatedVariableCosts: number | null = null;
  let estimatedBreakEvenRevenue: number | null = null;
  let breakEvenNote =
    'Insufficient data: Enter monthly operating expenses alongside rent and employee costs to estimate break-even revenue.';

  if (rev !== null && rev > 0 && exp !== null && (rent !== null || emp !== null)) {
    const fixed = (rent ?? 0) + (emp ?? 0) + (mkt ?? 0);
    const variable = Math.max(0, exp - fixed);
    estimatedFixedCosts = fixed;
    estimatedVariableCosts = variable;
    const variableRatio = variable / rev;
    const contributionMarginRatio = 1 - variableRatio;
    if (contributionMarginRatio > 0.05 && fixed > 0) {
      estimatedBreakEvenRevenue = Math.round(fixed / contributionMarginRatio);
      breakEvenNote = `Estimated assuming fixed commitments (Rent + Payroll + Marketing = ${formatCurrency(fixed, currency)}) and variable/other costs of ${formatCurrency(variable, currency)} (${formatPercent(variableRatio * 100)} of revenue).`;
    } else {
      breakEvenNote =
        'Variable operating costs consume nearly all revenue (contribution margin ≤ 5%), making fixed-cost break-even unstable until direct costs are reduced.';
    }
  }

  const revenuePerEmployee =
    rev !== null && rev > 0 && profile.employees !== null && profile.employees > 0
      ? Math.round(rev / profile.employees)
      : null;

  return {
    monthlyRevenue: rev,
    monthlyOperatingExpenses: exp,
    monthlyMarketingBudget: mkt,
    monthlyRent: rent,
    employeeExpenses: emp,
    otherOperatingCosts: other,
    advertisingExpenditure: adSpend,
    grossOperatingSurplus,
    operatingMarginPct,
    expenseRatioPct,
    marketingBudgetRatioPct,
    rentToRevenuePct,
    employeeCostToRevenuePct,
    revenuePerEmployee,
    calculatedAvgTransactionValue,
    reportedAvgTransactionValue: profile.averageTransactionValue,
    estimatedMonthlyCustomers: profile.estimatedMonthlyCustomers,
    monthlyRevenueTarget,
    targetGrowthPercentage: growthPct,
    expenseBreakdownSum,
    unallocatedOperatingCost,
    estimatedFixedCosts,
    estimatedVariableCosts,
    estimatedBreakEvenRevenue,
    breakEvenNote,
    isDeficit: grossOperatingSurplus !== null && grossOperatingSurplus < 0,
    hasCoreFinancials,
  };
}

export function generateFinancialAlerts(
  profile: BusinessProfile,
  metrics: FinancialMetrics
): FinancialAlert[] {
  const currency = profile.currencyCode ?? 'INR';
  const formatMoney = (v: number | null | undefined, fb = 'Unavailable') =>
    formatCurrency(v, currency, fb);
  const alerts: FinancialAlert[] = [];

  if (
    !metrics.hasCoreFinancials ||
    metrics.monthlyRevenue === null ||
    metrics.monthlyOperatingExpenses === null
  ) {
    alerts.push({
      id: 'fin-missing',
      severity: 'info',
      title: 'Preliminary revenue entered — operating expenses still required',
      detail:
        'Add your monthly operating expenses (rent, payroll, utilities, stock costs) to calculate profitability margins, break-even estimates, and cost-ratio diagnostics.',
      metricContext: 'Expenses: Insufficient data',
    });
    return alerts;
  }

  if (metrics.monthlyRevenue === 0) {
    alerts.push({
      id: 'fin-zero-rev',
      severity: 'warning',
      title: 'Zero monthly revenue reported',
      detail:
        `Because reported monthly revenue is ${formatMoney(0)}, operating margin and expense ratios cannot be computed meaningfully. Verify if the business is pre-launch or update average monthly sales.`,
      metricContext: `Revenue: ${formatMoney(0)}`,
    });
  }

  if (metrics.isDeficit && metrics.grossOperatingSurplus !== null) {
    alerts.push({
      id: 'fin-deficit',
      severity: 'critical',
      title: 'Operating expenses exceed monthly revenue',
      detail: `Reported operating costs (${formatMoney(metrics.monthlyOperatingExpenses)}) exceed monthly revenue (${formatMoney(metrics.monthlyRevenue)}), creating an estimated monthly operating deficit of ${formatMoney(Math.abs(metrics.grossOperatingSurplus))}. Immediate cost containment and break-even volume review are recommended.`,
      metricContext: `Deficit: ${formatMoney(metrics.grossOperatingSurplus)}`,
    });
  } else if (metrics.operatingMarginPct !== null) {
    if (metrics.operatingMarginPct >= 20) {
      alerts.push({
        id: 'fin-healthy-margin',
        severity: 'positive',
        title: 'Healthy estimated gross operating margin',
        detail: `Estimated operating surplus is ${formatMoney(metrics.grossOperatingSurplus)} (${formatPercent(metrics.operatingMarginPct)} of revenue). Note that operating surplus excludes income taxes, loan EMIs, and depreciation.`,
        metricContext: `Operating Margin: ${formatPercent(metrics.operatingMarginPct)}`,
      });
    } else if (metrics.operatingMarginPct >= 10) {
      alerts.push({
        id: 'fin-moderate-margin',
        severity: 'info',
        title: 'Moderate operating cushion with cost sensitivity',
        detail: `Estimated gross operating surplus is ${formatMoney(metrics.grossOperatingSurplus)} (${formatPercent(metrics.operatingMarginPct)} margin). Small dips in demand or supplier hikes could compress surplus quickly.`,
        metricContext: `Operating Margin: ${formatPercent(metrics.operatingMarginPct)}`,
      });
    } else {
      alerts.push({
        id: 'fin-thin-margin',
        severity: 'warning',
        title: 'Positive revenue but thin operating margin',
        detail: `Estimated operating margin is ${formatPercent(metrics.operatingMarginPct)} (${formatMoney(metrics.grossOperatingSurplus)} surplus). Audit major cost buckets—especially rent, staffing productivity, and vendor pricing—before scaling ad spend.`,
        metricContext: `Expense Ratio: ${formatPercent(metrics.expenseRatioPct)}`,
      });
    }
  }

  if (metrics.rentToRevenuePct !== null && metrics.rentToRevenuePct > 20) {
    alerts.push({
      id: 'fin-high-rent',
      severity: 'warning',
      title: 'Rent absorbs a high share of monthly revenue',
      detail: `Monthly rent (${formatMoney(metrics.monthlyRent)}) accounts for ${formatPercent(metrics.rentToRevenuePct)} of revenue. In ${profile.category.toLowerCase()}, rent above 15–20% pressures profitability—improve off-peak utilization or raise average ticket via bundling.`,
      metricContext: `Rent / Revenue: ${formatPercent(metrics.rentToRevenuePct)}`,
    });
  }

  if (metrics.employeeCostToRevenuePct !== null && metrics.employeeCostToRevenuePct > 30) {
    alerts.push({
      id: 'fin-high-payroll',
      severity: 'warning',
      title: 'Staffing expenses are elevated relative to turnover',
      detail: `Employee costs (${formatMoney(metrics.employeeExpenses)}) absorb ${formatPercent(metrics.employeeCostToRevenuePct)} of monthly revenue. Track revenue generated per staff member and align shift schedules to peak hours.`,
      metricContext: `Payroll / Revenue: ${formatPercent(metrics.employeeCostToRevenuePct)}`,
    });
  }

  if (metrics.marketingBudgetRatioPct !== null) {
    if (metrics.marketingBudgetRatioPct < 2) {
      alerts.push({
        id: 'fin-low-mkt',
        severity: 'warning',
        title: 'Marketing investment is conservative relative to revenue',
        detail: `Only ${formatPercent(metrics.marketingBudgetRatioPct)} of revenue (${formatMoney(metrics.monthlyMarketingBudget)}) is allocated to marketing. Prioritize organic systems (Google Business Profile, WhatsApp follow-ups) alongside selective local boosts.`,
        metricContext: `Marketing Ratio: ${formatPercent(metrics.marketingBudgetRatioPct)}`,
      });
    } else if (metrics.marketingBudgetRatioPct > 15) {
      alerts.push({
        id: 'fin-high-mkt',
        severity: 'warning',
        title: 'Marketing expenditure is high relative to current revenue',
        detail: `Marketing accounts for ${formatPercent(metrics.marketingBudgetRatioPct)} of revenue (${formatMoney(metrics.monthlyMarketingBudget)}). Audit campaign-level acquisition cost to ensure paid channels drive repeat buyers.`,
        metricContext: `Marketing Ratio: ${formatPercent(metrics.marketingBudgetRatioPct)}`,
      });
    } else {
      alerts.push({
        id: 'fin-balanced-mkt',
        severity: 'positive',
        title: 'Balanced marketing allocation relative to turnover',
        detail: `Marketing spend (${formatMoney(metrics.monthlyMarketingBudget)}, or ${formatPercent(metrics.marketingBudgetRatioPct)} of revenue) sits within a sustainable small-business range. Focus on conversion and repeat visits.`,
        metricContext: `Marketing Ratio: ${formatPercent(metrics.marketingBudgetRatioPct)}`,
      });
    }
  }

  return alerts;
}
