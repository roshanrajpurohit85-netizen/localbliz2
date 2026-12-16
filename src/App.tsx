import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { BusinessFormPage } from './components/BusinessFormPage';
import { DashboardOverview } from './components/DashboardOverview';
import { LandingPage } from './components/LandingPage';
import { QuickOnboardingPage } from './components/QuickOnboardingPage';
import { CommercialPages } from './components/website/CommercialPages';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import { useAuth } from './contexts/AuthContext';
import { URBAN_THREADS_DEMO } from './data/demoBusiness';
import { runBusinessAnalysis } from './engine/businessAnalysisEngine';
import {
  deleteBusinessFromFirestore,
  deleteContentDraftFromFirestore,
  deleteExecutionTaskFromFirestore,
  deleteFeedbackRecordFromFirestore,
  deleteLedgerEntryFromFirestore,
  loadExecutionTasks,
  loadSubcollectionDocs,
  loadUserBusinesses,
  saveBusinessReviewToFirestore,
  saveBusinessToFirestore,
  saveContentDraftToFirestore,
  syncKpiRecordToFirestore,
  trackProductEvent,
  updateUserAccountUsage,
  upsertExecutionTask,
  upsertFeedbackRecordToFirestore,
  upsertLedgerEntryToFirestore,
} from './services/firestoreSaasService';
import {
  AppPage,
  BusinessProfile,
  BusinessReviewRecord,
  CompetitorEntry,
  CompetitorResearchState,
  ContentDraftRecord,
  CustomerFeedbackRecord,
  ExecutionTask,
  FinancialLedgerEntry,
  MonthlyKpiRecord,
  RecommendationDecision,
  StrategicRecommendation,
} from './types/business';
import {
  deleteSavedProfile,
  getActiveProfileId,
  loadSavedProfiles,
  resetAllLocalBizData,
  setActiveProfileId,
  upsertSavedProfile,
} from './utils/storage';

// Lazy-load secondary analytical, SaaS account & chart-heavy modules
const SwotPage = lazy(() =>
  import('./components/SwotPage').then((m) => ({ default: m.SwotPage }))
);
const MarketingPage = lazy(() =>
  import('./components/MarketingPage').then((m) => ({ default: m.MarketingPage }))
);
const FinancialInsightsPage = lazy(() =>
  import('./components/FinancialInsightsPage').then((m) => ({
    default: m.FinancialInsightsPage,
  }))
);
const GrowthSimulatorPage = lazy(() =>
  import('./components/GrowthSimulatorPage').then((m) => ({
    default: m.GrowthSimulatorPage,
  }))
);
const BeforeAfterPage = lazy(() =>
  import('./components/BeforeAfterPage').then((m) => ({ default: m.BeforeAfterPage }))
);
const CustomerAnalysisPage = lazy(() =>
  import('./components/CustomerAnalysisPage').then((m) => ({
    default: m.CustomerAnalysisPage,
  }))
);
const MarketOpportunitiesPage = lazy(() =>
  import('./components/MarketOpportunitiesPage').then((m) => ({
    default: m.MarketOpportunitiesPage,
  }))
);
const CompetitorsPage = lazy(() =>
  import('./components/CompetitorsPage').then((m) => ({ default: m.CompetitorsPage }))
);
const StrategicRecommendationsPage = lazy(() =>
  import('./components/StrategicRecommendationsPage').then((m) => ({
    default: m.StrategicRecommendationsPage,
  }))
);
const RoadmapPage = lazy(() =>
  import('./components/RoadmapPage').then((m) => ({ default: m.RoadmapPage }))
);
const KpiTrackingPage = lazy(() =>
  import('./components/KpiTrackingPage').then((m) => ({ default: m.KpiTrackingPage }))
);
const AskLocalBizPage = lazy(() =>
  import('./components/AskLocalBizPage').then((m) => ({ default: m.AskLocalBizPage }))
);
const ReportPreviewPage = lazy(() =>
  import('./components/ReportPreviewPage').then((m) => ({ default: m.ReportPreviewPage }))
);
const PresenceHubPage = lazy(() =>
  import('./components/PresenceHubPage').then((m) => ({ default: m.PresenceHubPage }))
);
const SectionLandingPage = lazy(() =>
  import('./components/SectionLandingPage').then((m) => ({ default: m.SectionLandingPage }))
);
const DataConnectionsPage = lazy(() =>
  import('./components/DataConnectionsPage').then((m) => ({ default: m.DataConnectionsPage }))
);
const CustomerVoicePage = lazy(() =>
  import('./components/CustomerVoicePage').then((m) => ({ default: m.CustomerVoicePage }))
);
const BusinessReviewPage = lazy(() =>
  import('./components/BusinessReviewPage').then((m) => ({ default: m.BusinessReviewPage }))
);
const AccountSettingsPage = lazy(() =>
  import('./components/AccountSettingsPage').then((m) => ({
    default: m.AccountSettingsPage,
  }))
);
const AdminConsolePage = lazy(() =>
  import('./components/AdminConsolePage').then((m) => ({
    default: m.AdminConsolePage,
  }))
);

const COMMERCIAL_SUBPAGES = new Set<AppPage>([
  'product',
  'solutions',
  'industries',
  'how-it-works',
  'pricing',
  'about',
  'contact',
  'signin',
  'get-started',
]);

function loadLocalArray<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function saveLocalArray<T>(key: string, items: T[]) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

function loadLocalTasksForBusiness(businessId: string): ExecutionTask[] {
  return loadLocalArray<ExecutionTask>(`localbiz_ai_tasks_${businessId}`);
}

function saveLocalTasksForBusiness(businessId: string, tasks: ExecutionTask[]) {
  saveLocalArray(`localbiz_ai_tasks_${businessId}`, tasks);
}

function ModuleSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-28 bg-white border border-slate-200 rounded-xl" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="h-56 bg-white border border-slate-200 rounded-xl" />
        <div className="h-56 bg-white border border-slate-200 rounded-xl" />
      </div>
    </div>
  );
}

