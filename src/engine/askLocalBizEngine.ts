import { AnalysisResult, BusinessProfile, ChatMessage, ExecutionTask } from '../types/business';
import { getAuthBearerHeaders } from '../firebase';
import { formatINR, formatPercent } from '../utils/formatters';

export const SUGGESTED_QUESTIONS: string[] = [
  'Who are my closest direct competitors?',
  'How active is the offline market around my shop?',
  'Which competitors have stronger public ratings?',
  'What is actually holding my business back?',
  'Should I spend more on marketing right now?',
  'Why is my profit margin low?',
  'What should I do in the next 30 days?',
];

export function generateAssistantResponse(
  query: string,
  profile: BusinessProfile,
  analysis: AnalysisResult,
  history: ChatMessage[]
): Omit<ChatMessage, 'id' | 'role' | 'timestamp'> {
  const q = query.toLowerCase().trim();
  const {
    financials,
    healthScore,
    swot,
    consultantDiagnosis,
    marketingRecommendations,
    roadmap,
    topStrategicRecommendations,
  } = analysis;
  const biz = profile.businessName || 'your business';
  const discovered = profile.discoveredResearch?.connected
    ? profile.discoveredResearch.competitors
    : [];

  const lastAssistant = [...history].reverse().find((m) => m.role === 'assistant');
  const isFollowUp =
    /^(why|how|tell me more|what else|elaborate|explain|more details|and|how much|give steps|what about)/i.test(
      q
    ) && q.split(' ').length <= 8;

  const effectiveQuery =
    isFollowUp && lastAssistant?.matchedTopic ? `${lastAssistant.matchedTopic} ${q}` : q;

  // 0. Overall Root-Cause Diagnosis / What is holding us back
  if (/holding.*back|actually happening|diagnos|overview|biggest risk|critique|audit/.test(effectiveQuery)) {
    const topProblem = consultantDiagnosis.unnoticedProblems[0];
    const challenge = consultantDiagnosis.challengedAssumptions[0];
    const v2 = analysis.intelligenceV2;
    const topHyp = v2?.hypotheses[0];
    const topRel = v2?.relationships[0];
    const conflict = v2?.conflictingInputs[0];
    const avoid = v2?.whatNotToDo[0];

    return {
      content: `${consultantDiagnosis.whatIsHappening}${
        topRel ? `\n\nCross-metric signal (${topRel.patternTitle}): ${topRel.diagnosis} ${topRel.caution}` : ''
      }${
        topHyp
          ? `\n\nPrimary Hypothesis (${topHyp.confidence} confidence): ${topHyp.statement} How to test: ${topHyp.howToTest}`
          : topProblem
            ? `\n\nOne quiet drag you may not have noticed: ${topProblem.title}. ${topProblem.explanation}`
            : ''
      }${
        conflict ? `\n\nData check needed: ${conflict.title} — ${conflict.whatToVerify}` : ''
      }${
        avoid ? `\n\nWhat NOT to do right now: ${avoid.option} (${avoid.whyAvoid})` : challenge ? `\n\nReality check: ${challenge.consultantChallenge}` : ''
      }`,
      matchedTopic: 'diagnosis',
      referencedMetrics: [
        `Health Score: ${healthScore.overallScore}/100`,
        financials.operatingMarginPct !== null
          ? `Margin: ${formatPercent(financials.operatingMarginPct)}`
          : 'Margin: Expenses pending',
        discovered.length > 0 ? `Verified Competitors: ${discovered.length}` : 'Competitors: Pending',
      ],
      followUpSuggestions: [
        'Should I spend more on marketing right now?',
        'What should I do in the next 30 days?',
      ],
      sourceMode: 'rule-engine',
    };
  }

  // 1. Sales / Revenue Growth
  if (/sales|revenue|grow|target|turnover|income|sell more/.test(effectiveQuery)) {
    if (financials.monthlyRevenue === null) {
      return {
        content: `I do not have ${biz}'s current monthly revenue in your profile yet, so I will not guess a rupee sales target. Add your approximate monthly revenue inside the Quick Enrichment panel on Overview, and I can compute the exact customer and ticket gap.`,
        matchedTopic: 'sales',
        referencedMetrics: ['Monthly revenue: Unavailable'],
        followUpSuggestions: [
          'How do I stand out from nearby competitors?',
          'What should I do in the next 30 days?',
        ],
        sourceMode: 'rule-engine',
      };
    }

    const rev = financials.monthlyRevenue;
    const target = financials.monthlyRevenueTarget;
    const atv = financials.calculatedAvgTransactionValue ?? financials.reportedAvgTransactionValue;
    const cust = profile.estimatedMonthlyCustomers;
    const gap = target ? target - rev : null;
    const thinMargin =
      financials.isDeficit ||
      (financials.operatingMarginPct !== null && financials.operatingMarginPct < 14);

    let extraMath = '';
    if (gap && atv && atv > 0) {
      const extraOrders = Math.ceil(gap / atv);
      extraMath = ` At your average ticket of ~${formatINR(atv)}, closing that ${formatINR(gap)} monthly gap equals roughly ${extraOrders} additional orders—or nudging existing ${cust ?? 'monthly'} customers to spend 10–15% more per visit through curated bundles.`;
    }

    return {
      content: `On ${biz}'s ${formatINR(rev)} monthly turnover, a +${financials.targetGrowthPercentage}% goal puts you at ${formatINR(target)}.${extraMath}\n\n${
        thinMargin
          ? 'Notice the caution here: because your operating margin is tight, growing top-line sales through storewide discounts will just move more inventory for thin profit. Focus on curated add-on bundles and bringing back past buyers via WhatsApp first.'
          : `For ${profile.category} in ${profile.location || 'your area'}, the cleanest lever is converting one-time visitors into repeat buyers while tightening your Google Maps storefront visibility.`
      }`,
      matchedTopic: 'sales',
      referencedMetrics: [
        `Revenue: ${formatINR(rev)}`,
        `Target (+${financials.targetGrowthPercentage}%): ${formatINR(target)}`,
        atv ? `Avg Ticket: ${formatINR(atv)}` : 'Avg Ticket: Unavailable',
      ],
      followUpSuggestions: [
        'How can I improve customer retention?',
        'Should I spend more on marketing right now?',
      ],
      sourceMode: 'rule-engine',
    };
  }

  // 2. Profit Margin / Surplus / Expenses
  if (/margin|profit|surplus|expense|cost|rent|loss|deficit|money/.test(effectiveQuery)) {
    if (!financials.hasCoreFinancials) {
      return {
        content: `I cannot calculate ${biz}'s real operating margin yet because ${financials.monthlyRevenue === null ? 'monthly revenue and ' : ''}monthly operating expenses have not been entered. Add both in the Financial Information card on Overview so we can verify where cash is going.`,
        matchedTopic: 'margin',
        referencedMetrics: ['Revenue / Operating Expenses: Unavailable'],
        followUpSuggestions: ['What is actually holding my business back?'],
        sourceMode: 'rule-engine',
      };
    }

    const costDrivers: string[] = [];
    if (financials.rentToRevenuePct !== null) {
      costDrivers.push(
        `Rent absorbs ${formatPercent(financials.rentToRevenuePct)} of sales (${formatINR(financials.monthlyRent)})`
      );
    }
    if (financials.employeeCostToRevenuePct !== null) {
      costDrivers.push(
        `Payroll takes ${formatPercent(financials.employeeCostToRevenuePct)} (${formatINR(financials.employeeExpenses)})`
      );
    }
    if (financials.marketingBudgetRatioPct !== null) {
      costDrivers.push(
        `Marketing is ${formatPercent(financials.marketingBudgetRatioPct)} (${formatINR(financials.monthlyMarketingBudget)})`
      );
    }

    const guidance = financials.isDeficit
      ? 'Right now expenses outrun sales, so adding paid ads or slashing prices will deepen cash burn. Focus on trimming slow-moving stock, auditing weekday cost leaks, and lifting average basket size first.'
      : (financials.operatingMarginPct ?? 0) < 15
        ? 'Your operating margin is thin. Avoid blanket discounting; pair bestsellers with high-margin add-ons and renegotiate your largest cost line before expanding outlays.'
        : 'Your unit margin is healthy—the priority is protecting it while lifting repeat customer visits rather than chasing low-margin aggregator volume.';

    return {
      content: `${biz} generates an estimated pre-tax operating surplus of ${formatINR(financials.grossOperatingSurplus)} (${formatPercent(financials.operatingMarginPct)} margin, ${formatPercent(financials.expenseRatioPct)} expense ratio). Keep in mind this is pre-tax operating surplus before any unlisted EMIs or taxes.\n\nKey cost drivers: ${costDrivers.length > 0 ? costDrivers.join('; ') : 'Itemized rent and payroll were not split out'}${financials.estimatedBreakEvenRevenue !== null ? `; estimated break-even sits near ${formatINR(financials.estimatedBreakEvenRevenue)}/month` : ''}.\n\nMy recommendation: ${guidance}`,
      matchedTopic: 'margin',
      referencedMetrics: [
        `Est. Surplus: ${formatINR(financials.grossOperatingSurplus)}`,
        `Operating Margin: ${formatPercent(financials.operatingMarginPct)}`,
        `Expense Ratio: ${formatPercent(financials.expenseRatioPct)}`,
      ],
      followUpSuggestions: [
        'How can I increase my sales?',
        'What should I do in the next 30 days?',
      ],
      sourceMode: 'rule-engine',
    };
  }

  // 3. Marketing Budget / Should I spend more on marketing?
  if (/budget|spend|advertising|ad spend|marketing cost|more on marketing/.test(effectiveQuery)) {
    const thinOrLeaky =
      financials.isDeficit ||
      (financials.operatingMarginPct !== null && financials.operatingMarginPct < 14) ||
      profile.challenges.includes('Low customer retention');

    if (thinOrLeaky) {
      return {
        content: `Honestly, I would NOT recommend raising paid advertising spend right now. With ${
          financials.isDeficit
            ? 'an operating deficit'
            : financials.operatingMarginPct !== null
              ? `a ${formatPercent(financials.operatingMarginPct)} margin`
              : 'unresolved repeat-customer leakage'
        }, paying to bring in one-time shoppers usually raises cost faster than keep-home cash.\n\nPut ₹0 organic visibility first: claim and update Google Business Profile with 12 clear photos, put a review QR standee at billing, and build a WhatsApp repeat-buyer loop before testing paid local ads.`,
        matchedTopic: 'budget',
        referencedMetrics: [
          financials.operatingMarginPct !== null
            ? `Operating Margin: ${formatPercent(financials.operatingMarginPct)}`
            : 'Margin: Pending',
          `Marketing Budget: ${formatINR(financials.monthlyMarketingBudget, 'Not set')}`,
        ],
        followUpSuggestions: [
          'How can I improve customer retention?',
          'How do I stand out from nearby competitors?',
        ],
        sourceMode: 'rule-engine',
      };
    }

    if (financials.monthlyRevenue === null || financials.monthlyMarketingBudget === null) {
      return {
        content: `Enter both monthly revenue and your current marketing budget in Financial Information so I can measure your exact marketing ratio. Until then, keep outlays focused on zero-cost local discovery (Google Business Profile + WhatsApp) rather than broad boosted ads.`,
        matchedTopic: 'budget',
        referencedMetrics: ['Revenue or Marketing Budget: Unavailable'],
        followUpSuggestions: ['What should I do in the next 30 days?'],
        sourceMode: 'rule-engine',
      };
    }

    const rev = financials.monthlyRevenue;
    const mkt = financials.monthlyMarketingBudget;
    const ratio = financials.marketingBudgetRatioPct ?? 0;

    return {
      content: `${biz} currently spends ${formatINR(mkt)}/month (${formatPercent(ratio)} of ${formatINR(rev)} sales). ${
        ratio < 3
          ? `Because your operating surplus (${formatINR(financials.grossOperatingSurplus)}) is healthy, you have room to test moving toward 4–6% (${formatINR(Math.round(rev * 0.04))}–${formatINR(Math.round(rev * 0.06))}) strictly on measurable local discovery and retention campaigns.`
          : ratio > 11
            ? 'Your spend share is relatively heavy—audit which exact channel brings repeat customers before adding another rupee.'
            : 'That proportion is sensible. Shift effort from generic awareness posts toward Google Maps search intent and curated WhatsApp re-order reminders.'
      }`,
      matchedTopic: 'budget',
      referencedMetrics: [
        `Marketing Budget: ${formatINR(mkt)}`,
        `Budget Ratio: ${formatPercent(ratio)}`,
      ],
      followUpSuggestions: ['How do I stand out from nearby competitors?', 'Why is my profit margin low?'],
      sourceMode: 'rule-engine',
    };
  }

  // 3B. Offline Commercial Activity & Unlisted Market / Field Survey
  if (/offline|unlisted|physical market|commercial activity|corridor|street survey|osm|open map/.test(effectiveQuery)) {
    const offline = profile.discoveredResearch?.offlineIntelligence;
    if (!offline) {
      return {
        content: `I do not have an Offline Market & Geographic Activity scan saved for ${biz} yet. Open Explore My Market -> Offline Market & Street Survey tab to scan OpenStreetMap retail zones and corridors around ${profile.location || 'your area'}.`,
        matchedTopic: 'offline',
        referencedMetrics: ['Offline Market Scan: Pending'],
        followUpSuggestions: [
          'Who are my closest direct competitors?',
          'How do I stand out from nearby competitors?',
        ],
        sourceMode: 'rule-engine',
      };
    }

    const gap = offline.offlineGapEstimate;
    const topCells = [...offline.cells]
      .sort((a, b) => b.commercialActivityScore - a.commercialActivityScore)
      .slice(0, 2)
      .map((c) => `${c.label} (${c.potentialBand}, score ${c.commercialActivityScore}/100)`)
      .join(' and ');

    const surveyText =
      gap.status === 'validated_estimate' && gap.estimatedTotalPhysicalMin !== null
        ? `\n\nStreet Survey Validation (${gap.sampleSegmentCount} sampled corridor(s), ${gap.confidenceLevelLabel}): ${gap.estimatedOnlinePct}% appear online, with an estimated ${gap.estimatedTotalPhysicalMin}–${gap.estimatedTotalPhysicalMax} total physical shops and ${gap.estimatedUnlistedMin}–${gap.estimatedUnlistedMax} unlisted peers.`
        : `\n\nStreet Survey Validation is currently pending (${gap.sampleSegmentCount} sampled street(s)). Log 2+ street observations in My Market to calculate a calibrated unlisted-competitor range rather than guessing from online directories alone.`;

    return {
      content: `For ${offline.areaLabel}, OpenStreetMap (ODbL) detects ${offline.totalOsmFeaturesObserved} physical retail/commercial features alongside ${offline.onlineListedPeersCount} online-listed Google Maps peers. Overall commercial activity potential is ${offline.overallCommercialPotential} (data coverage: ${offline.dataCoverageStatus}). Most active micro-corridors: ${topCells}.${surveyText}`,
      matchedTopic: 'offline',
      referencedMetrics: [
        `Activity: ${offline.overallCommercialPotential}`,
        `Coverage: ${offline.dataCoverageStatus}`,
        `OSM Signals: ${offline.totalOsmFeaturesObserved}`,
      ],
      followUpSuggestions: [
        'Who are my closest direct competitors?',
        'What should I do in the next 30 days?',
      ],
      sourceMode: 'rule-engine',
    };
  }

  // 4. Competitors / Closest Direct Peers / Ratings / Stand Out
  if (/competitor|competition|rival|differentiate|compare|stand out|closest|rating|review/.test(effectiveQuery)) {
    if (discovered.length > 0) {
      if (/rating|review/.test(effectiveQuery)) {
        const rated = discovered
          .filter((c) => c.publicRating !== null)
          .sort((a, b) => (b.publicRating ?? 0) - (a.publicRating ?? 0));
        if (rated.length === 0) {
          return {
            content: `None of the ${discovered.length} discovered local businesses in ${profile.location} currently display public ratings, so I will not fabricate scores. Focus on building verified Google reviews from satisfied customers.`,
            matchedTopic: 'competitors',
            referencedMetrics: [`Verified Peers: ${discovered.length}`],
            followUpSuggestions: ['Who are my closest direct competitors?', 'How should I differentiate my products?'],
            sourceMode: 'rule-engine',
          };
        }
        const ratingLines = rated
          .slice(0, 4)
          .map(
            (c) =>
              `• ${c.name} (${c.competitorType}): ${c.publicRating}★ across ${c.reviewCount ?? 0} reviews${c.distanceKm !== null ? ` (${c.distanceKm} km away)` : ''}`
          )
          .join('\n');
        return {
          content: `Here is how nearby businesses compare on public Google ratings (always read ratings alongside review count—a high rating on 8 reviews is much smaller evidence than 4.3★ across 300+ reviews):\n${ratingLines}\n\nNote: Ratings indicate public customer sentiment rather than private revenue or profit. ${analysis.competitorSynthesis.differentiationOpportunities[0]}`,
          matchedTopic: 'competitors',
          referencedMetrics: [
            `Rated Peers: ${rated.length}/${discovered.length}`,
            `Top Rating: ${rated[0].publicRating}★ (${rated[0].reviewCount ?? 0} reviews)`,
          ],
          followUpSuggestions: ['Who are my closest direct competitors?', 'How should I differentiate my products?'],
          sourceMode: 'rule-engine',
        };
      }

      const sortedByDistance = [...discovered].sort(
        (a, b) => (a.distanceKm ?? 99) - (b.distanceKm ?? 99)
      );
      const topPeers = (/closest|near|direct/.test(effectiveQuery)
        ? sortedByDistance.filter((c) => c.competitorType === 'direct').slice(0, 4)
        : discovered.slice(0, 4));
      const displayPeers = topPeers.length > 0 ? topPeers : sortedByDistance.slice(0, 4);
      const areaLabel =
        profile.discoveredResearch?.searchArea?.locality || profile.location || 'your area';
      const radiusLabel = profile.discoveredResearch?.searchArea?.radiusMeters
        ? `${(profile.discoveredResearch.searchArea.radiusMeters / 1000).toFixed(1)} km`
        : 'local radius';

      const peerLines = displayPeers
        .map(
          (c) =>
            `• ${c.name} (${c.competitorType}${c.distanceKm !== null ? `, ${c.distanceKm} km` : ''}, relevance ${c.relevanceScore}/100${c.publicRating !== null ? `, ${c.publicRating}★/${c.reviewCount ?? 0}` : ''}): ${c.weaknessesOrGaps[0] || c.mainOfferings}`
        )
        .join('\n');

      return {
        content: `Area discovery within ${radiusLabel} of ${areaLabel} identified ${discovered.length} relevant businesses (${discovered.filter((c) => c.competitorType === 'direct').length} direct, ${discovered.filter((c) => c.competitorType === 'indirect').length} indirect, ${discovered.filter((c) => c.competitorType === 'related').length} related):\n${peerLines}\n\nHow ${biz} can differentiate without discounting margins: ${analysis.competitorSynthesis.differentiationOpportunities[0]}`,
        matchedTopic: 'competitors',
        referencedMetrics: [
          `Area Peers: ${discovered.length} (${radiusLabel})`,
          `Direct: ${discovered.filter((c) => c.competitorType === 'direct').length}`,
        ],
        followUpSuggestions: [
          'Which competitors have stronger public ratings?',
          'What should I do in the next 30 days?',
        ],
        sourceMode: 'rule-engine',
      };
    }

    if (profile.competitors.length > 0) {
      return {
        content: `${analysis.competitorSynthesis.pricingPosition}\n\n${analysis.competitorSynthesis.marketingGapSummary}\n\nBest differentiation angle: ${analysis.competitorSynthesis.differentiationOpportunities[0]}`,
        matchedTopic: 'competitors',
        referencedMetrics: [`Logged Peers: ${profile.competitors.length}`],
        followUpSuggestions: ['How can I increase my sales?'],
        sourceMode: 'rule-engine',
      };
    }

    return {
      content: `Area competitor research has not yet been run for ${biz} in ${profile.location || 'your area'}. Open Local Market Intelligence, confirm your area and search radius, and click "Discover Nearby Competitors" so I can reference real local peers.`,
      matchedTopic: 'competitors',
      referencedMetrics: ['Competitor Research: Pending'],
      followUpSuggestions: ['What is actually holding my business back?'],
      sourceMode: 'rule-engine',
    };
  }

  // 5. Attract More Customers / Acquisition / Visibility
  if (/attract|new customer|footfall|traffic|visibility|online|discover|reach/.test(effectiveQuery)) {
    const activeChannels = profile.marketingChannels.filter((c) => c !== 'None');
    const missingGbp = !activeChannels.includes('Google Business Profile');
    const recs = marketingRecommendations.slice(0, 2);

    return {
      content: `${biz} currently uses ${activeChannels.length > 0 ? activeChannels.join(', ') : 'no active listed channels'} with "${profile.socialMediaPresence}" social visibility in ${profile.location || 'your area'}.\n\nFocus on where local intent starts: ${
        missingGbp
          ? '1) Claim and complete Google Business Profile immediately—high-intent neighborhood buyers search Maps first, and it costs ₹0. '
          : '1) Keep Google Business Profile active weekly with fresh storefront/item photos and review replies. '
      }2) ${recs[0] ? `${recs[0].title}: ${recs[0].whyItMatters}` : 'Show real product/service proof twice a week.'}`,
      matchedTopic: 'acquisition',
      referencedMetrics: [
        `Channels: ${activeChannels.join(', ') || 'None'}`,
        `Social: ${profile.socialMediaPresence}`,
      ],
      followUpSuggestions: [
        'Should I spend more on marketing right now?',
        'What should I do in the next 30 days?',
      ],
      sourceMode: 'rule-engine',
    };
  }

  // 6. Weaknesses / Health Score
  if (/weakness|problem|issue|bottleneck|swot|score|health|risk|wrong/.test(effectiveQuery)) {
    const topWeaknesses = swot.weaknesses.slice(0, 3).map((w) => `• ${w.text}`).join('\n');
    const topRec = topStrategicRecommendations[0];

    return {
      content: `${biz}'s overall Business Health Score is ${healthScore.overallScore}/100 (${healthScore.bandLabel}, ${healthScore.dataCompletenessPct}% data completeness).\n\nMain operational constraints:\n${topWeaknesses}${
        topRec ? `\n\nHighest-impact fix right now: ${topRec.recommendedAction} (${topRec.whyItMatters})` : ''
      }`,
      matchedTopic: 'weaknesses',
      referencedMetrics: [`Health Score: ${healthScore.overallScore}/100`],
      followUpSuggestions: [
        'What should I do in the next 30 days?',
        'How can I improve customer retention?',
      ],
      sourceMode: 'rule-engine',
    };
  }

  // 7. Customer Retention
  if (/retention|retain|repeat|loyal|churn|come back|regular/.test(effectiveQuery)) {
    const retNote = profile.customerRetentionChallenges.trim();
    const hasWa = profile.marketingChannels.includes('WhatsApp');
    const cust = profile.estimatedMonthlyCustomers;

    return {
      content: `${retNote ? `Taking into account what you shared ("${retNote}"): ` : ''}${
        cust
          ? `With roughly ${cust} customers per month, raising repeat frequency even 15% adds dependable revenue without paying for cold traffic.`
          : 'Building a structured repeat-visit loop lowers customer acquisition pressure every month.'
      }\n\nPractical move for ${profile.category}: capture opt-in WhatsApp contacts at billing for stock/menu alerts or a 2nd-visit perk, and send curated updates twice a month instead of blanket discount blasts (${hasWa ? 'formalize your existing WhatsApp channel' : 'set up WhatsApp Business Catalog'}).`,
      matchedTopic: 'retention',
      referencedMetrics: [
        `Monthly Customers: ${cust ?? 'Unavailable'}`,
        `WhatsApp Active: ${hasWa ? 'Yes' : 'No'}`,
      ],
      followUpSuggestions: ['How can I increase my sales?', 'What should I do in the next 30 days?'],
      sourceMode: 'rule-engine',
    };
  }

  // 8. 30-Day Plan / Roadmap / Next Steps
  if (
    /\b(30[- ]?day|7[- ]?day|90[- ]?day|roadmap|next step|next 30|action plan|priority|priorities|what should i do|where do i start)\b/.test(
      effectiveQuery
    )
  ) {
    const shortTasks = roadmap.filter((t) => t.horizon === 'short').slice(0, 2);
    const medTasks = roadmap.filter((t) => t.horizon === 'medium').slice(0, 2);

    return {
      content: `If we focus strictly on the next 30 days for ${biz}, sequence work in this order:\n\nDays 1–7 (Immediate):\n${shortTasks.map((t) => `• ${t.title} (${t.estimatedCost}) — ${t.expectedResult}`).join('\n')}\n\nDays 8–30 (Momentum):\n${medTasks.map((t) => `• ${t.title} (${t.estimatedCost}) — ${t.expectedResult}`).join('\n')}\n\nTrack completion directly inside the Growth Roadmap module.`,
      matchedTopic: 'roadmap',
      referencedMetrics: [
        `Immediate Tasks: ${shortTasks.length}`,
        `30-Day Tasks: ${medTasks.length}`,
      ],
      followUpSuggestions: [
        'What is actually holding my business back?',
        'Should I spend more on marketing right now?',
      ],
      sourceMode: 'rule-engine',
    };
  }

  // Honest fallback for unrecognized questions
  return {
    content: `I do not want to guess on "${query}" without grounded context in ${biz}'s profile. I can dig into your profit margins, whether you should spend on marketing right now, nearby competitors in ${profile.location || 'your area'}, customer retention, or your 30-day action sequence—pick a question below or rephrase around your numbers.`,
    matchedTopic: undefined,
    referencedMetrics: [`Profile: ${biz}`, `Health Score: ${healthScore.overallScore}/100`],
    followUpSuggestions: SUGGESTED_QUESTIONS.slice(0, 3),
    sourceMode: 'rule-engine',
  };
}

