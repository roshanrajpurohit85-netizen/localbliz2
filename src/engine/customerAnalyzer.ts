import { BusinessProfile, CustomerMarketAnalysis, FinancialMetrics } from '../types/business';
import { formatINR } from '../utils/formatters';

export function generateCustomerAnalysis(
  profile: BusinessProfile,
  metrics: FinancialMetrics
): CustomerMarketAnalysis {
  const hasCustomerVolume = profile.estimatedMonthlyCustomers !== null;
  const hasAtv =
    metrics.calculatedAvgTransactionValue !== null ||
    metrics.reportedAvgTransactionValue !== null;
  const atv = metrics.calculatedAvgTransactionValue ?? metrics.reportedAvgTransactionValue;

  const isMinimalCustomerInput = !hasCustomerVolume && !hasAtv && !profile.customerRetentionChallenges.trim();

  const categoryNeedMap: Record<string, string> = {
    'Clothing and fashion': 'Trend-relevant styles, reliable fabric fit, and personalized styling help',
    'Restaurant and cafe': 'Consistent taste, quick service, welcoming ambience, and fair combo value',
    'Grocery and retail': 'Fresh daily staples, transparent pricing, and fast neighborhood delivery/pickup',
    Electronics: 'Genuine warranty assurance, clear guidance, and prompt after-sales setup',
    'Beauty and personal care': 'Hygienic environment, consistent practitioner skill, and easy slot booking',
    Education: 'Structured curriculum clarity, individual attention, and visible learning progress',
    'Professional services': 'Trustworthy expertise, clear deliverables, and predictable turnaround times',
    Other: 'Dependable product/service quality, transparent pricing, and responsive local support',
  };

  return {
    idealCustomerProfile: {
      title: `${profile.targetCustomerCategory} (${profile.targetAgeGroup})`,
      ageGroup: profile.targetAgeGroup,
      spendingTier: `${profile.targetCustomerCategory}${atv ? ` · ~${formatINR(atv)} avg. ticket` : ''}`,
      visitFrequencyHypothesis:
        profile.category === 'Grocery and retail' || profile.category === 'Restaurant and cafe'
          ? 'Hypothesis: 2–6 visits/month for recurring household or dining needs'
          : 'Hypothesis: 1 visit every 45–90 days unless nurtured via seasonal updates',
      primaryNeed: categoryNeedMap[profile.category] ?? categoryNeedMap.Other,
      isHypothesis: isMinimalCustomerInput,
    },
    segmentationSummary: [
      {
        segment: `Core Walk-In / Neighborhood Regulars (${profile.targetAgeGroup})`,
        shareHypothesis: 'Hypothesis: ~50–65% of monthly bill volume',
        buyingTrigger: 'Proximity, familiarity, and immediate need fulfillment',
        isHypothesis: true,
      },
      {
        segment: 'Occasion / Festival / Need-Specific Buyers',
        shareHypothesis: 'Hypothesis: ~25–35% of monthly revenue',
        buyingTrigger: 'Seasonal collections, family events, or urgent product discovery',
        isHypothesis: true,
      },
      {
        segment: 'Referred & Online-Discovered Prospects',
        shareHypothesis:
          profile.marketingChannels.includes('Referrals') ||
          profile.marketingChannels.includes('Google Business Profile')
            ? 'Growing segment via referrals and local search'
            : 'Hypothesis: Underdeveloped (<15% until digital search & referrals expand)',
        buyingTrigger: 'Peer recommendations, Google Maps reviews, and social proof',
        isHypothesis: true,
      },
    ],
    buyingMotivations: [
      {
        text: `Value alignment for ${profile.targetCustomerCategory.toLowerCase()} seeking trusted local quality over anonymous online listings.`,
        isHypothesis: false,
      },
      {
        text: 'Hypothesis: Convenience of checking availability or pricing quickly on WhatsApp or Google Maps before stepping out.',
        isHypothesis: true,
      },
      {
        text: 'Hypothesis: Personalized recommendations and responsive issue resolution from the business owner/team.',
        isHypothesis: true,
      },
    ],
    retentionOpportunities: [
      profile.customerRetentionChallenges.trim()
        ? `Address reported friction ("${profile.customerRetentionChallenges.trim()}") with structured post-purchase follow-ups.`
        : 'Capture customer phone opt-ins at checkout so one-time buyers can be re-engaged cleanly.',
      'Introduce a 2nd-visit appreciation privilege within 30 days of initial purchase.',
      'Use WhatsApp Business Broadcasts (max 2x/month) for curated new arrivals or seasonal reminders.',
    ],
    experienceImprovements: [
      'Place a clear checkout counter card showing store WhatsApp number, Google review QR, and return/service assurance.',
      'Curate 2–3 visible "Bestseller / Value Combo" displays to simplify decision-making for first-time visitors.',
      'Train staff to ask one brief discovery question ("Shopping for daily use or an occasion?") to tailor upsells naturally.',
    ],
    acquisitionOpportunities: [
      `Target nearby ${profile.targetAgeGroup} audiences through verified Google Business Profile photos and reviews.`,
      'Equip satisfied buyers with a simple "Bring a Friend" card offering mutual perks on their next visit.',
      `Publish authentic behind-the-scenes and product proof tailored to ${profile.location || 'local residents'}.`,
    ],
    whyCustomersChooseCompetitors: [
      ...(profile.discoveredResearch?.connected && profile.discoveredResearch.competitors.length > 0
        ? profile.discoveredResearch.competitors
            .slice(0, 3)
            .map(
              (c) =>
                `${c.name} (${c.competitorType}): ${c.strengths[0] || c.apparentPositioning}`
            )
        : [
            'Hypothesis: Stronger online discoverability on Google Maps or quick-delivery aggregator apps.',
            'Hypothesis: Clearer promotional bundles or more predictable stock/menu availability.',
          ]),
    ],
  };
}
