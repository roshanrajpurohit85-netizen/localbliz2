export type BusinessCategory =
  | 'Clothing and fashion'
  | 'Restaurant and cafe'
  | 'Grocery and retail'
  | 'Electronics'
  | 'Beauty and personal care'
  | 'Education'
  | 'Professional services'
  | 'Other';

export type BusinessType =
  | 'Retail Storefront'
  | 'Food & Hospitality'
  | 'Service Provider'
  | 'Hybrid (Store + Online)'
  | 'Wholesale / Distribution'
  | 'Home / Online Only';

export type MarketingChannel =
  | 'Instagram'
  | 'Facebook'
  | 'Google Business Profile'
  | 'WhatsApp'
  | 'Offline advertising'
  | 'Referrals'
  | 'None';

export type SocialPresenceLevel =
  | 'Strong & Active'
  | 'Moderate / Occasional'
  | 'Minimal / Inactive'
  | 'None';

export type TargetAgeGroup =
  | 'Gen Z (16–24)'
  | 'Young Adults (25–35)'
  | 'Families & Mid-Career (36–50)'
  | 'Seniors (50+)'
  | 'All Age Groups';

export type TargetCustomerCategory =
  | 'Budget-Conscious Shoppers'
  | 'Middle-Income Everyday Buyers'
  | 'Premium / Lifestyle Buyers'
  | 'Students & Youth'
  | 'Local Businesses (B2B)';

export type CurrencyCode = 'INR' | 'USD' | 'GBP' | 'EUR' | 'AED';

export type BrandTone = 'Professional' | 'Warm & Local' | 'Bold Retail' | 'Concise';

export type DataTrustCategory =
  | 'Verified Information'
  | 'User-Provided'
  | 'Calculated'
  | 'Estimated'
  | 'AI Interpretation'
  | 'Unavailable';

export interface CompetitorSourceRef {
  sourceName: string;
  sourceUrl: string;
  dateAccessed: string;
  supportingInfo: string;
  confidence: 'High' | 'Medium' | 'Low';
}

export type CompetitorClassification = 'direct' | 'indirect' | 'related';

export interface SessionGoogleReviewItem {
  authorName: string;
  authorUri?: string | null;
  authorPhotoUri?: string | null;
  rating: number;
  relativeTime: string;
  text: string;
  reviewUri?: string | null;
}

export interface SessionGoogleReviewSummary {
  text: string;
  disclosureText: string;
  reviewsUri?: string | null;
  flagContentUri?: string | null;
}

export interface CompetitiveActionPlan {
  whatTheyDoWell: string;
  publicEvidence: string;
  differentiationOpportunity: string;
  action: string;
  estimatedCostInr: string;
  timeline: string;
  kpi: string;
}

export interface SearchAreaConfig {
  query: string;
  formattedAddress: string;
  locality: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  selectionMode: 'locality' | 'address' | 'map';
  placeId?: string;
  bounds?: { south: number; west: number; north: number; east: number };
  type?: 'neighbourhood' | 'suburb' | 'city' | 'district' | 'postal_code' | 'address' | 'unknown';
  pinCodes?: string[];
  parentRegion?: string | null;
  scopeMode?: 'bounds' | 'radius';
}

export interface IndependentFeedbackAnalysis {
  sourceLabel: string;
  feedbackCount: number;
  positiveThemes: string[];
  negativeThemes: string[];
  summary: string;
  analyzedAt: string;
}

