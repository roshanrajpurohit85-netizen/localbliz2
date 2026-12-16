import { BusinessProfile, CompetitorSynthesis, FinancialMetrics } from '../types/business';
import { formatINR } from '../utils/formatters';

export function analyzeCompetitors(
  profile: BusinessProfile,
  metrics: FinancialMetrics
): CompetitorSynthesis {
  const discovered = profile.discoveredResearch?.connected
    ? profile.discoveredResearch.competitors
    : [];
  const manual = profile.competitors || [];
  const hasLiveDiscovery = discovered.length > 0;

  if (!hasLiveDiscovery && manual.length === 0) {
    return {
      hasUserCompetitors: false,
      hasLiveDiscovery: false,
      pricingPosition:
        'Competitor pricing benchmarks are pending. Run Autonomous Competitor Discovery or add up to 3 local competitors to evaluate your pricing tier.',
      productComparisonSummary:
        'Run local market discovery to map nearby direct competitors and indirect substitutes (malls, online stores, aggregators).',
      marketingGapSummary:
        'Channel comparison unlocks once autonomous competitor discovery or manual competitor entries are present.',
      competitiveAdvantages: [
        `Direct owner-led service agility in ${profile.location || 'your trade area'} with flexible local bundling.`,
      ],
      potentialWeaknesses: [
        'Unverified local competitive landscape increases blind spots around pricing and visibility gaps.',
      ],
      differentiationOpportunities: [
        'Run Autonomous Competitor Discovery on the Competitor Intelligence page using your business location and category.',
        'Differentiate around convenience, curated bundles, or personal customer relationships rather than reactive discounting.',
      ],
      positioningSummary:
        'No live or manual competitor dataset attached yet.',
    };
  }

  const userPriceTier =
    profile.targetCustomerCategory === 'Premium / Lifestyle Buyers'
      ? 'Premium'
      : profile.targetCustomerCategory === 'Budget-Conscious Shoppers' ||
          profile.targetCustomerCategory === 'Students & Youth'
        ? 'Budget'
        : 'Mid-Range';

  if (hasLiveDiscovery) {
    const directCount = discovered.filter((c) => c.competitorType === 'direct').length;
    const indirectCount = discovered.filter((c) => c.competitorType === 'indirect').length;
    const relatedCount = discovered.filter((c) => c.competitorType === 'related').length;
    const rated = discovered.filter((c) => c.publicRating !== null);
    const avgRating =
      rated.length > 0
        ? (rated.reduce((acc, c) => acc + (c.publicRating ?? 0), 0) / rated.length).toFixed(1)
        : null;
    const totalReviewsSampled = rated.reduce((acc, c) => acc + (c.reviewCount ?? 0), 0);
    const areaLabel =
      profile.discoveredResearch?.searchArea?.locality || profile.location || 'your area';
    const radiusLabel = profile.discoveredResearch?.searchArea?.radiusMeters
      ? `${(profile.discoveredResearch.searchArea.radiusMeters / 1000).toFixed(1)} km`
      : 'local radius';
    const priceTiers = discovered
      .map((c) => c.pricePositioning)
      .filter((p) => p && p !== 'Not publicly available');
    const gapPool = discovered.flatMap((c) => c.weaknessesOrGaps).slice(0, 3);
    const strongDigitalCount = discovered.filter(
      (c) =>
        c.onlineVisibility.includes('Website') ||
        c.onlineVisibility === 'Strong' ||
        Boolean(c.websiteUrl)
    ).length;

    const pricingPosition =
      priceTiers.length > 0
        ? `Public positioning across ${priceTiers.length} researched businesses in ${areaLabel} spans ${Array.from(new Set(priceTiers)).join(', ')}. Your profile targets ${userPriceTier} buyers (${profile.targetCustomerCategory})—protect unit margins rather than discounting blindly.`
        : `Your business targets ${userPriceTier} buyers (${profile.targetCustomerCategory}) within ${radiusLabel} of ${areaLabel}. Public pricing tiers across local listings were partially undisclosed ("Not publicly available").`;

    const marketingGapSummary =
      strongDigitalCount > 0 &&
      (profile.socialMediaPresence === 'Minimal / Inactive' ||
        profile.socialMediaPresence === 'None' ||
        !profile.marketingChannels.includes('Google Business Profile'))
        ? `${strongDigitalCount} of ${discovered.length} nearby businesses maintain an active website or Maps footprint, while ${profile.businessName || 'your business'} currently has limited digital visibility.`
        : `Area discovery inside ${radiusLabel} of ${areaLabel} found ${directCount} direct, ${indirectCount} indirect, and ${relatedCount} related operators${avgRating ? ` (avg. public rating ${avgRating}★ across ${rated.length} rated listings / ${totalReviewsSampled.toLocaleString('en-IN')} reviews)` : ''}.`;

    const productComparisonSummary = discovered
      .slice(0, 4)
      .map(
        (c) =>
          `${c.name} (${c.competitorType}${c.distanceKm !== null ? `, ${c.distanceKm} km` : ''}): ${c.mainOfferings}`
      )
      .join(' | ');

    const competitiveAdvantages: string[] = [];
    if (profile.yearsInOperation && profile.yearsInOperation >= 2) {
      competitiveAdvantages.push(
        `${profile.yearsInOperation}-year established neighborhood presence in ${areaLabel}.`
      );
    }
    if (gapPool.some((g) => g.toLowerCase().includes('no website') || g.toLowerCase().includes('digital'))) {
      competitiveAdvantages.push(
        `Several nearby businesses within ${radiusLabel} do not list a website—meaning a complete Google Business Profile + WhatsApp catalog can capture pre-visit searchers quickly.`
      );
    }
    competitiveAdvantages.push(
      'Higher agility in personal customer service and tailored local bundles compared to standardized chains or multi-category outlets.'
    );

    const potentialWeaknesses: string[] = [];
    if (!profile.marketingChannels.includes('Google Business Profile')) {
      potentialWeaknesses.push(
        'Missing Google Business Profile puts you behind discoverable nearby competitors on local Maps searches.'
      );
    }
    if (
      profile.socialMediaPresence === 'Minimal / Inactive' ||
      profile.socialMediaPresence === 'None'
    ) {
      potentialWeaknesses.push(
        `Digital activity ("${profile.socialMediaPresence}") trails nearby businesses with websites or active Maps profiles.`
      );
    }
    if (metrics.isDeficit || (metrics.operatingMarginPct !== null && metrics.operatingMarginPct < 12)) {
      potentialWeaknesses.push(
        'Thin operating margin restricts ability to match heavy promotional discounts offered by larger outlets.'
      );
    }

    const differentiationOpportunities: string[] = [
      ...(profile.discoveredResearch?.underservedNeeds || []).slice(0, 2),
      ...(gapPool.length > 0
        ? [`Address competitor gaps observed around ${areaLabel} (${gapPool.slice(0, 2).join('; ')}) through convenience and post-sale WhatsApp follow-up.`]
        : []),
      metrics.calculatedAvgTransactionValue !== null
        ? `Lift revenue per customer above ${formatINR(metrics.calculatedAvgTransactionValue)} via curated bundles instead of price matching.`
        : 'Position around reliability, curated variety, and fast neighborhood convenience rather than low-margin discounting.',
    ];

    return {
      hasUserCompetitors: manual.length > 0,
      hasLiveDiscovery: true,
      pricingPosition,
      productComparisonSummary,
      marketingGapSummary,
      competitiveAdvantages,
      potentialWeaknesses:
        potentialWeaknesses.length > 0
          ? potentialWeaknesses
          : ['Review count and customer feedback volume must be monitored against top local peers.'],
      differentiationOpportunities,
      positioningSummary: `Area-wise discovery analyzed ${directCount} direct, ${indirectCount} indirect, and ${relatedCount} related businesses within ${radiusLabel} of ${areaLabel} (${profile.discoveredResearch?.providerSummary}).`,
    };
  }

  // Manual / Hypothetical Fallback Synthesis
  const hypotheticalCount = manual.filter((c) => c.isHypothetical).length;
  const priceCounts = {
    Budget: manual.filter((c) => c.priceRange === 'Budget').length,
    'Mid-Range': manual.filter((c) => c.priceRange === 'Mid-Range').length,
    Premium: manual.filter((c) => c.priceRange === 'Premium').length,
  };

  let pricingPosition = `Your business aligns closest to ${userPriceTier} pricing (${profile.targetCustomerCategory}). Logged peers span ${priceCounts.Budget} Budget, ${priceCounts['Mid-Range']} Mid-Range, and ${priceCounts.Premium} Premium tier(s).`;
  if (priceCounts[userPriceTier] === 0) {
    pricingPosition += ` This leaves an uncrowded ${userPriceTier} value space among the logged peers.`;
  } else {
    pricingPosition += ` Because peers occupy ${userPriceTier}, win on curated quality, bundling, and personal service instead of margin-eroding discounts.`;
  }

  const userChannels = new Set(profile.marketingChannels.filter((c) => c !== 'None'));
  const compChannelFreq: Record<string, number> = {};
  manual.forEach((c) => {
    c.marketingChannels.forEach((ch) => {
      if (ch !== 'None') compChannelFreq[ch] = (compChannelFreq[ch] || 0) + 1;
    });
  });

  const missingFromUser = Object.keys(compChannelFreq).filter((ch) => !userChannels.has(ch as any));
  const userExclusive = Array.from(userChannels).filter((ch) => !compChannelFreq[ch]);

  let marketingGapSummary =
    missingFromUser.length > 0
      ? `Competitors actively leverage ${missingFromUser.join(', ')} where ${profile.businessName || 'your business'} is not yet present.`
      : 'Your channel coverage matches or exceeds your logged competitors.';
  if (userExclusive.length > 0) {
    marketingGapSummary += ` You hold an uncontested presence on ${userExclusive.join(', ')}.`;
  }

  return {
    hasUserCompetitors: true,
    hasLiveDiscovery: false,
    pricingPosition,
    productComparisonSummary: manual.map((c) => `${c.name} (${c.priceRange}): ${c.offerings}`).join(' | '),
    marketingGapSummary,
    competitiveAdvantages: [
      ...(profile.yearsInOperation && profile.yearsInOperation >= 2
        ? [`${profile.yearsInOperation}-year established neighborhood trust in ${profile.location || 'your trade area'}.`]
        : []),
      ...(userExclusive.length > 0
        ? [`Uncontested customer touchpoint on ${userExclusive.join(', ')}.`]
        : []),
      'Direct owner-led service and flexible bundling compared to rigid or discount-only peers.',
    ],
    potentialWeaknesses: [
      ...(missingFromUser.length > 0
        ? [`Visibility gap on ${missingFromUser.join(', ')} compared to peers.`]
        : []),
      ...(profile.socialMediaPresence === 'Minimal / Inactive' || profile.socialMediaPresence === 'None'
        ? [`Lower digital activity ("${profile.socialMediaPresence}") than active social competitors.`]
        : []),
    ],
    differentiationOpportunities: [
      ...(!userChannels.has('Google Business Profile')
        ? ['Close the local search gap by optimizing Google Business Profile photos and reviews.']
        : []),
      ...manual
        .map((c) => c.weaknesses)
        .filter((w) => w.trim().length > 0)
        .slice(0, 1)
        .map((w) => `Turn peer weaknesses (${w}) into explicit store promises.`),
      metrics.calculatedAvgTransactionValue !== null
        ? `Defend your ${formatINR(metrics.calculatedAvgTransactionValue)} average basket via value bundles instead of blanket price cuts.`
        : 'Differentiate on convenience and repeat-customer privileges rather than blanket discounts.',
    ],
    positioningSummary:
      hypotheticalCount > 0
        ? `Reflects ${manual.length} manually entered/hypothetical assumption profile(s). Run Live Discovery for real local competitors.`
        : `Reflects ${manual.length} user-entered competitor profile(s).`,
  };
}
