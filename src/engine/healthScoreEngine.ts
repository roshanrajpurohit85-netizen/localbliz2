import {
  BusinessProfile,
  FinancialMetrics,
  HealthScoreBreakdown,
  ScoreComponent,
} from '../types/business';

function classifyComponentStatus(
  score: number | null,
  maxScore: number
): ScoreComponent['status'] {
  if (score === null) return 'Insufficient data';
  const pct = (score / maxScore) * 100;
  if (pct >= 80) return 'Strong';
  if (pct >= 60) return 'Developing';
  if (pct >= 40) return 'Needs Improvement';
  return 'Critical Attention';
}

function classifyOverallBand(score: number): HealthScoreBreakdown['bandLabel'] {
  if (score >= 80) return 'Strong';
  if (score >= 60) return 'Developing';
  if (score >= 40) return 'Needs Improvement';
  return 'Critical Attention';
}

export function calculateHealthScore(
  profile: BusinessProfile,
  metrics: FinancialMetrics
): HealthScoreBreakdown {
  const unavailableFields: string[] = [];

  // 1. Financial Health (30%)
  let financialComponent: ScoreComponent;
  if (!metrics.hasCoreFinancials || metrics.monthlyRevenue === null || metrics.monthlyRevenue === 0) {
    if (profile.monthlyRevenue === null) unavailableFields.push('Monthly revenue');
    if (profile.monthlyOperatingExpenses === null)
      unavailableFields.push('Monthly operating expenses');
    financialComponent = {
      key: 'financial',
      label: 'Financial Health',
      weightPct: 30,
      score: null,
      maxScore: 30,
      status: 'Insufficient data',
      explanation:
        'Insufficient data: Monthly operating expenses (or non-zero revenue) are needed to score profitability and cost structure.',
      factors: ['Add monthly operating expenses to calculate Financial Health scoring.'],
      evidenceUsed:
        metrics.monthlyRevenue !== null
          ? `User-provided revenue: ₹${metrics.monthlyRevenue.toLocaleString('en-IN')}; operating expenses missing.`
          : 'No monthly financial figures supplied yet.',
      recommendedImprovement:
        'Enter monthly operating expenses, rent, and payroll to diagnose true operating margin.',
    };
  } else {
    let finScore = 0;
    const factors: string[] = [];
    const margin = metrics.operatingMarginPct ?? 0;

    if (margin >= 25) {
      finScore += 18;
      factors.push(`Strong operating margin (${margin.toFixed(1)}%) earned 18/18 margin points.`);
    } else if (margin >= 15) {
      finScore += 14;
      factors.push(`Healthy operating margin (${margin.toFixed(1)}%) earned 14/18 margin points.`);
    } else if (margin >= 8) {
      finScore += 10;
      factors.push(`Moderate operating margin (${margin.toFixed(1)}%) earned 10/18 margin points.`);
    } else if (margin > 0) {
      finScore += 6;
      factors.push(`Thin operating margin (${margin.toFixed(1)}%) earned 6/18 margin points.`);
    } else {
      finScore += 2;
      factors.push(`Operating deficit (${margin.toFixed(1)}%) earned 2/18 margin points.`);
    }

    if (metrics.rentToRevenuePct !== null) {
      if (metrics.rentToRevenuePct <= 15) {
        finScore += 7;
        factors.push(`Rent-to-revenue (${metrics.rentToRevenuePct.toFixed(1)}%) is well contained (7/7 pts).`);
      } else if (metrics.rentToRevenuePct <= 22) {
        finScore += 5;
        factors.push(`Rent-to-revenue (${metrics.rentToRevenuePct.toFixed(1)}%) is moderate (5/7 pts).`);
      } else {
        finScore += 2;
        factors.push(`High rent burden (${metrics.rentToRevenuePct.toFixed(1)}%) earned 2/7 pts.`);
      }
    } else {
      finScore += 4;
      unavailableFields.push('Monthly rent breakdown');
      factors.push('Monthly rent not itemized; neutral baseline (4/7 pts) applied.');
    }

    if (profile.yearsInOperation !== null) {
      if (profile.yearsInOperation >= 3) {
        finScore += 5;
        factors.push(`Operating tenure of ${profile.yearsInOperation} years earned 5/5 pts.`);
      } else if (profile.yearsInOperation >= 1) {
        finScore += 3;
        factors.push(`Operating tenure (${profile.yearsInOperation} yr) earned 3/5 pts.`);
      } else {
        finScore += 2;
        factors.push('Early-stage (<1 year) earned 2/5 pts.');
      }
    } else {
      finScore += 3;
      unavailableFields.push('Years in operation');
      factors.push('Years in operation not specified; neutral baseline (3/5 pts) applied.');
    }

    financialComponent = {
      key: 'financial',
      label: 'Financial Health',
      weightPct: 30,
      score: Math.min(30, finScore),
      maxScore: 30,
      status: classifyComponentStatus(finScore, 30),
      explanation:
        'Evaluates estimated operating margin, rent/cost efficiency relative to revenue, and operating stability.',
      factors,
      evidenceUsed: `Revenue ₹${metrics.monthlyRevenue.toLocaleString('en-IN')}, Operating Expenses ₹${metrics.monthlyOperatingExpenses?.toLocaleString('en-IN')}${metrics.rentToRevenuePct !== null ? `, Rent ${metrics.rentToRevenuePct.toFixed(1)}%` : ''}.`,
      recommendedImprovement:
        margin < 15
          ? 'Audit fixed overhead and raise gross margin via curated high-margin product bundles.'
          : 'Maintain cost discipline while earmarking part of surplus for retention campaigns.',
    };
  }

  // 2. Marketing Effectiveness (20%)
  const marketingChannels = Array.isArray(profile.marketingChannels) ? profile.marketingChannels : [];
  const acqMethods = Array.isArray(profile.customerAcquisitionMethods)
    ? profile.customerAcquisitionMethods
    : [];
  const activeChannels = marketingChannels.filter((c) => c !== 'None');
  let marketingComponent: ScoreComponent;
  if (marketingChannels.length === 0 && profile.monthlyMarketingBudget === null) {
    unavailableFields.push('Marketing channels & budget');
    marketingComponent = {
      key: 'marketing',
      label: 'Marketing Effectiveness',
      weightPct: 20,
      score: null,
      maxScore: 20,
      status: 'Insufficient data',
      explanation:
        'Insufficient data: Marketing channels and marketing budget have not been provided yet.',
      factors: ['Complete the Marketing section in Settings to calculate this 20-point score.'],
      evidenceUsed: 'No marketing channels or budget entered.',
      recommendedImprovement: 'Add your active marketing channels and monthly budget.',
    };
  } else {
    let mktScore = 0;
    const factors: string[] = [];

    if (activeChannels.length >= 4) {
      mktScore += 8;
      factors.push(`${activeChannels.length} active channels provide balanced reach (8/8 pts).`);
    } else if (activeChannels.length >= 2) {
      mktScore += 6;
      factors.push(`${activeChannels.length} active channels provide moderate reach (6/8 pts).`);
    } else if (activeChannels.length === 1) {
      mktScore += 3;
      factors.push(`Single-channel reliance (${activeChannels[0]}) earned 3/8 pts.`);
    } else {
      mktScore += 1;
      factors.push('No active marketing channels selected (1/8 pts).');
    }

    if (metrics.marketingBudgetRatioPct !== null) {
      if (metrics.marketingBudgetRatioPct >= 3 && metrics.marketingBudgetRatioPct <= 12) {
        mktScore += 7;
        factors.push(
          `Marketing ratio (${metrics.marketingBudgetRatioPct.toFixed(1)}% of revenue) is well balanced (7/7 pts).`
        );
      } else if (metrics.marketingBudgetRatioPct > 0) {
        mktScore += 4;
        factors.push(
          `Marketing ratio (${metrics.marketingBudgetRatioPct.toFixed(1)}% of revenue) needs tuning (4/7 pts).`
        );
      } else {
        mktScore += 1;
        factors.push('Zero marketing budget restricts outbound customer acquisition (1/7 pts).');
      }
    } else {
      mktScore += 4;
      unavailableFields.push('Marketing budget');
      factors.push('Marketing budget not specified; neutral baseline (4/7 pts) applied.');
    }

    const acqCount = acqMethods.length;
    if (acqCount >= 3) {
      mktScore += 5;
      factors.push(`${acqCount} customer acquisition methods active (5/5 pts).`);
    } else if (acqCount >= 1) {
      mktScore += 3;
      factors.push(`${acqCount} acquisition method(s) active (3/5 pts).`);
    } else {
      mktScore += 2;
      factors.push('Acquisition pathways not itemized (2/5 pts).');
    }

    marketingComponent = {
      key: 'marketing',
      label: 'Marketing Effectiveness',
      weightPct: 20,
      score: Math.min(20, mktScore),
      maxScore: 20,
      status: classifyComponentStatus(mktScore, 20),
      explanation:
        'Measures marketing channel diversity, budget-to-revenue balance, and acquisition variety.',
      factors,
      evidenceUsed: `Active channels: ${activeChannels.join(', ') || 'None'}; Acquisition methods: ${acqCount}; Marketing budget: ${profile.monthlyMarketingBudget !== null ? `₹${profile.monthlyMarketingBudget.toLocaleString('en-IN')}` : 'Not provided'}.`,
      recommendedImprovement:
        activeChannels.length < 3
          ? 'Diversify beyond walk-ins by activating Google Business Profile and WhatsApp broadcasts.'
          : 'Track cost per inquiry by channel and double down on highest-converting sources.',
    };
  }

  // 3. Customer Management (20%)
  const challenges = Array.isArray(profile.challenges) ? profile.challenges : [];
  let customerComponent: ScoreComponent;
  if (
    profile.estimatedMonthlyCustomers === null &&
    profile.averageTransactionValue === null &&
    !profile.customerRetentionChallenges.trim()
  ) {
    unavailableFields.push('Customer volume & ticket value');
    customerComponent = {
      key: 'customer',
      label: 'Customer Management',
      weightPct: 20,
      score: null,
      maxScore: 20,
      status: 'Insufficient data',
      explanation:
        'Insufficient data: Monthly customer count and average transaction value have not been added.',
      factors: ['Complete Customer Information to score throughput and retention readiness.'],
      evidenceUsed: 'Monthly customers and average transaction value not yet provided.',
      recommendedImprovement: 'Log estimated monthly customer count and average bill value.',
    };
  } else {
    let custScore = 0;
    const factors: string[] = [];

    const cust = profile.estimatedMonthlyCustomers;
    if (cust !== null && cust > 0) {
      if (cust >= 200) {
        custScore += 8;
        factors.push(`Strong monthly customer volume (${cust}) earned 8/8 pts.`);
      } else if (cust >= 75) {
        custScore += 6;
        factors.push(`Developing customer volume (${cust}/mo) earned 6/8 pts.`);
      } else {
        custScore += 4;
        factors.push(`Early customer volume (${cust}/mo) earned 4/8 pts.`);
      }
    } else {
      custScore += 4;
      unavailableFields.push('Estimated monthly customers');
      factors.push('Monthly customer count not specified; neutral baseline (4/8 pts) applied.');
    }

    const hasRetentionChallenge =
      challenges.includes('Low customer retention') ||
      profile.customerRetentionChallenges.trim().length > 10;
    const usesDirectRetentionChannel =
      activeChannels.includes('WhatsApp') || activeChannels.includes('Referrals');

    if (!challenges.includes('Low customer retention') && usesDirectRetentionChannel) {
      custScore += 7;
      factors.push('Direct repeat-engagement channels active without severe churn (7/7 pts).');
    } else if (usesDirectRetentionChannel) {
      custScore += 4;
      factors.push('Retention friction flagged, though WhatsApp/Referrals provide a recovery base (4/7 pts).');
    } else if (hasRetentionChallenge) {
      custScore += 2;
      factors.push('Retention challenge reported without direct repeat-visit channels (2/7 pts).');
    } else {
      custScore += 5;
      factors.push('Retention baseline scored moderate (5/7 pts).');
    }

    if (profile.averageTransactionValue !== null && profile.averageTransactionValue > 0) {
      custScore += 5;
      factors.push('Average transaction value explicitly tracked (5/5 pts).');
    } else {
      custScore += 3;
      unavailableFields.push('Average transaction value');
      factors.push('Average transaction value not entered; neutral baseline (3/5 pts) applied.');
    }

    customerComponent = {
      key: 'customer',
      label: 'Customer Management',
      weightPct: 20,
      score: Math.min(20, custScore),
      maxScore: 20,
      status: classifyComponentStatus(custScore, 20),
      explanation:
        'Evaluates monthly customer throughput, direct retention capability, and basket-size tracking.',
      factors,
      evidenceUsed: `Customers/mo: ${cust ?? 'N/A'}; Avg Bill: ${profile.averageTransactionValue ? `₹${profile.averageTransactionValue}` : 'N/A'}; Retention notes: ${profile.customerRetentionChallenges ? 'Provided' : 'None'}.`,
      recommendedImprovement:
        hasRetentionChallenge
          ? 'Implement checkout WhatsApp opt-in and a 2nd-visit loyalty privilege.'
          : 'Introduce value bundles to lift average transaction value by 10–15%.',
    };
  }

  // 4. Digital Presence (15%)
  let digitalComponent: ScoreComponent;
  if (marketingChannels.length === 0 && profile.socialMediaPresence === 'None' && profile.isQuickStart) {
    unavailableFields.push('Digital presence & social activity');
    digitalComponent = {
      key: 'digital',
      label: 'Digital Presence',
      weightPct: 15,
      score: null,
      maxScore: 15,
      status: 'Insufficient data',
      explanation:
        'Insufficient data: Digital channels and social activity level have not been entered yet.',
      factors: ['Add your marketing & social channels to evaluate online visibility.'],
      evidenceUsed: 'Social presence and digital channels not yet submitted.',
      recommendedImprovement: 'Verify Google Business Profile and social media activity level.',
    };
  } else {
    let digScore = 0;
    const digFactors: string[] = [];
    const digitalChannels = activeChannels.filter((c) =>
      ['Instagram', 'Facebook', 'Google Business Profile', 'WhatsApp'].includes(c)
    );

    switch (profile.socialMediaPresence) {
      case 'Strong & Active':
        digScore += 7;
        digFactors.push('Strong & active social presence earned 7/7 pts.');
        break;
      case 'Moderate / Occasional':
        digScore += 5;
        digFactors.push('Moderate social activity earned 5/7 pts.');
        break;
      case 'Minimal / Inactive':
        digScore += 2;
        digFactors.push('Minimal/inactive social presence limits organic reach (2/7 pts).');
        break;
      default:
        digScore += 0;
        digFactors.push('No social media presence reported (0/7 pts).');
        break;
    }

    if (activeChannels.includes('Google Business Profile')) {
      digScore += 4;
      digFactors.push('Google Business Profile active for Maps discovery (4/4 pts).');
    } else {
      digFactors.push('Missing Google Business Profile reduces local search visibility (0/4 pts).');
    }

    if (digitalChannels.length >= 3) {
      digScore += 4;
      digFactors.push(`${digitalChannels.length} digital channels connected (4/4 pts).`);
    } else if (digitalChannels.length >= 1) {
      digScore += 2;
      digFactors.push(`${digitalChannels.length} digital channel(s) connected (2/4 pts).`);
    } else {
      digFactors.push('Zero digital touchpoints selected (0/4 pts).');
    }

    digitalComponent = {
      key: 'digital',
      label: 'Digital Presence',
      weightPct: 15,
      score: Math.min(15, digScore),
      maxScore: 15,
      status: classifyComponentStatus(digScore, 15),
      explanation:
        'Measures social media consistency, Google Maps discoverability, and digital channel depth.',
      factors: digFactors,
      evidenceUsed: `Social presence: "${profile.socialMediaPresence}"; Digital channels: ${digitalChannels.join(', ') || 'None'}.`,
      recommendedImprovement: !activeChannels.includes('Google Business Profile')
        ? 'Claim and optimize Google Business Profile with 10+ photos and review requests.'
        : 'Maintain 2–3 weekly product/service posts and collect verified Google reviews.',
    };
  }

  // 5. Strategic Readiness (15%)
  const objectives = Array.isArray(profile.objectives) ? profile.objectives : [];
  const competitors = Array.isArray(profile.competitors) ? profile.competitors : [];
  const hasLiveResearch = Boolean(
    profile.discoveredResearch?.connected && profile.discoveredResearch.competitors.length > 0
  );
  let planningComponent: ScoreComponent;
  if (
    objectives.length === 0 &&
    challenges.length === 0 &&
    competitors.length === 0 &&
    !hasLiveResearch
  ) {
    unavailableFields.push('Objectives, challenges & competitor intelligence');
    planningComponent = {
      key: 'planning',
      label: 'Strategic Readiness',
      weightPct: 15,
      score: null,
      maxScore: 15,
      status: 'Insufficient data',
      explanation:
        'Insufficient data: Business objectives, challenges, and competitor intelligence have not been added yet.',
      factors: ['Add Business Objectives or run Autonomous Competitor Discovery to score readiness.'],
      evidenceUsed: 'No objectives, challenges, or competitor intelligence attached.',
      recommendedImprovement: 'Select 2–3 core business objectives and run local competitor discovery.',
    };
  } else {
    let planScore = 0;
    const planFactors: string[] = [];

    if (objectives.length >= 2) {
      planScore += 5;
      planFactors.push(`${objectives.length} strategic objectives defined (5/5 pts).`);
    } else if (objectives.length === 1) {
      planScore += 3;
      planFactors.push('1 objective selected; expand to balanced growth & profitability goals (3/5 pts).');
    } else {
      planScore += 1;
      unavailableFields.push('Business objectives');
      planFactors.push('Objectives not yet selected (1/5 pts).');
    }

    if (challenges.length >= 1 || profile.customChallenge.trim().length > 0) {
      planScore += 4;
      planFactors.push('Operational bottlenecks clearly identified (4/4 pts).');
    } else {
      planScore += 1;
      planFactors.push('No bottlenecks documented (1/4 pts).');
    }

    if (!challenges.includes('Unclear business strategy')) {
      planScore += 3;
      planFactors.push('Strategic direction defined without ambiguity flag (3/3 pts).');
    } else {
      planScore += 1;
      planFactors.push('Unclear strategy self-reported as a challenge (1/3 pts).');
    }

    const totalCompCount =
      (profile.discoveredResearch?.competitors.length ?? 0) + competitors.length;
    if (totalCompCount > 0) {
      planScore += 3;
      planFactors.push(`Competitive benchmarking active across ${totalCompCount} peer(s) (3/3 pts).`);
    } else {
      planScore += 1;
      planFactors.push('No local competitors researched or logged yet (1/3 pts).');
    }

    planningComponent = {
      key: 'planning',
      label: 'Strategic Readiness',
      weightPct: 15,
      score: Math.min(15, planScore),
      maxScore: 15,
      status: classifyComponentStatus(planScore, 15),
      explanation:
        'Evaluates clarity of strategic goals, bottleneck awareness, and competitive market tracking.',
      factors: planFactors,
      evidenceUsed: `Objectives: ${objectives.length}; Challenges: ${challenges.length}; Peers tracked: ${totalCompCount}${hasLiveResearch ? ' (including live discovery)' : ''}.`,
      recommendedImprovement:
        totalCompCount === 0
          ? 'Run autonomous competitor discovery to sharpen pricing and differentiation positioning.'
          : 'Review 30/60/90-day roadmap completion weekly against monthly KPI targets.',
    };
  }

  const components: ScoreComponent[] = [
    financialComponent,
    marketingComponent,
    customerComponent,
    digitalComponent,
    planningComponent,
  ];

  const availableComponents = components.filter((c) => c.score !== null);
  const availableMaxPoints = availableComponents.reduce((acc, c) => acc + c.maxScore, 0);
  const rawEarnedPoints = availableComponents.reduce((acc, c) => acc + (c.score ?? 0), 0);

  const normalizedOverall =
    availableMaxPoints > 0 ? Math.round((rawEarnedPoints / availableMaxPoints) * 100) : 50;

  const sortedAvailable = [...availableComponents].sort(
    (a, b) => (b.score ?? 0) / b.maxScore - (a.score ?? 0) / a.maxScore
  );
  const strongestArea =
    sortedAvailable[0]
      ? `${sortedAvailable[0].label} (${sortedAvailable[0].score}/${sortedAvailable[0].maxScore})`
      : 'Insufficient data';
  const weakestArea =
    sortedAvailable.length > 0
      ? `${sortedAvailable[sortedAvailable.length - 1].label} (${sortedAvailable[sortedAvailable.length - 1].score}/${sortedAvailable[sortedAvailable.length - 1].maxScore})`
      : 'Insufficient data';

  const keyChecks = [
    Boolean(profile.businessName.trim()),
    Boolean(profile.location.trim()),
    profile.yearsInOperation !== null,
    profile.employees !== null,
    profile.monthlyRevenue !== null,
    profile.monthlyOperatingExpenses !== null,
    profile.monthlyMarketingBudget !== null,
    profile.monthlyRent !== null,
    marketingChannels.length > 0,
    profile.estimatedMonthlyCustomers !== null,
    profile.averageTransactionValue !== null,
    challenges.length > 0,
    objectives.length > 0,
  ];
  const filledCount = keyChecks.filter(Boolean).length;
  const dataCompletenessPct = Math.round((filledCount / keyChecks.length) * 100);

  const confidenceLevel: HealthScoreBreakdown['confidenceLevel'] =
    dataCompletenessPct >= 78 && unavailableFields.length <= 2
      ? 'High'
      : dataCompletenessPct >= 45
        ? 'Moderate'
        : 'Low';

  return {
    overallScore: normalizedOverall,
    availableMaxPoints,
    rawEarnedPoints,
    bandLabel: classifyOverallBand(normalizedOverall),
    confidenceLevel,
    dataCompletenessPct,
    unavailableFields: Array.from(new Set(unavailableFields)),
    strongestArea,
    weakestArea,
    components,
    methodologyNote:
      'LocalBiz AI analytical assessment (Financial 30%, Marketing 20%, Customer 20%, Digital 15%, Strategic Readiness 15%)—not an audited credit or financial rating. Missing areas show "Insufficient data" and are excluded from the denominator.',
  };
}