export interface DiscoveredCompetitor {
  id: string;
  placeId?: string | null;
  name: string;
  competitorType: CompetitorClassification;
  location: string;
  lat?: number | null;
  lng?: number | null;
  distanceKm: number | null;
  category: string;
  primaryType?: string | null;
  types?: string[];
  websiteUrl: string | null;
  googleMapsUri?: string | null;
  googleReviewsUri?: string | null;
  businessStatus?: string | null;
  publicRating: number | null;
  reviewCount: number | null;
  openingHours: string | null;
  pricePositioning: string;
  mainOfferings: string;
  apparentPositioning: string;
  onlineVisibility: string;
  searchQueryMatched?: string;
  strengths: string[];
  weaknessesOrGaps: string[];
  positiveReviewThemes: string[];
  negativeReviewThemes: string[];
  whyRelevant: string;
  relevanceScore: number;
  relevanceBreakdown: string;
  confidence: 'High' | 'Medium' | 'Low';
  confidenceReasoning?: string;
  sources: CompetitorSourceRef[];
  competitiveActionPlan?: CompetitiveActionPlan;
  // Strict location provenance (never stamped from user query)
  detectedArea?: string | null;
  postalCode?: string | null;
  addressUnavailable?: boolean;
  dropReason?:
    | 'missing_coords'
    | 'outside_bounds'
    | 'outside_radius'
    | 'address_mismatch'
    | 'pin_mismatch'
    | 'owner_self'
    | 'closed_permanently'
    | 'duplicate'
    | null;
  // Session-only verbatim Google Maps data — NEVER persisted to localStorage or sent to external LLMs
  sessionGoogleReviews?: SessionGoogleReviewItem[];
  sessionReviewSummary?: SessionGoogleReviewSummary | null;
  lastResearchedAt: string;
}

export interface DataSourceProvenanceRecord {
  sourceName: string;
  sourceType: 'Online Directory' | 'Open Geographic Dataset' | 'Owner Field Survey';
  licenceOrTerms: string;
  collectionDate: string;
  coverageQuality: 'Good' | 'Moderate' | 'Limited Data Coverage';
  notes: string;
}

export interface GeographicActivityCell {
  cellId: string;
  row: number;
  col: number;
  label: string;
  bounds: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
  center: { lat: number; lng: number };
  radiusKm: number;
  osmRetailLanduseCount: number;
  osmShopCount: number;
  osmAmenityCount: number;
  osmCommercialBuildingCount: number;
  osmCommercialRoadCount: number;
  totalIndependentSignals: number;
  onlineListedPeerCount: number;
  commercialActivityScore: number;
  potentialBand: 'High' | 'Medium' | 'Low' | 'Limited Data';
  contributingFactors: string[];
  evidenceSummary: string;
}

export interface FieldSurveyObservation {
  id: string;
  businessId: string;
  ownerId?: string;
  streetOrSegmentName: string;
  cellId?: string;
  surveyDate: string;
  observedOperatingStorefronts: number;
  confirmedOnlineListedCount: number;
  unlistedStorefrontsCount: number;
  dominantCategoryObserved: string;
  notes: string;
  createdAt: string;
}

export interface OfflineListingGapEstimate {
  status: 'validated_estimate' | 'insufficient_validation';
  sampleSegmentCount: number;
  totalObservedStorefronts: number;
  confirmedListedInSample: number;
  unlistedInSample: number;
  estimatedOnlinePct: number | null;
  estimatedUnlistedPct: number | null;
  estimatedTotalPhysicalMin: number | null;
  estimatedTotalPhysicalMax: number | null;
  estimatedTotalPhysicalPoint: number | null;
  estimatedUnlistedMin: number | null;
  estimatedUnlistedMax: number | null;
  confidenceLevelLabel: string;
  latestSurveyDate: string | null;
  methodologyNote: string;
  limitationsNote: string;
}

export interface OfflineMarketIntelligenceReport {
  generatedAt: string;
  areaLabel: string;
  center: { lat: number; lng: number };
  radiusMeters: number;
  dataCoverageStatus: 'Good' | 'Moderate' | 'Limited Data Coverage';
  overallCommercialPotential: 'High' | 'Medium' | 'Low' | 'Limited Data';
  totalOsmFeaturesObserved: number;
  totalOsmShopsAndAmenities: number;
  totalOsmRetailPolygons: number;
  totalOsmCommercialRoads: number;
  onlineListedPeersCount: number;
  cells: GeographicActivityCell[];
  dataSources: DataSourceProvenanceRecord[];
  offlineGapEstimate: OfflineListingGapEstimate;
  sixSectionSummary: {
    onlineMarketVisibility: string;
    commercialActivity: string;
    marketCoverage: string;
    offlineOpportunity: string;
    businessImplications: string[];
    recommendedNextSteps: Array<{
      title: string;
      rationale: string;
      priority: 'High' | 'Medium';
    }>;
  };
}

