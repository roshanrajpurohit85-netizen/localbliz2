import {
  BusinessProfile,
  FinancialMetrics,
  HealthScoreBreakdown,
  RoadmapTask,
} from '../types/business';
import { formatINR } from '../utils/formatters';

export function generateGrowthRoadmap(
  profile: BusinessProfile,
  metrics: FinancialMetrics,
  healthScore: HealthScoreBreakdown
): RoadmapTask[] {
  const tasks: RoadmapTask[] = [];
  const activeChannels = profile.marketingChannels.filter((c) => c !== 'None');
  const name = profile.businessName || 'your business';

  // --- FIRST 7 DAYS: Immediate Improvements ---
  if (!activeChannels.includes('Google Business Profile')) {
    tasks.push({
      id: 'rm-7d-gbp',
      horizon: 'short',
      horizonLabel: 'First 7 Days',
      title: 'Claim & Complete Google Business Profile',
      objective: 'Capture free high-intent local Maps & "near me" search traffic.',
      description: `Verify ${name}'s Google Maps listing with accurate hours, phone/WhatsApp link, location pin in ${profile.location || 'your area'}, and 10+ clear photos.`,
      priority: 'High',
      estimatedCost: '₹0',
      estimatedEffort: '2 hours',
      kpi: 'Verified profile live + 10 photos uploaded',
      expectedResult: 'Immediate discoverability on local Google Search and Maps.',
      sourceModule: 'Digital Presence',
    });
  }

  if (metrics.isDeficit || (metrics.expenseRatioPct !== null && metrics.expenseRatioPct > 85)) {
    tasks.push({
      id: 'rm-7d-cost-audit',
      horizon: 'short',
      horizonLabel: 'First 7 Days',
      title: 'Line-by-Line Operating Cost & Margin Audit',
      objective: 'Identify immediate expense leakages pressuring monthly cash flow.',
      description: `Audit your ${formatINR(metrics.monthlyOperatingExpenses)} monthly operating costs, separating fixed occupancy/payroll from discretionary or slow-moving vendor spend.`,
      priority: 'High',
      estimatedCost: '₹0',
      estimatedEffort: '3 hours',
      kpi: 'Target 5–8% non-essential cost reduction identified',
      expectedResult: 'Clear cost-containment plan before committing additional spend.',
      sourceModule: 'Financial Insights',
    });
  } else {
    tasks.push({
      id: 'rm-7d-billing-log',
      horizon: 'short',
      horizonLabel: 'First 7 Days',
      title: 'Start Daily Customer & Opt-In Capture Log',
      objective: 'Build an accurate baseline of daily bills and repeat-buyer contacts.',
      description:
        'Record daily customer count, total sales, and opt-in WhatsApp numbers at checkout for post-purchase updates.',
      priority: 'High',
      estimatedCost: '₹0',
      estimatedEffort: '15 mins/day',
      kpi: '60%+ checkout phone opt-in rate on walk-in bills',
      expectedResult: 'Reliable customer base ready for low-cost repeat campaigns.',
      sourceModule: 'Customer Management',
    });
  }

  tasks.push({
    id: 'rm-7d-wa-catalog',
    horizon: 'short',
    horizonLabel: 'First 7 Days',
    title: 'Set Up WhatsApp Business Catalog & Auto-Greeting',
    objective: 'Make inquiry and repeat ordering effortless for local customers.',
    description: `Upload your 10 highest-margin ${profile.category.toLowerCase()} offerings with clear INR prices and store timings.`,
    priority: 'Medium',
    estimatedCost: '₹0',
    estimatedEffort: '2 hours',
    kpi: '10 catalog items published with pricing',
    expectedResult: 'Faster inquiry replies and easy forwarding by satisfied buyers.',
    sourceModule: 'Marketing Consultant',
  });

  // --- FIRST 30 DAYS: Marketing & Operational Improvements ---
  tasks.push({
    id: 'rm-30d-content',
    horizon: 'medium',
    horizonLabel: 'First 30 Days',
    title: 'Execute 4-Week Visual Proof & Review Sprint',
    objective: 'Eliminate inactive online appearance and build social trust.',
    description: `Publish 2 weekly product/service posts for ${profile.targetAgeGroup} and invite satisfied checkout buyers via QR card to leave Google reviews.`,
    priority: 'High',
    estimatedCost: '₹500 – ₹1,500',
    estimatedEffort: '2 hrs/week',
    kpi: '8+ posts published & 15+ new Google reviews',
    expectedResult: 'Credible active online footprint converting searchers into visitors.',
    sourceModule: 'Marketing Strategy',
  });

  tasks.push({
    id: 'rm-30d-bundle',
    horizon: 'medium',
    horizonLabel: 'First 30 Days',
    title: 'Launch 2–3 High-Margin Value Bundles',
    objective: 'Lift average transaction value without relying on store-wide discounts.',
    description: `Package complementary ${profile.category.toLowerCase()} offerings aimed at raising your average ticket${metrics.calculatedAvgTransactionValue ? ` (~${formatINR(metrics.calculatedAvgTransactionValue)})` : ''} by 8–12%.`,
    priority: 'Medium',
    estimatedCost: '₹0 – ₹800 (counter signage)',
    estimatedEffort: '3 hours',
    kpi: '+10% lift in Average Transaction Value',
    expectedResult: 'Higher revenue and gross margin per existing customer visit.',
    sourceModule: 'Financial Insights',
  });

  // --- FIRST 60 DAYS: Customer Retention & Business Optimisation ---
  tasks.push({
    id: 'rm-60d-retention',
    horizon: 'sixty',
    horizonLabel: 'First 60 Days',
    title: 'Activate 2nd-Visit Loyalty & Bring-a-Friend Referral Loop',
    objective: 'Convert one-time buyers into recurring customers and referral advocates.',
    description:
      'Deliver a modest 2nd-visit privilege card at billing and send a polite bi-weekly WhatsApp stock/offer update to opted-in buyers.',
    priority: 'High',
    estimatedCost: '₹500 – ₹2,000',
    estimatedEffort: '4 hours setup',
    kpi: '15–20% repeat visit rate within 60 days',
    expectedResult: 'Predictable recurring revenue base with lower acquisition cost.',
    sourceModule: 'Customer Analysis',
  });

  tasks.push({
    id: 'rm-60d-ops',
    horizon: 'sixty',
    horizonLabel: 'First 60 Days',
    title: 'Optimize Peak-Hour Staffing & Slow-Moving Inventory',
    objective: 'Align operating costs with actual hourly and weekly demand curves.',
    description:
      'Review 60 days of sales logs to rebalance staff shift hours, clear aged inventory via targeted bundles, and negotiate supplier payment/bulk terms.',
    priority: 'Medium',
    estimatedCost: '₹0',
    estimatedEffort: '4 hours',
    kpi: '2–4 percentage point reduction in Expense Ratio',
    expectedResult: 'Healthier operating surplus buffer across slow and peak weeks.',
    sourceModule: 'Financial Insights',
  });

  // --- FIRST 90 DAYS: Growth & Strategic Expansion ---
  tasks.push({
    id: 'rm-90d-review',
    horizon: 'long',
    horizonLabel: 'First 90 Days',
    title: 'Quarterly Financial & Marketing ROI Re-Calibration',
    objective: 'Reinvest marketing budget strictly into proven customer channels.',
    description: `Compare actual monthly KPI logs against your ${metrics.monthlyRevenueTarget ? formatINR(metrics.monthlyRevenueTarget) : 'growth'} target and drop underperforming activities.`,
    priority: 'High',
    estimatedCost: '₹0',
    estimatedEffort: '2 hours',
    kpi: '3 months of verified KPI logs reviewed',
    expectedResult: 'Disciplined capital allocation entering next quarter.',
    sourceModule: 'KPI Tracking',
  });

  tasks.push({
    id: 'rm-90d-scale',
    horizon: 'long',
    horizonLabel: 'First 90 Days',
    title:
      profile.objectives.includes('Expand business') || healthScore.overallScore >= 65
        ? 'Scale Hyperlocal Ordering & Neighborhood Partnerships'
        : 'Solidify Repeat Household Subscriptions / Retainers',
    objective: 'Expand local catchment reach without taking on additional physical rent.',
    description: `Formalize 2 cross-referral partnerships with nearby non-competing businesses in ${profile.location || 'your area'} and streamline WhatsApp pre-orders/bookings.`,
    priority: 'Standard',
    estimatedCost: '₹1,000 – ₹3,500',
    estimatedEffort: '6 hours',
    kpi: '2 active local partner tie-ups + 20% inquiries via digital/referral channels',
    expectedResult: 'Compounding organic customer flow independent of street footfall.',
    sourceModule: 'Strategic Planning',
  });

  return tasks;
}
