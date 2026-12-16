import {
  BusinessProfile,
  FinancialMetrics,
  SwotAnalysisResult,
  SwotItem,
  TowsStrategy,
} from '../types/business';
import { formatINR, formatPercent } from '../utils/formatters';

function buildItem(
  id: string,
  observation: string,
  supportingInfo: string,
  businessImpact: string,
  suggestedResponse: string,
  isHypothesis: boolean
): SwotItem {
  return {
    id,
    observation,
    supportingInfo,
    businessImpact,
    suggestedResponse,
    isHypothesis,
    text: `${observation} ${businessImpact}`,
    basis: supportingInfo,
  };
}

export function generateSwotAnalysis(
  profile: BusinessProfile,
  metrics: FinancialMetrics
): SwotAnalysisResult {
  const strengths: SwotItem[] = [];
  const weaknesses: SwotItem[] = [];
  const opportunities: SwotItem[] = [];
  const threats: SwotItem[] = [];

  const activeChannels = profile.marketingChannels.filter((c) => c !== 'None');
  const hasDigital = activeChannels.some((c) =>
    ['Instagram', 'Facebook', 'Google Business Profile', 'WhatsApp'].includes(c)
  );

  // --- STRENGTHS ---
  if (metrics.grossOperatingSurplus !== null && metrics.grossOperatingSurplus > 0) {
    strengths.push(
      buildItem(
        'str-surplus',
        'Positive monthly operating cash surplus',
        `Reported revenue (${formatINR(metrics.monthlyRevenue)}) exceeds operating costs (${formatINR(metrics.monthlyOperatingExpenses)}) by ${formatINR(metrics.grossOperatingSurplus)} (${formatPercent(metrics.operatingMarginPct)} margin).`,
        'Provides self-funded working capital to test retention and visibility improvements without taking high-interest debt.',
        'Earmark 15–20% of monthly surplus toward measurable customer retention and Google discovery initiatives.',
        false
      )
    );
  } else if (metrics.monthlyRevenue !== null && metrics.monthlyRevenue > 0) {
    strengths.push(
      buildItem(
        'str-rev-base',
        'Established monthly customer revenue base',
        `Reported monthly turnover of ${formatINR(metrics.monthlyRevenue)} in ${profile.category.toLowerCase()}.`,
        'Demonstrates existing product-market demand in your immediate trade area.',
        'Focus on converting existing buyers into higher-margin repeat orders while tightening overhead.',
        false
      )
    );
  }

  if (profile.yearsInOperation !== null && profile.yearsInOperation >= 2) {
    strengths.push(
      buildItem(
        'str-tenure',
        `Established ${profile.yearsInOperation}-year local operating history`,
        `Operating continuously in ${profile.location || 'your locality'} for ${profile.yearsInOperation} years.`,
        'Neighborhood familiarity lowers buyer skepticism compared to newly opened outlets.',
        'Capture existing goodwill visibly via Google reviews and customer referral cards.',
        false
      )
    );
  }

  if (profile.estimatedMonthlyCustomers !== null && profile.estimatedMonthlyCustomers >= 100) {
    strengths.push(
      buildItem(
        'str-cust-base',
        'Steady monthly customer footfall and bill volume',
        `Approximately ${profile.estimatedMonthlyCustomers} monthly customers transacting with the business.`,
        'A sizable existing buyer pool allows revenue growth via repeat visits and cross-selling at lower cost than cold ads.',
        'Collect opt-in WhatsApp contacts at billing to turn walk-ins into repeat patrons.',
        false
      )
    );
  }

  if (activeChannels.length >= 2) {
    strengths.push(
      buildItem(
        'str-channels',
        'Multi-channel customer touchpoints',
        `Active presence across ${activeChannels.join(', ')}.`,
        'Reduces dependence on a single acquisition source if street traffic fluctuates.',
        'Connect channels with unified offers and consistent branding.',
        false
      )
    );
  }

  if (strengths.length === 0) {
    strengths.push(
      buildItem(
        'str-hyp-lean',
        'Agile independent business structure',
        `Operating as a ${profile.businessType.toLowerCase()} in ${profile.category.toLowerCase()}.`,
        'Allows rapid pricing, assortment, and customer service adjustments without corporate delays.',
        'Use direct customer conversations at checkout to validate new bundles quickly.',
        true
      )
    );
  }

  // --- WEAKNESSES ---
  if (metrics.isDeficit && metrics.grossOperatingSurplus !== null) {
    weaknesses.push(
      buildItem(
        'wk-deficit',
        'Monthly operating expenses exceed revenue',
        `Expense ratio stands at ${formatPercent(metrics.expenseRatioPct)}, leaving a ${formatINR(Math.abs(metrics.grossOperatingSurplus))} monthly deficit.`,
        'Sustained deficits deplete working capital and restrict any paid marketing expansion.',
        'Conduct a 7-day line-by-line expense audit and focus on ₹0 organic retention before paid ads.',
        false
      )
    );
  } else if (metrics.expenseRatioPct !== null && metrics.expenseRatioPct >= 82) {
    weaknesses.push(
      buildItem(
        'wk-high-exp',
        'Thin operating margin due to high expense ratio',
        `Operating expenses consume ${formatPercent(metrics.expenseRatioPct)} of monthly revenue (${formatINR(metrics.monthlyOperatingExpenses)} of ${formatINR(metrics.monthlyRevenue)}).`,
        'Leaves narrow room for seasonal dips, vendor price hikes, or discounting.',
        'Review fixed rent/payroll productivity and push higher-margin combo bundles.',
        false
      )
    );
  }

  if (
    !hasDigital ||
    profile.socialMediaPresence === 'Minimal / Inactive' ||
    profile.socialMediaPresence === 'None' ||
    profile.challenges.includes('Poor online presence')
  ) {
    weaknesses.push(
      buildItem(
        'wk-digital',
        'Limited digital presence and online discoverability',
        `Social presence is currently "${profile.socialMediaPresence}" with heavy dependence on offline traffic.`,
        'Potential customers searching online before visiting may choose more visible competitors.',
        'Optimize Google Business Profile, publish 2–3 weekly product/service posts, and activate WhatsApp Business Catalog.',
        false
      )
    );
  }

  if (!activeChannels.includes('Google Business Profile')) {
    weaknesses.push(
      buildItem(
        'wk-gbp',
        'Missing Google Business Profile listing',
        'Google Business Profile was not selected among active marketing channels.',
        'Forfeits free, high-intent "near me" local search traffic and Maps direction clicks.',
        'Verify and complete your Google Business Profile with 10+ photos and active review requests.',
        false
      )
    );
  }

  if (
    profile.challenges.includes('Low customer retention') ||
    profile.customerRetentionChallenges.trim().length > 0
  ) {
    weaknesses.push(
      buildItem(
        'wk-retention',
        'Low repeat-purchase conversion from existing customers',
        profile.customerRetentionChallenges.trim() || 'Customer retention flagged as a primary business challenge.',
        'Forces continual spend to replace one-time buyers instead of compounding repeat revenue.',
        'Launch a WhatsApp new-arrival / reminder list paired with a 2nd-visit loyalty incentive.',
        false
      )
    );
  }

  if (weaknesses.length === 0) {
    weaknesses.push(
      buildItem(
        'wk-hyp-data',
        'Incomplete operational and cost tracking granularity',
        'Some itemized cost or customer retention records are not yet logged in the profile.',
        'Limits visibility into which products or channels deliver the strongest contribution margin.',
        'Complete optional Financial and Customer sections and track monthly KPIs consistently.',
        true
      )
    );
  }

  // --- OPPORTUNITIES ---
  if (!activeChannels.includes('Google Business Profile')) {
    opportunities.push(
      buildItem(
        'opp-gbp',
        'Capture high-intent local search traffic at ₹0 ad cost',
        `No active Google Business Profile currently configured for ${profile.location || 'your trade area'}.`,
        'Shoppers searching local categories on Maps convert at high rates when photos and reviews are present.',
        'Set up Google Business Profile and invite 15 recent happy buyers to leave reviews.',
        false
      )
    );
  }

  opportunities.push(
    buildItem(
      'opp-retention-bundle',
      `Lift average order value and repeat frequency in ${profile.category.toLowerCase()}`,
      `Targeting ${profile.targetAgeGroup} (${profile.targetCustomerCategory}) with ${profile.objectives.join(', ') || 'growth objectives'}.`,
      'Even a 10–15% increase in average basket or repeat visits adds high-margin revenue without extra rent.',
      'Create 2–3 curated product/service bundles and follow up post-purchase via WhatsApp.',
      profile.objectives.length === 0
    )
  );

  opportunities.push(
    buildItem(
      'opp-partnerships',
      'Hyperlocal cross-promotions with complementary neighborhood businesses',
      `Serving customers in ${profile.location || 'your local catchment area'}.`,
      'Shares footfall across non-competing local brands at near-zero marketing expense.',
      'Partner with 2 nearby businesses serving similar demographics for mutual counter vouchers.',
      true
    )
  );

  // --- THREATS ---
  if (profile.challenges.includes('Strong competition') || profile.competitors.length > 0) {
    threats.push(
      buildItem(
        'thr-comp',
        'Intense local and online marketplace competition',
        profile.competitors.length > 0
          ? `${profile.competitors.length} peer competitor(s) tracked alongside "Strong competition" challenge.`
          : 'Strong competition selected as an active business threat.',
        'Price-led rivals can compress margins if your positioning relies solely on discounts.',
        'Differentiate on curation, personal service, convenience, and verified local trust.',
        false
      )
    );
  }

  if (metrics.rentToRevenuePct !== null && metrics.rentToRevenuePct > 18) {
    threats.push(
      buildItem(
        'thr-rent',
        'Fixed occupancy cost pressure during slower months',
        `Monthly rent represents ${formatPercent(metrics.rentToRevenuePct)} of revenue (${formatINR(metrics.monthlyRent)}).`,
        'High fixed rent magnifies losses if footfall dips seasonally.',
        'Introduce weekday/off-peak offers and online WhatsApp ordering to spread fixed rent across more sales.',
        false
      )
    );
  }

  threats.push(
    buildItem(
      'thr-digital-shift',
      'Shift in local buyer discovery toward online search and quick commerce',
      `Core buyers (${profile.targetAgeGroup}) increasingly check Google, Instagram, or delivery apps first.`,
      'Businesses without an active digital storefront risk gradual footfall erosion.',
      'Maintain an updated digital catalog and fast WhatsApp response workflow.',
      true
    )
  );

  // --- TOWS STRATEGIC MATRIX ---
  const topS = strengths[0]?.observation ?? 'core business base';
  const topW = weaknesses[0]?.observation ?? 'digital and operational gaps';
  const topO = opportunities[0]?.observation ?? 'local digital growth levers';
  const topT = threats[0]?.observation ?? 'competitive market pressure';

  const tows: TowsStrategy[] = [
    {
      id: 'tows-so',
      quadrant: 'SO',
      title: 'SO Strategy (Maxi-Maxi: Leverage Strengths for Opportunities)',
      description: `Use your ${topS.toLowerCase()} to capture ${topO.toLowerCase()}—converting existing buyer satisfaction into Google reviews, curated bundles, and WhatsApp repeat sales.`,
      pairedFactors: `${topS} + ${topO}`,
    },
    {
      id: 'tows-wo',
      quadrant: 'WO',
      title: 'WO Strategy (Mini-Maxi: Fix Weaknesses via Opportunities)',
      description: `Address "${topW.toLowerCase()}" by adopting low-cost digital discovery (${!activeChannels.includes('Google Business Profile') ? 'Google Business Profile + ' : ''}WhatsApp Catalog) that requires minimal cash burn.`,
      pairedFactors: `${topW} + ${topO}`,
    },
    {
      id: 'tows-st',
      quadrant: 'ST',
      title: 'ST Strategy (Maxi-Mini: Use Strengths to Counter Threats)',
      description: `Defend against "${topT.toLowerCase()}" by leaning on personalized neighborhood service, quality curation, and direct customer relationships rather than margin-destroying discount wars.`,
      pairedFactors: `${topS} + ${topT}`,
    },
    {
      id: 'tows-wt',
      quadrant: 'WT',
      title: 'WT Strategy (Mini-Mini: Minimize Weaknesses & Threats)',
      description: `Protect cash flow by tightening overhead around "${topW.toLowerCase()}" while steadily upgrading digital visibility so seasonal or competitive shifts do not disrupt baseline sales.`,
      pairedFactors: `${topW} + ${topT}`,
    },
  ];

  return { strengths, weaknesses, opportunities, threats, tows };
}
