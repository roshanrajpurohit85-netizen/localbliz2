import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  limit,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  getCurrentMonthKey,
  getTodayKey,
  PlanId,
} from '../config/plans';
import {
  BusinessProfile,
  BusinessReviewRecord,
  ChatMessage,
  CommercialLeadRecord,
  ContentDraftRecord,
  CustomerFeedbackRecord,
  ExecutionTask,
  FieldSurveyObservation,
  FinancialLedgerEntry,
  MonthlyKpiRecord,
  ReportSnapshotRecord,
  UserAccountRecord,
} from '../types/business';
import { sanitizeResearchForStorage } from '../utils/storage';

export const ADMIN_EMAIL = 'roshanrajpurohit85@gmail.com';

export function makeSafeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix.replace(/[^a-zA-Z0-9_-]/g, '')}-${Date.now()}-${rand}`;
}

export function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120) || `id-${Date.now()}`;
}

export function isAdminUser(user: User | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );
}

/**
 * Ensures /users/{uid} exists with strict default plan 'free' on creation.
 */
export async function ensureUserAccountDoc(user: User): Promise<UserAccountRecord> {
  const userRef = doc(db, 'users', user.uid);
  const today = getTodayKey();
  const month = getCurrentMonthKey();

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data() as Record<string, unknown>;
      const aiChatsToday =
        data.lastUsageDate === today && typeof data.aiChatsToday === 'number'
          ? data.aiChatsToday
          : 0;
      const researchRunsThisMonth =
        data.usageMonthKey === month && typeof data.researchRunsThisMonth === 'number'
          ? data.researchRunsThisMonth
          : 0;

      return {
        uid: user.uid,
        email: String(data.email || user.email || ''),
        displayName: String(data.displayName || user.displayName || 'Business Owner'),
        planId:
          data.planId === 'growth' || data.planId === 'professional'
            ? data.planId
            : 'free',
        onboardingCompleted: Boolean(data.onboardingCompleted),
        aiChatsToday,
        lastUsageDate: today,
        researchRunsThisMonth,
        usageMonthKey: month,
      };
    }

    const newRecord = {
      uid: user.uid,
      email: (user.email || '').slice(0, 180),
      displayName: (user.displayName || 'Business Owner').slice(0, 120),
      planId: 'free' as PlanId,
      onboardingCompleted: false,
      aiChatsToday: 0,
      lastUsageDate: today,
      researchRunsThisMonth: 0,
      usageMonthKey: month,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(userRef, newRecord);

    return {
      uid: user.uid,
      email: newRecord.email,
      displayName: newRecord.displayName,
      planId: 'free',
      onboardingCompleted: false,
      aiChatsToday: 0,
      lastUsageDate: today,
      researchRunsThisMonth: 0,
      usageMonthKey: month,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
    return {
      uid: user.uid,
      email: user.email || '',
      displayName: user.displayName || 'Business Owner',
      planId: 'free',
      onboardingCompleted: false,
      aiChatsToday: 0,
      lastUsageDate: today,
      researchRunsThisMonth: 0,
      usageMonthKey: month,
    };
  }
}

export async function updateUserAccountUsage(
  uid: string,
  patch: Partial<
    Pick<
      UserAccountRecord,
      | 'displayName'
      | 'onboardingCompleted'
      | 'aiChatsToday'
      | 'lastUsageDate'
      | 'researchRunsThisMonth'
      | 'usageMonthKey'
    >
  >
): Promise<void> {
  const userRef = doc(db, 'users', uid);
  try {
    await updateDoc(userRef, {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

function cleanBusinessPayloadForFirestore(uid: string, profile: BusinessProfile) {
  const safeId = sanitizeId(profile.id);
  return {
    id: safeId,
    ownerId: uid,
    isDemo: Boolean(profile.isDemo),
    isQuickStart: Boolean(profile.isQuickStart),
    businessName: (profile.businessName || 'Untitled Business').slice(0, 140),
    category: (profile.category || 'Other').slice(0, 80),
    industry: (profile.industry || '').slice(0, 240),
    location: (profile.location || '').slice(0, 200),
    country: (profile.country || 'India').slice(0, 80),
    currencyCode: profile.currencyCode || 'INR',
    phone: (profile.phone || '').slice(0, 40),
    website: (profile.website || '').slice(0, 240),
    openingHours: (profile.openingHours || '').slice(0, 200),
    businessDescription: (profile.businessDescription || '').slice(0, 1500),
    servicesOffered: (profile.servicesOffered || []).slice(0, 30),
    brandTone: profile.brandTone || 'Warm & Local',
    ...(profile.presenceLastVerifiedAt
      ? { presenceLastVerifiedAt: profile.presenceLastVerifiedAt.slice(0, 40) }
      : {}),
    searchKeywords: (profile.searchKeywords || '').slice(0, 160),
    searchRadiusMeters: typeof profile.searchRadiusMeters === 'number' ? profile.searchRadiusMeters : 2000,
    locationCoords: profile.locationCoords ?? null,
    ownerPermittedFeedback: (profile.ownerPermittedFeedback || '').slice(0, 6000),
    yearsInOperation: profile.yearsInOperation ?? null,
    employees: profile.employees ?? null,
    businessType: (profile.businessType || 'Retail Storefront').slice(0, 80),
    monthlyRevenue: profile.monthlyRevenue ?? null,
    monthlyOperatingExpenses: profile.monthlyOperatingExpenses ?? null,
    monthlyMarketingBudget: profile.monthlyMarketingBudget ?? null,
    monthlyRent: profile.monthlyRent ?? null,
    employeeExpenses: profile.employeeExpenses ?? null,
    otherOperatingCosts: profile.otherOperatingCosts ?? null,
    marketingChannels: (profile.marketingChannels || []).slice(0, 12),
    socialMediaPresence: profile.socialMediaPresence || 'None',
    advertisingExpenditure: profile.advertisingExpenditure ?? null,
    customerAcquisitionMethods: (profile.customerAcquisitionMethods || []).slice(0, 12),
    marketingChallenges: (profile.marketingChallenges || '').slice(0, 1000),
    targetAgeGroup: profile.targetAgeGroup || 'Young Adults (25–35)',
    targetCustomerCategory: profile.targetCustomerCategory || 'Middle-Income Everyday Buyers',
    averageTransactionValue: profile.averageTransactionValue ?? null,
    estimatedMonthlyCustomers: profile.estimatedMonthlyCustomers ?? null,
    customerRetentionChallenges: (profile.customerRetentionChallenges || '').slice(0, 1000),
    challenges: (profile.challenges || []).slice(0, 20),
    customChallenge: (profile.customChallenge || '').slice(0, 600),
    objectives: (profile.objectives || []).slice(0, 20),
    targetGrowthPercentage: profile.targetGrowthPercentage ?? 15,
    competitors: (profile.competitors || []).slice(0, 30),
    // Strictly strips Google Maps review snippets & summaries before Firestore persistence
    discoveredResearch: sanitizeResearchForStorage(profile.discoveredResearch),
    visibilityGridHistory: (profile.visibilityGridHistory || []).slice(0, 10),
    completedTaskIds: (profile.completedTaskIds || []).slice(0, 200),
    kpiHistory: (profile.kpiHistory || []).slice(0, 120),
    recommendationDecisions: profile.recommendationDecisions ?? {},
    skippedSections: (profile.skippedSections || []).slice(0, 20),
  };
}

export async function loadUserBusinesses(uid: string): Promise<BusinessProfile[]> {
  try {
    const q = query(
      collection(db, 'businesses'),
      where('ownerId', '==', uid),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        ...(data as unknown as BusinessProfile),
        id: d.id,
        updatedAt:
          typeof data.updatedAt === 'string'
            ? data.updatedAt
            : new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'businesses');
    return [];
  }
}

export async function saveBusinessToFirestore(
  uid: string,
  profile: BusinessProfile
): Promise<void> {
  const safeId = sanitizeId(profile.id);
  const bizRef = doc(db, 'businesses', safeId);
  const payload = cleanBusinessPayloadForFirestore(uid, profile);

  try {
    const existingSnap = await getDoc(bizRef);
    if (existingSnap.exists()) {
      const { id: _id, ownerId: _ownerId, ...updatable } = payload;
      await updateDoc(bizRef, {
        ...updatable,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(bizRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `businesses/${safeId}`);
    throw error;
  }
}

export async function deleteBusinessFromFirestore(businessId: string): Promise<void> {
  const safeId = sanitizeId(businessId);
  try {
    await deleteDoc(doc(db, 'businesses', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `businesses/${safeId}`);
    throw error;
  }
}

// --- Execution Centre Tasks ---

export async function loadExecutionTasks(
  uid: string,
  businessId: string
): Promise<ExecutionTask[]> {
  const safeBizId = sanitizeId(businessId);
  try {
    const q = query(
      collection(db, 'businesses', safeBizId, 'tasks'),
      where('ownerId', '==', uid),
      limit(150)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        businessId: safeBizId,
        ownerId: String(data.ownerId || uid),
        title: String(data.title || ''),
        objective: String(data.objective || ''),
        description: String(data.description || ''),
        horizon: (data.horizon as ExecutionTask['horizon']) || 'medium',
        priority: (data.priority as ExecutionTask['priority']) || 'Medium',
        status: (data.status as ExecutionTask['status']) || 'Not Started',
        deadline: String(data.deadline || ''),
        estimatedCost: String(data.estimatedCost || '₹0'),
        estimatedEffort: String(data.estimatedEffort || ''),
        kpi: String(data.kpi || ''),
        notes: String(data.notes || ''),
        steps: Array.isArray(data.steps) ? data.steps.map(String) : undefined,
        outcomeNotes: typeof data.outcomeNotes === 'string' ? data.outcomeNotes : undefined,
        outcomeResult:
          data.outcomeResult === 'Improved' ||
          data.outcomeResult === 'Neutral' ||
          data.outcomeResult === 'Did Not Work' ||
          data.outcomeResult === 'Pending Measurement'
            ? data.outcomeResult
            : undefined,
        sourceModule: String(data.sourceModule || 'Custom'),
        sourceRecommendationId:
          typeof data.sourceRecommendationId === 'string' ? data.sourceRecommendationId : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `businesses/${safeBizId}/tasks`);
    return [];
  }
}

export async function upsertExecutionTask(
  uid: string,
  businessId: string,
  task: ExecutionTask
): Promise<void> {
  const safeBizId = sanitizeId(businessId);
  const safeTaskId = sanitizeId(task.id);
  const taskRef = doc(db, 'businesses', safeBizId, 'tasks', safeTaskId);

  try {
    const snap = await getDoc(taskRef);
    const baseFields = {
      title: task.title.slice(0, 180),
      objective: (task.objective || '').slice(0, 360),
      description: (task.description || '').slice(0, 1200),
      horizon: task.horizon,
      priority: task.priority,
      status: task.status,
      deadline: (task.deadline || '').slice(0, 40),
      estimatedCost: (task.estimatedCost || '₹0').slice(0, 120),
      estimatedEffort: (task.estimatedEffort || '').slice(0, 120),
      kpi: (task.kpi || '').slice(0, 240),
      notes: (task.notes || '').slice(0, 1500),
      ...(Array.isArray(task.steps) ? { steps: task.steps.slice(0, 20).map((s) => s.slice(0, 200)) } : {}),
      ...(typeof task.outcomeNotes === 'string' ? { outcomeNotes: task.outcomeNotes.slice(0, 1000) } : {}),
      ...(task.outcomeResult ? { outcomeResult: task.outcomeResult } : {}),
    };

    if (snap.exists()) {
      await updateDoc(taskRef, {
        ...baseFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(taskRef, {
        id: safeTaskId,
        businessId: safeBizId,
        ownerId: uid,
        ...baseFields,
        sourceModule: (task.sourceModule || 'Execution Centre').slice(0, 100),
        ...(task.sourceRecommendationId
          ? { sourceRecommendationId: sanitizeId(task.sourceRecommendationId) }
          : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `businesses/${safeBizId}/tasks/${safeTaskId}`);
    throw error;
  }
}

export async function deleteExecutionTaskFromFirestore(
  businessId: string,
  taskId: string
): Promise<void> {
  const safeBizId = sanitizeId(businessId);
  const safeTaskId = sanitizeId(taskId);
  try {
    await deleteDoc(doc(db, 'businesses', safeBizId, 'tasks', safeTaskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `businesses/${safeBizId}/tasks/${safeTaskId}`);
    throw error;
  }
}

// --- Monthly KPI Subcollection ---

export async function syncKpiRecordToFirestore(
  uid: string,
  businessId: string,
  kpi: MonthlyKpiRecord
): Promise<void> {
  const safeBizId = sanitizeId(businessId);
  const safeKpiId = sanitizeId(kpi.id);
  const kpiRef = doc(db, 'businesses', safeBizId, 'kpis', safeKpiId);
  try {
    const snap = await getDoc(kpiRef);
    const fields = {
      monthLabel: kpi.monthLabel.slice(0, 40),
      revenue: kpi.revenue,
      expenses: kpi.expenses,
      customers: kpi.customers ?? null,
      marketingSpend: kpi.marketingSpend ?? null,
      retentionRatePct: kpi.retentionRatePct ?? null,
      notes: (kpi.notes || '').slice(0, 800),
    };
    if (snap.exists()) {
      await updateDoc(kpiRef, { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(kpiRef, {
        id: safeKpiId,
        businessId: safeBizId,
        ownerId: uid,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `businesses/${safeBizId}/kpis/${safeKpiId}`);
  }
}

// --- Financial Ledger, Customer Voice Feedback, Presence Drafts & Business Reviews ---

export async function loadSubcollectionDocs(
  uid: string,
  businessId: string
): Promise<{
  ledger: FinancialLedgerEntry[];
  feedback: CustomerFeedbackRecord[];
  drafts: ContentDraftRecord[];
  reviews: BusinessReviewRecord[];
}> {
  const safeBizId = sanitizeId(businessId);
  try {
    const [ledgerSnap, feedbackSnap, draftsSnap, reviewsSnap] = await Promise.all([
      getDocs(query(collection(db, 'businesses', safeBizId, 'ledger'), where('ownerId', '==', uid), limit(250))),
      getDocs(query(collection(db, 'businesses', safeBizId, 'feedback'), where('ownerId', '==', uid), limit(250))),
      getDocs(query(collection(db, 'businesses', safeBizId, 'drafts'), where('ownerId', '==', uid), limit(50))),
      getDocs(query(collection(db, 'businesses', safeBizId, 'reviews'), where('ownerId', '==', uid), limit(40))),
    ]);

    return {
      ledger: ledgerSnap.docs.map((d) => d.data() as FinancialLedgerEntry),
      feedback: feedbackSnap.docs.map((d) => d.data() as CustomerFeedbackRecord),
      drafts: draftsSnap.docs.map((d) => d.data() as ContentDraftRecord),
      reviews: reviewsSnap.docs.map((d) => d.data() as BusinessReviewRecord),
    };
  } catch {
    return { ledger: [], feedback: [], drafts: [], reviews: [] };
  }
}

export async function upsertLedgerEntryToFirestore(
  uid: string,
  businessId: string,
  entry: FinancialLedgerEntry
): Promise<void> {
  const safeBizId = sanitizeId(businessId);
  const safeId = sanitizeId(entry.id);
  const ref = doc(db, 'businesses', safeBizId, 'ledger', safeId);
  try {
    const snap = await getDoc(ref);
    const fields = {
      date: entry.date.slice(0, 30),
      monthLabel: entry.monthLabel.slice(0, 40),
      entryType: entry.entryType,
      category: entry.category.slice(0, 60),
      ...(entry.costBehavior ? { costBehavior: entry.costBehavior } : {}),
      amount: Math.max(0, Number(entry.amount) || 0),
      notes: (entry.notes || '').slice(0, 500),
    };
    if (snap.exists()) {
      await updateDoc(ref, { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        id: safeId,
        businessId: safeBizId,
        ownerId: uid,
        ...fields,
        source: entry.source,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `businesses/${safeBizId}/ledger/${safeId}`);
  }
}

export async function deleteLedgerEntryFromFirestore(
  businessId: string,
  entryId: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'businesses', sanitizeId(businessId), 'ledger', sanitizeId(entryId)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `businesses/${businessId}/ledger/${entryId}`);
  }
}

export async function upsertFeedbackRecordToFirestore(
  uid: string,
  businessId: string,
  record: CustomerFeedbackRecord
): Promise<void> {
  const safeBizId = sanitizeId(businessId);
  const safeId = sanitizeId(record.id);
  const ref = doc(db, 'businesses', safeBizId, 'feedback', safeId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        sentiment: record.sentiment,
        ...(record.themeTag ? { themeTag: record.themeTag.slice(0, 80) } : {}),
        ...(typeof record.replied === 'boolean' ? { replied: record.replied } : {}),
        ...(typeof record.replyDraft === 'string' ? { replyDraft: record.replyDraft.slice(0, 2000) } : {}),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: safeId,
        businessId: safeBizId,
        ownerId: uid,
        sourceType: record.sourceType,
        sourceLabel: record.sourceLabel.slice(0, 100),
        feedbackDate: record.feedbackDate.slice(0, 30),
        rating: record.rating ?? null,
        customerText: record.customerText.slice(0, 1500),
        sentiment: record.sentiment,
        ...(record.themeTag ? { themeTag: record.themeTag.slice(0, 80) } : {}),
        ...(typeof record.replied === 'boolean' ? { replied: record.replied } : {}),
        ...(typeof record.replyDraft === 'string' ? { replyDraft: record.replyDraft.slice(0, 2000) } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `businesses/${safeBizId}/feedback/${safeId}`);
  }
}

export async function deleteFeedbackRecordFromFirestore(
  businessId: string,
  feedbackId: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'businesses', sanitizeId(businessId), 'feedback', sanitizeId(feedbackId)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `businesses/${businessId}/feedback/${feedbackId}`);
  }
}

export async function saveContentDraftToFirestore(
  uid: string,
  businessId: string,
  draft: ContentDraftRecord
): Promise<void> {
  const safeBizId = sanitizeId(businessId);
  const safeId = sanitizeId(draft.id);
  const ref = doc(db, 'businesses', safeBizId, 'drafts', safeId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        tone: draft.tone,
        title: draft.title.slice(0, 180),
        content: draft.content.slice(0, 4000),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: safeId,
        businessId: safeBizId,
        ownerId: uid,
        draftType: draft.draftType.slice(0, 60),
        tone: draft.tone,
        title: draft.title.slice(0, 180),
        content: draft.content.slice(0, 4000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `businesses/${safeBizId}/drafts/${safeId}`);
  }
}

export async function deleteContentDraftFromFirestore(
  businessId: string,
  draftId: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'businesses', sanitizeId(businessId), 'drafts', sanitizeId(draftId)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `businesses/${businessId}/drafts/${draftId}`);
  }
}

export async function saveBusinessReviewToFirestore(
  uid: string,
  businessId: string,
  review: BusinessReviewRecord
): Promise<void> {
  const safeBizId = sanitizeId(businessId);
  const safeId = sanitizeId(review.id);
  try {
    await setDoc(doc(db, 'businesses', safeBizId, 'reviews', safeId), {
      id: safeId,
      businessId: safeBizId,
      ownerId: uid,
      periodType: review.periodType,
      periodLabel: review.periodLabel.slice(0, 120),
      generatedAt: review.generatedAt.slice(0, 40),
      hasSufficientData: Boolean(review.hasSufficientData),
      insufficientDataReasons: review.insufficientDataReasons.slice(0, 10),
      summaryNarrative: review.summaryNarrative.slice(0, 2000),
      keyWins: review.keyWins.slice(0, 10),
      ongoingBottlenecks: review.ongoingBottlenecks.slice(0, 10),
      metricsSnapshot: review.metricsSnapshot,
      nextPeriodFocus: review.nextPeriodFocus.slice(0, 10),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `businesses/${safeBizId}/reviews/${safeId}`);
  }
}

// --- Consultant Chat History ---

export async function loadConsultantChatHistory(
  uid: string,
  businessId: string
): Promise<ChatMessage[]> {
  const safeBizId = sanitizeId(businessId);
  try {
    const q = query(
      collection(db, 'businesses', safeBizId, 'chats'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'asc'),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        role: data.role === 'user' ? 'user' : 'assistant',
        content: String(data.content || ''),
        timestamp: 'Saved',
        matchedTopic: typeof data.matchedTopic === 'string' ? data.matchedTopic : undefined,
        referencedMetrics: Array.isArray(data.referencedMetrics)
          ? data.referencedMetrics.map(String)
          : undefined,
        followUpSuggestions: Array.isArray(data.followUpSuggestions)
          ? data.followUpSuggestions.map(String)
          : undefined,
        sourceMode:
          data.sourceMode === 'ai-consultant' || data.sourceMode === 'rule-engine'
            ? data.sourceMode
            : 'rule-engine',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `businesses/${safeBizId}/chats`);
    return [];
  }
}

export async function appendConsultantChatMessage(
  uid: string,
  businessId: string,
  msg: ChatMessage
): Promise<void> {
  const safeBizId = sanitizeId(businessId);
  const safeMsgId = sanitizeId(msg.id);
  try {
    await setDoc(doc(db, 'businesses', safeBizId, 'chats', safeMsgId), {
      id: safeMsgId,
      businessId: safeBizId,
      ownerId: uid,
      role: msg.role,
      content: msg.content.slice(0, 6000),
      ...(msg.matchedTopic ? { matchedTopic: msg.matchedTopic.slice(0, 80) } : {}),
      ...(msg.referencedMetrics && msg.referencedMetrics.length > 0
        ? { referencedMetrics: msg.referencedMetrics.slice(0, 10) }
        : {}),
      ...(msg.followUpSuggestions && msg.followUpSuggestions.length > 0
        ? { followUpSuggestions: msg.followUpSuggestions.slice(0, 6) }
        : {}),
      ...(msg.sourceMode ? { sourceMode: msg.sourceMode } : {}),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `businesses/${safeBizId}/chats/${safeMsgId}`);
  }
}

export async function clearConsultantChatHistory(
  uid: string,
  businessId: string
): Promise<void> {
  const safeBizId = sanitizeId(businessId);
  try {
    const q = query(
      collection(db, 'businesses', safeBizId, 'chats'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `businesses/${safeBizId}/chats`);
  }
}

// --- Report Snapshots ---

export async function saveReportSnapshotMetadata(
  uid: string,
  businessId: string,
  snapshot: Omit<ReportSnapshotRecord, 'id'>
): Promise<ReportSnapshotRecord> {
  const safeBizId = sanitizeId(businessId);
  const reportId = makeSafeDocId('rep');
  try {
    await setDoc(doc(db, 'businesses', safeBizId, 'reports', reportId), {
      id: reportId,
      businessId: safeBizId,
      ownerId: uid,
      businessName: snapshot.businessName.slice(0, 140),
      healthScore: snapshot.healthScore,
      operatingMarginPct: snapshot.operatingMarginPct ?? null,
      generatedAtLabel: snapshot.generatedAtLabel.slice(0, 80),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `businesses/${safeBizId}/reports/${reportId}`);
  }
  return { id: reportId, ...snapshot };
}

export async function loadReportSnapshots(
  uid: string,
  businessId: string
): Promise<ReportSnapshotRecord[]> {
  const safeBizId = sanitizeId(businessId);
  try {
    const q = query(
      collection(db, 'businesses', safeBizId, 'reports'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(12)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        businessId: safeBizId,
        businessName: String(data.businessName || ''),
        healthScore: Number(data.healthScore || 0),
        operatingMarginPct:
          typeof data.operatingMarginPct === 'number' ? data.operatingMarginPct : null,
        generatedAtLabel: String(data.generatedAtLabel || ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `businesses/${safeBizId}/reports`);
    return [];
  }
}

// --- Field Survey Observations (Offline Business Intelligence Layer 3) ---

export async function loadFieldSurveys(
  uid: string,
  businessId: string
): Promise<FieldSurveyObservation[]> {
  const safeBizId = sanitizeId(businessId);
  try {
    const q = query(
      collection(db, 'businesses', safeBizId, 'surveys'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        businessId: safeBizId,
        ownerId: String(data.ownerId || uid),
        streetOrSegmentName: String(data.streetOrSegmentName || ''),
        cellId: typeof data.cellId === 'string' ? data.cellId : undefined,
        surveyDate: String(data.surveyDate || ''),
        observedOperatingStorefronts: Number(data.observedOperatingStorefronts || 0),
        confirmedOnlineListedCount: Number(data.confirmedOnlineListedCount || 0),
        unlistedStorefrontsCount: Number(data.unlistedStorefrontsCount || 0),
        dominantCategoryObserved: String(data.dominantCategoryObserved || ''),
        notes: String(data.notes || ''),
        createdAt:
          typeof data.createdAt === 'string' ? data.createdAt : new Date().toISOString(),
      };
    });
  } catch {
    return [];
  }
}

export async function saveFieldSurveyToFirestore(
  uid: string,
  businessId: string,
  survey: FieldSurveyObservation
): Promise<void> {
  const safeBizId = sanitizeId(businessId);
  const safeId = sanitizeId(survey.id);
  const observed = Math.max(1, Math.round(survey.observedOperatingStorefronts));
  const listed = Math.max(0, Math.min(observed, Math.round(survey.confirmedOnlineListedCount)));
  const unlisted = Math.max(0, observed - listed);
  try {
    await setDoc(doc(db, 'businesses', safeBizId, 'surveys', safeId), {
      id: safeId,
      businessId: safeBizId,
      ownerId: uid,
      streetOrSegmentName: survey.streetOrSegmentName.trim().slice(0, 160),
      ...(survey.cellId ? { cellId: survey.cellId.slice(0, 40) } : {}),
      surveyDate: survey.surveyDate.slice(0, 30),
      observedOperatingStorefronts: observed,
      confirmedOnlineListedCount: listed,
      unlistedStorefrontsCount: unlisted,
      dominantCategoryObserved: (survey.dominantCategoryObserved || '').slice(0, 100),
      notes: (survey.notes || '').slice(0, 600),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `businesses/${safeBizId}/surveys/${safeId}`);
  }
}

export async function deleteFieldSurveyFromFirestore(
  businessId: string,
  surveyId: string
): Promise<void> {
  try {
    await deleteDoc(
      doc(db, 'businesses', sanitizeId(businessId), 'surveys', sanitizeId(surveyId))
    );
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `businesses/${businessId}/surveys/${surveyId}`
    );
  }
}

// --- Public Commercial Leads & Analytics ---

export async function submitCommercialLead(input: {
  type: 'contact' | 'demo' | 'waitlist' | 'plan_upgrade';
  name: string;
  email: string;
  businessName?: string;
  city?: string;
  category?: string;
  requestedPlan?: string;
  message?: string;
  userId?: string;
}): Promise<string> {
  const leadId = makeSafeDocId('lead');
  try {
    await setDoc(doc(db, 'leads', leadId), {
      id: leadId,
      type: input.type,
      name: input.name.trim().slice(0, 120),
      email: input.email.trim().slice(0, 180),
      businessName: (input.businessName || '').trim().slice(0, 140),
      city: (input.city || '').trim().slice(0, 100),
      category: (input.category || '').trim().slice(0, 80),
      requestedPlan: (input.requestedPlan || '').trim().slice(0, 40),
      message: (input.message || '').trim().slice(0, 2000),
      ...(input.userId ? { userId: input.userId.slice(0, 128) } : {}),
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return leadId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `leads/${leadId}`);
    throw error;
  }
}

export async function trackProductEvent(
  eventName: string,
  page: string,
  meta?: { planId?: string; userId?: string; category?: string }
): Promise<void> {
  const eventId = makeSafeDocId('evt');
  try {
    await setDoc(doc(db, 'analyticsEvents', eventId), {
      id: eventId,
      eventName: eventName.slice(0, 80),
      page: page.slice(0, 80),
      ...(meta?.planId ? { planId: meta.planId.slice(0, 40) } : {}),
      ...(meta?.userId ? { userId: meta.userId.slice(0, 128) } : {}),
      ...(meta?.category ? { category: meta.category.slice(0, 80) } : {}),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Analytics must never interrupt customer workflows
  }
}

// --- Admin Console Operations ---

export async function loadAdminDashboardData(): Promise<{
  leads: CommercialLeadRecord[];
  users: UserAccountRecord[];
  events: Array<{ id: string; eventName: string; page: string; planId?: string; category?: string }>;
}> {
  const [leadsSnap, usersSnap, eventsSnap] = await Promise.all([
    getDocs(query(collection(db, 'leads'), orderBy('createdAt', 'desc'), limit(100))),
    getDocs(query(collection(db, 'users'), limit(100))),
    getDocs(query(collection(db, 'analyticsEvents'), orderBy('createdAt', 'desc'), limit(150))),
  ]);

  const leads: CommercialLeadRecord[] = leadsSnap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      id: d.id,
      type: (data.type as CommercialLeadRecord['type']) || 'contact',
      name: String(data.name || ''),
      email: String(data.email || ''),
      businessName: String(data.businessName || ''),
      city: String(data.city || ''),
      category: String(data.category || ''),
      requestedPlan: String(data.requestedPlan || ''),
      message: String(data.message || ''),
      userId: typeof data.userId === 'string' ? data.userId : undefined,
      status: (data.status as CommercialLeadRecord['status']) || 'new',
    };
  });

  const users: UserAccountRecord[] = usersSnap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      uid: d.id,
      email: String(data.email || ''),
      displayName: String(data.displayName || ''),
      planId:
        data.planId === 'growth' || data.planId === 'professional'
          ? data.planId
          : 'free',
      onboardingCompleted: Boolean(data.onboardingCompleted),
      aiChatsToday: typeof data.aiChatsToday === 'number' ? data.aiChatsToday : 0,
      lastUsageDate: String(data.lastUsageDate || ''),
      researchRunsThisMonth:
        typeof data.researchRunsThisMonth === 'number' ? data.researchRunsThisMonth : 0,
      usageMonthKey: String(data.usageMonthKey || ''),
    };
  });

  const events = eventsSnap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      id: d.id,
      eventName: String(data.eventName || ''),
      page: String(data.page || ''),
      planId: typeof data.planId === 'string' ? data.planId : undefined,
      category: typeof data.category === 'string' ? data.category : undefined,
    };
  });

  return { leads, users, events };
}

export async function adminUpdateLeadStatus(
  leadId: string,
  status: CommercialLeadRecord['status']
): Promise<void> {
  await updateDoc(doc(db, 'leads', sanitizeId(leadId)), {
    status,
    updatedAt: serverTimestamp(),
  });
}

export async function adminUpdateUserPlan(
  userId: string,
  planId: PlanId
): Promise<void> {
  await updateDoc(doc(db, 'users', sanitizeId(userId)), {
    planId,
    updatedAt: serverTimestamp(),
  });
}

// --- Data Export & Account Deletion ---

export function exportUserDataJson(
  account: UserAccountRecord | null,
  businesses: BusinessProfile[]
): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    platform: 'LocalBiz AI',
    account,
    businesses: businesses.map((b) => ({
      ...b,
      discoveredResearch: sanitizeResearchForStorage(b.discoveredResearch),
    })),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `localbiz_ai_export_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function deleteUserAccountData(uid: string, businessIds: string[]): Promise<void> {
  for (const bizId of businessIds) {
    const safeBizId = sanitizeId(bizId);
    for (const sub of ['tasks', 'kpis', 'ledger', 'feedback', 'drafts', 'reviews', 'chats', 'reports', 'surveys']) {
      try {
        const snap = await getDocs(
          query(collection(db, 'businesses', safeBizId, sub), where('ownerId', '==', uid), limit(200))
        );
        if (!snap.empty) {
          const batch = writeBatch(db);
          snap.docs.forEach((d) => batch.delete(d.ref));
          await batch.commit();
        }
      } catch {
        // continue deletion cleanup
      }
    }
    try {
      await deleteDoc(doc(db, 'businesses', safeBizId));
    } catch {
      // ignore if already removed
    }
  }
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch {
    // ignore
  }
}
