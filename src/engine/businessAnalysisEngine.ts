import {
  AnalysisResult,
  BusinessProfile,
  ConsultantFinalSummary,
  ExecutiveSummaryStructured,
} from '../types/business';
import { formatINR, formatPercent } from '../utils/formatters';
import { analyzeCompetitors } from './competitorAnalyzer';
import {
  buildConsultantDiagnosis,
  buildMarketOpportunities,
} from './consultantDiagnosisEngine';
import { generateCustomerAnalysis } from './customerAnalyzer';
import { calculateFinancialMetrics, generateFinancialAlerts } from './financialCalculations';
import { calculateHealthScore } from './healthScoreEngine';
import { runIntelligenceEngineV2 } from './intelligenceEngine2';
import { generateMarketingStrategySuite } from './marketingLibrary';
import { generateGrowthRoadmap } from './roadmapGenerator';
import { buildBeforeAfterComparison, buildGrowthScenarios } from './scenarioSimulator';
import { generateTopStrategicRecommendations } from './strategicRecommendationsEngine';
import { generateSwotAnalysis } from './swotGenerator';

export function runBusinessAnalysis(profile: BusinessProfile): AnalysisResult {
  const financials = calculateFinancialMetrics(profile);
  const financialAlerts = generateFinancialAlerts(profile, financials);
  const healthScore = calculateHealthScore(profile, financials);
  const intelligenceV2 = runIntelligenceEngineV2(profile, financials, healthScore);
  const swot = generateSwotAnalysis(profile, financials);
  const marketingStrategy = generateMarketingStrategySuite(profile, financials);
  const customerAnalysis = generateCustomerAnalysis(profile, financials);
  const competitorSynthesis = analyzeCompetitors(profile, financials);
  const consultantDiagnosis = buildConsultantDiagnosis(
    profile,
    financials,
    healthScore,
    competitorSynthesis
  );
  const marketOpportunities = buildMarketOpportunities(profile, financials);
  const topStrategicRecommendations = generateTopStrategicRecommendations(
    profile,
    financials,
    healthScore
  );
  const scenarios = buildGrowthScenarios(profile, financials);
  const beforeAfter = buildBeforeAfterComparison(profile, financials);
  const roadmap = generateGrowthRoadmap(profile, financials, healthScore);

  const name = profile.businessName.trim() || 'Your Business';
  const loc = profile.location.trim() || 'Local Market';

  const isPreliminary =
    !financials.hasCoreFinancials ||
    profile.marketingChannels.length === 0 ||
    profile.challenges.length === 0 ||
    profile.objectives.length === 0;

  const knownFacts: string[] = [
    `Business Category: ${profile.category}${profile.industry ? ` (${profile.industry})` : ''}`,
    `Location: ${loc}`,
    financials.monthlyRevenue !== null
      ? `Monthly Revenue: ${formatINR(financials.monthlyRevenue)}`
      : 'Monthly Revenue: Pending (add in Financials panel)',
  ];
  if (financials.hasCoreFinancials) {
    knownFacts.push(
      `Monthly Operating Expenses: ${formatINR(financials.monthlyOperatingExpenses)} (Est. Operating Margin: ${formatPercent(financials.operatingMarginPct)})`
    );
  }
  if (profile.discoveredResearch?.connected) {
    knownFacts.push(
      `Autonomous Research: ${profile.discoveredResearch.competitors.length} public local competitors discovered (${profile.discoveredResearch.providerSummary})`
    );
  }
  if (profile.marketingChannels.length > 0) {
    knownFacts.push(`Active Channels: ${profile.marketingChannels.join(', ')}`);
  }
  if (profile.estimatedMonthlyCustomers !== null) {
    knownFacts.push(`Estimated Monthly Customers: ${profile.estimatedMonthlyCustomers}`);
  }

  const preliminaryAssumptions: string[] = [];
  if (!financials.hasCoreFinancials) {
    preliminaryAssumptions.push(
      'Operating margin and break-even metrics cannot be computed yet until monthly revenue and operating expenses are provided.'
    );
  }
  if (profile.marketingChannels.length === 0) {
    preliminaryAssumptions.push(
      'Marketing effectiveness is marked "Insufficient data" until active channels and budgets are added.'
    );
  }
  if (profile.estimatedMonthlyCustomers === null) {
    preliminaryAssumptions.push(
      `Customer visit frequency and buying motivations for ${profile.category} are currently presented as market hypotheses.`
    );
  }

  const missingInformation: string[] = [...healthScore.unavailableFields];
  const suggestedInvestigations: string[] = [
    !financials.hasCoreFinancials
      ? 'Add monthly revenue and operating expenses (rent, payroll, utilities) to calculate full profitability & break-even diagnostics.'
      : 'Review whether your largest cost bucket (rent or payroll) exceeds 20–30% of turnover.',
    profile.marketingChannels.length === 0
      ? 'Add current marketing channels to see a tailored 30-day marketing mix and budget proposal.'
      : 'Check whether Google Business Profile and WhatsApp Catalog are actively capturing local search & repeat orders.',
    !profile.discoveredResearch?.connected && profile.competitors.length === 0
      ? 'Run Autonomous Competitor Discovery to inspect nearby direct and indirect alternatives.'
      : 'Compare your pricing and review count directly against top discovered local competitors.',
  ];

  const narrative: string[] = [consultantDiagnosis.whatIsHappening];

  const mainChallenge =
    consultantDiagnosis.unnoticedProblems[0]?.title ||
    profile.challenges[0] ||
    profile.customChallenge.trim() ||
    'Incomplete operational and local visibility visibility';

  const biggestOpportunity =
    marketOpportunities[0]?.title ||
    swot.opportunities[0]?.observation ||
    'Capture local search and repeat buyer volume';

  const topThreePriorities = topStrategicRecommendations
    .slice(0, 3)
    .map((r) => r.recommendedAction);

  const executive: ExecutiveSummaryStructured = {
    businessName: name,
    industry: `${profile.category}${profile.industry ? ` — ${profile.industry}` : ''}`,
    location: loc,
    healthScoreLabel: `${healthScore.overallScore}/100 (${healthScore.bandLabel})`,
    financialPerformanceSummary: financials.hasCoreFinancials
      ? `${formatINR(financials.monthlyRevenue)} rev · ${formatINR(financials.grossOperatingSurplus)} est. surplus (${formatPercent(financials.operatingMarginPct)})`
      : financials.monthlyRevenue !== null
        ? `${formatINR(financials.monthlyRevenue)} rev · Operating expenses pending`
        : 'Revenue & expenses pending',
    mainChallenge,
    biggestOpportunity,
    topThreePriorities,
    narrative,
    preliminaryOverview: {
      isPreliminary,
      knownFacts,
      preliminaryAssumptions,
      missingInformation,
      suggestedInvestigations,
    },
  };

  const consultantSummary: ConsultantFinalSummary = {
    overallDiagnosis: consultantDiagnosis.whatIsHappening,
    biggestProblems: consultantDiagnosis.unnoticedProblems.map((p) => p.title),
    biggestOpportunities: marketOpportunities.slice(0, 3).map((o) => o.title),
    recommendedActions: topStrategicRecommendations.map((r) => r.recommendedAction),
    shortTermPriorities:
      'Over the next 7–30 days, fix leakage before spending heavily: verify Google Business Profile, launch an opt-in WhatsApp Business Catalog for repeat buyers, and audit fixed vs variable costs.',
    longTermStrategy:
      'Over 60–90 days, standardize monthly KPI logging, build structured repeat-visit privileges, and differentiate against researched local competitors through service convenience and bundled value.',
    financialConsiderations: financials.hasCoreFinancials
      ? `Current operating surplus (${formatINR(financials.grossOperatingSurplus)}) is a pre-tax operating estimate. Protect working capital by keeping marketing outlays aligned with cash margin and reviewing break-even thresholds (${financials.estimatedBreakEvenRevenue ? formatINR(financials.estimatedBreakEvenRevenue) : 'pending full fixed/variable breakdown'}).`
      : 'Complete your monthly revenue and operating cost breakdown (rent, payroll, other costs) so break-even revenue and scenario margins reflect true store unit economics.',
    consultantConclusion: `${name} has actionable growth headroom in ${loc}. Sustainable results come from tackling root constraints in sequence—protecting margin and repeat loyalty first, closing local visibility gaps, and validating outcomes monthly rather than relying on unmeasured promotions.`,
  };

  const limitations: string[] = [
    'AI-Assisted Advisory Tool: LocalBiz AI combines deterministic financial formulas, structured consulting rules, and optional server-side grounded research. It does not replace a licensed Chartered Accountant or audited financial review.',
    'Operating Surplus vs. Net Profit: Gross operating surplus (Revenue minus Operating Expenses) excludes GST, income tax, loan EMIs, and depreciation.',
    'Competitor Research Boundaries: Public competitor research relies on indexed listings/search sources where available; private competitor revenue, margins, and internal traffic are never invented.',
    'Illustrative Scenarios: Growth Simulator and Before/After projections illustrate directional outcomes under stated mathematical assumptions, not guaranteed forecasts.',
  ];

  return {
    generatedAt: new Date().toISOString(),
    profileId: profile.id,
    executive,
    executiveSummary: narrative,
    consultantDiagnosis,
    intelligenceV2,
    financials,
    financialAlerts,
    healthScore,
    swot,
    marketingStrategy,
    marketingRecommendations: marketingStrategy.recommendations,
    customerAnalysis,
    marketOpportunities,
    topStrategicRecommendations,
    scenarios,
    beforeAfter,
    roadmap,
    competitorSynthesis,
    consultantSummary,
    limitations,
  };
}
