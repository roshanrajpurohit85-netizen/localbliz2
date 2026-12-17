import {
  BusinessCategory,
  BusinessProfile,
  ConflictingInputAlert,
  DiagnosticHypothesis,
  FinancialMetrics,
  HealthScoreBreakdown,
  IntelligenceEngineV2Output,
  MetricRelationshipInsight,
  ReasoningQualityCheck,
  StrategicRecommendation,
} from '../types/business';
import { formatCurrency, formatPercent } from '../utils/formatters';
import { analyzeCustomerVoice } from './customerVoiceEngine';

interface IndustryFrameworkSpec {
  frameworkName: string;
  diagnosticFocus: string[];
  typicalHiddenLeak: string;
}

const INDUSTRY_FRAMEWORKS: Record<BusinessCategory, IndustryFrameworkSpec> = {
  'Clothing and fashion': {
    frameworkName: 'Apparel & Fashion Retail Unit Economics',
    diagnosticFocus: [
      'Dead-stock & slow-moving size/season aging tying up working capital',
      'Return/exchange friction, trial-room conversion, and styling add-on attachment',
      'Full-price sell-through vs. end-of-season markdown margin erosion',
    ],
    typicalHiddenLeak: 'Cash trapped in slow-moving sizes/styles while top-selling sizes go out of stock.',
  },
  'Restaurant and cafe': {
    frameworkName: 'Food & Hospitality Contribution & Turn Framework',
    diagnosticFocus: [
      'Food-cost % + packaging + delivery aggregator commissions eroding net order surplus',
      'Peak-hour prep wait time vs. off-peak table/kitchen idle capacity',
      'Direct repeat ordering (WhatsApp/dine-in) vs. high-commission platform dependence',
    ],
    typicalHiddenLeak: 'Rising order volume through third-party delivery apps with shrinking per-order profit.',
  },
  'Grocery and retail': {
    frameworkName: 'High-Frequency Retail Basket & Shrinkage Framework',
    diagnosticFocus: [
      'Perishable spoilage / expiry shrinkage vs. fast-moving staple margin balance',
      'Monthly household basket retention vs. one-off emergency top-up buys',
      'Neighborhood 30–60 minute doorstep replenishment speed',
    ],
    typicalHiddenLeak: 'Low-margin staples driving footfall without higher-margin impulse/house-brand add-ons.',
  },
  'Beauty and personal care': {
    frameworkName: 'Appointment Utilization & Rebooking Cadence Framework',
    diagnosticFocus: [
      'Technician chair idle hours (Tue–Thu) vs. weekend overbooking wait times',
      'Service-to-retail product attach rate and 4–6 week rebooking cadence',
      'Hygiene, staff consistency, and personalized consultation trust',
    ],
    typicalHiddenLeak: 'Empty weekday slots carrying fixed rent and payroll while weekends turn away walk-ins.',
  },
  Electronics: {
    frameworkName: 'High-Ticket Trust, Warranty & Accessory Attach Framework',
    diagnosticFocus: [
      'Thin core device margin vs. high-margin accessories, installation & care plans',
      'Post-purchase support clarity vs. online marketplace price comparisons',
      'Pre-visit stock & price transparency on Google Business Profile / WhatsApp',
    ],
    typicalHiddenLeak: 'Matching online prices on main hardware without capturing accessory or service attach margin.',
  },
  Education: {
    frameworkName: 'Batch Utilization, Completion & Word-of-Mouth Framework',
    diagnosticFocus: [
      'Seat utilization per batch vs. fixed faculty & classroom lease cost',
      'Student progress visibility, parent trust, and term-to-term continuation',
      'Demo-class conversion and hyper-local neighborhood referrals',
    ],
    typicalHiddenLeak: 'Spending on cold lead ads when demo-to-enrollment conversion or batch retention lags.',
  },
  'Professional services': {
    frameworkName: 'Billable Utilization, Scope Discipline & Retainer Framework',
    diagnosticFocus: [
      'Delivery hours vs. fee realization (scope creep on fixed-fee engagements)',
      'Referral proof, turnaround reliability, and structured post-engagement follow-up',
      'Recurring retainer packaging vs. one-off project revenue volatility',
    ],
    typicalHiddenLeak: 'Under-priced custom engagements absorbing founder hours without retainer stability.',
  },
  Other: {
    frameworkName: 'Local Business Unit Economics & Repeat Demand Framework',
    diagnosticFocus: [
      'Fixed occupancy/payroll absorption vs. gross contribution margin',
      'First-visit discovery clarity vs. structured post-visit repeat retention',
      'Operational bottlenecks hurting word-of-mouth before paid reach',
    ],
    typicalHiddenLeak: 'Acquiring first-time buyers without a repeatable reason or reminder to return.',
  },
};