export interface CompetitorResearchState {
  connected: boolean;
  providerSummary: string;
  statusMessage: string;
  marketOverview: string;
  researchedAt: string | null;
  cached: boolean;
  isDemoMode?: boolean;
  stageCompleted?: number;
  searchArea?: SearchAreaConfig | null;
  competitors: DiscoveredCompetitor[];
  sources: Array<{
    sourceName: string;
    sourceUrl: string;
    dateAccessed: string;
    summary: string;
    confidence: 'High' | 'Medium' | 'Low';
  }>;
  fallbackLinks: Array<{ label: string; url: string }>;
  researchLimitations: string[];
  underservedNeeds?: string[];
  independentReviewAnalysis?: IndependentFeedbackAnalysis | null;
  offlineIntelligence?: OfflineMarketIntelligenceReport | null;
  // Strict location resolution & filtering metadata (v3)
  resolvedLocation?: {
    placeId: string;
    name: string;
    displayName: string;
    type: 'neighbourhood' | 'suburb' | 'city' | 'district' | 'postal_code' | 'address' | 'unknown';
    center: { lat: number; lng: number };
    bounds: { south: number; west: number; north: number; east: number };
    pinCodes: string[];
    parentRegion: string | null;
    locality: string | null;
    sublocality: string | null;
    adminArea2: string | null;
    state: string | null;
    country: string | null;
    recommendedRadiusMeters: number;
    partialMatch?: boolean;
    provider: 'google-geocoding' | 'osm-nominatim';
  } | null;
  ambiguousCandidates?: Array<{
    placeId: string;
    name: string;
    displayName: string;
    type: 'neighbourhood' | 'suburb' | 'city' | 'district' | 'postal_code' | 'address' | 'unknown';
    center: { lat: number; lng: number };
    bounds: { south: number; west: number; north: number; east: number };
    pinCodes: string[];
    parentRegion: string | null;
  }>;
  outsideAreaCompetitors?: DiscoveredCompetitor[];
  filterReport?: {
    totalReceived: number;
    keptCount: number;
    droppedCount: number;
    droppedByReason: Record<string, number>;
    scopeMode: 'bounds' | 'radius';
    radiusMeters: number;
  } | null;
  resultState?: 'normal' | 'few' | 'zero' | 'error';
  scopeLabel?: string;
  providerLabel?: string;
  providerWarning?: string | null;
  wideningAvailable?: boolean;
}

export interface CompetitorEntry {
  id: string;
  name: string;
  offerings: string;
  priceRange: 'Budget' | 'Mid-Range' | 'Premium';
  marketingChannels: MarketingChannel[];
  strengths: string;
  weaknesses: string;
  isHypothetical?: boolean;
}

export interface MonthlyKpiRecord {
  id: string;
  monthLabel: string;
  revenue: number;
  expenses: number;
  customers: number | null;
  marketingSpend: number | null;
  retentionRatePct: number | null;
  notes?: string;
}

export type RecommendationFeedbackReason =
  | 'relevant'
  | 'not_relevant'
  | 'already_tried'
  | 'too_expensive'
  | 'not_practical'
  | 'worked'
  | 'did_not_work';

export interface RecommendationDecision {
  status: 'accepted' | 'rejected' | 'saved';
  reason?: RecommendationFeedbackReason;
  feedbackNote?: string;
  editedAction?: string;
  updatedAt: string;
}

export interface LocalVisibilityGridCell {
  row: number;
  col: number;
  label: string;
  lat: number;
  lng: number;
  distanceFromCenterKm: number;
  nearbyTotalCount: number;
  directCount: number;
  indirectCount: number;
  avgPeerRating: number | null;
  densityLevel: 'Uncontested' | 'Moderate' | 'Clustered' | 'Dense';
  topPeerName: string | null;
  interpretation: string;
}

export interface LocalVisibilityGridSnapshot {
  id: string;
  createdAt: string;
  areaLabel: string;
  centerLat: number;
  centerLng: number;
  radiusMeters: number;
  gridSize: 3 | 5;
  searchKeywords: string;
  totalDiscovered: number;
  uncontestedZones: number;
  clusteredZones: number;
  cells: LocalVisibilityGridCell[];
}

export interface FinancialLedgerEntry {
  id: string;
  businessId?: string;
  date: string;
  monthLabel: string;
  entryType: 'revenue' | 'expense';
  category:
    | 'Sales'
    | 'Rent'
    | 'Payroll'
    | 'Marketing'
    | 'Inventory / COGS'
    | 'Utilities & Other';
  costBehavior?: 'Fixed' | 'Variable';
  amount: number;
  notes: string;
  source: 'manual' | 'csv' | 'smart-entry';
  updatedAt?: string;
}

