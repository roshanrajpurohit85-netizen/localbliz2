import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { Skeleton } from './components/ds';
import { PageTransition } from './components/motion';
import { useAuth } from './contexts/AuthContext';
import { URBAN_THREADS_DEMO } from './data/demoBusiness';
import { runBusinessAnalysis } from './engine/businessAnalysisEngine';
import { AppLocale, getSavedLocale, saveLocale } from './i18n/strings';
import {
  appPageToPath,
  ParsedRoute,
  parsePathname,
  rememberTab,
  routeToPath,
} from './routing/routes';
import {
  deleteBusinessFromFirestore,
  deleteContentDraftFromFirestore,
  deleteExecutionTaskFromFirestore,
  deleteFeedbackRecordFromFirestore,
  deleteLedgerEntryFromFirestore,
  loadExecutionTasks,
  loadSubcollectionDocs,
  loadUserBusinesses,
  saveBusinessToFirestore,
  saveContentDraftToFirestore,
  syncKpiRecordToFirestore,
  trackProductEvent,
  updateUserAccountUsage,
  upsertExecutionTask,
  upsertFeedbackRecordToFirestore,
  upsertLedgerEntryToFirestore,
} from './services/firestoreSaasService';
import type {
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
import type { SmartEntryCommitPayload } from './components/smart-entry/SmartEntryPage';

const DashboardOverview = lazy(() =>
  import('./components/DashboardOverview').then((m) => ({ default: m.DashboardOverview }))
);
const DesignSystemPage = lazy(() =>
  import('./components/DesignSystemPage').then((m) => ({ default: m.DesignSystemPage }))
);
const LandingPage = lazy(() =>
  import('./components/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const QuickOnboardingPage = lazy(() =>
  import('./components/QuickOnboardingPage').then((m) => ({ default: m.QuickOnboardingPage }))
);
const PublicInfoPage = lazy(() =>
  import('./components/website/PublicInfoPage').then((m) => ({ default: m.PublicInfoPage }))
);
const MyBusinessSection = lazy(() =>
  import('./components/MyBusinessSection').then((m) => ({ default: m.MyBusinessSection }))
);
const MyMarketSection = lazy(() =>
  import('./components/MyMarketSection').then((m) => ({ default: m.MyMarketSection }))
);
const AskLocalBizPage = lazy(() =>
  import('./components/AskLocalBizPage').then((m) => ({ default: m.AskLocalBizPage }))
);
const ActionsPage = lazy(() =>
  import('./components/ActionsPage').then((m) => ({ default: m.ActionsPage }))
);
const SettingsSection = lazy(() =>
  import('./components/SettingsSection').then((m) => ({ default: m.SettingsSection }))
);
const AdminConsolePage = lazy(() =>
  import('./components/AdminConsolePage').then((m) => ({ default: m.AdminConsolePage }))
);
const SmartEntryPage = lazy(() =>
  import('./components/smart-entry/SmartEntryPage').then((m) => ({ default: m.SmartEntryPage }))
);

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

function ModuleSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-24 w-full" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    </div>
  );
}

