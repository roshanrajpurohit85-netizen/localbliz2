import React, { useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Download,
  LogOut,
  Plug,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { SAAS_PLAN_LIST } from '../config/plans';
import {
  deleteUserAccountData,
  exportUserDataJson,
  submitCommercialLead,
} from '../services/firestoreSaasService';
import { AppPage, BusinessProfile } from '../types/business';

interface AccountSettingsPageProps {
  savedProfiles: BusinessProfile[];
  onNavigate: (page: AppPage) => void;
  onResetAllData: () => void;
}

export const AccountSettingsPage: React.FC<AccountSettingsPageProps> = ({
  savedProfiles,
  onNavigate,
  onResetAllData,
}) => {
  const { user, account, plan, isAdmin, signOut, signInWithGoogle } = useAuth();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [upgradeRequestedPlan, setUpgradeRequestedPlan] = useState<string | null>(null);
  const [upgradeLoading, setUpgradeLoading] = useState(false);

  const handleRequestUpgrade = async (targetPlanId: string) => {
    if (!user) return;
    setUpgradeLoading(true);
    try {
      await submitCommercialLead({
        type: 'plan_upgrade',
        name: account?.displayName || user.displayName || 'Customer',
        email: user.email || account?.email || '',
        requestedPlan: targetPlanId,
        userId: user.uid,
        message: `Workspace upgrade request from ${plan.id} to ${targetPlanId}.`,
      });
      setUpgradeRequestedPlan(targetPlanId);
    } finally {
      setUpgradeLoading(false);
    }
  };

  const handleDeleteAll = async () => {
    setDeleting(true);
    try {
      if (user) {
        const ownedIds = savedProfiles.filter((p) => !p.isDemo).map((p) => p.id);
        await deleteUserAccountData(user.uid, ownedIds);
      }
      onResetAllData();
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const scansUsed = account?.researchRunsThisMonth ?? 0;
  const chatsUsed = account?.aiChatsToday ?? 0;

  return (
    <div className="space-y-6">
      {/* Account Overview */}
      <section className="bg-white border border-[#E3E8E3] rounded-[16px] elevation-1 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F766E]">
            <UserCheck className="w-4 h-4" />
            <span>Workspace Account &amp; Subscription</span>
          </div>
          <h2 className="font-display font-semibold text-2xl text-[#0C1420]">
            {user ? account?.displayName || user.displayName || 'Business Owner' : 'Local Demo Session'}
          </h2>
          <p className="text-sm text-[#566374]">
            {user
              ? `${user.email}${isAdmin ? ' · Verified Platform Admin' : ''}`
              : 'Sign in with Google to persist businesses, tasks, KPIs, and AI history to the cloud.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('connections')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0F766E] bg-[#16B8A6]/10 border border-[#16B8A6]/25 hover:bg-[#16B8A6]/20 rounded-[10px] cursor-pointer"
          >
            <Plug className="w-3.5 h-3.5" />
            <span>Data Connections</span>
          </button>
          {user ? (
            <button
              type="button"
              onClick={() => void signOut().then(() => onNavigate('landing'))}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0C1420] border border-[#E3E8E3] hover:bg-slate-50 rounded-[10px] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0C1420] hover:bg-[#172538] rounded-[10px] cursor-pointer"
            >
              Sign In with Google
            </button>
          )}
        </div>
      </section>

      {/* Active Plan & Usage Meters */}
      <section className="bg-white border border-[#E3E8E3] rounded-[16px] elevation-1 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#0F766E]">Active Tier</div>
            <h3 className="font-display font-semibold text-xl text-[#0C1420]">
              {plan.name} Plan ({plan.monthlyPriceInr === 0 ? 'Free' : `₹${plan.monthlyPriceInr.toLocaleString('en-IN')}/mo`})
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('pricing')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0C1420] bg-[#F5F6F2] hover:bg-slate-200 border border-[#E3E8E3] rounded-[10px] cursor-pointer"
          >
            <CreditCard className="w-3.5 h-3.5 text-[#0F766E]" />
            <span>Compare Plans</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-[16px] bg-[#F5F6F2] border border-[#E3E8E3] space-y-2">
            <div className="flex justify-between font-medium text-[#566374]">
              <span>Business Profiles</span>
              <span className="font-mono-num font-semibold text-[#0C1420]">
                {savedProfiles.filter((p) => !p.isDemo).length} / {plan.entitlements.maxBusinesses}
              </span>
            </div>
            <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#16B8A6]"
                style={{
                  width: `${Math.min(
                    100,
                    (savedProfiles.filter((p) => !p.isDemo).length / plan.entitlements.maxBusinesses) *
                      100
                  )}%`,
                }}
              />
            </div>
          </div>

          <div className="p-4 rounded-[16px] bg-[#F5F6F2] border border-[#E3E8E3] space-y-2">
            <div className="flex justify-between font-medium text-[#566374]">
              <span>Local Market Scans (Month)</span>
              <span className="font-mono-num font-semibold text-[#0C1420]">
                {scansUsed} / {plan.entitlements.monthlyMarketScans}
              </span>
            </div>
            <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0C1420]"
                style={{
                  width: `${Math.min(
                    100,
                    (scansUsed / plan.entitlements.monthlyMarketScans) * 100
                  )}%`,
                }}
              />
            </div>
          </div>

          <div className="p-4 rounded-[16px] bg-[#F5F6F2] border border-[#E3E8E3] space-y-2">
            <div className="flex justify-between font-medium text-[#566374]">
              <span>AI Consultant Prompts (Today)</span>
              <span className="font-mono-num font-semibold text-[#0C1420]">
                {chatsUsed} / {plan.entitlements.dailyConsultantMessages}
              </span>
            </div>
            <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0F766E]"
                style={{
                  width: `${Math.min(
                    100,
                    (chatsUsed / plan.entitlements.dailyConsultantMessages) * 100
                  )}%`,
                }}
              />
            </div>
          </div>
        </div>

        {user && plan.id !== 'professional' && (
          <div className="pt-4 border-t border-[#E3E8E3] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs text-[#566374]">
              Need higher scan limits or multiple locations? Submit a plan upgrade request for
              account activation.
            </div>
            <div className="flex flex-wrap gap-2">
              {SAAS_PLAN_LIST.filter((p) => p.id !== 'free' && p.id !== plan.id).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={upgradeLoading || upgradeRequestedPlan === opt.id}
                  onClick={() => void handleRequestUpgrade(opt.id)}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0C1420] hover:bg-[#172538] rounded-[10px] cursor-pointer disabled:opacity-60"
                >
                  {upgradeRequestedPlan === opt.id
                    ? `${opt.name} Request Sent`
                    : `Request ${opt.name} (₹${opt.monthlyPriceInr.toLocaleString('en-IN')}/mo)`}
                </button>
              ))}
            </div>
          </div>
        )}

        {upgradeRequestedPlan && (
          <div className="p-3.5 rounded-[10px] bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>
              Your upgrade request to <strong>{upgradeRequestedPlan}</strong> has been logged for
              account activation.
            </span>
          </div>
        )}
      </section>

      {/* Data Privacy, Export & Deletion */}
      <section className="bg-white border border-[#E3E8E3] rounded-[16px] elevation-1 p-6 space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0F766E]">
          <ShieldCheck className="w-4 h-4" />
          <span>Data Portability &amp; Deletion Controls</span>
        </div>
        <h3 className="font-display font-semibold text-lg text-[#0C1420]">
          Your Data Belongs Strictly to You
        </h3>
        <p className="text-sm text-[#566374] max-w-2xl">
          Download a complete JSON export of your account metadata, business profiles, KPI history,
          and sanitized market intelligence, or permanently erase all saved workspaces.
        </p>

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={() => exportUserDataJson(account, savedProfiles)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0C1420] bg-[#F5F6F2] hover:bg-slate-200 border border-[#E3E8E3] rounded-[10px] cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#0F766E]" />
            <span>Export All Data (JSON)</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmDelete((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-[10px] cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete All Saved Workspaces</span>
          </button>
        </div>

        {confirmDelete && (
          <div className="p-4 rounded-[16px] bg-red-50 border border-red-200 space-y-3 max-w-xl">
            <div className="text-xs font-semibold text-red-900">
              Confirm permanent deletion of your cloud workspaces, tasks, KPIs, and local session?
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDeleteAll()}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-[10px] cursor-pointer disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Yes, Permanently Delete'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-4 py-2 text-xs font-semibold text-[#0C1420] bg-white border border-[#E3E8E3] rounded-[10px] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