export async function askLocalBizConsultant(
  query: string,
  profile: BusinessProfile,
  analysis: AnalysisResult,
  history: ChatMessage[],
  executionTasks: ExecutionTask[] = []
): Promise<Omit<ChatMessage, 'id' | 'role' | 'timestamp'>> {
  const ruleFallback = generateAssistantResponse(query, profile, analysis, history);

  try {
    const headers = await getAuthBearerHeaders();
    const contextPayload = {
      businessName: profile.businessName,
      category: profile.category,
      productsOrServices: profile.industry,
      location: profile.location,
      searchArea: profile.discoveredResearch?.searchArea || null,
      isDemo: Boolean(profile.isDemo),
      healthScore: {
        overallScore: analysis.healthScore.overallScore,
        bandLabel: analysis.healthScore.bandLabel,
        dataCompletenessPct: analysis.healthScore.dataCompletenessPct,
        strongestArea: analysis.healthScore.strongestArea,
        weakestArea: analysis.healthScore.weakestArea,
      },
      financials: {
        monthlyRevenue: analysis.financials.monthlyRevenue,
        monthlyOperatingExpenses: analysis.financials.monthlyOperatingExpenses,
        grossOperatingSurplus: analysis.financials.grossOperatingSurplus,
        operatingMarginPct: analysis.financials.operatingMarginPct,
        rentToRevenuePct: analysis.financials.rentToRevenuePct,
        employeeCostToRevenuePct: analysis.financials.employeeCostToRevenuePct,
        monthlyMarketingBudget: analysis.financials.monthlyMarketingBudget,
        estimatedBreakEvenRevenue: analysis.financials.estimatedBreakEvenRevenue,
        revenuePerEmployee: analysis.financials.revenuePerEmployee,
        hasCoreFinancials: analysis.financials.hasCoreFinancials,
      },
      kpiHistoryRecent: profile.kpiHistory.slice(-4).map((k) => ({
        month: k.monthLabel,
        revenue: k.revenue,
        expenses: k.expenses,
        customers: k.customers,
        retentionRatePct: k.retentionRatePct,
      })),
      executionTasksSummary: {
        total: executionTasks.length,
        completed: executionTasks.filter((t) => t.status === 'Completed').length,
        inProgress: executionTasks.filter((t) => t.status === 'In Progress').map((t) => t.title),
        delayed: executionTasks.filter((t) => t.status === 'Delayed').map((t) => t.title),
      },
      marketingChannels: profile.marketingChannels,
      socialMediaPresence: profile.socialMediaPresence,
      targetCustomer: `${profile.targetAgeGroup} · ${profile.targetCustomerCategory}`,
      challenges: profile.challenges,
      objectives: profile.objectives,
      consultantDiagnosis: {
        whatIsHappening: analysis.consultantDiagnosis.whatIsHappening,
        unnoticedProblems: analysis.consultantDiagnosis.unnoticedProblems.map((u) => u.title),
        challengedAssumptions: analysis.consultantDiagnosis.challengedAssumptions.map(
          (c) => `${c.ownerAssumption} -> ${c.recommendedPath}`
        ),
      },
      intelligenceV2: analysis.intelligenceV2
        ? {
            operatingContextSummary: analysis.intelligenceV2.operatingContextSummary,
            inferredOwnerObjective: analysis.intelligenceV2.inferredOwnerObjective,
            industryFrameworkApplied: analysis.intelligenceV2.industryFrameworkApplied,
            relationships: analysis.intelligenceV2.relationships.map((r) => `${r.patternTitle}: ${r.diagnosis}`),
            hypotheses: analysis.intelligenceV2.hypotheses.slice(0, 3).map((h) => ({
              issue: h.issueTitle,
              confidence: h.confidence,
              statement: h.statement,
              howToTest: h.howToTest,
            })),
            conflictingInputs: analysis.intelligenceV2.conflictingInputs.map((c) => c.title),
            whatNotToDo: analysis.intelligenceV2.whatNotToDo.map((w) => `${w.option} (${w.whyAvoid})`),
            feedbackMemory: analysis.intelligenceV2.feedbackMemorySummary,
            whatWeStillNeedToKnow: analysis.intelligenceV2.whatWeStillNeedToKnow,
          }
        : null,
      // Non-review metadata ONLY — Google Maps reviews/summaries are NEVER sent to LLMs
      discoveredCompetitors: (profile.discoveredResearch?.competitors || []).slice(0, 8).map((c) => ({
        name: c.name,
        type: c.competitorType,
        distanceKm: c.distanceKm,
        publicRating: c.publicRating,
        reviewCount: c.reviewCount,
        relevanceScore: c.relevanceScore,
        pricePositioning: c.pricePositioning,
        offerings: c.mainOfferings,
        strengths: c.strengths,
        gaps: c.weaknessesOrGaps,
      })),
      underservedNeeds: profile.discoveredResearch?.underservedNeeds || [],
      offlineMarketIntelligence: profile.discoveredResearch?.offlineIntelligence
        ? {
            areaLabel: profile.discoveredResearch.offlineIntelligence.areaLabel,
            overallCommercialPotential:
              profile.discoveredResearch.offlineIntelligence.overallCommercialPotential,
            dataCoverageStatus: profile.discoveredResearch.offlineIntelligence.dataCoverageStatus,
            totalOsmFeaturesObserved:
              profile.discoveredResearch.offlineIntelligence.totalOsmFeaturesObserved,
            onlineListedPeersCount:
              profile.discoveredResearch.offlineIntelligence.onlineListedPeersCount,
            topCorridors: [...profile.discoveredResearch.offlineIntelligence.cells]
              .sort((a, b) => b.commercialActivityScore - a.commercialActivityScore)
              .slice(0, 3)
              .map((c) => ({
                label: c.label,
                potentialBand: c.potentialBand,
                score: c.commercialActivityScore,
                onlinePeers: c.onlineListedPeerCount,
              })),
            surveyValidation: {
              status:
                profile.discoveredResearch.offlineIntelligence.offlineGapEstimate.status,
              sampleSegmentCount:
                profile.discoveredResearch.offlineIntelligence.offlineGapEstimate
                  .sampleSegmentCount,
              estimatedOnlinePct:
                profile.discoveredResearch.offlineIntelligence.offlineGapEstimate
                  .estimatedOnlinePct,
              estimatedTotalPhysicalMin:
                profile.discoveredResearch.offlineIntelligence.offlineGapEstimate
                  .estimatedTotalPhysicalMin,
              estimatedTotalPhysicalMax:
                profile.discoveredResearch.offlineIntelligence.offlineGapEstimate
                  .estimatedTotalPhysicalMax,
              estimatedUnlistedMin:
                profile.discoveredResearch.offlineIntelligence.offlineGapEstimate
                  .estimatedUnlistedMin,
              estimatedUnlistedMax:
                profile.discoveredResearch.offlineIntelligence.offlineGapEstimate
                  .estimatedUnlistedMax,
              confidenceLevelLabel:
                profile.discoveredResearch.offlineIntelligence.offlineGapEstimate
                  .confidenceLevelLabel,
            },
          }
        : null,
      topRecommendations: analysis.topStrategicRecommendations.slice(0, 3).map((r) => ({
        rank: r.rank,
        tier: r.tier,
        priority: r.priority,
        action: r.recommendedAction,
        whyItMatters: r.whyItMatters,
        whyPrioritizedOverAlternatives: r.whyPrioritizedOverAlternatives,
      })),
    };

    const res = await fetch('/api/consultant/chat', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        question: query,
        context: contextPayload,
        history: history.slice(-6).map((m) => ({ role: m.role, content: m.content })),
      }),
    });

    if (!res.ok) return ruleFallback;
    const data = (await res.json()) as { ok?: boolean; answer?: string; fallback?: boolean };
    if (data.ok && data.answer && !data.fallback) {
      return {
        content: data.answer,
        matchedTopic: ruleFallback.matchedTopic,
        referencedMetrics: ruleFallback.referencedMetrics,
        followUpSuggestions: ruleFallback.followUpSuggestions,
        sourceMode: 'ai-consultant',
      };
    }
    return ruleFallback;
  } catch {
    return ruleFallback;
  }
}

