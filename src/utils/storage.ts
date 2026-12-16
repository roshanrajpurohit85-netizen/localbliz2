import {
  BusinessProfile,
  CompetitorResearchState,
  DiscoveredCompetitor,
} from '../types/business';

const PROFILES_KEY = 'localbiz_ai_profiles_v1';
const ACTIVE_ID_KEY = 'localbiz_ai_active_profile_id_v1';
const FORM_DRAFT_KEY = 'localbiz_ai_form_draft_v1';

/**
 * Strips restricted Google Maps review text & review summaries so they are NEVER
 * written to persistent storage (session-only display compliance).
 */
export function sanitizeResearchForStorage(
  research: CompetitorResearchState | null | undefined
): CompetitorResearchState | null {
  if (!research) return null;
  const sanitizedCompetitors: DiscoveredCompetitor[] = Array.isArray(research.competitors)
    ? research.competitors.map((comp) => {
        const {
          sessionGoogleReviews: _reviews,
          sessionReviewSummary: _summary,
          ...rest
        } = comp;
        return rest;
      })
    : [];

  return {
    ...research,
    competitors: sanitizedCompetitors,
  };
}

function normalizeProfile(p: Partial<BusinessProfile>): BusinessProfile {
  return {
    id: p.id || `biz-${Date.now()}`,
    updatedAt: p.updatedAt || new Date().toISOString(),
    isDemo: Boolean(p.isDemo),
    isQuickStart: Boolean(p.isQuickStart),
    businessName: p.businessName ?? '',
    category: p.category || 'Other',
    industry: p.industry ?? '',
    location: p.location ?? '',
    country: p.country ?? 'India',
    currencyCode: p.currencyCode ?? 'INR',
    phone: p.phone ?? '',
    website: p.website ?? '',
    openingHours: p.openingHours ?? '',
    businessDescription: p.businessDescription ?? '',
    servicesOffered: Array.isArray(p.servicesOffered) ? p.servicesOffered : [],
    brandTone: p.brandTone ?? 'Warm & Local',
    presenceLastVerifiedAt: p.presenceLastVerifiedAt ?? undefined,
    searchKeywords: p.searchKeywords ?? '',
    searchRadiusMeters: typeof p.searchRadiusMeters === 'number' ? p.searchRadiusMeters : 2000,
    locationCoords: p.locationCoords ?? null,
    ownerPermittedFeedback: p.ownerPermittedFeedback ?? '',
    yearsInOperation: p.yearsInOperation ?? null,
    employees: p.employees ?? null,
    businessType: p.businessType || 'Retail Storefront',
    monthlyRevenue: p.monthlyRevenue ?? null,
    monthlyOperatingExpenses: p.monthlyOperatingExpenses ?? null,
    monthlyMarketingBudget: p.monthlyMarketingBudget ?? null,
    monthlyRent: p.monthlyRent ?? null,
    employeeExpenses: p.employeeExpenses ?? null,
    otherOperatingCosts: p.otherOperatingCosts ?? null,
    marketingChannels: Array.isArray(p.marketingChannels) ? p.marketingChannels : [],
    socialMediaPresence: p.socialMediaPresence || 'None',
    advertisingExpenditure: p.advertisingExpenditure ?? null,
    customerAcquisitionMethods: Array.isArray(p.customerAcquisitionMethods)
      ? p.customerAcquisitionMethods
      : [],
    marketingChallenges: p.marketingChallenges ?? '',
    targetAgeGroup: p.targetAgeGroup || 'Young Adults (25–35)',
    targetCustomerCategory: p.targetCustomerCategory || 'Middle-Income Everyday Buyers',
    averageTransactionValue: p.averageTransactionValue ?? null,
    estimatedMonthlyCustomers: p.estimatedMonthlyCustomers ?? null,
    customerRetentionChallenges: p.customerRetentionChallenges ?? '',
    challenges: Array.isArray(p.challenges) ? p.challenges : [],
    customChallenge: p.customChallenge ?? '',
    objectives: Array.isArray(p.objectives) ? p.objectives : [],
    targetGrowthPercentage: p.targetGrowthPercentage ?? 15,
    competitors: Array.isArray(p.competitors) ? p.competitors : [],
    discoveredResearch: sanitizeResearchForStorage(p.discoveredResearch),
    visibilityGridHistory: Array.isArray(p.visibilityGridHistory) ? p.visibilityGridHistory : [],
    completedTaskIds: Array.isArray(p.completedTaskIds) ? p.completedTaskIds : [],
    kpiHistory: Array.isArray(p.kpiHistory) ? p.kpiHistory : [],
    financialLedger: Array.isArray(p.financialLedger) ? p.financialLedger : [],
    customerFeedback: Array.isArray(p.customerFeedback) ? p.customerFeedback : [],
    contentDrafts: Array.isArray(p.contentDrafts) ? p.contentDrafts : [],
    businessReviews: Array.isArray(p.businessReviews) ? p.businessReviews : [],
    recommendationDecisions:
      p.recommendationDecisions && typeof p.recommendationDecisions === 'object'
        ? p.recommendationDecisions
        : {},
    skippedSections: Array.isArray(p.skippedSections) ? p.skippedSections : [],
  };
}