export interface CustomerFeedbackRecord {
  id: string;
  businessId?: string;
  sourceType: 'manual' | 'survey' | 'csv' | 'notes';
  sourceLabel: string;
  feedbackDate: string;
  rating: number | null;
  customerText: string;
  sentiment: 'Positive' | 'Neutral' | 'Negative';
  themeTag?: string;
  replied?: boolean;
  replyDraft?: string;
  createdAt?: string;
}

export type CustomerVoiceTopicKey =
  | 'Product quality'
  | 'Pricing'
  | 'Staff behaviour'
  | 'Delivery'
  | 'Customer support'
  | 'Cleanliness'
  | 'Availability'
  | 'Service speed'
  | 'Value for money';

export interface CustomerVoiceTopicBreakdown {
  topic: CustomerVoiceTopicKey;
  mentionCount: number;
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
  sentiment: 'Positive' | 'Mixed' | 'Negative';
  worseningOverTime: boolean;
  confidence: 'High' | 'Moderate' | 'Low';
  evidenceQuotes: string[];
  recommendedAction: string;
}

export interface CustomerVoiceSixQuestionSummary {
  whatCustomersAppreciate: string;
  mainComplaints: string;
  recurringIssues: string;
  worseningProblems: string;
  competitorContrastNotes: string;
  priorityActionWithEvidence: string;
}

export interface CustomerVoiceTheme {
  theme: string;
  sentiment: 'Positive' | 'Mixed' | 'Negative';
  mentionCount: number;
  evidenceQuotes: string[];
  businessImpact: string;
  suggestedAction: string;
  confidence: 'High' | 'Moderate' | 'Low';
}

export interface CustomerVoiceAnalysis {
  totalSamples: number;
  uniqueSamples?: number;
  duplicateCount?: number;
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
  themes: CustomerVoiceTheme[];
  topicBreakdown?: CustomerVoiceTopicBreakdown[];
  worseningIssues?: string[];
  ratingVsTextDivergence?: string | null;
  sixQuestionSummary?: CustomerVoiceSixQuestionSummary;
  summary: string;
  sampleSizeWarning: string;
  analyzedAt: string;
  sourceMode: 'ai' | 'rule-engine';
}

export interface ContentDraftRecord {
  id: string;
  businessId?: string;
  draftType:
    | 'Business Description'
    | 'Social Post'
    | 'Customer Announcement'
    | 'Promotional Offer'
    | 'Service Summary';
  tone: BrandTone;
  title: string;
  content: string;
  createdAt: string;
  updatedAt?: string;
}

export interface BusinessReviewRecord {
  id: string;
  periodType: 'weekly' | 'monthly';
  periodLabel: string;
  generatedAt: string;
  hasSufficientData: boolean;
  insufficientDataReasons: string[];
  summaryNarrative: string;
  keyWins: string[];
  ongoingBottlenecks: string[];
  metricsSnapshot: {
    revenueDeltaPct: number | null;
    surplusDeltaPct: number | null;
    tasksCompleted: number;
    tasksDelayed: number;
    feedbackCount: number;
    marketScansCount: number;
  };
  nextPeriodFocus: string[];
}

export interface BusinessProfile {
  id: string;
  updatedAt: string;
  isDemo?: boolean;
  isQuickStart?: boolean;

  // Step 1: Essential / Business Profile & Information Hub
  businessName: string;
  category: BusinessCategory;
  industry: string;
  location: string;
  country?: string;
  currencyCode?: CurrencyCode;
  phone?: string;
  website?: string;
  openingHours?: string;
  businessDescription?: string;
  servicesOffered?: string[];
  brandTone?: BrandTone;
  presenceLastVerifiedAt?: string;
  searchKeywords?: string;
  searchRadiusMeters?: number;
  locationCoords?: { lat: number; lng: number } | null;
  ownerPermittedFeedback?: string;
  yearsInOperation: number | null;
  employees: number | null;
  businessType: BusinessType;

  // Step 2: Financial Information (Currency-aware, defaults to INR)
  monthlyRevenue: number | null;
  monthlyOperatingExpenses: number | null;
  monthlyMarketingBudget: number | null;
  monthlyRent: number | null;
  employeeExpenses: number | null;
  otherOperatingCosts: number | null;