export default function App() {
  const { user, plan, isAdmin, authError, signInWithGoogle } = useAuth();

  const [savedProfiles, setSavedProfiles] = useState<BusinessProfile[]>(() => loadSavedProfiles());
  const [activeProfileId, setActiveIdState] = useState<string | null>(() => {
    const storedId = getActiveProfileId();
    const profiles = loadSavedProfiles();
    if (storedId && profiles.some((p) => p.id === storedId)) {
      return storedId;
    }
    return profiles[0]?.id ?? null;
  });

  // Session-only map keeping active Google review snippets / summaries in memory without persistence
  const [sessionResearchMap, setSessionResearchMap] = useState<
    Record<string, CompetitorResearchState>
  >({});
  const [executionTasksMap, setExecutionTasksMap] = useState<Record<string, ExecutionTask[]>>({});
  const [ledgerMap, setLedgerMap] = useState<Record<string, FinancialLedgerEntry[]>>({});
  const [feedbackMap, setFeedbackMap] = useState<Record<string, CustomerFeedbackRecord[]>>({});
  const [draftsMap, setDraftsMap] = useState<Record<string, ContentDraftRecord[]>>({});
  const [reviewsMap, setReviewsMap] = useState<Record<string, BusinessReviewRecord[]>>({});
  const [askPrefillPrompt, setAskPrefillPrompt] = useState<string | null>(null);

  const [page, setPage] = useState<AppPage>('landing');
  const [isEditingExisting, setIsEditingExisting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [researchingIds, setResearchingIds] = useState<Record<string, boolean>>({});
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState<boolean>(() =>
    typeof window !== 'undefined' ? Boolean(window.__gmpQuotaExceeded) : false
  );

  const savedProfilesRef = useRef(savedProfiles);
  savedProfilesRef.current = savedProfiles;

  const mapsApiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Load multi-tenant Firestore businesses when user signs in
  useEffect(() => {
    if (!user) {
      setSavedProfiles(loadSavedProfiles());
      return;
    }

    let active = true;
    const syncCloudBusinesses = async () => {
      const cloudBusinesses = await loadUserBusinesses(user.uid);
      if (!active) return;

      const localProfiles = loadSavedProfiles();
      const localNonDemo = localProfiles.filter((p) => !p.isDemo);
      const localDemo = localProfiles.filter((p) => p.isDemo);

      // Migrate pre-signup local non-demo businesses into cloud workspace if user has none in Firestore yet
      if (cloudBusinesses.length === 0 && localNonDemo.length > 0) {
        const toMigrate = localNonDemo.slice(0, plan.entitlements.maxBusinesses);
        for (const prof of toMigrate) {
          await saveBusinessToFirestore(user.uid, prof).catch(() => undefined);
        }
        const combined = [...toMigrate, ...localDemo];
        setSavedProfiles(combined);
        setActiveIdState((prev) =>
          prev && combined.some((p) => p.id === prev) ? prev : combined[0]?.id ?? null
        );
        return;
      }

      const merged = [...cloudBusinesses, ...localDemo.filter((d) => !cloudBusinesses.some((c) => c.id === d.id))];
      setSavedProfiles(merged);
      setActiveIdState((prev) => {
        if (prev && merged.some((p) => p.id === prev)) return prev;
        return merged[0]?.id ?? null;
      });
    };

    void syncCloudBusinesses();
    return () => {
      active = false;
    };
  }, [user, plan.entitlements.maxBusinesses]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3400);
  };

  const baseProfile = useMemo(() => {
    if (!activeProfileId) return null;
    return savedProfiles.find((p) => p.id === activeProfileId) ?? savedProfiles[0] ?? null;
  }, [savedProfiles, activeProfileId]);

  const activeProfile = useMemo(() => {
    if (!baseProfile) return null;
    const sessionRes = sessionResearchMap[baseProfile.id];
    const ledger = ledgerMap[baseProfile.id] ?? baseProfile.financialLedger;
    const feedback = feedbackMap[baseProfile.id] ?? baseProfile.customerFeedback;
    const drafts = draftsMap[baseProfile.id] ?? baseProfile.contentDrafts;
    const reviews = reviewsMap[baseProfile.id] ?? baseProfile.businessReviews;
    return {
      ...baseProfile,
      ...(sessionRes ? { discoveredResearch: sessionRes } : {}),
      ...(ledger !== undefined ? { financialLedger: ledger } : {}),
      ...(feedback !== undefined ? { customerFeedback: feedback } : {}),
      ...(drafts !== undefined ? { contentDrafts: drafts } : {}),
      ...(reviews !== undefined ? { businessReviews: reviews } : {}),
    };
  }, [baseProfile, sessionResearchMap, ledgerMap, feedbackMap, draftsMap, reviewsMap]);

  // Load Execution Centre tasks and SaaS subcollections for active business
  useEffect(() => {
    if (!baseProfile) return;
    let active = true;
    const bizId = baseProfile.id;

    const loadWorkspaceRecords = async () => {
      if (user && !baseProfile.isDemo) {
        const [tasks, docs] = await Promise.all([
          loadExecutionTasks(user.uid, bizId),
          loadSubcollectionDocs(user.uid, bizId),
        ]);
        if (!active) return;
        setExecutionTasksMap((prev) => ({ ...prev, [bizId]: tasks }));
        setLedgerMap((prev) => ({
          ...prev,
          [bizId]: docs.ledger.length > 0 ? docs.ledger : loadLocalArray<FinancialLedgerEntry>(`localbiz_ai_ledger_${bizId}`),
        }));
        setFeedbackMap((prev) => ({
          ...prev,
          [bizId]: docs.feedback.length > 0 ? docs.feedback : loadLocalArray<CustomerFeedbackRecord>(`localbiz_ai_feedback_${bizId}`),
        }));
        setDraftsMap((prev) => ({
          ...prev,
          [bizId]: docs.drafts.length > 0 ? docs.drafts : loadLocalArray<ContentDraftRecord>(`localbiz_ai_drafts_${bizId}`),
        }));
        setReviewsMap((prev) => ({
          ...prev,
          [bizId]: docs.reviews.length > 0 ? docs.reviews : loadLocalArray<BusinessReviewRecord>(`localbiz_ai_reviews_${bizId}`),
        }));
      } else {
        const localTasks = loadLocalTasksForBusiness(bizId);
        const localLedger = loadLocalArray<FinancialLedgerEntry>(`localbiz_ai_ledger_${bizId}`);
        const localFeedback = loadLocalArray<CustomerFeedbackRecord>(`localbiz_ai_feedback_${bizId}`);
        const localDrafts = loadLocalArray<ContentDraftRecord>(`localbiz_ai_drafts_${bizId}`);
        const localReviews = loadLocalArray<BusinessReviewRecord>(`localbiz_ai_reviews_${bizId}`);
        if (!active) return;
        setExecutionTasksMap((prev) => ({ ...prev, [bizId]: localTasks }));
        setLedgerMap((prev) => ({
          ...prev,
          [bizId]: localLedger.length > 0 ? localLedger : baseProfile.financialLedger ?? [],
        }));
        setFeedbackMap((prev) => ({
          ...prev,
          [bizId]: localFeedback.length > 0 ? localFeedback : baseProfile.customerFeedback ?? [],
        }));
        setDraftsMap((prev) => ({
          ...prev,
          [bizId]: localDrafts.length > 0 ? localDrafts : baseProfile.contentDrafts ?? [],
        }));
        setReviewsMap((prev) => ({
          ...prev,
          [bizId]: localReviews.length > 0 ? localReviews : baseProfile.businessReviews ?? [],
        }));
      }
    };

    void loadWorkspaceRecords();
    return () => {
      active = false;
    };
  }, [user, baseProfile?.id, baseProfile?.isDemo]);

  const activeExecutionTasks = useMemo(
    () => (activeProfile ? executionTasksMap[activeProfile.id] ?? [] : []),
    [activeProfile, executionTasksMap]
  );
  const activeLedger = useMemo(
    () => (activeProfile ? ledgerMap[activeProfile.id] ?? activeProfile.financialLedger ?? [] : []),
    [activeProfile, ledgerMap]
  );
  const activeFeedback = useMemo(
    () => (activeProfile ? feedbackMap[activeProfile.id] ?? activeProfile.customerFeedback ?? [] : []),
    [activeProfile, feedbackMap]
  );
  const activeDrafts = useMemo(
    () => (activeProfile ? draftsMap[activeProfile.id] ?? activeProfile.contentDrafts ?? [] : []),
    [activeProfile, draftsMap]
  );
  const activeReviews = useMemo(
    () => (activeProfile ? reviewsMap[activeProfile.id] ?? activeProfile.businessReviews ?? [] : []),
    [activeProfile, reviewsMap]
  );

  const isResearching = activeProfile ? Boolean(researchingIds[activeProfile.id]) : false;

  const analysis = useMemo(() => {
    if (!activeProfile) return null;
    return runBusinessAnalysis(activeProfile);
  }, [activeProfile]);

  const executionTaskStats = useMemo(() => {
    if (!activeProfile || !analysis) return undefined;
    const byId = new Map(activeExecutionTasks.map((t) => [t.id, t]));
    let completed = 0;
    let inProgress = 0;
    let delayed = 0;
    let total = 0;

    for (const rt of analysis.roadmap) {
      total += 1;
      const override = byId.get(rt.id);
      const status = override
        ? override.status
        : activeProfile.completedTaskIds.includes(rt.id)
          ? 'Completed'
          : 'Not Started';
      if (status === 'Completed') completed += 1;
      else if (status === 'In Progress') inProgress += 1;
      else if (status === 'Delayed') delayed += 1;
    }

    for (const et of activeExecutionTasks) {
      if (!analysis.roadmap.some((r) => r.id === et.id) && et.status !== 'Archived') {
        total += 1;
        if (et.status === 'Completed') completed += 1;
        else if (et.status === 'In Progress') inProgress += 1;
        else if (et.status === 'Delayed') delayed += 1;
      }
    }

    return { total, completed, inProgress, delayed };
  }, [activeProfile, analysis, activeExecutionTasks]);

  const convertedRecommendationIds = useMemo(
    () =>
      activeExecutionTasks
        .map((t) => t.sourceRecommendationId)
        .filter((id): id is string => Boolean(id)),
    [activeExecutionTasks]
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [page]);

  const persistProfileChange = (updated: BusinessProfile) => {
    const nextLocalList = upsertSavedProfile(updated);
    if (user) {
      setSavedProfiles((prev) => {
        const exists = prev.some((p) => p.id === updated.id);
        return exists ? prev.map((p) => (p.id === updated.id ? updated : p)) : [updated, ...prev];
      });
      if (!updated.isDemo) {
        void saveBusinessToFirestore(user.uid, updated).catch(() => {
          showToast('Saved locally — cloud sync will retry');
        });
      }
    } else {
      setSavedProfiles(nextLocalList);
    }
  };

  const handleSaveAreaResearchState = (
    research: CompetitorResearchState,
    updatedProfilePatch?: Partial<BusinessProfile>
  ) => {
    if (!activeProfile) return;
    setSessionResearchMap((prev) => ({
      ...prev,
      [activeProfile.id]: research,
    }));

    const updatedProfile: BusinessProfile = {
      ...activeProfile,
      ...updatedProfilePatch,
      discoveredResearch: research,
    };
    persistProfileChange(updatedProfile);

    showToast(
      research.isDemoMode
        ? 'Demonstration Mode loaded'
        : research.connected
          ? `Discovered ${research.competitors.length} area businesses`
          : 'Market intelligence updated'
    );
  };

  const runCompetitorResearchForProfile = async (
    targetProfile: BusinessProfile,
    forceRefresh = false
  ) => {
    if (!targetProfile.location.trim() || !targetProfile.category) return;

    setResearchingIds((prev) => ({ ...prev, [targetProfile.id]: true }));
    try {
      const res = await fetch('/api/research/competitors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: targetProfile.businessName,
          category: targetProfile.category,
          location: targetProfile.location,
          productsOrServices: targetProfile.industry || targetProfile.category,
          targetSegment: targetProfile.targetCustomerCategory,
          searchKeywords: targetProfile.searchKeywords,
          forceRefresh,
        }),
      });

      const payload = (await res.json()) as CompetitorResearchState;
      const latestProfile =
        savedProfilesRef.current.find((p) => p.id === targetProfile.id) ?? targetProfile;
      const updatedProfile: BusinessProfile = {
        ...latestProfile,
        discoveredResearch: payload,
      };
      persistProfileChange(updatedProfile);

      if (payload.connected) {
        showToast(
          `Found ${payload.competitors.length} public competitors in ${targetProfile.location}`
        );
      } else {
        showToast('Open Local Market Intelligence to run live Google Maps radius search');
      }
    } catch {
      const latestProfile =
        savedProfilesRef.current.find((p) => p.id === targetProfile.id) ?? targetProfile;
      const offlineState: CompetitorResearchState = {
        connected: false,
        providerSummary: 'Offline / Unreachable',
        statusMessage:
          'Live competitor discovery is not currently connected. Open Local Market Intelligence to search with Google Maps.',
        marketOverview: '',
        researchedAt: new Date().toISOString(),
        cached: false,
        competitors: [],
        sources: [],
        fallbackLinks: [
          {
            label: `Search ${targetProfile.category} in ${targetProfile.location} on Google Maps`,
            url: `https://www.google.com/maps/search/${encodeURIComponent(`${targetProfile.category} in ${targetProfile.location}`)}`,
          },
        ],
        researchLimitations: [
          'Live competitor discovery endpoint could not be reached from this browser session.',
        ],
      };
      persistProfileChange({
        ...latestProfile,
        discoveredResearch: offlineState,
      });
    } finally {
      setResearchingIds((prev) => ({ ...prev, [targetProfile.id]: false }));
    }
  };

  const handleStartNewAnalysis = () => {
    const ownedCount = savedProfiles.filter((p) => !p.isDemo).length;
    if (user && !isAdmin && ownedCount >= plan.entitlements.maxBusinesses) {
      showToast(
        `${plan.name} plan allows up to ${plan.entitlements.maxBusinesses} active business profile(s). Request an upgrade in Account Settings.`
      );
      setPage('account');
      return;
    }
    setIsEditingExisting(false);
    setPage('onboarding');
  };

  const handleOpenFullForm = () => {
    setIsEditingExisting(false);
    setPage('form');
  };

  const handleEditCurrent = () => {
    if (!activeProfile) {
      handleStartNewAnalysis();
      return;
    }
    setIsEditingExisting(true);
    setPage('form');
  };

  const handleLoadSampleDemo = () => {
    const sampleProfile: BusinessProfile = {
      ...URBAN_THREADS_DEMO,
      updatedAt: new Date().toISOString(),
    };
    const nextList = upsertSavedProfile(sampleProfile);
    if (user) {
      setSavedProfiles((prev) => {
        const filtered = prev.filter((p) => p.id !== sampleProfile.id);
        return [...filtered, sampleProfile];
      });
    } else {
      setSavedProfiles(nextList);
    }
    setActiveProfileId(sampleProfile.id);
    setActiveIdState(sampleProfile.id);
    setPage('dashboard');
    showToast('Loaded Sample Business Workspace (Urban Threads — Fictional Demo)');
    void trackProductEvent('sample_demo_loaded', 'landing', {
      userId: user?.uid,
      planId: plan.id,
      category: sampleProfile.category,
    });
  };

  const handleSubmitProfile = (
    profile: BusinessProfile,
    msg = 'Business profile analyzed',
    autoResearch = true
  ) => {
    const isExisting = savedProfiles.some((p) => p.id === profile.id);
    const ownedCount = savedProfiles.filter((p) => !p.isDemo).length;
    if (
      user &&
      !isAdmin &&
      !isExisting &&
      !profile.isDemo &&
      ownedCount >= plan.entitlements.maxBusinesses
    ) {
      showToast(
        `${plan.name} plan limit reached (${plan.entitlements.maxBusinesses} business). Upgrade in Account Settings to add more.`
      );
      setPage('account');
      return;
    }

    persistProfileChange(profile);
    setActiveProfileId(profile.id);
    setActiveIdState(profile.id);
    setIsEditingExisting(false);
    setPage('dashboard');
    showToast(msg);

    if (user && !profile.isDemo) {
      void updateUserAccountUsage(user.uid, { onboardingCompleted: true }).catch(() => undefined);
    }
    void trackProductEvent('onboarding_completed', 'onboarding', {
      userId: user?.uid,
      planId: plan.id,
      category: profile.category,
    });

    if (autoResearch && (!profile.discoveredResearch || !profile.discoveredResearch.connected)) {
      void runCompetitorResearchForProfile(profile, false);
    }
  };

  const handleSaveProgressiveUpdate = (updated: BusinessProfile, label: string) => {
    persistProfileChange(updated);
    showToast(label);
  };

  const handleSelectProfile = (id: string) => {
    setActiveProfileId(id);
    setActiveIdState(id);
  };

  const handleDeleteProfile = (id: string) => {
    const target = savedProfiles.find((p) => p.id === id);
    const nextLocal = deleteSavedProfile(id);

    if (user) {
      const remaining = savedProfiles.filter((p) => p.id !== id);
      setSavedProfiles(remaining);
      if (target && !target.isDemo) {
        void deleteBusinessFromFirestore(id).catch(() => {
          showToast('Deleted locally — cloud delete will retry');
        });
      }
      const nextId = remaining[0]?.id ?? null;
      setActiveIdState(nextId);
      if (!nextId) setPage('landing');
    } else {
      setSavedProfiles(nextLocal);
      const nextId = nextLocal[0]?.id ?? null;
      setActiveIdState(nextId);
      if (!nextId) setPage('landing');
    }
    showToast('Business profile deleted');
  };

  const handleResetAll = () => {
    resetAllLocalBizData();
    setSavedProfiles([]);
    setSessionResearchMap({});
    setExecutionTasksMap({});
    setLedgerMap({});
    setFeedbackMap({});
    setDraftsMap({});
    setReviewsMap({});
    setActiveIdState(null);
    setPage('landing');
  };

  const handleUpdateCompetitors = (competitors: CompetitorEntry[]) => {
    if (!activeProfile) return;
    persistProfileChange({ ...activeProfile, competitors });
    showToast('Competitor notes updated');
  };

  const handleToggleRoadmapTask = (taskId: string) => {
    if (!activeProfile) return;
    const exists = activeProfile.completedTaskIds.includes(taskId);
    const nextIds = exists
      ? activeProfile.completedTaskIds.filter((id) => id !== taskId)
      : [...activeProfile.completedTaskIds, taskId];
    persistProfileChange({ ...activeProfile, completedTaskIds: nextIds });
  };

  const handleUpsertExecutionTask = (task: ExecutionTask) => {
    if (!activeProfile) return;
    const normalized: ExecutionTask = {
      ...task,
      businessId: activeProfile.id,
      ownerId: user?.uid || 'local',
    };
    const existingList = executionTasksMap[activeProfile.id] ?? [];
    const exists = existingList.some((t) => t.id === normalized.id);
    const nextTasks = exists
      ? existingList.map((t) => (t.id === normalized.id ? normalized : t))
      : [normalized, ...existingList];

    setExecutionTasksMap((prev) => ({
      ...prev,
      [activeProfile.id]: nextTasks,
    }));

    if (user && !activeProfile.isDemo) {
      void upsertExecutionTask(user.uid, activeProfile.id, normalized).catch(() => {
        saveLocalTasksForBusiness(activeProfile.id, nextTasks);
        showToast('Saved task locally — cloud sync will retry');
      });
    } else {
      saveLocalTasksForBusiness(activeProfile.id, nextTasks);
    }
    showToast('Execution task saved');
  };

  const handleDeleteExecutionTask = (taskId: string) => {
    if (!activeProfile) return;
    const existingList = executionTasksMap[activeProfile.id] ?? [];
    const nextTasks = existingList.filter((t) => t.id !== taskId);
    setExecutionTasksMap((prev) => ({
      ...prev,
      [activeProfile.id]: nextTasks,
    }));

    if (user && !activeProfile.isDemo) {
      void deleteExecutionTaskFromFirestore(activeProfile.id, taskId).catch(() => {
        saveLocalTasksForBusiness(activeProfile.id, nextTasks);
        showToast('Removed locally — cloud sync will retry');
      });
    } else {
      saveLocalTasksForBusiness(activeProfile.id, nextTasks);
    }
    showToast('Execution task removed');
  };

  const handleConvertRecommendationToTask = (rec: StrategicRecommendation) => {
    if (!activeProfile) return;
    const newTask: ExecutionTask = {
      id: `task-rec-${rec.id}-${Date.now()}`,
      businessId: activeProfile.id,
      ownerId: user?.uid || 'local',
      title: rec.title || rec.recommendedAction,
      objective: rec.whyItMatters,
      description: `${rec.recommendedAction} — ${rec.expectedImpact}`,
      horizon: rec.priority === 'Critical' ? 'short' : rec.priority === 'High' ? 'medium' : 'sixty',
      priority: rec.priority === 'Critical' || rec.priority === 'High' ? 'High' : 'Medium',
      status: 'Not Started',
      deadline: '',
      estimatedCost: rec.estimatedCost,
      estimatedEffort: rec.timeRequired,
      kpi: rec.successKpi,
      notes: `Assumptions: ${rec.costAssumptions}`,
      sourceModule: '14-Point Recommendations',
      sourceRecommendationId: rec.id,
    };
    handleUpsertExecutionTask(newTask);
    void trackProductEvent('task_converted_from_recommendation', 'recommendations', {
      userId: user?.uid,
      planId: plan.id,
      category: activeProfile.category,
    });
  };

  const handleConvertAdviceToTask = (adviceContent: string, matchedTopic?: string) => {
    if (!activeProfile) return;
    const cleanLine = adviceContent
      .split('\n')
      .map((l) => l.replace(/^[\s•\-*#\d.]+/, '').trim())
      .find((l) => l.length >= 16);

    const newTask: ExecutionTask = {
      id: `task-adv-${Date.now()}`,
      businessId: activeProfile.id,
      ownerId: user?.uid || 'local',
      title: (cleanLine || matchedTopic || 'Consultant Action Item').slice(0, 120),
      objective: matchedTopic
        ? `Created from Business Consultant discussion (${matchedTopic})`
        : 'Created from Business Consultant advice',
      description: adviceContent.slice(0, 600),
      horizon: 'medium',
      priority: 'High',
      status: 'Not Started',
      deadline: '',
      estimatedCost: 'Verify before spend',
      estimatedEffort: 'Owner review',
      kpi: 'Check impact in Monthly KPI Tracker',
      notes: '',
      sourceModule: 'Business Consultant',
    };
    handleUpsertExecutionTask(newTask);
    void trackProductEvent('task_converted_from_consultant', 'ask', {
      userId: user?.uid,
      planId: plan.id,
      category: activeProfile.category,
    });
  };

  const handleUpdateKpiHistory = (kpiHistory: MonthlyKpiRecord[]) => {
    if (!activeProfile) return;
    const previousIds = new Set(activeProfile.kpiHistory.map((k) => k.id));
    persistProfileChange({ ...activeProfile, kpiHistory });

    if (user && !activeProfile.isDemo) {
      const latestAdded = kpiHistory.find((k) => !previousIds.has(k.id)) ?? kpiHistory[kpiHistory.length - 1];
      if (latestAdded) {
        void syncKpiRecordToFirestore(user.uid, activeProfile.id, latestAdded).catch(() => {
          showToast('KPI saved locally — cloud sync will retry');
        });
      }
    }
    showToast('Monthly KPI record saved');
  };

  // --- Financial Ledger Handlers ---
  const handleUpsertLedgerEntry = (entry: FinancialLedgerEntry) => {
    if (!activeProfile) return;
    const bizId = activeProfile.id;
    const normalized: FinancialLedgerEntry = { ...entry, businessId: bizId };
    const existing = ledgerMap[bizId] ?? [];
    const next = existing.some((e) => e.id === normalized.id)
      ? existing.map((e) => (e.id === normalized.id ? normalized : e))
      : [normalized, ...existing];
    setLedgerMap((prev) => ({ ...prev, [bizId]: next }));
    saveLocalArray(`localbiz_ai_ledger_${bizId}`, next);
    if (user && !activeProfile.isDemo) {
      void upsertLedgerEntryToFirestore(user.uid, bizId, normalized).catch(() => {
        showToast('Ledger entry saved locally — cloud sync will retry');
      });
    }
    showToast('Ledger entry saved');
  };

  const handleAddLedgerBatch = (entries: FinancialLedgerEntry[]) => {
    if (!activeProfile || entries.length === 0) return;
    const bizId = activeProfile.id;
    const existing = ledgerMap[bizId] ?? [];
    const normalized = entries.map((e) => ({ ...e, businessId: bizId }));
    const next = [...normalized, ...existing];
    setLedgerMap((prev) => ({ ...prev, [bizId]: next }));
    saveLocalArray(`localbiz_ai_ledger_${bizId}`, next);
    if (user && !activeProfile.isDemo) {
      void Promise.all(
        normalized.map((entry) => upsertLedgerEntryToFirestore(user.uid, bizId, entry))
      ).catch(() => {
        showToast('Ledger imported locally — cloud sync will retry');
      });
    }
    showToast(`Imported ${normalized.length} ledger rows`);
  };

  const handleDeleteLedgerEntry = (entryId: string) => {
    if (!activeProfile) return;
    const bizId = activeProfile.id;
    const next = (ledgerMap[bizId] ?? []).filter((e) => e.id !== entryId);
    setLedgerMap((prev) => ({ ...prev, [bizId]: next }));
    saveLocalArray(`localbiz_ai_ledger_${bizId}`, next);
    if (user && !activeProfile.isDemo) {
      void deleteLedgerEntryFromFirestore(bizId, entryId).catch(() => {
        showToast('Removed locally — cloud delete will retry');
      });
    }
    showToast('Ledger entry removed');
  };

  const handleApplyLedgerTotals = (totals: {
    monthlyRevenue: number | null;
    monthlyOperatingExpenses: number | null;
    monthlyRent: number | null;
    employeeExpenses: number | null;
    monthlyMarketingBudget: number | null;
    otherOperatingCosts: number | null;
  }) => {
    if (!activeProfile) return;
    persistProfileChange({
      ...activeProfile,
      ...totals,
      financialLedger: activeLedger,
    });
    showToast('Synced ledger monthly averages to Financial Baseline');
  };

  // --- Customer Voice Feedback Handlers ---
  const handleAddFeedbackBatch = (records: CustomerFeedbackRecord[]) => {
    if (!activeProfile || records.length === 0) return;
    const bizId = activeProfile.id;
    const existing = feedbackMap[bizId] ?? [];
    const normalized = records.map((r) => ({ ...r, businessId: bizId }));
    const next = [...normalized, ...existing];
    setFeedbackMap((prev) => ({ ...prev, [bizId]: next }));
    saveLocalArray(`localbiz_ai_feedback_${bizId}`, next);
    if (user && !activeProfile.isDemo) {
      void Promise.all(
        normalized.map((rec) => upsertFeedbackRecordToFirestore(user.uid, bizId, rec))
      ).catch(() => {
        showToast('Feedback saved locally — cloud sync will retry');
      });
    }
    showToast(`Added ${normalized.length} customer feedback record(s)`);
  };

  const handleUpdateFeedback = (record: CustomerFeedbackRecord) => {
    if (!activeProfile) return;
    const bizId = activeProfile.id;
    const normalized: CustomerFeedbackRecord = { ...record, businessId: bizId };
    const existing = feedbackMap[bizId] ?? [];
    const next = existing.some((r) => r.id === normalized.id)
      ? existing.map((r) => (r.id === normalized.id ? normalized : r))
      : [normalized, ...existing];
    setFeedbackMap((prev) => ({ ...prev, [bizId]: next }));
    saveLocalArray(`localbiz_ai_feedback_${bizId}`, next);
    if (user && !activeProfile.isDemo) {
      void upsertFeedbackRecordToFirestore(user.uid, bizId, normalized).catch(() => {
        showToast('Feedback updated locally — cloud sync will retry');
      });
    }
    showToast('Feedback record updated');
  };

  const handleDeleteFeedback = (id: string) => {
    if (!activeProfile) return;
    const bizId = activeProfile.id;
    const next = (feedbackMap[bizId] ?? []).filter((r) => r.id !== id);
    setFeedbackMap((prev) => ({ ...prev, [bizId]: next }));
    saveLocalArray(`localbiz_ai_feedback_${bizId}`, next);
    if (user && !activeProfile.isDemo) {
      void deleteFeedbackRecordFromFirestore(bizId, id).catch(() => {
        showToast('Deleted locally — cloud delete will retry');
      });
    }
    showToast('Feedback record deleted');
  };

  // --- Presence Content Draft Handlers ---
  const handleSaveDraft = (draft: ContentDraftRecord) => {
    if (!activeProfile) return;
    const bizId = activeProfile.id;
    const normalized: ContentDraftRecord = { ...draft, businessId: bizId };
    const existing = draftsMap[bizId] ?? [];
    const next = existing.some((d) => d.id === normalized.id)
      ? existing.map((d) => (d.id === normalized.id ? normalized : d))
      : [normalized, ...existing];
    setDraftsMap((prev) => ({ ...prev, [bizId]: next }));
    saveLocalArray(`localbiz_ai_drafts_${bizId}`, next);
    if (user && !activeProfile.isDemo) {
      void saveContentDraftToFirestore(user.uid, bizId, normalized).catch(() => {
        showToast('Draft saved locally — cloud sync will retry');
      });
    }
    showToast('Draft saved');
  };

  const handleDeleteDraft = (draftId: string) => {
    if (!activeProfile) return;
    const bizId = activeProfile.id;
    const next = (draftsMap[bizId] ?? []).filter((d) => d.id !== draftId);
    setDraftsMap((prev) => ({ ...prev, [bizId]: next }));
    saveLocalArray(`localbiz_ai_drafts_${bizId}`, next);
    if (user && !activeProfile.isDemo) {
      void deleteContentDraftFromFirestore(bizId, draftId).catch(() => {
        showToast('Deleted locally — cloud delete will retry');
      });
    }
    showToast('Draft deleted');
  };

  // --- Business Review Cadence Handler ---
  const handleSaveReview = (review: BusinessReviewRecord) => {
    if (!activeProfile) return;
    const bizId = activeProfile.id;
    const existing = reviewsMap[bizId] ?? [];
    const next = [review, ...existing.filter((r) => r.id !== review.id)];
    setReviewsMap((prev) => ({ ...prev, [bizId]: next }));
    saveLocalArray(`localbiz_ai_reviews_${bizId}`, next);
    if (user && !activeProfile.isDemo) {
      void saveBusinessReviewToFirestore(user.uid, bizId, review).catch(() => {
        showToast('Review saved locally — cloud sync will retry');
      });
    }
    showToast(`Saved ${review.periodType} business review`);
  };

  // --- Recommendation Decision & Consultant Deep-Link ---
  const handleUpdateRecommendationDecision = (recId: string, decision: RecommendationDecision) => {
    if (!activeProfile) return;
    const nextDecisions = {
      ...(activeProfile.recommendationDecisions ?? {}),
      [recId]: decision,
    };
    persistProfileChange({
      ...activeProfile,
      recommendationDecisions: nextDecisions,
    });
    const label =
      decision.status === 'accepted'
        ? 'Recommendation accepted'
        : decision.status === 'rejected'
          ? 'Recommendation marked not applicable'
          : 'Recommendation saved for later';
    showToast(label);
  };

  const handleAskConsultantFromRec = (rec: StrategicRecommendation) => {
    setAskPrefillPrompt(
      `Help me clarify and tailor Recommendation "${rec.title}": ${rec.recommendedAction} (Expected impact: ${rec.expectedImpact}; Cost estimate: ${rec.estimatedCost}). What should my first low-risk validation step be?`
    );
    setPage('ask');
  };

  const handleGoogleSignInFromWebsite = async () => {
    const signedUser = await signInWithGoogle();
    if (signedUser) {
      showToast('Signed in to LocalBiz AI');
      void trackProductEvent('user_signed_in', page, { userId: signedUser.uid });
      if (savedProfilesRef.current.length > 0) {
        setPage('dashboard');
      } else {
        setPage('onboarding');
      }
    }
  };

  const quotaBanner = gmpQuotaExceeded ? (
    <div className="sticky top-0 z-50 bg-amber-50 border-b border-amber-300 px-4 py-2.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
      <span>
        Google Maps demo quota exceeded. Wait briefly, reload later, or attach your own billing key (
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noreferrer"
          className="underline font-semibold"
        >
          Google Maps AI Studio Quota Guide
        </a>
        ).
      </span>
      <button
        type="button"
        onClick={() => setGmpQuotaExceeded(false)}
        className="px-2 py-0.5 rounded border border-amber-400/70 hover:bg-amber-100 font-medium cursor-pointer"
      >
        Dismiss
      </button>
    </div>
  ) : null;

  if (page === 'landing') {
    return (
      <>
        {quotaBanner}
        <LandingPage
          onStartAnalysis={handleStartNewAnalysis}
          onNavigate={(p) => setPage(p)}
          isAuthenticated={Boolean(user)}
          hasSavedProfile={Boolean(activeProfile)}
          onOpenDashboard={() => setPage('dashboard')}
          onOpenKpiTracker={() => setPage(activeProfile ? 'kpis' : 'onboarding')}
          onLoadSampleDemo={handleLoadSampleDemo}
        />
      </>
    );
  }

  if (COMMERCIAL_SUBPAGES.has(page)) {
    return (
      <>
        {quotaBanner}
        <CommercialPages
          page={
            page as
              | 'product'
              | 'solutions'
              | 'industries'
              | 'how-it-works'
              | 'pricing'
              | 'about'
              | 'contact'
              | 'signin'
              | 'get-started'
          }
          onNavigate={(p) => setPage(p)}
          isAuthenticated={Boolean(user)}
          hasSavedProfile={Boolean(activeProfile)}
          currentPlanId={plan.id}
          userEmail={user?.email}
          authError={authError}
          onGoogleSignIn={handleGoogleSignInFromWebsite}
          onOpenWorkspace={() => setPage(activeProfile ? 'dashboard' : 'onboarding')}
          onStartQuickSetup={handleStartNewAnalysis}
          onLoadSampleDemo={handleLoadSampleDemo}
        />
      </>
    );
  }

  if (page === 'onboarding') {
    return (
      <>
        {quotaBanner}
        <QuickOnboardingPage
          onCompleteQuickSetup={(p) =>
            handleSubmitProfile(
              p,
              `Preliminary report ready for ${p.businessName} — researching local competitors`,
              true
            )
          }
          onOpenFullForm={handleOpenFullForm}
          onCancel={() => setPage('landing')}
          onLoadSampleDemo={handleLoadSampleDemo}
        />
      </>
    );
  }

  if (page === 'form') {
    return (
      <>
        {quotaBanner}
        <BusinessFormPage
          initialProfile={isEditingExisting ? activeProfile : null}
          isEditingExisting={isEditingExisting}
          onSubmitProfile={(p) =>
            handleSubmitProfile(
              p,
              'Full business analysis updated',
              !p.discoveredResearch?.connected
            )
          }
          onCancel={() => setPage(isEditingExisting && activeProfile ? 'dashboard' : 'landing')}
        />
      </>
    );
  }

  // Allow Account Settings, Data Connections, or Admin Console even before creating a business profile
  if ((page === 'account' || page === 'connections' || page === 'admin') && (!activeProfile || !analysis)) {
    const fallbackProfile = activeProfile ?? URBAN_THREADS_DEMO;
    return (
      <>
        {quotaBanner}
        <WorkspaceLayout
          activePage={page}
          activeProfile={fallbackProfile}
          savedProfiles={savedProfiles}
          isResearching={false}
          toastMessage={toastMessage}
          onNavigate={(p) => setPage(p)}
          onSelectProfile={handleSelectProfile}
          onCreateNew={handleStartNewAnalysis}
          onEditCurrent={handleEditCurrent}
          onDeleteProfile={handleDeleteProfile}
          onResetAll={handleResetAll}
        >
          <Suspense fallback={<ModuleSkeleton />}>
            {page === 'account' && (
              <AccountSettingsPage
                savedProfiles={savedProfiles}
                onNavigate={(p) => setPage(p)}
                onResetAllData={handleResetAll}
              />
            )}
            {page === 'connections' && <DataConnectionsPage onBack={() => setPage('account')} />}
            {page === 'admin' && <AdminConsolePage />}
          </Suspense>
        </WorkspaceLayout>
      </>
    );
  }

  if (!activeProfile || !analysis) {
    return (
      <>
        {quotaBanner}
        <LandingPage
          onStartAnalysis={handleStartNewAnalysis}
          onNavigate={(p) => setPage(p)}
          isAuthenticated={Boolean(user)}
          hasSavedProfile={false}
          onOpenDashboard={() => setPage('dashboard')}
          onOpenKpiTracker={handleStartNewAnalysis}
          onLoadSampleDemo={handleLoadSampleDemo}
        />
      </>
    );
  }

  const HUB_TABS: Array<{
    pages: AppPage[];
    hubLabel: string;
    tabs: Array<{ page: AppPage; label: string }>;
  }> = [
    {
      pages: ['financials', 'kpis', 'swot', 'reviews'],
      hubLabel: 'Understand My Business',
      tabs: [
        { page: 'financials', label: 'Finances & Ledger' },
        { page: 'kpis', label: 'Monthly Revenue (KPIs)' },
        { page: 'swot', label: 'SWOT Matrix' },
        { page: 'reviews', label: 'Weekly & Monthly Reviews' },
      ],
    },
    {
      pages: ['competitors', 'opportunities', 'presence'],
      hubLabel: 'Explore My Market',
      tabs: [
        { page: 'competitors', label: 'Nearby Competitors' },
        { page: 'opportunities', label: 'Growth Opportunities' },
        { page: 'presence', label: 'Online Listing Check' },
      ],
    },
    {
      pages: ['voice', 'customers', 'marketing'],
      hubLabel: 'Understand My Customers',
      tabs: [
        { page: 'voice', label: 'Customer Feedback' },
        { page: 'customers', label: 'Customer Segments' },
        { page: 'marketing', label: 'Marketing Channels' },
      ],
    },
    {
      pages: ['recommendations', 'roadmap', 'simulator', 'comparison'],
      hubLabel: 'Improve My Business',
      tabs: [
        { page: 'recommendations', label: 'Practical Recommendations' },
        { page: 'roadmap', label: 'Action Plan & Tasks' },
        { page: 'simulator', label: 'What-If Simulator' },
        { page: 'comparison', label: 'Before vs. After' },
      ],
    },
  ];
  const activeHubGroup = HUB_TABS.find((g) => g.pages.includes(page));

  const workspaceContent = (
    <WorkspaceLayout
      activePage={page}
      activeProfile={activeProfile}
      savedProfiles={savedProfiles}
      isResearching={isResearching}
      toastMessage={toastMessage}
      onNavigate={(p) => setPage(p)}
      onSelectProfile={handleSelectProfile}
      onCreateNew={handleStartNewAnalysis}
      onEditCurrent={handleEditCurrent}
      onDeleteProfile={handleDeleteProfile}
      onResetAll={handleResetAll}
    >
      {activeHubGroup && (
        <div className="mb-5 bg-white border border-[#E7E9EE] rounded-[12px] p-1.5 flex flex-wrap items-center gap-1 elevation-1">
          {activeHubGroup.tabs.map((t) => {
            const isActiveTab = page === t.page;
            return (
              <button
                key={t.page}
                type="button"
                onClick={() => setPage(t.page)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-[8px] transition-colors whitespace-nowrap cursor-pointer ${
                  isActiveTab
                    ? 'bg-[#10131B] text-white'
                    : 'text-[#727987] hover:text-[#10131B] hover:bg-[#F5F6F8]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      )}

      {page === 'dashboard' && (
        <DashboardOverview
          profile={activeProfile}
          analysis={analysis}
          isResearching={isResearching}
          onRunResearch={(forceRefresh) =>
            void runCompetitorResearchForProfile(activeProfile, forceRefresh)
          }
          onNavigate={(p) => setPage(p)}
          onSaveProfileUpdate={handleSaveProgressiveUpdate}
          executionTaskStats={executionTaskStats}
        />
      )}

      <Suspense fallback={<ModuleSkeleton />}>
        {(page === 'section-business' ||
          page === 'section-market' ||
          page === 'section-customers' ||
          page === 'section-growth' ||
          page === 'section-reports' ||
          page === 'section-settings') && (
          <SectionLandingPage
            sectionPage={page}
            profile={activeProfile}
            analysis={analysis}
            onNavigate={(p) => setPage(p)}
          />
        )}

        {page === 'connections' && <DataConnectionsPage onBack={() => setPage('account')} />}

        {page === 'swot' && <SwotPage profile={activeProfile} swot={analysis.swot} />}

        {page === 'marketing' && (
          <MarketingPage profile={activeProfile} strategy={analysis.marketingStrategy} />
        )}

        {page === 'financials' && (
          <FinancialInsightsPage
            profile={activeProfile}
            analysis={analysis}
            onEditFinancials={() => setPage('dashboard')}
            ledgerEntries={activeLedger}
            onUpsertLedgerEntry={handleUpsertLedgerEntry}
            onAddLedgerBatch={handleAddLedgerBatch}
            onDeleteLedgerEntry={handleDeleteLedgerEntry}
            onApplyLedgerTotals={handleApplyLedgerTotals}
          />
        )}

        {page === 'simulator' && (
          <GrowthSimulatorPage
            profile={activeProfile}
            analysis={analysis}
            onAddExpenses={() => setPage('dashboard')}
          />
        )}

        {page === 'comparison' && (
          <BeforeAfterPage profile={activeProfile} analysis={analysis} />
        )}

        {page === 'customers' && (
          <CustomerAnalysisPage
            profile={activeProfile}
            customerAnalysis={analysis.customerAnalysis}
          />
        )}

        {page === 'opportunities' && (
          <MarketOpportunitiesPage
            profile={activeProfile}
            analysis={analysis}
            onNavigate={(p) => setPage(p)}
          />
        )}

        {page === 'competitors' && (
          <CompetitorsPage
            profile={activeProfile}
            analysis={analysis}
            synthesis={analysis.competitorSynthesis}
            mapsApiKey={mapsApiKey}
            isResearching={isResearching}
            onRunResearch={(forceRefresh) =>
              void runCompetitorResearchForProfile(activeProfile, forceRefresh)
            }
            onSaveResearchState={handleSaveAreaResearchState}
            onUpdateCompetitors={handleUpdateCompetitors}
          />
        )}

        {page === 'presence' && (
          <PresenceHubPage
            profile={activeProfile}
            drafts={activeDrafts}
            onSaveProfile={handleSaveProgressiveUpdate}
            onSaveDraft={handleSaveDraft}
            onDeleteDraft={handleDeleteDraft}
          />
        )}

        {page === 'voice' && (
          <CustomerVoicePage
            profile={activeProfile}
            feedbackRecords={activeFeedback}
            onAddFeedbackBatch={handleAddFeedbackBatch}
            onUpdateFeedback={handleUpdateFeedback}
            onDeleteFeedback={handleDeleteFeedback}
          />
        )}

        {page === 'reviews' && (
          <BusinessReviewPage
            profile={activeProfile}
            analysis={analysis}
            executionTasks={activeExecutionTasks}
            reviews={activeReviews}
            onSaveReview={handleSaveReview}
            onNavigate={(p) => setPage(p)}
          />
        )}

        {page === 'recommendations' && (
          <StrategicRecommendationsPage
            profile={activeProfile}
            recommendations={analysis.topStrategicRecommendations}
            convertedRecommendationIds={convertedRecommendationIds}
            onConvertToTask={handleConvertRecommendationToTask}
            onUpdateDecision={handleUpdateRecommendationDecision}
            onAskConsultant={handleAskConsultantFromRec}
          />
        )}

        {page === 'roadmap' && (
          <RoadmapPage
            profile={activeProfile}
            roadmapTasks={analysis.roadmap}
            executionTasks={activeExecutionTasks}
            onUpsertTask={handleUpsertExecutionTask}
            onDeleteTask={handleDeleteExecutionTask}
            onToggleBaselineTask={handleToggleRoadmapTask}
          />
        )}

        {page === 'kpis' && (
          <KpiTrackingPage
            profile={activeProfile}
            analysis={analysis}
            onUpdateKpiHistory={handleUpdateKpiHistory}
          />
        )}

        {page === 'ask' && (
          <AskLocalBizPage
            profile={activeProfile}
            analysis={analysis}
            executionTasks={activeExecutionTasks}
            onConvertAdviceToTask={handleConvertAdviceToTask}
            initialPrefillPrompt={askPrefillPrompt}
            onClearPrefill={() => setAskPrefillPrompt(null)}
          />
        )}

        {page === 'report' && <ReportPreviewPage profile={activeProfile} analysis={analysis} />}

        {page === 'account' && (
          <AccountSettingsPage
            savedProfiles={savedProfiles}
            onNavigate={(p) => setPage(p)}
            onResetAllData={handleResetAll}
          />
        )}

        {page === 'admin' && <AdminConsolePage />}
      </Suspense>
    </WorkspaceLayout>
  );

  return (
    <>
      {quotaBanner}
      {mapsApiKey ? (
        <APIProvider apiKey={mapsApiKey} language="en" region="IN">
          {workspaceContent}
        </APIProvider>
      ) : (
        workspaceContent
      )}
    </>
  );
}