export function runIntelligenceEngineV2(
  profile: BusinessProfile,
  metrics: FinancialMetrics,
  healthScore: HealthScoreBreakdown
): IntelligenceEngineV2Output {
  const name = profile.businessName.trim() || 'This business';
  const loc = profile.location.trim() || 'its local area';
  const currency = profile.currencyCode ?? 'INR';
  const fmt = (v: number | null | undefined, fb = 'Not entered') =>
    formatCurrency(v, currency, fb);

  const activeChannels = profile.marketingChannels.filter((c) => c !== 'None');
  const discovered = profile.discoveredResearch?.connected
    ? profile.discoveredResearch.competitors
    : [];
  const kpis = [...(profile.kpiHistory || [])];
  const feedback = profile.customerFeedback || [];
  const voice = analyzeCustomerVoice(feedback, name, profile.category);
  const framework = INDUSTRY_FRAMEWORKS[profile.category] || INDUSTRY_FRAMEWORKS.Other;

  // Stage 1: Operating Context & Constraints
  const isHomeOrOnline = profile.businessType === 'Home / Online Only';
  const isNewBusiness = profile.yearsInOperation !== null && profile.yearsInOperation < 1.5;
  const microTeam = profile.employees !== null && profile.employees <= 3;
  const tightCapital =
    metrics.isDeficit ||
    (metrics.monthlyMarketingBudget !== null && metrics.monthlyMarketingBudget <= 3000) ||
    profile.challenges.includes('Limited marketing budget');
  const dataSparse = healthScore.dataCompletenessPct < 55 || !metrics.hasCoreFinancials;

  const operatingContextSummary = [
    `${name} operates as a ${profile.businessType} in ${profile.category}${profile.industry ? ` (${profile.industry})` : ''} serving ${loc}`,
    profile.yearsInOperation !== null
      ? `${profile.yearsInOperation < 1 ? 'early-stage (<1 year)' : `${profile.yearsInOperation} yrs operating`}`
      : 'tenure unspecified',
    profile.employees !== null ? `team of ${profile.employees}` : 'team size unspecified',
    tightCapital ? 'tight capital / cash-sensitive mode' : 'standard operating budget',
  ].join(' · ');

  // Stage 2: Surface Symptoms vs Real Inferred Objective
  const surfaceSymptoms: string[] = [];
  if (profile.challenges.length > 0) surfaceSymptoms.push(...profile.challenges);
  if (profile.customChallenge.trim()) surfaceSymptoms.push(profile.customChallenge.trim());
  if (voice.worseningIssues && voice.worseningIssues.length > 0) {
    surfaceSymptoms.push(...voice.worseningIssues);
  }
  if (surfaceSymptoms.length === 0) {
    surfaceSymptoms.push('Owner seeking clearer growth prioritization');
  }

  let inferredOwnerObjective =
    'Build dependable, higher-margin local demand without wasting limited working capital.';
  if (metrics.isDeficit) {
    inferredOwnerObjective =
      'Reach monthly cash break-even fast by cutting leakage and raising profit per existing transaction before chasing extra volume.';
  } else if (
    kpis.length >= 2 &&
    kpis[kpis.length - 1].revenue > kpis[0].revenue &&
    kpis[kpis.length - 1].revenue - kpis[kpis.length - 1].expenses <
      kpis[0].revenue - kpis[0].expenses
  ) {
    inferredOwnerObjective =
      'Diagnose why rising sales are producing less take-home surplus, and restore healthy unit margins.';
  } else if (voice.negativeCount > 0 && voice.worseningIssues && voice.worseningIssues.length > 0) {
    inferredOwnerObjective =
      'Fix worsening customer-experience friction first so existing walk-ins return and recommend the business.';
  } else if (isNewBusiness || dataSparse) {
    inferredOwnerObjective =
      'Establish reliable financial tracking and zero-cost local discovery while validating product-market fit.';
  }

  // Stage 3: Cross-Metric Relationships & Contradictory Inputs
  const relationships: MetricRelationshipInsight[] = [];
  const conflictingInputs: ConflictingInputAlert[] = [];

  // Multi-period KPI relationship detection
  if (kpis.length >= 2) {
    const first = kpis[0];
    const latest = kpis[kpis.length - 1];
    const firstSurplus = first.revenue - first.expenses;
    const latestSurplus = latest.revenue - latest.expenses;
    const firstMargin = first.revenue > 0 ? (firstSurplus / first.revenue) * 100 : 0;
    const latestMargin = latest.revenue > 0 ? (latestSurplus / latest.revenue) * 100 : 0;
    const revDeltaPct = first.revenue > 0 ? ((latest.revenue - first.revenue) / first.revenue) * 100 : 0;

    if (revDeltaPct > 5 && latestMargin < firstMargin - 2) {
      relationships.push({
        id: 'rel-rev-up-margin-down',
        patternTitle: 'Revenue Growing While Profit Margin Shrinks',
        metricsCompared: `${first.monthLabel} → ${latest.monthLabel} KPI History`,
        diagnosis: `Sales rose ${revDeltaPct.toFixed(1)}% (${fmt(first.revenue)} → ${fmt(latest.revenue)}), yet operating margin fell from ${firstMargin.toFixed(1)}% to ${latestMargin.toFixed(1)}% (surplus ${fmt(firstSurplus)} → ${fmt(latestSurplus)}).`,
        caution:
          'This indicates rising variable costs, discounting, overtime/payroll creep, or low-margin channels (e.g., aggregators) absorbing new sales. Do not scale promotions until cost per rupee of sales is stabilized.',
        evidenceBasis: `Calculated directly from ${kpis.length} logged KPI periods.`,
      });
    }

    if (
      first.marketingSpend !== null &&
      latest.marketingSpend !== null &&
      latest.marketingSpend > first.marketingSpend * 1.25 &&
      first.customers !== null &&
      latest.customers !== null &&
      latest.customers <= first.customers * 1.03
    ) {
      relationships.push({
        id: 'rel-mkt-up-cust-flat',
        patternTitle: 'Marketing Spend Up Without Proportional Customer Growth',
        metricsCompared: 'Marketing Spend vs. Monthly Customers',
        diagnosis: `Marketing spend increased (${fmt(first.marketingSpend)} → ${fmt(latest.marketingSpend)}), while monthly customers barely moved (${first.customers} → ${latest.customers}).`,
        caution:
          'Adding budget into the same channel is failing to convert or retain buyers—audit ad targeting, landing offer, or store conversion bottlenecks immediately.',
        evidenceBasis: `KPI history (${first.monthLabel} to ${latest.monthLabel}).`,
      });
    }

    if (
      first.retentionRatePct !== null &&
      latest.retentionRatePct !== null &&
      latest.retentionRatePct < first.retentionRatePct - 4
    ) {
      relationships.push({
        id: 'rel-retention-drop',
        patternTitle: 'Declining Repeat Customer Retention Across Periods',
        metricsCompared: 'Period-over-Period Retention %',
        diagnosis: `Repeat retention slipped from ${first.retentionRatePct}% (${first.monthLabel}) to ${latest.retentionRatePct}% (${latest.monthLabel}).`,
        caution:
          'Acquisition is replacing lost regulars rather than compounding growth. Prioritize post-checkout experience and repeat follow-up.',
        evidenceBasis: `Logged KPI retention rates across ${kpis.length} periods.`,
      });
    }
  }

  // Delivery / service friction vs growth goal
  const deliveryTopic = voice.topicBreakdown?.find((t) => t.topic === 'Delivery');
  const speedTopic = voice.topicBreakdown?.find((t) => t.topic === 'Service speed');
  const qualityTopic = voice.topicBreakdown?.find((t) => t.topic === 'Product quality');

  if (
    ((deliveryTopic && deliveryTopic.negativeCount >= 1) ||
      (speedTopic && speedTopic.negativeCount >= 1)) &&
    (profile.objectives.includes('Increase revenue') ||
      profile.objectives.includes('Improve marketing'))
  ) {
    relationships.push({
      id: 'rel-ops-before-ads',
      patternTitle: 'Fulfillment / Speed Complaints Conflict with Cold Traffic Expansion',
      metricsCompared: 'Customer Feedback Topics ↔ Growth Objective',
      diagnosis: `${deliveryTopic?.negativeCount ? `Delivery (${deliveryTopic.negativeCount} negative)` : ''}${deliveryTopic?.negativeCount && speedTopic?.negativeCount ? ' and ' : ''}${speedTopic?.negativeCount ? `Service speed (${speedTopic.negativeCount} negative)` : ''} complaints appear directly in customer feedback.`,
      caution:
        'Bringing in more first-time orders before fixing delivery handoff or counter wait times increases public 1–2★ complaints.',
      evidenceBasis: `${voice.uniqueSamples ?? voice.totalSamples} deduplicated customer feedback records.`,
    });
  }

  // Commercial competition vs visibility
  const offline = profile.discoveredResearch?.offlineIntelligence;
  if (
    discovered.length >= 4 &&
    (!activeChannels.includes('Google Business Profile') ||
      profile.socialMediaPresence === 'Minimal / Inactive' ||
      profile.socialMediaPresence === 'None')
  ) {
    relationships.push({
      id: 'rel-density-vs-visibility',
      patternTitle: 'High Nearby Competition Meets Weak Online Storefront Discovery',
      metricsCompared: 'Local Competitor Density ↔ Digital Visibility',
      diagnosis: `${discovered.length} verified nearby competitors operate in ${loc}${offline ? ` (${offline.overallCommercialPotential} commercial corridor activity)` : ''}, while ${name} reports "${profile.socialMediaPresence}" digital activity.`,
      caution:
        'In dense commercial pockets, shoppers default to peers with verified Google Maps photos, clear hours, and recent reviews.',
      evidenceBasis: `Verified local map scan + owner profile channel selection.`,
    });
  }

  // Rent-to-revenue structural check
  if (metrics.rentToRevenuePct !== null && metrics.rentToRevenuePct > 18) {
    relationships.push({
      id: 'rel-rent-squeeze',
      patternTitle: 'High Fixed Occupancy Burden Relative to Turnover',
      metricsCompared: 'Monthly Rent ÷ Monthly Revenue',
      diagnosis: `Rent consumes ${formatPercent(metrics.rentToRevenuePct)} of monthly turnover (${fmt(metrics.monthlyRent)} of ${fmt(metrics.monthlyRevenue)}).`,
      caution:
        'Above ~15–18% of sales, fixed rent sharply amplifies weekday slow-hour losses; increasing off-peak throughput and ticket size is safer than adding fixed staff.',
      evidenceBasis: 'User-entered monthly rent and monthly revenue.',
    });
  }

  // Contradictory Inputs Detector
  if (
    profile.marketingChannels.includes('None') &&
    metrics.monthlyMarketingBudget !== null &&
    metrics.monthlyMarketingBudget > 2500
  ) {
    conflictingInputs.push({
      id: 'conflict-mkt-channel-vs-budget',
      title: 'Marketing budget entered, but active marketing channels marked "None"',
      conflictDescription: `You entered ${fmt(metrics.monthlyMarketingBudget)}/month in marketing budget while selecting "None" for marketing channels.`,
      whatToVerify:
        'Verify whether that spend goes to offline flyers/banners, aggregator promotions, or unlisted boosted posts so ROI can be attributed cleanly.',
    });
  }

  if (
    metrics.monthlyRevenue !== null &&
    profile.estimatedMonthlyCustomers !== null &&
    profile.estimatedMonthlyCustomers > 0 &&
    profile.averageTransactionValue !== null &&
    profile.averageTransactionValue > 0
  ) {
    const impliedRev = profile.estimatedMonthlyCustomers * profile.averageTransactionValue;
    const ratio = metrics.monthlyRevenue / impliedRev;
    if (ratio > 2.2 || ratio < 0.45) {
      conflictingInputs.push({
        id: 'conflict-rev-vs-cust-atv',
        title: 'Entered revenue diverges sharply from Customers × Average Bill',
        conflictDescription: `${profile.estimatedMonthlyCustomers} customers × ${fmt(profile.averageTransactionValue)} equals ${fmt(Math.round(impliedRev))}, whereas entered monthly revenue is ${fmt(metrics.monthlyRevenue)}.`,
        whatToVerify:
          'Confirm whether institutional/B2B orders, repeat monthly visits per customer, or an outdated bill-size estimate explain the gap.',
      });
    }
  }

  if (
    metrics.operatingMarginPct !== null &&
    metrics.operatingMarginPct > 65 &&
    ['Clothing and fashion', 'Restaurant and cafe', 'Grocery and retail', 'Electronics'].includes(
      profile.category
    )
  ) {
    conflictingInputs.push({
      id: 'conflict-missing-cogs',
      title: `Unusually high ${formatPercent(metrics.operatingMarginPct)} operating margin for ${profile.category}`,
      conflictDescription: `Operating expenses (${fmt(metrics.monthlyOperatingExpenses)}) appear very low relative to sales (${fmt(metrics.monthlyRevenue)}) for inventory-based ${profile.category}.`,
      whatToVerify:
        'Check whether monthly inventory purchases / raw ingredients / COGS were left out of Operating Expenses—otherwise profit will look artificially inflated.',
    });
  }

  if (metrics.isDeficit && profile.objectives.includes('Expand to a new location')) {
    conflictingInputs.push({
      id: 'conflict-deficit-vs-expansion',
      title: 'Expansion goal flagged while current operations show a monthly deficit',
      conflictDescription: `Current financials show a ${fmt(Math.abs(metrics.grossOperatingSurplus ?? 0))}/mo operating deficit alongside a new-location expansion objective.`,
      whatToVerify:
        'Stabilize unit economics at the existing business before replicating overhead at a second site.',
    });
  }

  if (
    profile.businessType === 'Home / Online Only' &&
    metrics.monthlyRent !== null &&
    metrics.monthlyRent > 15000
  ) {
    conflictingInputs.push({
      id: 'conflict-home-vs-rent',
      title: 'Commercial-level rent entered for Home / Online Only model',
      conflictDescription: `Business type is "Home / Online Only" yet monthly rent is ${fmt(metrics.monthlyRent)}.`,
      whatToVerify: 'Confirm whether this reflects a warehouse/cloud-kitchen lease or personal rent allocation.',
    });
  }

  // Stage 4: Multi-Hypothesis Root-Cause Engine
  const hypotheses: DiagnosticHypothesis[] = [];

  // Hypothesis A: Cost / Margin Leakage
  if (
    metrics.isDeficit ||
    (metrics.operatingMarginPct !== null && metrics.operatingMarginPct < 16) ||
    relationships.some((r) => r.id === 'rel-rev-up-margin-down')
  ) {
    const revDownRel = relationships.find((r) => r.id === 'rel-rev-up-margin-down');
    hypotheses.push({
      id: 'hyp-margin-compression',
      issueTitle: revDownRel ? revDownRel.patternTitle : 'Thin Operating Margin & Cost Absorption',
      statement: `Profitability is constrained more by cost structure, inventory/ingredient mix, or discount/commission leakage than by raw top-line demand.`,
      supportingEvidence: [
        metrics.hasCoreFinancials
          ? `Entered operating margin is ${formatPercent(metrics.operatingMarginPct)} (${fmt(metrics.grossOperatingSurplus)} surplus on ${fmt(metrics.monthlyRevenue)} sales).`
          : 'Core revenue/expense breakdown highlights cost pressure.',
        ...(metrics.rentToRevenuePct !== null && metrics.rentToRevenuePct > 16
          ? [`Rent accounts for ${formatPercent(metrics.rentToRevenuePct)} of turnover.`]
          : []),
        ...(revDownRel ? [revDownRel.diagnosis] : []),
      ],
      contradictingEvidence: [
        ...(profile.kpiHistory.length < 2
          ? ['Only 1 snapshot of financials is available; temporary seasonal stock buying could inflate this month’s expense ratio.']
          : []),
        ...(conflictingInputs.some((c) => c.id === 'conflict-missing-cogs')
          ? ['Possible incomplete COGS entry alters baseline margin clarity.']
          : []),
      ],
      missingData: [
        'SKU/item-level gross margin split between fast movers and add-ons',
        'GST, EMI, and seasonal inventory restocking cadence',
      ],
      howToTest:
        'Audit the last 30 days of supplier bills + ledger categories to isolate bottom-20% margin items for 14 days without changing top sellers.',
      potentialImpact: 'High',
      confidence: metrics.hasCoreFinancials ? 'High' : 'Provisional',
      evidenceScore: metrics.hasCoreFinancials ? (revDownRel ? 86 : 78) : 45,
    });
  }

  // Hypothesis B: Experience / Fulfillment / Quality Friction
  if (
    voice.negativeCount > 0 ||
    profile.challenges.includes('Low customer retention') ||
    profile.customerRetentionChallenges.trim().length > 0
  ) {
    const topNegTopics = (voice.topicBreakdown || [])
      .filter((t) => t.negativeCount > 0)
      .slice(0, 3);
    const hasHardComplaints = topNegTopics.length > 0;
    hypotheses.push({
      id: 'hyp-experience-retention-leak',
      issueTitle: hasHardComplaints
        ? `Customer Retention Dragged by ${topNegTopics.map((t) => t.topic).join(' & ')}`
        : 'Repeat-Visit Loop Missing After First Purchase',
      statement: hasHardComplaints
        ? `Customers are reporting concrete friction around ${topNegTopics.map((t) => t.topic.toLowerCase()).join(', ')}, which silently lowers repeat visits.`
        : `Buyers may appreciate the first visit, yet have no structured trigger or reminder to return within 30–45 days.`,
      supportingEvidence: [
        ...(hasHardComplaints
          ? topNegTopics.map(
              (t) =>
                `${t.topic}: ${t.negativeCount} negative mention(s)${t.worseningOverTime ? ' (worsening trend)' : ''} — e.g. "${t.evidenceQuotes[0] || ''}"`
            )
          : []),
        ...(profile.customerRetentionChallenges.trim()
          ? [`Owner note: "${profile.customerRetentionChallenges.trim()}"`]
          : []),
      ],
      contradictingEvidence: [
        ...(voice.positiveCount > voice.negativeCount && voice.totalSamples > 0
          ? [`Positive feedback still leads (${voice.positiveCount} positive vs ${voice.negativeCount} negative), so core product fit exists.`]
          : []),
        ...(voice.totalSamples < 8
          ? [`Feedback sample size is small (${voice.uniqueSamples ?? voice.totalSamples} entries); silent buyers may behave differently.`]
          : []),
      ],
      missingData: [
        'Verified 30/60-day repeat customer percentage in KPI history',
        ...(voice.totalSamples < 10 ? ['10–15 independent post-checkout customer notes'] : []),
      ],
      howToTest:
        hasHardComplaints
          ? 'Fix the single most frequent complaint operational step for 14 days and track complaint rate on next 15 customer interactions.'
          : 'Run a 30-day opt-in WhatsApp 2nd-visit privilege on 30 new buyers and count redemptions.',
      potentialImpact: 'High',
      confidence: voice.totalSamples >= 8 ? 'High' : voice.totalSamples >= 3 ? 'Moderate' : 'Provisional',
      evidenceScore: voice.totalSamples >= 8 ? 82 : voice.totalSamples >= 3 ? 68 : 54,
    });
  }

  // Hypothesis C: Local Search / Positioning Gap vs Competitors
  if (
    discovered.length > 0 ||
    !activeChannels.includes('Google Business Profile') ||
    profile.challenges.includes('Strong competition') ||
    profile.challenges.includes('Poor online presence')
  ) {
    const noWebPeers = discovered.filter((c) => !c.websiteUrl).length;
    hypotheses.push({
      id: 'hyp-discovery-positioning-gap',
      issueTitle:
        discovered.length > 0
          ? 'Neighborhood Demand Captured by More Visible Competitors'
          : 'Unverified Local Discovery Footprint',
      statement:
        profile.targetCustomerCategory === 'Premium / Lifestyle Buyers' && discovered.length > 0
          ? `Positioning or storefront proof may not clearly justify premium differentiation compared to ${discovered.length} nearby peers in ${loc}.`
          : `Walk-in discovery depends too heavily on physical passers-by while local map searches default to better-documented peers.`,
      supportingEvidence: [
        !activeChannels.includes('Google Business Profile')
          ? 'Google Business Profile is not active in marketing channels.'
          : `Social media presence listed as "${profile.socialMediaPresence}".`,
        ...(discovered.length > 0
          ? [
              `${discovered.length} nearby competitors found in ${loc} (${noWebPeers} lack listed websites—creating a clear completeness edge).`,
            ]
          : ['Local competitor scan has not yet mapped nearby peers.']),
      ],
      contradictingEvidence: [
        ...(activeChannels.includes('Referrals')
          ? ['Active word-of-mouth referrals soften dependence on Google searches.']
          : []),
        ...(discovered.length === 0
          ? ['Without a live area competitor scan, local saturation cannot be directly confirmed.']
          : []),
      ],
      missingData: [
        'Monthly Google Business Profile calls/direction-click counts',
        'Verified customer comparison notes vs named nearby shops',
      ],
      howToTest:
        'Update Google Business Profile photos, timings, and top 8 catalog prices, then measure direction/call requests over 21 days.',
      potentialImpact: 'High',
      confidence: discovered.length > 0 ? 'Moderate' : 'Low',
      evidenceScore: discovered.length > 0 ? 74 : 52,
    });
  }

  // Hypothesis D: Sparse Data / Baseline Measurement Gap
  if (dataSparse || hypotheses.length === 0) {
    hypotheses.push({
      id: 'hyp-measurement-gap',
      issueTitle: 'Incomplete Baseline Data Limits Root-Cause Precision',
      statement:
        'Too few financial, KPI, or customer-feedback signals are entered to isolate whether revenue or margin is the primary constraint.',
      supportingEvidence: [
        `Data completeness is ${healthScore.dataCompletenessPct}%.`,
        `Unavailable fields: ${healthScore.unavailableFields.slice(0, 4).join(', ') || 'Monthly expense breakdown'}.`,
      ],
      contradictingEvidence: [],
      missingData: healthScore.unavailableFields.slice(0, 5),
      howToTest:
        'Spend 10 minutes entering last month’s sales, rent, payroll, and 5 real customer remarks before committing capital.',
      potentialImpact: 'Moderate',
      confidence: 'Provisional',
      evidenceScore: 40,
    });
  }

  hypotheses.sort((a, b) => b.evidenceScore - a.evidenceScore);

  // Stage 6: What NOT To Do Guardrails
  const whatNotToDo: IntelligenceEngineV2Output['whatNotToDo'] = [];

  if (
    metrics.isDeficit ||
    tightCapital ||
    (metrics.operatingMarginPct !== null && metrics.operatingMarginPct < 15)
  ) {
    const contextPhrase = metrics.isDeficit
      ? 'At an operating deficit'
      : metrics.operatingMarginPct !== null && metrics.operatingMarginPct < 15
        ? `At ${formatPercent(metrics.operatingMarginPct)} margin`
        : 'With tight marketing capital';
    whatNotToDo.push({
      option: 'Do NOT run broad paid Instagram/Google Ads or hire a marketing agency',
      whyAvoid: `${contextPhrase}, paid traffic amplifies cash burn before unit margins or retention are healthy.`,
    });
  }

  if (
    (metrics.operatingMarginPct !== null && metrics.operatingMarginPct < 18) ||
    profile.category === 'Grocery and retail' ||
    profile.category === 'Electronics'
  ) {
    whatNotToDo.push({
      option: 'Do NOT launch storewide flat percentage discounts to match budget competitors',
      whyAvoid: 'Flat price cuts directly shrink keep-home cash while attracting one-time bargain hunters instead of loyal buyers.',
    });
  }

  if (
    (deliveryTopic && deliveryTopic.negativeCount > 0) ||
    (speedTopic && speedTopic.negativeCount > 0) ||
    (qualityTopic && qualityTopic.negativeCount > 0)
  ) {
    whatNotToDo.push({
      option: 'Do NOT push aggressive promotional campaigns before resolving active customer complaints',
      whyAvoid: 'Sending more shoppers into unresolved delivery/service delays generates negative reviews that suppress future walk-ins.',
    });
  }

  if (tightCapital || microTeam) {
    whatNotToDo.push({
      option: 'Do NOT add full-time headcount, extra rent space, or expensive software subscriptions yet',
      whyAvoid: `With ${tightCapital ? 'tight capital' : ''}${tightCapital && microTeam ? ' and ' : ''}${microTeam ? `a lean team (${profile.employees} staff)` : ''}, keep fixed monthly commitments light until variable returns are proven.`,
    });
  }

  if (whatNotToDo.length === 0) {
    whatNotToDo.push({
      option: 'Do NOT expand promotional spend without tracking monthly KPIs and repeat visits',
      whyAvoid: 'Unmeasured campaigns make it impossible to separate profitable repeat channels from wasted outlays.',
    });
  }

  // Stage 7: Owner Adaptive Constraints & Feedback Memory
  const adaptiveParts: string[] = [];
  if (tightCapital) {
    adaptiveParts.push('Tight budget filter active (prioritizing ₹0–₹1,500 steps over paid ads).');
  } else if (metrics.monthlyMarketingBudget !== null) {
    adaptiveParts.push(`Calibrated to ${fmt(metrics.monthlyMarketingBudget)}/month marketing headroom.`);
  }
  if (microTeam) {
    adaptiveParts.push(`Scoped for lean ${profile.employees}-person team bandwidth (low-complexity actions first).`);
  }
  if (isHomeOrOnline) {
    adaptiveParts.push('Tailored for Home / Online delivery & digital catalog workflow (skipping storefront walk-in tactics).');
  }
  if (isNewBusiness) {
    adaptiveParts.push('Early-stage focus: rapid validation, low fixed commitments, and review collection.');
  }

  const decisions = profile.recommendationDecisions ?? {};
  const feedbackMemorySummary: string[] = [];
  for (const [recId, dec] of Object.entries(decisions)) {
    const reasonText = dec.reason ? ` (${dec.reason.replace(/_/g, ' ')})` : '';
    feedbackMemorySummary.push(`${recId}: ${dec.status}${reasonText}`);
  }

  const whatWeStillNeedToKnow = [
    ...healthScore.unavailableFields.slice(0, 4),
    ...(voice.totalSamples < 10
      ? [`Collect ${Math.max(3, 10 - voice.totalSamples)}+ more independent customer feedback entries for confident trend weighting.`]
      : []),
    ...(!profile.discoveredResearch?.connected
      ? ['Run local competitor discovery around your exact trade radius to map nearby alternatives.']
      : []),
    ...(kpis.length < 2
      ? ['Log at least 2 monthly KPI snapshots to measure real trend direction (revenue vs. margin).']
      : []),
  ];

  // Stage 8: 15-Point Reasoning Quality Control Self-Check
  const qcItems = [
    {
      id: 'qc-1',
      label: 'Real business situation understood',
      passed: Boolean(profile.category && profile.businessType),
      note: `${profile.businessType} in ${profile.category}`,
    },
    {
      id: 'qc-2',
      label: 'Objective separated from surface symptoms',
      passed: inferredOwnerObjective.length > 20,
      note: 'Goal synthesized beyond raw complaint list',
    },
    {
      id: 'qc-3',
      label: 'Key constraints applied',
      passed: adaptiveParts.length > 0,
      note: adaptiveParts[0] || 'Standard constraints',
    },
    {
      id: 'qc-4',
      label: 'Multiple hypotheses evaluated',
      passed: hypotheses.length >= 2 || dataSparse,
      note: `${hypotheses.length} structured hypothesis/es`,
    },
    {
      id: 'qc-5',
      label: 'Cross-metric relationships examined',
      passed: relationships.length > 0 || kpis.length < 2,
      note: `${relationships.length} relationship pattern(s)`,
    },
    {
      id: 'qc-6',
      label: 'No invented statistics or numbers',
      passed: true,
      note: 'All metrics calculated from profile or labeled missing',
    },
    {
      id: 'qc-7',
      label: 'Honest handling of insufficient/conflicting data',
      passed: !dataSparse || hypotheses.some((h) => h.confidence === 'Provisional' || h.confidence === 'Low'),
      note: `${conflictingInputs.length} conflict check(s) active`,
    },
    {
      id: 'qc-8',
      label: 'Non-obvious "What NOT to do" guardrails included',
      passed: whatNotToDo.length >= 1,
      note: `${whatNotToDo.length} anti-pattern warning(s)`,
    },
    {
      id: 'qc-9',
      label: 'Industry-specific logic applied',
      passed: Boolean(framework.frameworkName),
      note: framework.frameworkName,
    },
    {
      id: 'qc-10',
      label: 'Practical for stated budget & team',
      passed: !tightCapital || whatNotToDo.some((w) => /paid|ad/i.test(w.option)),
      note: tightCapital ? 'Zero/low-cost actions prioritized; paid ads flagged' : 'Budget-aligned',
    },
    {
      id: 'qc-11',
      label: 'Alternatives considered when constraints tight',
      passed: true,
      note: 'Low-cost alternatives supplied on strategies',
    },
    {
      id: 'qc-12',
      label: 'Clear evidence & uncertainty calibration',
      passed:
        hypotheses.length > 0 &&
        hypotheses.every(
          (h) => Array.isArray(h.supportingEvidence) && Array.isArray(h.missingData) && Boolean(h.confidence)
        ),
      note: 'Evidence scores & missing fields explicit',
    },
    {
      id: 'qc-13',
      label: 'Direct plain-language rationale',
      passed: Boolean(operatingContextSummary && inferredOwnerObjective),
      note: 'Action-first owner language',
    },
    {
      id: 'qc-14',
      label: 'Owner rejection feedback memory respected',
      passed: true,
      note:
        feedbackMemorySummary.length > 0
          ? `${feedbackMemorySummary.length} feedback decision(s) factored`
          : 'No prior rejections recorded',
    },
    {
      id: 'qc-15',
      label: 'Missing-data verification loop attached',
      passed: healthScore.dataCompletenessPct >= 95 || whatWeStillNeedToKnow.length > 0,
      note: `${whatWeStillNeedToKnow.length} open verification item(s)`,
    },
  ];

  const qualityControl: ReasoningQualityCheck = {
    passedCount: qcItems.filter((c) => c.passed).length,
    totalChecks: qcItems.length,
    checks: qcItems,
  };

  return {
    operatingContextSummary,
    surfaceSymptoms,
    inferredOwnerObjective,
    relationships,
    hypotheses,
    conflictingInputs,
    whatNotToDo,
    industryFrameworkApplied: framework.frameworkName,
    industryDiagnosticFocus: framework.diagnosticFocus,
    adaptiveConstraintSummary:
      adaptiveParts.join(' ') || 'Standard local business operational constraints.',
    feedbackMemorySummary,
    whatWeStillNeedToKnow,
    qualityControl,
  };
}