  // Step 3: Marketing Information
  marketingChannels: MarketingChannel[];
  socialMediaPresence: SocialPresenceLevel;
  advertisingExpenditure: number | null;
  customerAcquisitionMethods: string[];
  marketingChallenges: string;

  // Step 4: Customer Information
  targetAgeGroup: TargetAgeGroup;
  targetCustomerCategory: TargetCustomerCategory;
  averageTransactionValue: number | null;
  estimatedMonthlyCustomers: number | null;
  customerRetentionChallenges: string;

  // Step 5: Business Challenges
  challenges: string[];
  customChallenge: string;

  // Step 6: Business Objectives
  objectives: string[];
  targetGrowthPercentage: number;

  // Competitors (Autonomous Live Research + Optional User Notes), Roadmap, KPI, Voice & Memory
  competitors: CompetitorEntry[];
  discoveredResearch?: CompetitorResearchState | null;
  visibilityGridHistory?: LocalVisibilityGridSnapshot[];
  completedTaskIds: string[];
  kpiHistory: MonthlyKpiRecord[];
  financialLedger?: FinancialLedgerEntry[];
  customerFeedback?: CustomerFeedbackRecord[];
  contentDrafts?: ContentDraftRecord[];
  businessReviews?: BusinessReviewRecord[];
  recommendationDecisions?: Record<string, RecommendationDecision>;
  skippedSections?: string[];
}

export interface FinancialMetrics {
  monthlyRevenue: number | null;
  monthlyOperatingExpenses: number | null;
  monthlyMarketingBudget: number | null;
  monthlyRent: number | null;
  employeeExpenses: number | null;
  otherOperatingCosts: number | null;
  advertisingExpenditure: number | null;
  grossOperatingSurplus: number | null;
  operatingMarginPct: number | null;
  expenseRatioPct: number | null;
  marketingBudgetRatioPct: number | null;
  rentToRevenuePct: number | null;
  employeeCostToRevenuePct: number | null;
  revenuePerEmployee: number | null;
  calculatedAvgTransactionValue: number | null;
  reportedAvgTransactionValue: number | null;
  estimatedMonthlyCustomers: number | null;
  monthlyRevenueTarget: number | null;
  targetGrowthPercentage: number;
  expenseBreakdownSum: number;
  unallocatedOperatingCost: number;
  estimatedFixedCosts: number | null;
  estimatedVariableCosts: number | null;
  estimatedBreakEvenRevenue: number | null;
  breakEvenNote: string;
  isDeficit: boolean;
  hasCoreFinancials: boolean;
}

export interface FinancialAlert {
  id: string;
  severity: 'positive' | 'warning' | 'critical' | 'info';
  title: string;
  detail: string;
  metricContext: string;
}

export interface ScoreComponent {
  key: 'financial' | 'marketing' | 'customer' | 'digital' | 'planning';
  label: string;
  weightPct: number;
  score: number | null;
  maxScore: number;
  status: 'Strong' | 'Developing' | 'Needs Improvement' | 'Critical Attention' | 'Insufficient data';
  explanation: string;
  factors: string[];
  evidenceUsed: string;
  recommendedImprovement: string;
}

export interface HealthScoreBreakdown {
  overallScore: number;
  availableMaxPoints: number;
  rawEarnedPoints: number;
  bandLabel: 'Strong' | 'Developing' | 'Needs Improvement' | 'Critical Attention';
  confidenceLevel: 'High' | 'Moderate' | 'Low';
  dataCompletenessPct: number;
  unavailableFields: string[];
  strongestArea: string;
  weakestArea: string;
  components: ScoreComponent[];
  methodologyNote: string;
}

export interface SwotItem {
  id: string;
  observation: string;
  supportingInfo: string;
  businessImpact: string;
  suggestedResponse: string;
  isHypothesis: boolean;
  text: string;
  basis: string;
}

export interface TowsStrategy {
  id: string;
  quadrant: 'SO' | 'WO' | 'ST' | 'WT';
  title: string;
  description: string;
  pairedFactors: string;
}

export interface SwotAnalysisResult {
  strengths: SwotItem[];
  weaknesses: SwotItem[];
  opportunities: SwotItem[];
  threats: SwotItem[];
  tows: TowsStrategy[];
}

