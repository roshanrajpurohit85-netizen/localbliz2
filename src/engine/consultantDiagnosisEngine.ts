import {
  BusinessProfile,
  CompetitorSynthesis,
  ConsultantDiagnosis,
  CrossDomainInsight,
  FinancialMetrics,
  HealthScoreBreakdown,
  MarketOpportunityItem,
} from '../types/business';
import { formatCurrency, formatPercent } from '../utils/formatters';
import { evaluateBusinessPresence } from './presenceAndQualityEngine';

export function buildConsultantDiagnosis(
  profile: BusinessProfile,
  metrics: FinancialMetrics,
  healthScore: HealthScoreBreakdown,
  competitorSynthesis: CompetitorSynthesis
): ConsultantDiagnosis {
  const name = profile.businessName.trim() || 'your business';
  const loc = profile.location.trim() || 'your local trade area';
  const currency = profile.currencyCode ?? 'INR';
  const fmt = (val: number | null | undefined, fallback?: string) =>
    formatCurrency(val, currency, fallback);
  const activeChannels = profile.marketingChannels.filter((c) => c !== 'None');
  const hasRetentionIssue =
    profile.challenges.includes('Low customer retention') ||
    profile.customerRetentionChallenges.trim().length > 0;
  const thinOrDeficit =
    metrics.isDeficit || (metrics.operatingMarginPct !== null && metrics.operatingMarginPct < 14);
  const weakDigital =
    !activeChannels.includes('Google Business Profile') ||
    profile.socialMediaPresence === 'Minimal / Inactive' ||
    profile.socialMediaPresence === 'None';
  const discoveredCount = profile.discoveredResearch?.connected
    ? profile.discoveredResearch.competitors.length
    : 0;

  // Step 5: Opinionated, connected "What is actually happening" narrative
  let whatIsHappening = '';
  if (!metrics.hasCoreFinancials) {
    whatIsHappening = `${name} is operating in ${profile.category} (${loc})${metrics.monthlyRevenue !== null ? ` with roughly ${fmt(metrics.monthlyRevenue)} in monthly turnover` : ''}. Because operating expenses are not yet supplied, I cannot confirm whether current sales produce healthy cash surplus or get eroded by fixed rent and overhead. ${
      discoveredCount > 0
        ? `Public research shows ${discoveredCount} active direct and indirect alternatives nearby, making clear positioning and local search visibility immediate priorities before committing ad spend.`
        : 'Until operating costs and local competitor visibility are mapped, prioritize zero-cost local discovery and expense logging over paid promotion.'
    }`;
  } else if (thinOrDeficit && hasRetentionIssue) {
    whatIsHappening = `Your current cost structure leaves very little room for error: ${
      metrics.isDeficit
        ? `expenses exceed revenue by ${fmt(Math.abs(metrics.grossOperatingSurplus ?? 0))}/month`
        : `operating margin is ${formatPercent(metrics.operatingMarginPct)} (${fmt(metrics.grossOperatingSurplus)} pre-tax surplus before unentered taxes/EMIs)`
    }, while repeat customer visits remain a weak spot. Spending more on advertising right now to bring in one-time shoppers will raise costs without fixing profitability. First audit why past buyers do not return, isolate high-margin items, and run a small WhatsApp/in-store retention loop before increasing marketing outlays.`;
  } else if (thinOrDeficit) {
    whatIsHappening = `Although ${name} generates ${fmt(metrics.monthlyRevenue)} in monthly sales, ${formatPercent(metrics.expenseRatioPct)} goes straight out to operating costs, leaving only ${fmt(metrics.grossOperatingSurplus)} (${formatPercent(metrics.operatingMarginPct)}) before tax and omitted items. The real constraint is cost absorption and ticket mix—not simply top-line footfall.`;
  } else if (weakDigital) {
    whatIsHappening = `${name} has solid unit economics (${fmt(metrics.grossOperatingSurplus)} operating surplus, ${formatPercent(metrics.operatingMarginPct)} margin), which proves customers value what you sell once they walk in. However, your digital storefront ("${profile.socialMediaPresence}"${!activeChannels.includes('Google Business Profile') ? ', missing Google Business Profile' : ''}) leaves nearby high-intent buyers discovering better-indexed competitors instead.`;
  } else {
    whatIsHappening = `${name} runs on healthy fundamentals (${formatPercent(metrics.operatingMarginPct)} estimated operating margin on ${fmt(metrics.monthlyRevenue)} turnover). The main lever ahead is not sweeping cost cuts or risky discounting—it is lifting repeat visit frequency and average basket size across existing ${profile.targetCustomerCategory.toLowerCase()} buyers.`;
  }

  // Step 2 & 5: Unnoticed Problems & Strategic Blind Spots
  const unnoticedProblems: ConsultantDiagnosis['unnoticedProblems'] = [];

  if (metrics.rentToRevenuePct !== null && metrics.rentToRevenuePct > 18) {
    unnoticedProblems.push({
      title: `Fixed rent absorbs ${formatPercent(metrics.rentToRevenuePct)} of turnover`,
      explanation:
        'High fixed occupancy cost quietly makes weekday slow hours far more expensive than most owners realize.',
      evidence: `Entered rent (${fmt(metrics.monthlyRent)}) ÷ monthly revenue (${fmt(metrics.monthlyRevenue)}).`,
      severity: metrics.rentToRevenuePct > 25 ? 'Critical' : 'High',
      ifIgnored:
        'Every slight seasonal dip in walk-ins will sharply compress cash reserves because rent stays rigid.',
    });
  }

  if (
    profile.customerAcquisitionMethods.includes('Third-party aggregators / marketplaces') ||
    metrics.operatingMarginPct !== null && metrics.operatingMarginPct < 15
  ) {
    unnoticedProblems.push({
      title: 'Hidden margin dilution between gross sales and keep-home surplus',
      explanation:
        profile.customerAcquisitionMethods.includes('Third-party aggregators / marketplaces')
          ? 'Aggregator commissions and platform discounts turn high order counts into low store surplus while giving the platform ownership of the customer relationship.'
          : 'When operating margin sits below 15%, blanket promotional discounts hurt surplus far faster than they boost unit volume.',
      evidence: `Operating margin: ${formatPercent(metrics.operatingMarginPct, 1, 'Pending')}; acquisition channels: ${profile.customerAcquisitionMethods.join(', ') || 'Unlisted'}.`,
      severity: 'High',
      ifIgnored:
        'You risk working harder on higher bill volume while taking home the same or less monthly cash.',
    });
  }

  if (!activeChannels.includes('WhatsApp') && !activeChannels.includes('Referrals')) {
    unnoticedProblems.push({
      title: 'Zero direct repeat-customer capture loop at checkout',
      explanation:
        'Relying only on walk-in luck means you have to re-earn every customer from scratch each month.',
      evidence: `Active channels (${activeChannels.join(', ') || 'None'}) exclude direct retention channels (WhatsApp/Referrals).`,
      severity: 'High',
      ifIgnored:
        'Customer acquisition costs stay unnecessarily high and seasonal revenue troughs become unpredictable.',
    });
  }

  if (discoveredCount > 0 && !activeChannels.includes('Google Business Profile')) {
    unnoticedProblems.push({
      title: `Nearby competitors are visible where ${name} is absent`,
      explanation: `Autonomous research identified ${discoveredCount} direct and indirect local alternatives. Shoppers searching "${profile.category} near ${loc}" default to businesses with verified Maps pins and photos.`,
      evidence: `${discoveredCount} public local alternatives found while Google Business Profile is inactive in your profile.`,
      severity: 'Critical',
      ifIgnored:
        'High-intent neighborhood buyers living within 2km will continue walking into better-listed competitors.',
    });
  }

  if (unnoticedProblems.length === 0) {
    unnoticedProblems.push({
      title: 'Unmeasured monthly KPI trend visibility',
      explanation:
        'Without tracking revenue, operating margin, and customer count month over month, it is hard to tell which promotions truly pay off.',
      evidence: `${profile.kpiHistory.length} monthly KPI log(s) recorded so far.`,
      severity: 'Moderate',
      ifIgnored:
        'Decisions about inventory, discounts, or marketing spend remain intuition-driven rather than evidence-backed.',
    });
  }

  // Step 7: Challenge the Owner's Assumptions
  const challengedAssumptions: ConsultantDiagnosis['challengedAssumptions'] = [];

  if (
    (profile.objectives.includes('Improve marketing') ||
      profile.objectives.includes('Increase revenue') ||
      profile.challenges.includes('Declining sales')) &&
    (thinOrDeficit || hasRetentionIssue)
  ) {
    challengedAssumptions.push({
      ownerAssumption: 'Spending more on advertising or promotions will quickly fix sluggish sales.',
      consultantChallenge: `Looking at your current numbers (${
        metrics.isDeficit
          ? 'operating deficit'
          : `${formatPercent(metrics.operatingMarginPct)} margin`
      }${hasRetentionIssue ? ' and retention friction' : ''}), I would NOT recommend raising paid advertising right now. Sending paid traffic into a leaky retention bucket or low-margin product mix increases cash burn without building durable profit.`,
      recommendedPath:
        'First diagnose repeat-visit drop-off and isolate your highest-margin offerings; run a zero-cost WhatsApp/Google Maps test for 30 days before scaling ad spend.',
    });
  }

  if (
    profile.targetCustomerCategory === 'Budget-Conscious Shoppers' ||
    profile.challenges.includes('Strong competition')
  ) {
    challengedAssumptions.push({
      ownerAssumption: 'Matching nearby budget competitors or running deeper storewide discounts is necessary to win customers.',
      consultantChallenge: `Compounding across small businesses in ${loc}, competing on the lowest price against larger chains or online marketplaces rarely works unless you control wholesale supply. With ${metrics.operatingMarginPct !== null ? `${formatPercent(metrics.operatingMarginPct)} operating margin` : 'fixed storefront rent'}, a 10% price cut requires roughly 30–50% more unit volume just to break even on rupees earned.`,
      recommendedPath:
        'Protect unit prices and compete on convenience, bundled value combos, and responsive personal service—areas where larger discount chains fall short.',
    });
  }

  if (profile.challenges.includes('Poor online presence') && profile.monthlyMarketingBudget !== null && profile.monthlyMarketingBudget <= 3000) {
    challengedAssumptions.push({
      ownerAssumption: 'Fixing poor online presence requires hiring an agency or paying for expensive social ads.',
      consultantChallenge:
        'At a lean marketing budget, agency retainers or boosted broad ads rarely cover their cost. Most local buying intent starts with Google Maps proximity, store photos, and authentic customer reviews—all of which cost ₹0.',
      recommendedPath:
        'Claim Google Business Profile, upload 12 real storefront/product photos, and gather 15 verified customer reviews via a checkout QR standee before paying for reach.',
    });
  }

  // Step 4: Connected Cross-Domain Findings
  const connectedFindings: string[] = [
    metrics.hasCoreFinancials
      ? `Financials ↔ Marketing: Operating surplus of ${fmt(metrics.grossOperatingSurplus)} (${formatPercent(metrics.operatingMarginPct)}) dictates that marketing prioritize high-conversion organic channels (${metrics.monthlyMarketingBudget !== null ? `${fmt(metrics.monthlyMarketingBudget)}/mo budget` : 'budget pending'}) rather than broad paid reach.`
      : 'Financials ↔ Marketing: Until operating expenses are entered, keep marketing experiments strictly low-cost (Google Business Profile & WhatsApp).',
    `Customers ↔ Offerings: Targeting ${profile.targetAgeGroup} (${profile.targetCustomerCategory}) means convenience, transparent pricing, and post-purchase follow-up drive repeat frequency more reliably than one-off discounts.`,
    competitorSynthesis.hasLiveDiscovery
      ? `Market ↔ Positioning: Live research identified nearby alternatives in ${loc}; ${competitorSynthesis.marketingGapSummary}`
      : `Market ↔ Positioning: ${competitorSynthesis.positioningSummary}`,
  ];

  // Section 15: Data Integrity & Epistemic Provenance Ledger
  const provenanceLedger: ConsultantDiagnosis['provenanceLedger'] = [
    {
      item: 'Business Category, Location & Offerings',
      valueSummary: `${profile.category} · ${loc}${profile.industry ? ` (${profile.industry})` : ''}`,
      category: 'User-Provided',
      basis: 'Entered directly by the business owner.',
    },
    {
      item: 'Monthly Revenue & Operating Surplus',
      valueSummary: metrics.hasCoreFinancials
        ? `${fmt(metrics.monthlyRevenue)} rev · ${fmt(metrics.grossOperatingSurplus)} est. surplus`
        : metrics.monthlyRevenue !== null
          ? `${fmt(metrics.monthlyRevenue)} rev · Expenses not entered`
          : 'Not yet provided',
      category: metrics.hasCoreFinancials ? 'Calculated' : metrics.monthlyRevenue !== null ? 'User-Provided' : 'Unavailable',
      basis: metrics.hasCoreFinancials
        ? 'Calculated transparently as Revenue minus entered Operating Expenses (excludes tax/EMIs).'
        : 'Awaiting user-provided expense inputs.',
    },
    {
      item: 'Break-Even Revenue Estimate',
      valueSummary:
        metrics.estimatedBreakEvenRevenue !== null
          ? fmt(metrics.estimatedBreakEvenRevenue)
          : 'Unavailable (requires rent/payroll)',
      category: metrics.estimatedBreakEvenRevenue !== null ? 'Estimated' : 'Unavailable',
      basis: metrics.breakEvenNote,
    },
    {
      item: 'Nearby Direct & Indirect Competitors',
      valueSummary: profile.discoveredResearch?.connected
        ? `${profile.discoveredResearch.competitors.length} public peers found (${profile.discoveredResearch.providerSummary})`
        : profile.competitors.length > 0
          ? `${profile.competitors.length} user/demo entry(s)`
          : 'Not researched yet',
      category: profile.discoveredResearch?.connected
        ? 'Verified Information'
        : profile.competitors.some((c) => !c.isHypothetical)
          ? 'User-Provided'
          : profile.competitors.length > 0
            ? 'Estimated'
            : 'Unavailable',
      basis: profile.discoveredResearch?.connected
        ? `Retrieved from public search/map listings on ${new Date(profile.discoveredResearch.researchedAt || Date.now()).toLocaleDateString('en-IN')}. Private competitor financials remain undisclosed.`
        : 'Live competitor research not yet attached to this profile.',
    },
    {
      item: 'Business Health Score & Priorities',
      valueSummary: `${healthScore.overallScore}/100 (${healthScore.bandLabel}) · ${healthScore.dataCompletenessPct}% data complete`,
      category: 'AI Interpretation',
      basis: 'Analytical consulting assessment weighting available data without zero-penalizing missing fields.',
    },
  ];

  // Part 4.1: Structured 10-field Cross-Domain Insights connecting Financial, Market, Presence & Voice
  const presenceAudit = evaluateBusinessPresence(profile);
  const voiceRecords = profile.customerFeedback || [];
  const negVoice = voiceRecords.filter((v) => v.sentiment === 'Negative');
  const nextReviewDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString(
    'en-IN',
    { day: 'numeric', month: 'short', year: 'numeric' }
  );

  const crossDomainInsights: CrossDomainInsight[] = [
    {
      id: 'cdi-margin-marketing',
      title: thinOrDeficit
        ? 'Margin Pressure Prohibits Unfocused Paid Advertising'
        : 'Operating Cushion Supports Targeted Retention & Local Visibility',
      businessProblem: thinOrDeficit
        ? metrics.isDeficit
          ? `Monthly operating deficit of ${formatCurrency(Math.abs(metrics.grossOperatingSurplus ?? 0), currency)} leaves zero buffer for paid ad testing.`
          : `Thin ${formatPercent(metrics.operatingMarginPct)} operating margin means paid clicks risk eroding store surplus.`
        : 'Top-line growth depends more on repeat frequency and basket mix than broad discount promotions.',
      supportingData: metrics.hasCoreFinancials
        ? `Revenue ${formatCurrency(metrics.monthlyRevenue, currency)} vs Expenses ${formatCurrency(metrics.monthlyOperatingExpenses, currency)}; Marketing budget ${formatCurrency(metrics.monthlyMarketingBudget, currency, 'Not entered')}.`
        : 'Core revenue/expense breakdown is incomplete.',
      relatedBusinessArea: 'Financials ↔ Marketing Budget & Retention',
      whyItMatters:
        'Spending on top-of-funnel ads before fixing repeat visits or cost absorption accelerates cash burn.',
      suggestedAction: thinOrDeficit
        ? 'Pause broad paid boosts; trim bottom 20% low-margin SKUs and run a zero-cost WhatsApp + checkout retention loop for 30 days.'
        : 'Keep ad spend disciplined while shifting 60% of effort into curated value bundles and repeat buyer reminders.',
      evidenceQuality: metrics.hasCoreFinancials ? 'Calculated' : 'Limited',
      confidence: metrics.hasCoreFinancials ? 'High' : 'Exploratory',
      missingInformation: metrics.hasCoreFinancials
        ? 'GST/tax liabilities, loan EMIs, and item-level gross margins remain outside operating inputs.'
        : 'Enter monthly operating expenses (rent, payroll, utilities) in Financial Insights.',
      reviewDate: nextReviewDate,
    },
    {
      id: 'cdi-market-presence',
      title:
        presenceAudit.missingCount > 2 || !activeChannels.includes('Google Business Profile')
          ? 'Local Search & Profile Completeness Gap vs. Nearby Peers'
          : 'Neighborhood Visibility Position Ready for Keyword & Review Depth',
      businessProblem:
        discoveredCount > 0
          ? `${discoveredCount} nearby alternatives compete for ${profile.location || 'local'} footfall while ${presenceAudit.missingCount} core presence field(s) remain incomplete.`
          : `Public profile completeness is ${presenceAudit.profileQualityScore}/100 and local competitor map discovery has not yet been attached.`,
      supportingData: `Presence Quality ${presenceAudit.profileQualityScore}/100 (${presenceAudit.missingCount} missing, ${presenceAudit.conflictCount} conflicting) · Discovered peers: ${discoveredCount}.`,
      relatedBusinessArea: 'Local Market Intelligence ↔ Business Presence Hub',
      whyItMatters:
        'Buyers searching near a 1–3 km radius skip listings missing opening hours, contact numbers, or clear offerings.',
      suggestedAction:
        'Complete all missing fields in the Presence Hub (phone, hours, catalog URL, services) and verify pin accuracy on the Local Market Grid.',
      evidenceQuality: discoveredCount > 0 ? 'Verified' : 'User-Provided',
      confidence: discoveredCount > 0 ? 'High' : 'Moderate',
      missingInformation:
        discoveredCount > 0
          ? 'Real Google Search rank impressions require Google Business Profile API integration (not fabricated).'
          : 'Run a Google Maps / area scan in Local Market Intelligence to benchmark nearby density.',
      reviewDate: nextReviewDate,
    },
    {
      id: 'cdi-voice-operations',
      title:
        negVoice.length > 0
          ? 'Customer Voice Friction Signals Operational Bottleneck'
          : 'Customer Voice Loop Needs Ongoing Post-Visit Collection',
      businessProblem:
        negVoice.length > 0
          ? `${negVoice.length} of ${voiceRecords.length} owner-logged feedback entries highlight service or stock friction.`
          : voiceRecords.length > 0
            ? `${voiceRecords.length} feedback note(s) logged with largely positive tone, but small sample size limits trend certainty.`
            : 'No structured customer feedback notes or survey CSV entries have been uploaded yet.',
      supportingData:
        voiceRecords.length > 0
          ? `${voiceRecords.length} logged sample(s): ${voiceRecords.filter((v) => v.sentiment === 'Positive').length} positive, ${negVoice.length} negative.`
          : `Profile retention challenge: "${profile.customerRetentionChallenges || 'Not yet detailed'}".`,
      relatedBusinessArea: 'Customer Voice ↔ Operations & Supply Readiness',
      whyItMatters:
        'Promoting faster footfall when fulfillment, speed, or stock availability draws complaints damages repeat conversion.',
      suggestedAction:
        negVoice.length > 0
          ? 'Address the top recurring complaint in Action Centre and draft empathetic replies in Customer Voice before running local promos.'
          : 'Collect 10–15 post-checkout customer notes via QR survey or CSV upload in Customer Voice.',
      evidenceQuality: voiceRecords.length >= 5 ? 'User-Provided' : 'Limited',
      confidence: voiceRecords.length >= 8 ? 'High' : voiceRecords.length > 0 ? 'Moderate' : 'Exploratory',
      missingInformation:
        voiceRecords.length < 10
          ? `Current sample size is ${voiceRecords.length}; collect at least 10–15 independent feedback items for reliable theme weighting.`
          : 'Feedback reflects only customers who responded; silent churn reasons remain unobserved.',
      reviewDate: nextReviewDate,
    },
  ];

  return {
    whatIsHappening,
    unnoticedProblems,
    challengedAssumptions,
    connectedFindings,
    crossDomainInsights,
    provenanceLedger,
  };
}

