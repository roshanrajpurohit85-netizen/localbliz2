import React, { useEffect, useState } from 'react';
import { Activity, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { PlanId } from '../config/plans';
import {
  adminUpdateLeadStatus,
  adminUpdateUserPlan,
  loadAdminDashboardData,
} from '../services/firestoreSaasService';
import { CommercialLeadRecord, UserAccountRecord } from '../types/business';

export const AdminConsolePage: React.FC = () => {
  const { isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [leads, setLeads] = useState<CommercialLeadRecord[]>([]);
  const [users, setUsers] = useState<UserAccountRecord[]>([]);
  const [events, setEvents] = useState<
    Array<{ id: string; eventName: string; page: string; planId?: string; category?: string }>
  >([]);
  const [leadFilter, setLeadFilter] = useState<'all' | CommercialLeadRecord['type']>('all');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const refresh = async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const data = await loadAdminDashboardData();
      setLeads(data.leads);
      setUsers(data.users);
      setEvents(data.events);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="bg-white border border-red-200 rounded-[16px] p-8 text-center space-y-2">
        <div className="font-display font-semibold text-lg text-red-800">
          Administrator Access Required
        </div>
        <p className="text-sm text-[#566374]">
          This operations console is restricted strictly to verified LocalBiz AI platform
          administrators.
        </p>
      </div>
    );
  }

  const handleLeadStatusChange = async (
    leadId: string,
    status: CommercialLeadRecord['status']
  ) => {
    await adminUpdateLeadStatus(leadId, status);
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status } : l)));
    setStatusMsg('Lead status updated');
    setTimeout(() => setStatusMsg(null), 2500);
  };

  const handlePlanChange = async (uid: string, nextPlan: PlanId) => {
    await adminUpdateUserPlan(uid, nextPlan);
    setUsers((prev) => prev.map((u) => (u.uid === uid ? { ...u, planId: nextPlan } : u)));
    setStatusMsg('Customer subscription plan updated');
    setTimeout(() => setStatusMsg(null), 2500);
  };

  const filteredLeads =
    leadFilter === 'all' ? leads : leads.filter((l) => l.type === leadFilter);

  const eventCounts = events.reduce<Record<string, number>>((acc, evt) => {
    acc[evt.eventName] = (acc[evt.eventName] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="bg-[#0C1420] text-white rounded-[16px] elevation-2 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#16B8A6]">
            <ShieldCheck className="w-4 h-4" />
            <span>Platform Admin Operations</span>
          </div>
          <h2 className="mt-1 font-display font-semibold text-2xl">
            Leads, Accounts &amp; Product Telemetry
          </h2>
        </div>

        <button
          type="button"
          onClick={() => void refresh()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0C1420] bg-[#16B8A6] hover:bg-[#22d3be] rounded-[10px] cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Console</span>
        </button>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-[10px] bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900">
          {statusMsg}
        </div>
      )}

      {/* Telemetry Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E3E8E3] rounded-[16px] elevation-1 p-5">
          <div className="text-xs text-[#566374]">Commercial Leads &amp; Requests</div>
          <div className="mt-1 font-mono-num text-2xl font-semibold text-[#0C1420]">{leads.length}</div>
        </div>
        <div className="bg-white border border-[#E3E8E3] rounded-[16px] elevation-1 p-5">
          <div className="text-xs text-[#566374]">Registered Customer Accounts</div>
          <div className="mt-1 font-mono-num text-2xl font-semibold text-[#0C1420]">{users.length}</div>
        </div>
        <div className="bg-white border border-[#E3E8E3] rounded-[16px] elevation-1 p-5">
          <div className="text-xs text-[#566374]">Logged Product Events</div>
          <div className="mt-1 font-mono-num text-2xl font-semibold text-[#0F766E]">{events.length}</div>
        </div>
      </div>

      {/* Leads & Enquiries Table */}
      <section className="bg-white border border-[#E3E8E3] rounded-[16px] elevation-1 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display font-semibold text-lg text-[#0C1420]">
            Incoming Commercial Leads &amp; Plan Upgrade Requests
          </h3>
          <select
            value={leadFilter}
            onChange={(e) => setLeadFilter(e.target.value as typeof leadFilter)}
            className="rounded-[10px] border border-[#E3E8E3] px-3 py-1.5 text-xs bg-white"
          >
            <option value="all">All Types</option>
            <option value="plan_upgrade">Plan Upgrades</option>
            <option value="demo">Demo Requests</option>
            <option value="contact">Contact Enquiries</option>
            <option value="waitlist">Waitlist</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E3E8E3] text-[#566374]">
                <th className="py-2 pr-4">Type</th>
                <th className="py-2 pr-4">Contact</th>
                <th className="py-2 pr-4">Business / City</th>
                <th className="py-2 pr-4">Details</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E8E3]">
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#566374]">
                    No leads recorded yet.
                  </td>
                </tr>
              ) : (
                filteredLeads.map((l) => (
                  <tr key={l.id}>
                    <td className="py-3 pr-4 font-semibold text-[#0F766E]">{l.type}</td>
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-[#0C1420]">{l.name}</div>
                      <div className="text-[#566374]">{l.email}</div>
                    </td>
                    <td className="py-3 pr-4 text-[#17222D]">
                      {l.businessName || '—'} {l.city ? `(${l.city})` : ''}
                    </td>
                    <td className="py-3 pr-4 text-[#566374] max-w-xs">
                      {l.requestedPlan ? `Requested: ${l.requestedPlan}. ` : ''}
                      {l.message || '—'}
                    </td>
                    <td className="py-3">
                      <select
                        value={l.status}
                        onChange={(e) =>
                          void handleLeadStatusChange(
                            l.id,
                            e.target.value as CommercialLeadRecord['status']
                          )
                        }
                        className="rounded border border-[#E3E8E3] px-2 py-1 text-xs bg-white"
                      >
                        <option value="new">new</option>
                        <option value="reviewed">reviewed</option>
                        <option value="contacted">contacted</option>
                        <option value="closed">closed</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Accounts & Plan Assignment */}
      <section className="bg-white border border-[#E3E8E3] rounded-[16px] elevation-1 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[#0F766E]" />
          <h3 className="font-display font-semibold text-lg text-[#0C1420]">
            Registered Accounts &amp; Entitlement Tiers
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E3E8E3] text-[#566374]">
                <th className="py-2 pr-4">Owner</th>
                <th className="py-2 pr-4">Usage (Scans / AI Today)</th>
                <th className="py-2">Active Plan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E8E3]">
              {users.map((u) => (
                <tr key={u.uid}>
                  <td className="py-3 pr-4">
                    <div className="font-semibold text-[#0C1420]">{u.displayName}</div>
                    <div className="text-[#566374]">{u.email}</div>
                  </td>
                  <td className="py-3 pr-4 font-mono-num text-[#17222D]">
                    {u.researchRunsThisMonth} scans · {u.aiChatsToday} chats
                  </td>
                  <td className="py-3">
                    <select
                      value={u.planId}
                      onChange={(e) => void handlePlanChange(u.uid, e.target.value as PlanId)}
                      className="rounded border border-[#E3E8E3] px-2.5 py-1 text-xs font-semibold bg-white"
                    >
                      <option value="free">Explore (free)</option>
                      <option value="growth">Growth</option>
                      <option value="professional">Professional</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Product Telemetry Breakdown */}
      <section className="bg-white border border-[#E3E8E3] rounded-[16px] elevation-1 p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#0F766E]" />
          <h3 className="font-display font-semibold text-lg text-[#0C1420]">
            Privacy-Safe Product Events Summary
          </h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {Object.entries(eventCounts).map(([evt, count]) => (
            <div key={evt} className="p-3 rounded-[10px] bg-[#F5F6F2] border border-[#E3E8E3]">
              <div className="font-mono-num font-semibold text-base text-[#0C1420]">{count}</div>
              <div className="text-[#566374] truncate">{evt}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