function AppInner() {
  const { user, plan, isAdmin, authError, signInWithGoogle } = useAuth();

  const [savedProfiles, setSavedProfiles] = useState<BusinessProfile[]>(() => loadSavedProfiles());
  const [activeProfileId, setActiveIdState] = useState<string | null>(() => {
    const storedId = getActiveProfileId();
    const profiles = loadSavedProfiles();
    if (storedId && profiles.some((p) => p.id === storedId)) return storedId;
    return profiles[0]?.id ?? null;
  });

  // Session-only map keeping active Google review snippets in memory without persistence
  const [sessionResearchMap, setSessionResearchMap] = useState<
    Record<string, CompetitorResearchState>
  >({});
  const [executionTasksMap, setExecutionTasksMap] = useState<Record<string, ExecutionTask[]>>({});
  const [ledgerMap, setLedgerMap] = useState<Record<string, FinancialLedgerEntry[]>>({});
  const [feedbackMap, setFeedbackMap] = useState<Record<string, CustomerFeedbackRecord[]>>({});
  const [draftsMap, setDraftsMap] = useState<Record<string, ContentDraftRecord[]>>({});
  const [, setReviewsMap] = useState<Record<string, BusinessReviewRecord[]>>({});
  const [askPrefillPrompt, setAskPrefillPrompt] = useState<string | null>(null);

  const [locale, setLocale] = useState<AppLocale>(() => getSavedLocale());
  const [route, setRoute] = useState<ParsedRoute>(() =>
    parsePathname(typeof window !== 'undefined' ? window.location.pathname : '/')
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [researchingIds, setResearchingIds] = useState<Record<string, boolean>>({});
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState<boolean>(() =>
    typeof window !== 'undefined' ? Boolean(window.__gmpQuotaExceeded) : false
  );

  const savedProfilesRef = useRef(savedProfiles);
  savedProfilesRef.current = savedProfiles;

  const routeKindRef = useRef(route.kind);
  routeKindRef.current = route.kind;

  const mapsApiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();

  const handleToggleLocale = (next: AppLocale) => {
    setLocale(next);
    saveLocale(next);
  };

  const navigatePath = useCallback((rawPath: string, replace = false) => {
    const parsed = parsePathname(rawPath);
    const canonical = routeToPath(parsed);
    const kindChanged = parsed.kind !== routeKindRef.current;
    if (parsed.kind === 'my-business') rememberTab('my-business', parsed.tab);
    if (parsed.kind === 'my-market') rememberTab('my-market', parsed.tab);
    if (parsed.kind === 'settings') rememberTab('settings', parsed.tab);

    setRoute(parsed);
    if (typeof window !== 'undefined' && window.location.pathname !== canonical) {
      if (replace) window.history.replaceState(null, '', canonical);
      else window.history.pushState(null, '', canonical);
    }
    if (typeof window !== 'undefined' && kindChanged) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const navigateLegacyPage = useCallback(
    (page: AppPage) => navigatePath(appPageToPath(page)),
    [navigatePath]
  );

  useEffect(() => {
    const onPopState = () => {
      const parsed = parsePathname(window.location.pathname);
      setRoute(parsed);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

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

      const merged = [
        ...cloudBusinesses,
        ...localDemo.filter((d) => !cloudBusinesses.some((c) => c.id === d.id)),
      ];
      setSavedProfiles(merged);
      setActiveIdState((prev) =>
        prev && merged.some((p) => p.id === prev) ? prev : merged[0]?.id ?? null
      );
    };

    void syncCloudBusinesses();
    return () => {
      active = false;
    };
  }, [user, plan.entitlements.maxBusinesses]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3400);
  }, []);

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
    return {
      ...baseProfile,
      ...(sessionRes ? { discoveredResearch: sessionRes } : {}),
      ...(ledger !== undefined ? { financialLedger: ledger } : {}),
      ...(feedback !== undefined ? { customerFeedback: feedback } : {}),
      ...(drafts !== undefined ? { contentDrafts: drafts } : {}),
    };
  }, [baseProfile, sessionResearchMap, ledgerMap, feedbackMap, draftsMap]);

  // Load subcollections for active business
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
          [bizId]:
            docs.ledger.length > 0
              ? docs.ledger
              : loadLocalArray<FinancialLedgerEntry>(`localbiz_ai_ledger_${bizId}`),
        }));
        setFeedbackMap((prev) => ({
          ...prev,
          [bizId]:
            docs.feedback.length > 0
              ? docs.feedback
              : loadLocalArray<CustomerFeedbackRecord>(`localbiz_ai_feedback_${bizId}`),
        }));
        setDraftsMap((prev) => ({
          ...prev,
          [bizId]:
            docs.drafts.length > 0
              ? docs.drafts
              : loadLocalArray<ContentDraftRecord>(`localbiz_ai_drafts_${bizId}`),
        }));
        setReviewsMap((prev) => ({ ...prev, [bizId]: docs.reviews }));
      } else {
        const localTasks = loadLocalArray<ExecutionTask>(`localbiz_ai_tasks_${bizId}`);
        const localLedger = loadLocalArray<FinancialLedgerEntry>(`localbiz_ai_ledger_${bizId}`);
        const localFeedback = loadLocalArray<CustomerFeedbackRecord>(`localbiz_ai_feedback_${bizId}`);
        const localDrafts = loadLocalArray<ContentDraftRecord>(`localbiz_ai_drafts_${bizId}`);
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
    () =>
      activeProfile ? feedbackMap[activeProfile.id] ?? activeProfile.customerFeedback ?? [] : [],
    [activeProfile, feedbackMap]
  );
  const activeDrafts = useMemo(
    () => (activeProfile ? draftsMap[activeProfile.id] ?? activeProfile.contentDrafts ?? [] : []),
    [activeProfile, draftsMap]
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

  const persistProfileChange = (updated: BusinessProfile) => {
    const withTimestamp: BusinessProfile = { ...updated, updatedAt: new Date().toISOString() };
    const nextLocalList = upsertSavedProfile(withTimestamp);
    if (user) {
      setSavedProfiles((prev) => {
        const exists = prev.some((p) => p.id === withTimestamp.id);
        return exists
          ? prev.map((p) => (p.id === withTimestamp.id ? withTimestamp : p))
          : [withTimestamp, ...prev];
      });
      if (!withTimestamp.isDemo) {
        void saveBusinessToFirestore(user.uid, withTimestamp).catch(() => {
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
    setSessionResearchMap((prev) => ({ ...prev, [activeProfile.id]: research }));
    persistProfileChange({ ...activeProfile, ...updatedProfilePatch, discoveredResearch: research });
    showToast(
      research.connected
        ? `Found ${research.competitors.length} nearby business(es)`
        : 'Competitor view updated'
    );
  };

  const runCompetitorResearchForProfile = async (
    targetProfile: BusinessProfile,
    forceRefresh = false
  ) => {
    if (!targetProfile.location.trim() || !targetProfile.category) return;
    setResearchingIds((prev) => ({ ...prev, [targetProfile.id]: true }));
    try {
      const res = await fetch('/api/places/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: targetProfile.businessName,
          category: targetProfile.category,
          query: targetProfile.location,
          keyword: targetProfile.searchKeywords,
          scopeMode: 'bounds',
          forceRefresh,
          includeOutsideNearest: true,
        }),
      });
      const payload = (await res.json()) as CompetitorResearchState & { ok?: boolean; error?: string };
      const latest = savedProfilesRef.current.find((p) => p.id === targetProfile.id) ?? targetProfile;
      if (res.ok && payload.ok !== false) {
        persistProfileChange({
          ...latest,
          ...(payload.resolvedLocation ? { locationCoords: payload.resolvedLocation.center } : {}),
          discoveredResearch: payload,
        });
        const areaName = payload.resolvedLocation?.name || targetProfile.location;
        showToast(
          payload.competitors.length > 0
            ? `Found ${payload.competitors.length} listing(s) inside ${areaName}`
            : `No listings found inside ${areaName}`
        );
      } else {
        showToast(payload.error || 'Could not search this area right now');
      }
    } catch {
      showToast('Directory lookup service could not be reached');
    } finally {
      setResearchingIds((prev) => ({ ...prev, [targetProfile.id]: false }));
    }
  };

  const handleStartNewAnalysis = () => {
    const ownedCount = savedProfiles.filter((p) => !p.isDemo).length;
    if (user && !isAdmin && ownedCount >= plan.entitlements.maxBusinesses) {
      showToast(
        `${plan.name} plan includes up to ${plan.entitlements.maxBusinesses} business profile(s).`
      );
      navigatePath('/settings/account');
      return;
    }
    navigatePath('/onboarding');
  };

  const handleLoadSampleDemo = () => {
    const sampleProfile: BusinessProfile = {
      ...URBAN_THREADS_DEMO,
      updatedAt: new Date().toISOString(),
    };
    const nextList = upsertSavedProfile(sampleProfile);
    if (user) {
      setSavedProfiles((prev) => [...prev.filter((p) => p.id !== sampleProfile.id), sampleProfile]);
    } else {
      setSavedProfiles(nextList);
    }
    setActiveProfileId(sampleProfile.id);
    setActiveIdState(sampleProfile.id);
    navigatePath('/home');
    showToast('Loaded sample shop: Urban Threads (fictional data)');
    void trackProductEvent('sample_demo_loaded', 'landing', {
      userId: user?.uid,
      planId: plan.id,
      category: sampleProfile.category,
    });
  };

  const handleRemoveSampleData = () => {
    const demoProfiles = savedProfiles.filter((p) => p.isDemo);
    for (const d of demoProfiles) {
      deleteSavedProfile(d.id);
    }
    const remaining = savedProfiles.filter((p) => !p.isDemo);
    setSavedProfiles(remaining);
    const nextId = remaining[0]?.id ?? null;
    setActiveIdState(nextId);
    if (nextId) setActiveProfileId(nextId);
    else navigatePath('/');
    showToast('Sample data removed');
  };

  const handleSubmitProfile = (
    profile: BusinessProfile,
    msg = 'Business profile saved',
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
      showToast(`${plan.name} plan limit reached (${plan.entitlements.maxBusinesses} business).`);
      navigatePath('/settings/account');
      return;
    }

    persistProfileChange(profile);
    setActiveProfileId(profile.id);
    setActiveIdState(profile.id);
    navigatePath('/home');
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

  const handleLogMonthlyKpi = (record: MonthlyKpiRecord, updatedProfile: BusinessProfile) => {
    persistProfileChange(updatedProfile);
    if (user && !updatedProfile.isDemo) {
      void syncKpiRecordToFirestore(user.uid, updatedProfile.id, record).catch(() => {
        showToast('Saved locally — cloud sync will retry');
      });
    }
    showToast(`Saved ${record.monthLabel} numbers`);
  };

  const handleSelectProfile = (id: string) => {
    setActiveProfileId(id);
    setActiveIdState(id);
  };

  const handleResetAll = () => {
    if (user) {
      for (const p of savedProfiles.filter((x) => !x.isDemo)) {
        void deleteBusinessFromFirestore(p.id).catch(() => undefined);
      }
    }
    resetAllLocalBizData();
    setSavedProfiles([]);
    setSessionResearchMap({});
    setExecutionTasksMap({});
    setLedgerMap({});
    setFeedbackMap({});
    setDraftsMap({});
    setReviewsMap({});
    setActiveIdState(null);
    navigatePath('/');
    showToast('Workspace data cleared');
  };

  const handleClearBusinessMemory = () => {
    if (!activeProfile) return;
    persistProfileChange({ ...activeProfile, recommendationDecisions: {} });
    showToast('Business memory cleared');
  };

  const handleUpdateCompetitors = (competitors: CompetitorEntry[]) => {
    if (!activeProfile) return;
    persistProfileChange({ ...activeProfile, competitors });
    showToast('Competitor notes updated');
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

    setExecutionTasksMap((prev) => ({ ...prev, [activeProfile.id]: nextTasks }));
    saveLocalArray(`localbiz_ai_tasks_${activeProfile.id}`, nextTasks);
    if (user && !activeProfile.isDemo) {
      void upsertExecutionTask(user.uid, activeProfile.id, normalized).catch(() => {
        showToast('Saved task locally — cloud sync will retry');
      });
    }
    showToast('Task saved');
  };

  const handleDeleteExecutionTask = (taskId: string) => {
    if (!activeProfile) return;
    const nextTasks = (executionTasksMap[activeProfile.id] ?? []).filter((t) => t.id !== taskId);
    setExecutionTasksMap((prev) => ({ ...prev, [activeProfile.id]: nextTasks }));
    saveLocalArray(`localbiz_ai_tasks_${activeProfile.id}`, nextTasks);
    if (user && !activeProfile.isDemo) {
      void deleteExecutionTaskFromFirestore(activeProfile.id, taskId).catch(() => undefined);
    }
    showToast('Task removed');
  };

  const handleConvertRecommendationToTask = (rec: StrategicRecommendation) => {
    if (!activeProfile) return;
    if (convertedRecommendationIds.includes(rec.id)) {
      showToast('This recommendation is already in your tasks');
      return;
    }
    handleUpsertExecutionTask({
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
      notes: rec.costAssumptions,
      sourceModule: 'Recommendations',
      sourceRecommendationId: rec.id,
    });
  };

  const handleConvertAdviceToTask = (adviceContent: string, matchedTopic?: string) => {
    if (!activeProfile) return;
    const cleanLine = adviceContent
      .split('\n')
      .map((l) => l.replace(/^[\s•\-*#\d.]+/, '').trim())
      .find((l) => l.length >= 16);
    handleUpsertExecutionTask({
      id: `task-adv-${Date.now()}`,
      businessId: activeProfile.id,
      ownerId: user?.uid || 'local',
      title: (cleanLine || matchedTopic || 'Assistant action item').slice(0, 120),
      objective: 'Created from Assistant reply',
      description: adviceContent.slice(0, 500),
      horizon: 'medium',
      priority: 'High',
      status: 'Not Started',
      deadline: '',
      estimatedCost: 'Check before spend',
      estimatedEffort: 'Owner review',
      kpi: 'Check next monthly KPI update',
      notes: '',
      sourceModule: 'Assistant',
    });
  };

  const handleCreateTaskFromTopic = (topic: string, action: string) => {
    if (!activeProfile) return;
    handleUpsertExecutionTask({
      id: `task-fb-${Date.now()}`,
      businessId: activeProfile.id,
      ownerId: user?.uid || 'local',
      title: `Improve ${topic.toLowerCase()}`,
      objective: `Customer feedback theme: ${topic}`,
      description: action,
      horizon: 'short',
      priority: 'High',
      status: 'Not Started',
      deadline: '',
      estimatedCost: 'Low / internal',
      estimatedEffort: '1–2 weeks',
      kpi: `Fewer negative remarks about ${topic.toLowerCase()}`,
      notes: '',
      sourceModule: 'Customers',
    });
  };

  // Ledger handlers
  const handleUpsertLedgerEntry = (entry: FinancialLedgerEntry) => {
    if (!activeProfile) return;
    const bizId = activeProfile.id;
    const normalized = { ...entry, businessId: bizId };
    const existing = ledgerMap[bizId] ?? [];
    const next = existing.some((e) => e.id === normalized.id)
      ? existing.map((e) => (e.id === normalized.id ? normalized : e))
      : [normalized, ...existing];
    setLedgerMap((prev) => ({ ...prev, [bizId]: next }));
    saveLocalArray(`localbiz_ai_ledger_${bizId}`, next);
    if (user && !activeProfile.isDemo) {
      void upsertLedgerEntryToFirestore(user.uid, bizId, normalized).catch(() => undefined);
    }
    showToast('Entry saved');
  };

  const handleDeleteLedgerEntry = (entryId: string) => {
    if (!activeProfile) return;
    const bizId = activeProfile.id;
    const next = (ledgerMap[bizId] ?? []).filter((e) => e.id !== entryId);
    setLedgerMap((prev) => ({ ...prev, [bizId]: next }));
    saveLocalArray(`localbiz_ai_ledger_${bizId}`, next);
    if (user && !activeProfile.isDemo) {
      void deleteLedgerEntryFromFirestore(bizId, entryId).catch(() => undefined);
    }
    showToast('Entry removed');
  };

  const handleSmartEntryCommit = (payload: SmartEntryCommitPayload) => {
    if (!activeProfile) return;
    const bizId = activeProfile.id;

    if (payload.ledgerEntries.length > 0) {
      const existing = ledgerMap[bizId] ?? [];
      const normalized = payload.ledgerEntries.map((entry) => ({ ...entry, businessId: bizId }));
      const existingIds = new Set(normalized.map((e) => e.id));
      const next = [...normalized, ...existing.filter((e) => !existingIds.has(e.id))];
      setLedgerMap((prev) => ({ ...prev, [bizId]: next }));
      saveLocalArray(`localbiz_ai_ledger_${bizId}`, next);
      if (user && !activeProfile.isDemo) {
        void Promise.all(
          normalized.map((entry) => upsertLedgerEntryToFirestore(user.uid, bizId, entry))
        ).catch(() => {
          showToast('Saved locally — cloud sync will retry');
        });
      }
    }

    if (payload.syncMonthlySummary) {
      const { monthLabel, revenue, expenses } = payload.syncMonthlySummary;
      const kpis = activeProfile.kpiHistory || [];
      const record: MonthlyKpiRecord = {
        id: `kpi-${Date.now()}`,
        monthLabel,
        revenue,
        expenses,
        customers: null,
        marketingSpend: null,
        retentionRatePct: null,
        notes: 'Added via Smart Entry',
      };
      const existingIdx = kpis.findIndex(
        (k) => k.monthLabel.toLowerCase() === monthLabel.toLowerCase()
      );
      const nextKpis =
        existingIdx >= 0
          ? kpis.map((k, i) => (i === existingIdx ? { ...record, id: k.id } : k))
          : [...kpis, record];
      const latest = nextKpis[nextKpis.length - 1];
      const updatedProfile: BusinessProfile = {
        ...activeProfile,
        kpiHistory: nextKpis,
        monthlyRevenue: latest.revenue,
        monthlyOperatingExpenses: latest.expenses,
      };
      persistProfileChange(updatedProfile);
      if (user && !activeProfile.isDemo) {
        void syncKpiRecordToFirestore(user.uid, bizId, record).catch(() => undefined);
      }
    }

    if (payload.balanceSheet) {
      showToast('Balance sheet saved separately');
    } else if (payload.ledgerEntries.length > 0) {
      showToast(`Added ${payload.ledgerEntries.length} verified entries`);
    }
  };

  // Feedback handlers
  const handleAddFeedbackBatch = (records: CustomerFeedbackRecord[]) => {
    if (!activeProfile || records.length === 0) return;
    const bizId = activeProfile.id;
    const normalized = records.map((r) => ({ ...r, businessId: bizId }));
    const next = [...normalized, ...(feedbackMap[bizId] ?? [])];
    setFeedbackMap((prev) => ({ ...prev, [bizId]: next }));
    saveLocalArray(`localbiz_ai_feedback_${bizId}`, next);
    if (user && !activeProfile.isDemo) {
      void Promise.all(
        normalized.map((rec) => upsertFeedbackRecordToFirestore(user.uid, bizId, rec))
      ).catch(() => undefined);
    }
    showToast(`Added ${normalized.length} customer remark(s)`);
  };

  const handleUpdateFeedback = (record: CustomerFeedbackRecord) => {
    if (!activeProfile) return;
    const bizId = activeProfile.id;
    const normalized = { ...record, businessId: bizId };
    const existing = feedbackMap[bizId] ?? [];
    const next = existing.map((r) => (r.id === normalized.id ? normalized : r));
    setFeedbackMap((prev) => ({ ...prev, [bizId]: next }));
    saveLocalArray(`localbiz_ai_feedback_${bizId}`, next);
    if (user && !activeProfile.isDemo) {
      void upsertFeedbackRecordToFirestore(user.uid, bizId, normalized).catch(() => undefined);
    }
    showToast('Feedback updated');
  };

  const handleDeleteFeedback = (id: string) => {
    if (!activeProfile) return;
    const bizId = activeProfile.id;
    const next = (feedbackMap[bizId] ?? []).filter((r) => r.id !== id);
    setFeedbackMap((prev) => ({ ...prev, [bizId]: next }));
    saveLocalArray(`localbiz_ai_feedback_${bizId}`, next);
    if (user && !activeProfile.isDemo) {
      void deleteFeedbackRecordFromFirestore(bizId, id).catch(() => undefined);
    }
    showToast('Remark deleted');
  };

  // Draft handlers
  const handleSaveDraft = (draft: ContentDraftRecord) => {
    if (!activeProfile) return;
    const bizId = activeProfile.id;
    const normalized = { ...draft, businessId: bizId };
    const existing = draftsMap[bizId] ?? [];
    const next = existing.some((d) => d.id === normalized.id)
      ? existing.map((d) => (d.id === normalized.id ? normalized : d))
      : [normalized, ...existing];
    setDraftsMap((prev) => ({ ...prev, [bizId]: next }));
    saveLocalArray(`localbiz_ai_drafts_${bizId}`, next);
    if (user && !activeProfile.isDemo) {
      void saveContentDraftToFirestore(user.uid, bizId, normalized).catch(() => undefined);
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
      void deleteContentDraftFromFirestore(bizId, draftId).catch(() => undefined);
    }
    showToast('Draft deleted');
  };

  // Recommendation decision & Assistant prefill
  const handleUpdateRecommendationDecision = (recId: string, decision: RecommendationDecision) => {
    if (!activeProfile) return;
    persistProfileChange({
      ...activeProfile,
      recommendationDecisions: {
        ...(activeProfile.recommendationDecisions ?? {}),
        [recId]: decision,
      },
    });
    showToast(
      decision.status === 'rejected'
        ? 'Dismissed — we will avoid suggesting this'
        : 'Decision saved'
    );
  };

  const handleAskConsultantFromRec = (rec: StrategicRecommendation) => {
    setAskPrefillPrompt(
      `Help me tailor "${rec.title}": ${rec.recommendedAction}. What is the lowest-risk first step I can test this week?`
    );
    navigatePath('/assistant');
  };

  const handleGoogleSignIn = async () => {
    const signedUser = await signInWithGoogle();
    if (signedUser) {
      showToast('Signed in to LocalBiz AI');
      void trackProductEvent('user_signed_in', route.kind, { userId: signedUser.uid });
      navigatePath(savedProfilesRef.current.length > 0 ? '/home' : '/onboarding');
    }
  };

  const quotaBanner = gmpQuotaExceeded ? (
    <div className="sticky top-0 z-50 bg-[#FBF1E2] border-b border-[#F3D19C] px-4 py-2 text-[12px] text-[#8F5A16] flex flex-wrap items-center justify-between gap-2">
      <span>Google Maps demo quota exceeded. Your saved workspace data is safe; try map search again later.</span>
      <button
        type="button"
        onClick={() => setGmpQuotaExceeded(false)}
        className="underline font-semibold cursor-pointer"
      >
        Dismiss
      </button>
    </div>
  ) : null;

  const publicFallback = (
    <div className="min-h-screen bg-[#10131B] flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-3">
        <Skeleton className="h-8 w-40 bg-[#18243A]" />
        <Skeleton className="h-28 w-full bg-[#18243A]" />
      </div>
    </div>
  );

  // In-app /design showcase
  if (route.kind === 'design') {
    return (
      <>
        {quotaBanner}
        <Suspense fallback={<div className="p-8"><ModuleSkeleton /></div>}>
          <DesignSystemPage onBack={() => navigatePath(activeProfile ? '/home' : '/')} />
        </Suspense>
      </>
    );
  }

  // Public landing
  if (route.kind === 'landing') {
    return (
      <>
        {quotaBanner}
        <Suspense fallback={publicFallback}>
          <LandingPage
            onStartAnalysis={handleStartNewAnalysis}
            onNavigate={navigateLegacyPage}
            onNavigatePath={navigatePath}
            isAuthenticated={Boolean(user)}
            hasSavedProfile={Boolean(activeProfile)}
            onOpenDashboard={() => navigatePath(activeProfile ? '/home' : '/onboarding')}
            onLoadSampleDemo={handleLoadSampleDemo}
          />
        </Suspense>
      </>
    );
  }

  // Public info / legal / signin pages
  if (
    route.kind === 'pricing' ||
    route.kind === 'contact' ||
    route.kind === 'privacy' ||
    route.kind === 'terms' ||
    route.kind === 'data-sources' ||
    route.kind === 'signin'
  ) {
    return (
      <>
        {quotaBanner}
        <Suspense fallback={publicFallback}>
          <PublicInfoPage
            kind={route.kind}
            isAuthenticated={Boolean(user)}
            hasSavedProfile={Boolean(activeProfile)}
            currentPlanId={plan.id}
            userEmail={user?.email}
            authError={authError}
            onGoogleSignIn={handleGoogleSignIn}
            onNavigatePath={navigatePath}
            onStartQuickSetup={handleStartNewAnalysis}
            onOpenWorkspace={() => navigatePath(activeProfile ? '/home' : '/onboarding')}
            onLoadSampleDemo={handleLoadSampleDemo}
          />
        </Suspense>
      </>
    );
  }

  // Onboarding
  if (route.kind === 'onboarding') {
    return (
      <>
        {quotaBanner}
        <Suspense fallback={<div className="p-8"><ModuleSkeleton /></div>}>
          <QuickOnboardingPage
            onCompleteQuickSetup={(p) =>
              handleSubmitProfile(p, `Workspace ready for ${p.businessName}`, true)
            }
            onCancel={() => navigatePath(activeProfile ? '/home' : '/')}
            onLoadSampleDemo={handleLoadSampleDemo}
          />
        </Suspense>
      </>
    );
  }

  // Settings & Admin work even before creating a profile
  if ((route.kind === 'settings' || route.kind === 'admin') && (!activeProfile || !analysis)) {
    return (
      <>
        {quotaBanner}
        <WorkspaceLayout
          route={route}
          activeProfile={activeProfile}
          savedProfiles={savedProfiles}
          toastMessage={toastMessage}
          onDismissToast={() => setToastMessage(null)}
          locale={locale}
          onToggleLocale={handleToggleLocale}
          onNavigatePath={navigatePath}
          onSelectProfile={handleSelectProfile}
          onCreateNew={handleStartNewAnalysis}
        >
          <Suspense fallback={<ModuleSkeleton />}>
            {route.kind === 'settings' ? (
              <SettingsSection
                activeTab={route.tab}
                onChangeTab={(tab) => navigatePath(`/settings/${tab}`)}
                activeProfile={activeProfile}
                savedProfiles={savedProfiles}
                onSubmitProfile={(p) => handleSubmitProfile(p, 'Business profile saved', false)}
                onRemoveSampleData={handleRemoveSampleData}
                onResetAllData={handleResetAll}
                onNavigate={navigateLegacyPage}
                onNavigatePath={navigatePath}
              />
            ) : (
              <AdminConsolePage />
            )}
          </Suspense>
        </WorkspaceLayout>
      </>
    );
  }

  // Redirect to onboarding if trying to open a workspace route without any business
  if (!activeProfile || !analysis) {
    return (
      <>
        {quotaBanner}
        <Suspense fallback={publicFallback}>
          <LandingPage
            onStartAnalysis={handleStartNewAnalysis}
            onNavigate={navigateLegacyPage}
            onNavigatePath={navigatePath}
            isAuthenticated={Boolean(user)}
            hasSavedProfile={false}
            onOpenDashboard={handleStartNewAnalysis}
            onLoadSampleDemo={handleLoadSampleDemo}
          />
        </Suspense>
      </>
    );
  }

  const workspaceRouteKey = route.kind;

  const workspaceContent = (
    <WorkspaceLayout
      route={route}
      activeProfile={activeProfile}
      savedProfiles={savedProfiles}
      analysis={analysis}
      executionTasks={activeExecutionTasks}
      feedbackRecords={activeFeedback}
      toastMessage={toastMessage}
      onDismissToast={() => setToastMessage(null)}
      locale={locale}
      onToggleLocale={handleToggleLocale}
      onNavigatePath={navigatePath}
      onSelectProfile={handleSelectProfile}
      onCreateNew={handleStartNewAnalysis}
    >
      <AnimatePresence mode="wait" initial={false}>
        <PageTransition key={workspaceRouteKey}>
      <Suspense fallback={<ModuleSkeleton />}>
        {route.kind === 'home' && (
          <DashboardOverview
            profile={activeProfile}
            analysis={analysis}
            executionTasks={activeExecutionTasks}
            executionTaskStats={executionTaskStats}
            onNavigatePath={navigatePath}
            onStartRecommendation={handleConvertRecommendationToTask}
            onRemoveSampleData={activeProfile.isDemo ? handleRemoveSampleData : undefined}
            onLoadSampleDemo={handleLoadSampleDemo}
          />
        )}

        {route.kind === 'my-business' && (
          <MyBusinessSection
            activeTab={route.tab}
            onChangeTab={(tab) => navigatePath(`/my-business/${tab}`)}
            profile={activeProfile}
            analysis={analysis}
            ledgerEntries={activeLedger}
            onSaveProfileUpdate={handleSaveProgressiveUpdate}
            onLogMonthlyKpi={handleLogMonthlyKpi}
            onUpsertLedgerEntry={handleUpsertLedgerEntry}
            onDeleteLedgerEntry={handleDeleteLedgerEntry}
            onNavigatePath={navigatePath}
          />
        )}

        {route.kind === 'my-market' && (
          <MyMarketSection
            activeTab={route.tab}
            onChangeTab={(tab) => navigatePath(`/my-market/${tab}`)}
            profile={activeProfile}
            analysis={analysis}
            mapsApiKey={mapsApiKey}
            isResearching={isResearching}
            onRunResearch={(forceRefresh) =>
              void runCompetitorResearchForProfile(activeProfile, forceRefresh)
            }
            onSaveResearchState={handleSaveAreaResearchState}
            onUpdateCompetitors={handleUpdateCompetitors}
            feedbackRecords={activeFeedback}
            onAddFeedbackBatch={handleAddFeedbackBatch}
            onUpdateFeedback={handleUpdateFeedback}
            onDeleteFeedback={handleDeleteFeedback}
            drafts={activeDrafts}
            onSaveProfile={handleSaveProgressiveUpdate}
            onSaveDraft={handleSaveDraft}
            onDeleteDraft={handleDeleteDraft}
            onCreateTaskFromTopic={handleCreateTaskFromTopic}
            onNavigatePath={navigatePath}
          />
        )}

        {route.kind === 'assistant' && (
          <AskLocalBizPage
            profile={activeProfile}
            analysis={analysis}
            executionTasks={activeExecutionTasks}
            feedbackRecords={activeFeedback}
            onConvertAdviceToTask={handleConvertAdviceToTask}
            onClearBusinessMemory={handleClearBusinessMemory}
            initialPrefillPrompt={askPrefillPrompt}
            onClearPrefill={() => setAskPrefillPrompt(null)}
            onNavigatePath={navigatePath}
          />
        )}

        {route.kind === 'actions' && (
          <ActionsPage
            profile={activeProfile}
            analysis={analysis}
            executionTasks={activeExecutionTasks}
            convertedRecommendationIds={convertedRecommendationIds}
            onConvertToTask={handleConvertRecommendationToTask}
            onUpdateDecision={handleUpdateRecommendationDecision}
            onAskConsultant={handleAskConsultantFromRec}
            onUpsertTask={handleUpsertExecutionTask}
            onDeleteTask={handleDeleteExecutionTask}
            onNavigatePath={navigatePath}
          />
        )}

        {route.kind === 'smart-entry' && (
          <SmartEntryPage
            profile={activeProfile}
            ledgerEntries={activeLedger}
            onCommitSmartEntry={handleSmartEntryCommit}
            onNavigatePath={navigatePath}
          />
        )}

        {route.kind === 'settings' && (
          <SettingsSection
            activeTab={route.tab}
            onChangeTab={(tab) => navigatePath(`/settings/${tab}`)}
            activeProfile={activeProfile}
            savedProfiles={savedProfiles}
            onSubmitProfile={(p) =>
              handleSubmitProfile(p, 'Business profile updated', !p.discoveredResearch?.connected)
            }
            onRemoveSampleData={handleRemoveSampleData}
            onResetAllData={handleResetAll}
            onNavigate={navigateLegacyPage}
            onNavigatePath={navigatePath}
          />
        )}

        {route.kind === 'admin' && <AdminConsolePage />}
        </Suspense>
        </PageTransition>
      </AnimatePresence>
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

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppInner />
    </MotionConfig>
  );
}