export function buildMarketOpportunities(
  profile: BusinessProfile,
  metrics: FinancialMetrics
): MarketOpportunityItem[] {
  const activeChannels = profile.marketingChannels.filter((c) => c !== 'None');
  const discovered = profile.discoveredResearch?.connected
    ? profile.discoveredResearch.competitors
    : [];
  const opportunities: MarketOpportunityItem[] = [];

  if (!activeChannels.includes('Google Business Profile')) {
    opportunities.push({
      id: 'opp-gbp-capture',
      title: 'Capture Unclaimed Local Search Intent via Google Maps',
      category: 'Visibility',
      impactScore: 88,
      difficultyScore: 18,
      evidenceBasis: 'User-Provided: Google Business Profile not listed among active channels.',
      actionSummary:
        'Claim and populate Maps listing with 12 storefront/product photos, timings, and a checkout review QR standee.',
      isHypothesis: false,
    });
  }

  opportunities.push({
    id: 'opp-repeat-loop',
    title: 'Convert One-Time Buyers into Repeat Revenue via WhatsApp Loop',
    category: 'Retention',
    impactScore: 86,
    difficultyScore: 28,
    evidenceBasis:
      profile.customerRetentionChallenges.trim() ||
      profile.challenges.includes('Low customer retention')
        ? 'User-Provided retention friction flagged in business profile.'
        : 'Small-business unit economics: repeat buyers require far lower cost than new acquisition.',
    actionSummary:
      'Build an opt-in WhatsApp buyer catalog with bi-weekly stock drops and a 30-day 2nd-visit privilege.',
    isHypothesis: !profile.challenges.includes('Low customer retention'),
  });

  opportunities.push({
    id: 'opp-bundle-atv',
    title: 'Lift Average Basket Size with Curated Value Bundles',
    category: 'Pricing / Mix',
    impactScore: 78,
    difficultyScore: 32,
    evidenceBasis:
      metrics.calculatedAvgTransactionValue !== null
        ? `Calculated Avg. Ticket: ${formatCurrency(metrics.calculatedAvgTransactionValue, profile.currencyCode ?? 'INR')}.`
        : 'Market hypothesis: paired bestsellers lift bill size without eroding brand pricing.',
    actionSummary:
      'Pair fast-moving anchor items with high-margin add-ons at a modest 5–10% package benefit.',
    isHypothesis: metrics.calculatedAvgTransactionValue === null,
  });

  if (discovered.length > 0) {
    const noSiteCount = discovered.filter((c) => !c.websiteUrl).length;
    opportunities.push({
      id: 'opp-comp-gap',
      title:
        noSiteCount >= 2
          ? 'Out-Execute Digitally Weak Local Competitors on Convenience'
          : 'Differentiate Against Standardized Competitors with Personal Service',
      category: 'Positioning',
      impactScore: 82,
      difficultyScore: 42,
      evidenceBasis: `Verified Research: ${discovered.length} nearby alternatives researched (${noSiteCount} without listed websites).`,
      actionSummary:
        profile.discoveredResearch?.underservedNeeds?.[0] ||
        'Combine fast WhatsApp inquiry/order-hold with curated local recommendations that big chains do not match.',
      isHypothesis: false,
    });
  } else {
    opportunities.push({
      id: 'opp-offpeak-util',
      title: 'Monetize Off-Peak Store Hours with Weekday Specials',
      category: 'Convenience',
      impactScore: 70,
      difficultyScore: 45,
      evidenceBasis: 'Hypothesis based on fixed storefront rent & payroll commitments.',
      actionSummary:
        'Test Tuesday–Thursday neighborhood/office combos or appointment slots to absorb idle overhead.',
      isHypothesis: true,
    });
  }

  opportunities.push({
    id: 'opp-hyperlocal-referral',
    title: 'Cross-Promote with 2 Complementary Non-Competing Local Shops',
    category: 'Positioning',
    impactScore: 66,
    difficultyScore: 36,
    evidenceBasis: `Shared neighborhood catchment (${profile.location || 'local market'}) for ${profile.targetAgeGroup}.`,
    actionSummary:
      'Exchange reciprocal checkout privilege cards with neighboring businesses serving the same buyer demographic.',
    isHypothesis: true,
  });

  return opportunities;
}
