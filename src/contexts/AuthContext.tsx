import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  auth,
  signInWithGoogle as firebaseSignInWithGoogle,
  signOutUser as firebaseSignOutUser,
  testFirestoreConnection,
} from '../firebase';
import {
  getCurrentMonthKey,
  getPlanDefinition,
  getTodayKey,
  SaaSPlanDefinition,
} from '../config/plans';
import { UserAccountRecord } from '../types/business';
import {
  ensureUserAccountDoc,
  isAdminUser,
  updateUserAccountUsage,
} from '../services/firestoreSaasService';

interface AuthContextValue {
  user: User | null;
  account: UserAccountRecord | null;
  plan: SaaSPlanDefinition;
  isAdmin: boolean;
  authLoading: boolean;
  firestoreReady: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<User | null>;
  signOut: () => Promise<void>;
  refreshAccount: () => Promise<void>;
  recordAiChatUsage: () => Promise<{ allowed: boolean; remaining: number }>;
  recordResearchScanUsage: () => Promise<{ allowed: boolean; remaining: number }>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [account, setAccount] = useState<UserAccountRecord | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [firestoreReady, setFirestoreReady] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    void testFirestoreConnection().then(setFirestoreReady);
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const acct = await ensureUserAccountDoc(nextUser);
        setAccount(acct);
      } else {
        setAccount(null);
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  const refreshAccount = useCallback(async () => {
    if (!user) return;
    const acct = await ensureUserAccountDoc(user);
    setAccount(acct);
  }, [user]);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    setAuthError(null);
    try {
      const cred = await firebaseSignInWithGoogle();
      if (cred.user) {
        const acct = await ensureUserAccountDoc(cred.user);
        setAccount(acct);
        return cred.user;
      }
      return null;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sign-in could not be completed.';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Google sign-in popup was closed before finishing.');
      } else if (msg.includes('popup-blocked')) {
        setAuthError('Your browser blocked the Google sign-in popup. Please allow popups for this site.');
      } else {
        setAuthError(msg);
      }
      return null;
    }
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOutUser();
    setAccount(null);
  }, []);

  const plan = useMemo(() => getPlanDefinition(account?.planId), [account?.planId]);
  const isAdmin = useMemo(() => isAdminUser(user), [user]);

  const recordAiChatUsage = useCallback(async () => {
    if (!user || !account) {
      return { allowed: true, remaining: 5 };
    }
    const today = getTodayKey();
    const currentCount = account.lastUsageDate === today ? account.aiChatsToday : 0;
    const limit = plan.entitlements.dailyConsultantMessages;
    if (currentCount >= limit && !isAdmin) {
      return { allowed: false, remaining: 0 };
    }
    const nextCount = currentCount + 1;
    setAccount((prev) =>
      prev ? { ...prev, aiChatsToday: nextCount, lastUsageDate: today } : prev
    );
    await updateUserAccountUsage(user.uid, {
      aiChatsToday: nextCount,
      lastUsageDate: today,
    });
    return { allowed: true, remaining: Math.max(0, limit - nextCount) };
  }, [user, account, plan, isAdmin]);

  const recordResearchScanUsage = useCallback(async () => {
    if (!user || !account) {
      return { allowed: true, remaining: 2 };
    }
    const month = getCurrentMonthKey();
    const currentCount = account.usageMonthKey === month ? account.researchRunsThisMonth : 0;
    const limit = plan.entitlements.monthlyMarketScans;
    if (currentCount >= limit && !isAdmin) {
      return { allowed: false, remaining: 0 };
    }
    const nextCount = currentCount + 1;
    setAccount((prev) =>
      prev ? { ...prev, researchRunsThisMonth: nextCount, usageMonthKey: month } : prev
    );
    await updateUserAccountUsage(user.uid, {
      researchRunsThisMonth: nextCount,
      usageMonthKey: month,
    });
    return { allowed: true, remaining: Math.max(0, limit - nextCount) };
  }, [user, account, plan, isAdmin]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      account,
      plan,
      isAdmin,
      authLoading,
      firestoreReady,
      authError,
      signInWithGoogle,
      signOut,
      refreshAccount,
      recordAiChatUsage,
      recordResearchScanUsage,
    }),
    [
      user,
      account,
      plan,
      isAdmin,
      authLoading,
      firestoreReady,
      authError,
      signInWithGoogle,
      signOut,
      refreshAccount,
      recordAiChatUsage,
      recordResearchScanUsage,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