export async function askLocalBizConsultantStream(
  query: string,
  profile: BusinessProfile,
  analysis: AnalysisResult,
  history: ChatMessage[],
  executionTasks: ExecutionTask[],
  onChunk: (partial: string) => void
): Promise<Omit<ChatMessage, 'id' | 'role' | 'timestamp'>> {
  const ruleFallback = generateAssistantResponse(query, profile, analysis, history);

  const streamTextLocally = async (text: string) => {
    const words = text.match(/\S+\s*/g) || [text];
    let acc = '';
    for (let i = 0; i < words.length; i += 5) {
      acc += words.slice(i, i + 5).join('');
      onChunk(acc);
      await new Promise((r) => setTimeout(r, 12));
    }
  };

  try {
    const headers = await getAuthBearerHeaders();
    const res = await fetch('/api/consultant/chat', {
      method: 'POST',
      headers: { ...headers, Accept: 'text/event-stream' },
      body: JSON.stringify({
        question: query,
        stream: true,
        context: {
          businessName: profile.businessName,
          category: profile.category,
          location: profile.location,
          isDemo: Boolean(profile.isDemo),
          financials: analysis.financials,
          healthScore: {
            overallScore: analysis.healthScore.overallScore,
            bandLabel: analysis.healthScore.bandLabel,
            dataCompletenessPct: analysis.healthScore.dataCompletenessPct,
          },
          kpiHistoryRecent: (profile.kpiHistory || []).slice(-6),
          decisionHistory: profile.recommendationDecisions || {},
          executionTasksSummary: executionTasks.slice(0, 8).map((t) => ({
            title: t.title,
            status: t.status,
            outcome: t.outcomeResult,
          })),
          intelligenceV2: analysis.intelligenceV2
            ? {
                relationships: analysis.intelligenceV2.relationships,
                hypotheses: analysis.intelligenceV2.hypotheses.slice(0, 3),
                conflictingInputs: analysis.intelligenceV2.conflictingInputs,
                whatNotToDo: analysis.intelligenceV2.whatNotToDo,
                feedbackMemory: analysis.intelligenceV2.feedbackMemorySummary,
              }
            : null,
          // Strictly non-review public metadata only
          discoveredCompetitors: (profile.discoveredResearch?.competitors || []).slice(0, 8).map((c) => ({
            name: c.name,
            type: c.competitorType,
            distanceKm: c.distanceKm,
            publicRating: c.publicRating,
            reviewCount: c.reviewCount,
            pricePositioning: c.pricePositioning,
            hasWebsite: Boolean(c.websiteUrl),
          })),
        },
        history: history.slice(-6).map((m) => ({ role: m.role, content: m.content })),
      }),
    });

    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !res.body || !ct.includes('text/event-stream')) {
      if (res.ok && ct.includes('application/json')) {
        const data = (await res.json()) as { ok?: boolean; answer?: string; fallback?: boolean };
        if (data.ok && data.answer && !data.fallback) {
          await streamTextLocally(data.answer);
          return { ...ruleFallback, content: data.answer, sourceMode: 'ai-consultant' };
        }
      }
      await streamTextLocally(ruleFallback.content);
      return ruleFallback;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let accumulated = '';
    let mode: 'ai-consultant' | 'rule-engine' = 'ai-consultant';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const events = buffer.split('\n\n');
      buffer = events.pop() || '';
      for (const ev of events) {
        const line = ev.split('\n').find((l) => l.startsWith('data:'));
        if (!line) continue;
        try {
          const parsed = JSON.parse(line.slice(5).trim()) as {
            chunk?: string;
            done?: boolean;
            mode?: 'ai-consultant' | 'rule-engine';
          };
          if (parsed.chunk) {
            accumulated += parsed.chunk;
            onChunk(accumulated);
          }
          if (parsed.mode) mode = parsed.mode;
        } catch {
          // ignore malformed SSE chunk
        }
      }
    }

    if (!accumulated.trim()) {
      await streamTextLocally(ruleFallback.content);
      return ruleFallback;
    }
    return { ...ruleFallback, content: accumulated.trim(), sourceMode: mode };
  } catch {
    await streamTextLocally(ruleFallback.content);
    return ruleFallback;
  }
}