export interface MarketingRecommendation {
  id: string;
  title: string;
  whyItMatters: string;
  implementationSteps: string[];
  estimatedEffort: 'Low' | 'Medium' | 'High';
  suggestedBudgetRange: string;
  requiredResources: string;
  expectedOutcome: string;
  kpiToMonitor: string;
  timeline: string;
  priorityLevel: 'High' | 'Medium' | 'Foundational';
  matchedContext: string;
}

export interface MarketingStrategySuite {
  channelAssessment: Array<{ channel: string; status: string; note: string }>;
  recommendedMix: string[];
  budgetAllocation: Array<{
    category: string;
    sharePct: number;
    monthlyAmount: number | null;
    rationale: string;
  }>;
  acquisitionStrategies: string[];
  retentionStrategies: string[];
  brandPositioning: string;
  thirtyDayActionPlan: Array<{ week: string; focus: string; action: string }>;
  recommendations: MarketingRecommendation[];
}

export interface CustomerMarketAnalysis {
  idealCustomerProfile: {
    title: string;
    ageGroup: string;
    spendingTier: string;
    visitFrequencyHypothesis: string;
    primaryNeed: string;
    isHypothesis: boolean;
  };
  segmentationSummary: Array<{
    segment: string;
    shareHypothesis: string;
    buyingTrigger: string;
    isHypothesis: boolean;
  }>;
  buyingMotivations: Array<{ text: string; isHypothesis: boolean }>;
  retentionOpportunities: string[];
  experienceImprovements: string[];
  acquisitionOpportunities: string[];
  whyCustomersChooseCompetitors: string[];
}

export type RecommendationTier = 'Immediate' | 'Next Steps' | 'Longer-Term';

export interface StrategicRecommendation {
  id: string;
  rank: number;
  title: string;
  tier?: RecommendationTier;
  problemIdentified: string;
  evidence: string;
  whyItMatters: string;
  rootCause: string;
  recommendedAction: string;
  alternativeApproach?: string;
  whyPrioritizedOverAlternatives?: string;
  adaptedForConstraints?: string;
  excludedBecauseOfFeedback?: boolean;
  steps: string[];
  requiredResources: string;
  estimatedCost: string;
  costAssumptions: string;
  expectedImpact: string;
  difficulty: 'Low' | 'Medium' | 'High';
  priority: 'Critical' | 'High' | 'Medium';
  successKpi: string;
  timeRequired: string;
  confidenceLevel: 'High' | 'Moderate' | 'Exploratory';
  potentialRisks: string;
  dataLimitations: string;
}

export interface GrowthScenarioResult {
  id: 'conservative' | 'moderate' | 'aggressive' | 'custom';
  label: string;
  salesGrowthPct: number;
  expenseReductionPct: number;
  marketingBudget: number;
  customerGrowthPct: number;
  retentionBoostPct: number;
  avgTransactionValue: number;
  scenarioRevenue: number;
  scenarioExpenses: number;
  scenarioSurplus: number;
  scenarioMarginPct: number | null;
  revenueDiff: number;
  surplusDiff: number;
  assumptionsSummary: string;
}

export interface BeforeAfterComparison {
  assumptions: string[];
  current: {
    revenue: number | null;
    expenses: number | null;
    surplus: number | null;
    marginPct: number | null;
    marketingSpend: number | null;
    monthlyCustomers: number | null;
    retentionLevel: string;
    digitalPresence: string;
  };
  afterScenario: {
    revenue: number | null;
    expenses: number | null;
    surplus: number | null;
    marginPct: number | null;
    marketingSpend: number | null;
    monthlyCustomers: number | null;
    retentionLevel: string;
    digitalPresence: string;
  };
}

export type ExecutionTaskStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Completed'
  | 'Delayed'
  | 'Needs Review'
  | 'Archived';

export interface RoadmapTask {
  id: string;
  horizon: 'short' | 'medium' | 'sixty' | 'long';
  horizonLabel: string;
  title: string;
  objective: string;
  description: string;
  priority: 'High' | 'Medium' | 'Standard';
  estimatedCost: string;
  estimatedEffort: string;
  kpi: string;
  expectedResult: string;
  sourceModule: string;
}