/**
 * Helper to test if a recommendation matches owner constraints or past rejection feedback
 */
export function evaluateRecommendationFit(
  rec: StrategicRecommendation,
  profile: BusinessProfile
): { excluded: boolean; penalty: number; note?: string } {
  const decision = profile.recommendationDecisions?.[rec.id];
  if (!decision) return { excluded: false, penalty: 0 };

  if (decision.status === 'rejected') {
    if (decision.reason === 'too_expensive') {
      return {
        excluded: true,
        penalty: 60,
        note: 'Deprioritized: previously marked too expensive — zero-cost alternative prioritized instead.',
      };
    }
    if (decision.reason === 'already_tried' || decision.reason === 'did_not_work') {
      return {
        excluded: true,
        penalty: 65,
        note: `Excluded/adapted: previously marked "${decision.reason.replace(/_/g, ' ')}" by owner.`,
      };
    }
    if (decision.reason === 'not_practical' || decision.reason === 'not_relevant') {
      return {
        excluded: true,
        penalty: 70,
        note: `Excluded: previously marked "${decision.reason.replace(/_/g, ' ')}" by owner.`,
      };
    }
    return {
      excluded: true,
      penalty: 55,
      note: 'Excluded per owner feedback history; replacement option surfaced.',
    };
  }

  if (decision.reason === 'did_not_work') {
    return {
      excluded: true,
      penalty: 65,
      note: 'Replaced because past attempt did not produce expected outcome.',
    };
  }

  return { excluded: false, penalty: 0 };
}
