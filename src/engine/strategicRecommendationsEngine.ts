import {
  BusinessProfile,
  FinancialMetrics,
  HealthScoreBreakdown,
  RecommendationTier,
  StrategicRecommendation,
} from '../types/business';
import { formatCurrency, formatPercent } from '../utils/formatters';
import { analyzeCustomerVoice } from './customerVoiceEngine';
import { evaluateRecommendationFit } from './intelligenceEngine2';

export function generateTopStrategicRecommendations(
  profile: BusinessProfile,
  metrics: FinancialMetrics,
  healthScore: HealthScoreBreakdown
): StrategicRecommendation[] {
  const candidates: Array<
    Omit<StrategicRecommendation, 'dataLimitations'> & { weight: number }
  > = [];
  const currency = profile.currencyCode ?? 'INR';
  const fmt = (v: number | null | undefined, fb = 'N/A') =>
    formatCurrency(v, currency, fb);

  const activeChannels = profile.marketingChannels.filter((c) => c !== 'None');
  const tightBudget =
    metrics.isDeficit ||
    (metrics.monthlyMarketingBudget !== null && metrics.monthlyMarketingBudget <= 5000) ||
    profile.challenges.includes('Limited marketing budget');
  const microTeam = profile.employees !== null && profile.employees <= 3;
  const isHomeOrOnline = profile.businessType === 'Home / Online Only';
  const discovered = profile.discoveredResearch?.connected
    ? profile.discoveredResearch.competitors
    : [];
  const voice = analyzeCustomerVoice(
    profile.customerFeedback || [],
    profile.businessName,
    profile.category
  );

  const constraintNote = [
    tightBudget ? 'Adapted for lean budget (₹0–₹1,500 ceiling)' : '',
    microTeam ? `scoped for ${profile.employees}-person team` : '',
    isHomeOrOnline ? 'home/online delivery workflow' : '',
  ]
    .filter(Boolean)
    .join('; ');

  const deliveryOrSpeedFriction = (voice.topicBreakdown || []).some(
    (t) =>
      (t.topic === 'Delivery' || t.topic === 'Service speed' || t.topic === 'Product quality') &&
      t.negativeCount > 0
  );

  // 0. Operations / Fulfillment / Delivery Complaint Fix BEFORE Promotion
  if (deliveryOrSpeedFriction) {
    const topComplaintTopic = (voice.topicBreakdown || [])
      .filter((t) => t.negativeCount > 0)
      .sort((a, b) => b.negativeCount - a.negativeCount)[0];
    if (topComplaintTopic) {
      candidates.push({
        id: 'strat-fix-fulfillment-complaints',
        rank: 1,
        tier: 'Immediate',
        weight: 103,
        title: `Resolve ${topComplaintTopic.topic} Friction Before Scaling Promotions`,
        problemIdentified: `${topComplaintTopic.negativeCount} negative customer feedback mention(s) on ${topComplaintTopic.topic.toLowerCase()}${topComplaintTopic.worseningOverTime ? ' (worsening over recent period)' : ''}`,
        evidence: topComplaintTopic.evidenceQuotes[0]
          ? `Customer feedback quote: "${topComplaintTopic.evidenceQuotes[0]}"`
          : `Detected in ${voice.uniqueSamples ?? voice.totalSamples} logged customer feedback entries.`,
        whyItMatters:
          'Driving more ads or walk-ins before fixing recurring service/delivery failures generates negative reviews that permanently suppress neighborhood trust.',
        rootCause:
          topComplaintTopic.topic === 'Delivery'
            ? 'Packaging, dispatch timing, or ETA communication breaks down during peak orders.'
            : topComplaintTopic.topic === 'Service speed'
              ? 'Peak-hour queue or prep bottlenecks delay checkout and order handoff.'
              : 'Inconsistent pre-dispatch or counter quality inspection on orders.',
        recommendedAction: topComplaintTopic.recommendedAction,
        alternativeApproach:
          'If full workflow overhaul takes time, narrow peak-hour menu/SKU selection temporarily and add realistic buffer ETAs so 100% of orders meet promise.',
        whyPrioritizedOverAlternatives:
          'Prioritized #1 above paid ads or discounts because fixing leaky fulfillment protects retention on every rupee already spent.',
        adaptedForConstraints: constraintNote || 'Zero-capital operational tightening first.',
        steps: [
          `Audit the last 10 orders where ${topComplaintTopic.topic.toLowerCase()} delayed or failed.`,
          'Implement one simple 3-point checklist before handoff/dispatch and set realistic promise windows.',
          'Follow up personally with affected customers and verify the next 15 reviews drop to zero complaints.',
        ],
        requiredResources: '30-minute staff checklist huddle + order timestamp log',
        estimatedCost: '₹0 – ₹500',
        costAssumptions: 'Pure process adjustment; optional basic packaging tape/checklist print.',
        expectedImpact:
          'Stops negative review momentum and improves repeat re-order rate within 14–21 days.',
        difficulty: 'Low',
        priority: 'Critical',
        successKpi: `Reduce ${topComplaintTopic.topic.toLowerCase()} complaint share to <5% over next 15 entries`,
        timeRequired: 'Start within 48 hours · verify in 14 days',
        confidenceLevel: voice.totalSamples >= 5 ? 'High' : 'Moderate',
        potentialRisks:
          'Promising faster speed than staff can sustain causes errors—set honest ETAs first.',
      });
    }
  }

  // 1. Operating deficit, margin compression, or slow stock / food cost
  const kpis = profile.kpiHistory || [];
  const revUpMarginDown =
    kpis.length >= 2 &&
    kpis[kpis.length - 1].revenue > kpis[0].revenue &&
    kpis[kpis.length - 1].revenue - kpis[kpis.length - 1].expenses <
      kpis[0].revenue - kpis[0].expenses;

  if (
    metrics.isDeficit ||
    (metrics.expenseRatioPct !== null && metrics.expenseRatioPct > 84) ||
    revUpMarginDown
  ) {
    const isClothing = profile.category === 'Clothing and fashion';
    const isFood = profile.category === 'Restaurant and cafe';

    candidates.push({
      id: 'strat-cost-control',
      rank: 1,
      tier: 'Immediate',
      weight: 100,
      title: isClothing
        ? 'Free Up Working Capital from Slow-Moving Stock & Protect Margins'
        : isFood
          ? 'Cut Food-Cost / Aggregator Commission Leakage Before Volume Push'
          : 'Stabilize Operating Margin Before Paid Growth',
      problemIdentified: revUpMarginDown
        ? 'Sales grew across logged periods, yet net operating margin and rupee surplus declined'
        : metrics.isDeficit
          ? `Monthly operating deficit of ${fmt(Math.abs(metrics.grossOperatingSurplus ?? 0))}`
          : `High expense ratio (${formatPercent(metrics.expenseRatioPct)} of revenue)`,
      evidence: revUpMarginDown
        ? `${kpis[0].monthLabel} → ${kpis[kpis.length - 1].monthLabel}: revenue rose while surplus compressed.`
        : `User-provided revenue (${fmt(metrics.monthlyRevenue)}) vs. operating expenses (${fmt(metrics.monthlyOperatingExpenses)})${metrics.rentToRevenuePct !== null ? `; rent alone absorbs ${formatPercent(metrics.rentToRevenuePct)} of sales.` : '.'}`,
      whyItMatters:
        'Your current cost structure leaves minimal cash buffer. Increasing ad spend or cutting storewide prices before fixing unit margins drains cash faster.',
      rootCause: isClothing
        ? 'Slow-moving sizes/styles lock cash while top sellers stock out or end up marked down.'
        : isFood
          ? 'High ingredient waste, unpriced delivery packaging, or third-party app commissions dilute per-order profit.'
          : metrics.rentToRevenuePct !== null && metrics.rentToRevenuePct > 20
            ? `Fixed occupancy rent (${formatPercent(metrics.rentToRevenuePct)} of revenue) and overhead consume nearly all turnover.`
            : 'Operating expenses and low-margin sales are rising faster than gross margin.',
      recommendedAction: isClothing
        ? 'Audit Bottom 25% Slow-Moving Inventory & Reallocate to Fast-Turn Combos'
        : isFood
          ? 'Re-Price Low-Margin Dishes & Shift Repeat Orders Direct via WhatsApp QR'
          : 'Stabilize Margin Before Advertising: Audit Fixed vs. Low-Margin Costs',
      alternativeApproach:
        'If supplier/rent renegotiation is locked by lease, focus immediately on raising average bill via high-margin add-on pairings (zero rent increase).',
      whyPrioritizedOverAlternatives:
        'Every 1% margin saved flows directly to survival cash—far safer and faster than speculative cold advertising.',
      adaptedForConstraints: constraintNote || 'Internal review with ₹0 external software cost.',
      steps: [
        isClothing
          ? 'List every SKU unsold for 60+ days; bundle slow accessories/tops with full-margin bestsellers instead of cutting storewide prices.'
          : isFood
            ? 'Calculate ingredient + packaging + commission cost on your top 10 dishes and trim bottom 3 margin-draining items.'
            : 'Separate fixed commitments (rent, base salaries) from variable stock/supply outlays over the last 30 days.',
        'Identify the bottom 20% lowest-margin items or channels and pause unmeasured discounting.',
        'Train staff to steer inquiries toward high-margin bundles and shift direct repeat orders off commission platforms.',
      ],
      requiredResources: '30-day billing/expense ledger, supplier bills, and 2 hours of owner review',
      estimatedCost: '₹0 (Internal financial & inventory review)',
      costAssumptions: 'Uses existing POS/notebook records with zero paid software.',
      expectedImpact:
        'Targets 4–8 percentage point operating margin improvement when leakage is plugged (subject to discipline).',
      difficulty: 'Medium',
      priority: 'Critical',
      successKpi: 'Reduce Expense Ratio below 80% & raise monthly operating surplus',
      timeRequired: '14-day audit + weekly margin check',
      confidenceLevel: metrics.hasCoreFinancials ? 'High' : 'Moderate',
      potentialRisks:
        'Cutting fast-moving anchor traffic drivers reduces walk-ins—protect your top 20% core products.',
    });
  }

  // 2. Customer Retention BEFORE Paid Ad Scaling
  if (
    profile.challenges.includes('Low customer retention') ||
    profile.customerRetentionChallenges.trim().length > 0 ||
    profile.objectives.includes('Retain existing customers') ||
    metrics.isDeficit
  ) {
    const retentionFirst =
      metrics.operatingMarginPct !== null && metrics.operatingMarginPct < 18;
    candidates.push({
      id: 'strat-retention-loop',
      rank: 2,
      tier: 'Immediate',
      weight: retentionFirst ? 95 : 89,
      title: 'Structured Repeat-Buyer & WhatsApp Follow-Up Loop',
      problemIdentified: 'Customers rarely return after an initial purchase',
      evidence:
        profile.customerRetentionChallenges.trim() ||
        'Retention friction indicated alongside limited direct post-purchase follow-up.',
      whyItMatters:
        'If existing customers do not come back, paying to acquire new walk-ins fills a leaky bucket and inflates acquisition cost.',
      rootCause:
        'No structured opt-in contact capture or 2nd-visit trigger exists after initial checkout.',
      recommendedAction:
        'Fix Customer Retention First via Opt-In WhatsApp Catalog & 2nd-Visit Privilege',
      alternativeApproach:
        'If customers prefer not to share WhatsApp numbers, stamp a simple numbered paper "2nd-visit thank-you card" tucked inside every bag/bill.',
      whyPrioritizedOverAlternatives:
        'Converting 15% more past buyers costs a fraction of acquiring cold strangers and immediately boosts cash margin.',
      adaptedForConstraints: constraintNote || 'Low-cost WhatsApp Business + billing counter habit.',
      steps: [
        'Capture opt-in customer numbers at billing using digital receipts or early stock previews.',
        'Organize a clean WhatsApp Business Catalog showcasing top 12 offerings with transparent prices.',
        'Hand every new buyer a 30-day 2nd-visit privilege and send max 2 helpful updates per month.',
      ],
      requiredResources: 'WhatsApp Business (free app), printed counter cards, checkout script',
      estimatedCost: tightBudget ? '₹0 – ₹500' : '₹500 – ₹1,500 / month',
      costAssumptions: 'Covers simple printed cards or digital-only receipts; zero ad fees.',
      expectedImpact:
        'Aims to lift repeat-visit share and stabilize baseline monthly revenue over 30–60 days.',
      difficulty: 'Low',
      priority: 'Critical',
      successKpi: 'Repeat customer share & monthly revenue from returning buyers',
      timeRequired: '3 hours setup + 30 mins/week (30-day test)',
      confidenceLevel: 'High',
      potentialRisks:
        'Over-messaging causes opt-outs; limit broadcasts to 2 curated updates per month.',
    });
  }

  // 3. Local Discovery via Google Business Profile (skip walk-in focus if purely Home/Online)
  if (
    !activeChannels.includes('Google Business Profile') ||
    profile.socialMediaPresence === 'Minimal / Inactive' ||
    profile.socialMediaPresence === 'None' ||
    profile.challenges.includes('Poor online presence')
  ) {
    candidates.push({
      id: 'strat-digital-gbp',
      rank: 3,
      tier: 'Immediate',
      weight: discovered.length > 0 ? 93 : 88,
      title: isHomeOrOnline
        ? 'Convert High-Intent Local Search & WhatsApp Inquiries Zero-Cost'
        : 'Capture High-Intent Local Search via Google Maps',
      problemIdentified: 'Weak local search & digital visibility against nearby alternatives',
      evidence:
        discovered.length > 0
          ? `${discovered.length} local peers discovered nearby, while your profile lists "${profile.socialMediaPresence}" social activity${!activeChannels.includes('Google Business Profile') ? ' and no Google Business Profile' : ''}.`
          : `Social presence is "${profile.socialMediaPresence}" and Google Business Profile is ${activeChannels.includes('Google Business Profile') ? 'active' : 'missing'}.`,
      whyItMatters:
        'High-intent buyers within 2–3 km check Google Maps photos, hours, and reviews before choosing where to buy—without visibility, nearby demand goes straight to peers.',
      rootCause: !activeChannels.includes('Google Business Profile')
        ? 'No active Google Business Profile combined with limited visual proof online.'
        : `Inactive posting ("${profile.socialMediaPresence}") gives prospects the impression the catalog is stale.`,
      recommendedAction: isHomeOrOnline
        ? 'List Service Area & Verified Product Catalog on Google Profile + WhatsApp Link'
        : 'Capture High-Intent Local Searches with Google Business Profile & Review QR',
      alternativeApproach:
        'If store signups/verification take time, optimize your Instagram bio + WhatsApp Business short link with clear neighborhood & price cues first.',
      whyPrioritizedOverAlternatives:
        'Captures existing high-intent buyers actively searching nearby at near-zero rupee cost.',
      adaptedForConstraints: constraintNote || 'Smartphone + free Google Business Profile tools.',
      steps: [
        'Claim/update Google Business Profile with exact locality/service area, hours, price ranges, and 12+ clear photos.',
        'Add a checkout QR card or WhatsApp thank-you link inviting honest customer reviews.',
        'Post 2 concise product/availability highlights per week.',
      ],
      requiredResources: 'Verified Google account, smartphone camera, printed QR standee',
      estimatedCost: tightBudget ? '₹0 – ₹400' : '₹0 – ₹1,000',
      costAssumptions: 'Google Business Profile is free; optional small print cost for QR stand.',
      expectedImpact:
        'Positions your business for organic Maps calls and direction clicks without recurring ad spend.',
      difficulty: 'Low',
      priority: 'Critical',
      successKpi: '15–20+ authentic reviews & higher monthly Maps inquiry/direction actions',
      timeRequired: 'First 7–30 days (3 hrs setup + 60 mins/wk)',
      confidenceLevel: 'High',
      potentialRisks:
        'Unanswered reviews or inaccurate holiday timings erode trust quickly—check weekly.',
    });
  }

  // 4. Average Transaction Value & Curated Value Bundles (Next Steps)
  candidates.push({
    id: 'strat-basket-bundles',
    rank: 4,
    tier: 'Next Steps',
    weight: 82,
    title: 'Increase Average Bill Size with Curated Value Bundles',
    problemIdentified: 'Untapped revenue per existing customer visit (basket size ceiling)',
    evidence: `Current average ticket is ${metrics.calculatedAvgTransactionValue ? fmt(metrics.calculatedAvgTransactionValue) : 'not itemized'}; fixed overhead stays constant regardless of items per bill.`,
    whyItMatters:
      'Lifting average bill size 10–15% across people already buying from you increases rupee profit without paying extra for traffic.',
    rootCause: 'Single-item selling without visible complementary pairings or combo tiers.',
    recommendedAction: `Launch 3 Curated Value Bundles Tailored for ${profile.category}`,
    alternativeApproach:
      'If inventory variety is narrow, offer a tiered quantity bundle (e.g., family pack or 2-service follow-up package) with a small add-on gift.',
    whyPrioritizedOverAlternatives:
      'Preserves brand value and net rupee profit far better than flat storewide percentage discounts.',
    adaptedForConstraints: constraintNote || 'Uses existing inventory with zero ad spend.',
    steps: [
      'Pair a fast-selling anchor item with a higher-margin complementary add-on.',
      'Price combos with a modest 5–8% combined benefit rather than cutting standalone product prices.',
      'Highlight the combo clearly at billing/WhatsApp menu before checkout completes.',
    ],
    requiredResources: 'Margin check on top 15 items + simple counter card',
    estimatedCost: '₹0 – ₹500',
    costAssumptions: 'Assumes existing inventory and simple counter signage.',
    expectedImpact:
      'Targets an 8–15% lift in average transaction value across existing footfall.',
    difficulty: 'Low',
    priority: 'High',
    successKpi: 'Average Transaction Value (Monthly Revenue ÷ Monthly Customers)',
    timeRequired: 'Weeks 2–4 rollout',
    confidenceLevel: metrics.calculatedAvgTransactionValue ? 'High' : 'Moderate',
    potentialRisks:
      'Verify net rupee profit on every bundle exceeds standalone anchor item profit.',
  });

  // 5. Differentiation vs Nearby Competition & Local Partnerships (Next Steps)
  candidates.push({
    id: 'strat-comp-referral',
    rank: 5,
    tier: 'Next Steps',
    weight: tightBudget ? 79 : 76,
    title: 'Neighborhood Differentiation & Trackable Referral Partnerships',
    problemIdentified:
      discovered.length > 0
        ? `Competitive pressure from ${discovered.length} researched local alternatives`
        : profile.challenges.includes('Strong competition')
          ? 'Competitive overlap from nearby stores and online alternatives'
          : 'Over-reliance on unmeasured walk-in traffic',
    evidence:
      discovered.length > 0
        ? `Local Market discovery identified ${discovered.slice(0, 2).map((d) => d.name).join(' & ')} competing for demand in ${profile.location || 'your area'}.`
        : 'Limited structured referral or local partnership channels.',
    whyItMatters:
      'Competing purely on lowest price against larger chains erodes survival; clear specialization and warm referrals win higher-trust buyers.',
    rootCause: 'No explicit neighborhood positioning promise or tracked partner referral loop.',
    recommendedAction: tightBudget
      ? 'Win on Personal Service & Zero-Budget Local Partner Referrals'
      : 'Differentiate Positioning & Reallocate Budget to Trackable Local Referrals',
    alternativeApproach:
      'Focus on hyper-fast local responsiveness (same-day WhatsApp stock check / express pickup) which big malls/platforms cannot personalize.',
    whyPrioritizedOverAlternatives:
      'Avoids head-on price wars while turning neighboring non-competing shops into warm customer sources.',
    adaptedForConstraints: constraintNote || 'Reciprocal non-cash partner cross-promotion.',
    steps: [
      'Adopt one clear local differentiator (fast WhatsApp inquiry, custom fit/prep, or 2-hour local pickup).',
      'Distribute "Bring-a-Friend" numbered cards offering a mutual small perk on first referred purchase.',
      'Partner with 2 complementary non-competing local businesses serving the same customer group.',
    ],
    requiredResources: 'Outreach to 2 neighboring shops + numbered referral cards',
    estimatedCost: tightBudget ? '₹0 – ₹600' : '₹1,500 – ₹3,500 / month',
    costAssumptions: 'Reciprocal referral rewards paid only upon verified completed purchase.',
    expectedImpact: 'Lowers acquisition cost and sharpens positioning against nearby peers.',
    difficulty: 'Medium',
    priority: 'Medium',
    successKpi: 'New referred customers acquired per month',
    timeRequired: '30–60 days',
    confidenceLevel: discovered.length > 0 ? 'Moderate' : 'Exploratory',
    potentialRisks: 'Issue numbered referral codes so perks are tracked cleanly.',
  });

  // 6. KPI Discipline & Financial Verification (Longer-Term)
  candidates.push({
    id: 'strat-kpi-tracking',
    rank: 6,
    tier: 'Longer-Term',
    weight: healthScore.dataCompletenessPct < 80 || profile.kpiHistory.length < 2 ? 73 : 60,
    title: 'Monthly Financial & KPI Review Cadence',
    problemIdentified: 'Limited month-over-month KPI tracking for decision accountability',
    evidence: `${profile.kpiHistory.length} monthly KPI record(s) logged; data completeness ${healthScore.dataCompletenessPct}%.`,
    whyItMatters:
      'Without logging actual revenue, expenses, and repeat customers monthly, owners cannot tell whether promotions increased real profit or only busyness.',
    rootCause: 'Financial and marketing metrics are reviewed informally rather than monthly.',
    recommendedAction: 'Institute a 15-Minute Monthly KPI & Margin Review',
    alternativeApproach:
      'Keep a single Friday 5-minute tally of weekly sales, largest cost, and top customer complaint before expanding to full monthly KPIs.',
    whyPrioritizedOverAlternatives:
      'Turns future decisions from guesswork into verifiable experiments.',
    adaptedForConstraints: 'Zero cost using built-in KPI Tracker.',
    steps: [
      'Log monthly revenue, operating expenses, marketing spend, and customer count in the LocalBiz KPI Tracker.',
      'Compare operating margin and repeat customer % before approving any new marketing outlay.',
    ],
    requiredResources: 'Monthly cashbook/UPI summary + 15 minutes on the 2nd of each month',
    estimatedCost: '₹0',
    costAssumptions: 'Built into your LocalBiz AI workspace.',
    expectedImpact: 'Prevents silent cost creep and confirms which actions pay off.',
    difficulty: 'Low',
    priority: 'Medium',
    successKpi: '3 consecutive months of logged KPIs with improving surplus margin',
    timeRequired: '15 minutes / month (ongoing)',
    confidenceLevel: 'High',
    potentialRisks: 'Record quiet months faithfully alongside peak months.',
  });

  // 7. Zero-Cost Community / Micro-Sampling Alternative (surfaces automatically when paid/previous items rejected)
  candidates.push({
    id: 'strat-organic-proof-loop',
    rank: 7,
    tier: 'Longer-Term',
    weight: 66,
    title: 'Micro-Local Proof & Zero-Cost Testimonial Showcase',
    problemIdentified: 'Need higher trust conversion without increasing monthly ad spend',
    evidence: `Current budget headroom: ${metrics.monthlyMarketingBudget !== null ? fmt(metrics.monthlyMarketingBudget) : 'tight / unspecified'}.`,
    whyItMatters:
      'When budgets or prior campaigns fell short, genuine local customer stories convert higher than paid promotions.',
    rootCause: 'Happy customers rarely leave visible proof unless prompted smoothly.',
    recommendedAction: 'Turn Happy Regulars into Micro-Local Social Proof (Zero Ad Spend)',
    alternativeApproach:
      'Create a 1-page WhatsApp Status / storefront poster highlighting top 3 real customer stories.',
    whyPrioritizedOverAlternatives:
      'Requires ₹0 cash outlay and works even if previous paid campaigns failed.',
    adaptedForConstraints: 'Zero-rupee organic channel alternative.',
    steps: [
      'Ask 5 satisfied repeat buyers for one quick sentence or photo with their purchase.',
      'Share weekly customer stories on Google Profile updates and WhatsApp Status.',
    ],
    requiredResources: 'Smartphone + 20 minutes/week',
    estimatedCost: '₹0',
    costAssumptions: 'Organic customer sharing only.',
    expectedImpact: 'Lifts inquiry-to-visit conversion among cautious new neighborhood buyers.',
    difficulty: 'Low',
    priority: 'Medium',
    successKpi: 'Weekly customer inquiries citing photos or updates',
    timeRequired: '20 mins/week (30–60 days)',
    confidenceLevel: 'Moderate',
    potentialRisks: 'Always obtain clear customer consent before posting names or photos.',
  });

  const commonFinancialLimitation = !metrics.hasCoreFinancials
    ? 'Monthly operating expenses are incomplete; impact and cost headroom estimates will tighten once full financials are logged.'
    : 'Operating surplus excludes GST, income taxes, loan EMIs, and item-level COGS margins.';

  // Apply Intelligence Engine 2.0 owner-feedback memory penalties/exclusions
  const scored = candidates.map((item) => {
    const tempRec: StrategicRecommendation = { ...item, dataLimitations: commonFinancialLimitation };
    const fit = evaluateRecommendationFit(tempRec, profile);
    const tier: RecommendationTier =
      item.tier ?? (item.priority === 'Critical' ? 'Immediate' : item.priority === 'High' ? 'Next Steps' : 'Longer-Term');
    return {
      ...item,
      tier,
      weight: item.weight - fit.penalty,
      excludedBecauseOfFeedback: fit.excluded,
      adaptedForConstraints: fit.note
        ? `${fit.note}${item.adaptedForConstraints ? ` · ${item.adaptedForConstraints}` : ''}`
        : item.adaptedForConstraints,
    };
  });

  // Prefer non-excluded items first; still keep adapted replacements cleanly ordered
  const activePool = scored.filter((c) => !c.excludedBecauseOfFeedback);
  const finalPool =
    activePool.length >= 4
      ? activePool
      : [...activePool, ...scored.filter((c) => c.excludedBecauseOfFeedback)];

  return finalPool
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 5)
    .map((item, idx) => ({
      ...item,
      rank: idx + 1,
      dataLimitations:
        item.id === 'strat-comp-referral'
          ? `${discovered.length > 0 ? 'Public directory profiles exclude private competitor turnover or conversion rates.' : 'No live area competitor scan run yet.'} ${commonFinancialLimitation}`
          : item.id === 'strat-kpi-tracking'
            ? `Only ${profile.kpiHistory.length} monthly KPI record(s) logged so far; seasonality requires 3+ months of data.`
            : commonFinancialLimitation,
    }));
}