export interface ExecutionTask {
  id: string;
  businessId: string;
  ownerId: string;
  title: string;
  objective: string;
  description: string;
  horizon: 'short' | 'medium' | 'sixty' | 'long';
  priority: 'High' | 'Medium' | 'Standard';
  status: ExecutionTaskStatus;
  deadline: string;
  estimatedCost: string;
  estimatedEffort: string;
  kpi: string;
  notes: string;
  steps?: string[];
  outcomeNotes?: string;
  outcomeResult?: 'Improved' | 'Neutral' | 'Did Not Work' | 'Pending Measurement';
  sourceModule: string;
  sourceRecommendationId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserAccountRecord {
  uid: string;
  email: string;
  displayName: string;
  planId: 'free' | 'growth' | 'professional';
  onboardingCompleted: boolean;
  aiChatsToday: number;
  lastUsageDate: string;
  researchRunsThisMonth: number;
  usageMonthKey: string;
}

export interface CommercialLeadRecord {
  id: string;
  type: 'contact' | 'demo' | 'waitlist' | 'plan_upgrade';
  name: string;
  email: string;
  businessName?: string;
  city?: string;
  category?: string;
  requestedPlan?: string;
  message?: string;
  userId?: string;
  status: 'new' | 'reviewed' | 'contacted' | 'closed';
  createdAtLabel?: string;
}

export interface ReportSnapshotRecord {
  id: string;
  businessId: string;
  businessName: string;
  healthScore: number;
  operatingMarginPct: number | null;
  generatedAtLabel: string;
}

export interface CompetitorSynthesis {
  hasUserCompetitors: boolean;
  hasLiveDiscovery: boolean;
  pricingPosition: string;
  productComparisonSummary: string;
  marketingGapSummary: string;
  competitiveAdvantages: string[];
  potentialWeaknesses: string[];
  differentiationOpportunities: string[];
  positioningSummary: string;
}

export interface MarketOpportunityItem {
  id: string;
  title: string;
  category: 'Positioning' | 'Retention' | 'Visibility' | 'Pricing / Mix' | 'Convenience';
  impactScore: number; // 1-100
  difficultyScore: number; // 1-100
  evidenceBasis: string;
  actionSummary: string;
  isHypothesis: boolean;
}

export interface CrossDomainInsight {
  id: string;
  title: string;
  businessProblem: string;
  supportingData: string;
  relatedBusinessArea: string;
  whyItMatters: string;
  suggestedAction: string;
  evidenceQuality: 'Verified' | 'User-Provided' | 'Calculated' | 'Limited';
  confidence: 'High' | 'Moderate' | 'Exploratory';
  missingInformation: string;
  reviewDate: string;
}

export interface ConsultantDiagnosis {
  whatIsHappening: string;
  unnoticedProblems: Array<{
    title: string;
    explanation: string;
    evidence: string;
    severity: 'Critical' | 'High' | 'Moderate';
    ifIgnored: string;
  }>;
  challengedAssumptions: Array<{
    ownerAssumption: string;
    consultantChallenge: string;
    recommendedPath: string;
  }>;
  connectedFindings: string[];
  crossDomainInsights: CrossDomainInsight[];
  provenanceLedger: Array<{
    item: string;
    valueSummary: string;
    category: DataTrustCategory;
    basis: string;
  }>;
}

export interface ExecutiveSummaryStructured {
  businessName: string;
  industry: string;
  location: string;
  healthScoreLabel: string;
  financialPerformanceSummary: string;
  mainChallenge: string;
  biggestOpportunity: string;
  topThreePriorities: string[];
  narrative: string[];
  preliminaryOverview: {
    isPreliminary: boolean;
    knownFacts: string[];
    preliminaryAssumptions: string[];
    missingInformation: string[];
    suggestedInvestigations: string[];
  };
}

export interface ConsultantFinalSummary {
  overallDiagnosis: string;
  biggestProblems: string[];
  biggestOpportunities: string[];
  recommendedActions: string[];
  shortTermPriorities: string;
  longTermStrategy: string;
  financialConsiderations: string;
  consultantConclusion: string;
}

export interface DiagnosticHypothesis {
  id: string;
  issueTitle: string;
  statement: string;
  supportingEvidence: string[];
  contradictingEvidence: string[];
  missingData: string[];
  howToTest: string;
  potentialImpact: 'High' | 'Moderate' | 'Low';
  confidence: 'High' | 'Moderate' | 'Low' | 'Provisional';
  evidenceScore: number; // 0-100 calibrated strictly on available evidence
}

export interface MetricRelationshipInsight {
  id: string;
  patternTitle: string;
  metricsCompared: string;
  diagnosis: string;
  caution: string;
  evidenceBasis: string;
}

export interface ConflictingInputAlert {
  id: string;
  title: string;
  conflictDescription: string;
  whatToVerify: string;
}

export interface ReasoningQualityCheck {
  passedCount: number;
  totalChecks: number;
  checks: Array<{
    id: string;
    label: string;
    passed: boolean;
    note: string;
  }>;
}

export interface IntelligenceEngineV2Output {
  operatingContextSummary: string;
  surfaceSymptoms: string[];
  inferredOwnerObjective: string;
  relationships: MetricRelationshipInsight[];
  hypotheses: DiagnosticHypothesis[];
  conflictingInputs: ConflictingInputAlert[];
  whatNotToDo: Array<{
    option: string;
    whyAvoid: string;
  }>;
  industryFrameworkApplied: string;
  industryDiagnosticFocus: string[];
  adaptiveConstraintSummary: string;
  feedbackMemorySummary: string[];
  whatWeStillNeedToKnow: string[];
  qualityControl: ReasoningQualityCheck;
}

export type IntegrationConnectionStatus =
  | 'Connected'
  | 'Syncing'
  | 'Delayed'
  | 'Needs Attention'
  | 'Disconnected';

export interface IntegrationHealthRecord {
  id: string;
  name: string;
  provider: string;
  configured?: boolean;
  status: IntegrationConnectionStatus;
  lastCheckedAt?: string | null;
  lastSuccessAt: string | null;
  lastFailureAt: string | null;
  lastError: string | null;
  avgLatencyMs: number | null;
  requestCount?: number;
  errorCount: number;
  rateLimited: boolean;
  freshnessLabel: string;
  affectedFeatures: string[];
  recommendedAction?: string;
}

export interface AnalysisResult {
  generatedAt: string;
  profileId: string;
  executive: ExecutiveSummaryStructured;
  executiveSummary: string[];
  consultantDiagnosis: ConsultantDiagnosis;
  intelligenceV2?: IntelligenceEngineV2Output;
  financials: FinancialMetrics;
  financialAlerts: FinancialAlert[];
  healthScore: HealthScoreBreakdown;
  swot: SwotAnalysisResult;
  marketingStrategy: MarketingStrategySuite;
  marketingRecommendations: MarketingRecommendation[];
  customerAnalysis: CustomerMarketAnalysis;
  marketOpportunities: MarketOpportunityItem[];
  topStrategicRecommendations: StrategicRecommendation[];
  scenarios: GrowthScenarioResult[];
  beforeAfter: BeforeAfterComparison;
  roadmap: RoadmapTask[];
  competitorSynthesis: CompetitorSynthesis;
  consultantSummary: ConsultantFinalSummary;
  limitations: string[];
}

export type AppPage =
  | 'landing'
  | 'product'
  | 'solutions'
  | 'industries'
  | 'how-it-works'
  | 'pricing'
  | 'about'
  | 'contact'
  | 'signin'
  | 'get-started'
  | 'onboarding'
  | 'form'
  | 'dashboard'
  | 'section-business'
  | 'section-market'
  | 'section-customers'
  | 'section-growth'
  | 'section-reports'
  | 'section-settings'
  | 'swot'
  | 'marketing'
  | 'financials'
  | 'simulator'
  | 'comparison'
  | 'customers'
  | 'opportunities'
  | 'competitors'
  | 'presence'
  | 'voice'
  | 'reviews'
  | 'recommendations'
  | 'roadmap'
  | 'kpis'
  | 'ask'
  | 'report'
  | 'account'
  | 'connections'
  | 'admin'
  | 'privacy'
  | 'terms'
  | 'data-sources'
  | 'design'
  | 'actions'
  | 'market-analysis'
  | 'business-overview'
  | 'business-revenue'
  | 'business-expenses'
  | 'business-profitability'
  | 'business-health'
  | 'settings-profile'
  | 'settings-notifications'
  | 'settings-security';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  matchedTopic?: string;
  referencedMetrics?: string[];
  followUpSuggestions?: string[];
  sourceMode?: 'ai-consultant' | 'rule-engine';
}