export function loadSavedProfiles(): BusinessProfile[] {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(normalizeProfile) : [];
  } catch {
    return [];
  }
}

export function saveProfilesList(profiles: BusinessProfile[]): void {
  try {
    const sanitized = profiles.map((p) => ({
      ...p,
      discoveredResearch: sanitizeResearchForStorage(p.discoveredResearch),
    }));
    localStorage.setItem(PROFILES_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function upsertSavedProfile(profile: BusinessProfile): BusinessProfile[] {
  const list = loadSavedProfiles();
  const updated: BusinessProfile = normalizeProfile({
    ...profile,
    updatedAt: new Date().toISOString(),
  });
  const idx = list.findIndex((p) => p.id === updated.id);
  const next =
    idx >= 0 ? list.map((p, i) => (i === idx ? updated : p)) : [updated, ...list];
  saveProfilesList(next);
  setActiveProfileId(updated.id);
  return next;
}

export function deleteSavedProfile(id: string): BusinessProfile[] {
  const list = loadSavedProfiles().filter((p) => p.id !== id);
  saveProfilesList(list);
  const activeId = getActiveProfileId();
  if (activeId === id) {
    setActiveProfileId(list[0]?.id ?? null);
  }
  return list;
}

export function getActiveProfileId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_ID_KEY);
  } catch {
    return null;
  }
}

export function setActiveProfileId(id: string | null): void {
  try {
    if (id) {
      localStorage.setItem(ACTIVE_ID_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_ID_KEY);
    }
  } catch {
    // Ignore
  }
}

export function saveFormDraft(profile: BusinessProfile, step: number): void {
  try {
    localStorage.setItem(
      FORM_DRAFT_KEY,
      JSON.stringify({
        profile: {
          ...profile,
          discoveredResearch: sanitizeResearchForStorage(profile.discoveredResearch),
        },
        step,
      })
    );
  } catch {
    // Ignore
  }
}

export function loadFormDraft(): { profile: BusinessProfile; step: number } | null {
  try {
    const raw = localStorage.getItem(FORM_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.profile) return null;
    return {
      profile: normalizeProfile(parsed.profile),
      step: parsed.step || 1,
    };
  } catch {
    return null;
  }
}

export function clearFormDraft(): void {
  try {
    localStorage.removeItem(FORM_DRAFT_KEY);
  } catch {
    // Ignore
  }
}

export function resetAllLocalBizData(): void {
  try {
    localStorage.removeItem(PROFILES_KEY);
    localStorage.removeItem(ACTIVE_ID_KEY);
    localStorage.removeItem(FORM_DRAFT_KEY);
  } catch {
    // Ignore
  }
}
