import React, { useCallback, useEffect, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, RefreshCw, Shield, WifiOff } from 'lucide-react';
import type { IntegrationConnectionStatus, IntegrationHealthRecord } from '../types/business';

interface DataConnectionsPageProps {
  onBack?: () => void;
}

const STATUS_STYLE: Record<
  IntegrationConnectionStatus,
  { text: string; bg: string; icon: React.ReactNode }
> = {
  Connected: {
    text: 'text-[#0F766E]',
    bg: 'bg-[#13B8A6]/12',
    icon: <CheckCircle2 className="w-4 h-4 text-[#0F766E]" />,
  },
  Delayed: {
    text: 'text-amber-700',
    bg: 'bg-amber-50',
    icon: <Activity className="w-4 h-4 text-amber-600" />,
  },
  'Needs Attention': {
    text: 'text-red-700',
    bg: 'bg-red-50',
    icon: <AlertTriangle className="w-4 h-4 text-red-600" />,
  },
  Disconnected: {
    text: 'text-slate-600',
    bg: 'bg-slate-100',
    icon: <WifiOff className="w-4 h-4 text-slate-500" />,
  },
};

export const DataConnectionsPage: React.FC<DataConnectionsPageProps> = ({ onBack }) => {
  const [integrations, setIntegrations] = useState<IntegrationHealthRecord[]>([]);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [probing, setProbing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadHealth = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/integrations/health');
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || 'Could not retrieve connection health');
      }
      setIntegrations(Array.isArray(data.integrations) ? data.integrations : []);
      setCheckedAt(data.checkedAt || null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach backend telemetry endpoint.');
    } finally {
      setLoading(false);
    }
  }, []);

  const runLiveDiagnostics = async () => {
    setProbing(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/integrations/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || 'Live probe check failed.');
      }
      setIntegrations(Array.isArray(data.integrations) ? data.integrations : []);
      setCheckedAt(data.checkedAt || null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Live probe could not finish.');
    } finally {
      setProbing(false);
    }
  };

  useEffect(() => {
    void loadHealth();
  }, [loadHealth]);

  const connectedCount = integrations.filter((i) => i.status === 'Connected').length;
  const issueCount = integrations.filter(
    (i) => i.status === 'Needs Attention' || i.status === 'Disconnected'
  ).length;

  return (
    <div className="space-y-6">
      <div className="hairline-card rounded-2xl p-6 bg-white flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <p className="type-eyebrow text-[#0F766E]">Settings · Data Connections</p>
          <h1 className="type-page-heading text-[#10131B] mt-1">
            Live Data Sources, Latency & Reliability
          </h1>
          <p className="type-supporting mt-1 max-w-2xl">
            Honest connectivity telemetry across external maps, open-data directories, AI synthesis, and cloud storage. When any provider degrades, LocalBiz AI falls back deterministically without inventing numbers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {onBack && (
            <button
              onClick={onBack}
              className="px-4 py-2.5 rounded-xl border border-[#E7E9EE] text-xs font-semibold text-[#242A35] hover:bg-[#F5F6F8] cursor-pointer"
            >
              Account Settings
            </button>
          )}
          <button
            onClick={runLiveDiagnostics}
            disabled={probing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#10131B] text-white text-xs font-semibold hover:bg-[#18243A] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#13B8A6] ${probing ? 'animate-spin' : ''}`} />
            <span>{probing ? 'Running Live Checks...' : 'Run Recovery & Freshness Check'}</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="hairline-card rounded-2xl p-5 bg-white">
          <p className="text-xs font-medium text-[#727987]">Connected Providers</p>
          <p className="type-metric-card text-[#10131B] mt-1">
            {connectedCount} / {integrations.length || 5}
          </p>
          <p className="text-xs text-[#727987] mt-1">Active and passing telemetry checks</p>
        </div>
        <div className="hairline-card rounded-2xl p-5 bg-white">
          <p className="text-xs font-medium text-[#727987]">Attention / Offline</p>
          <p className={`type-metric-card mt-1 ${issueCount > 0 ? 'text-amber-700' : 'text-[#0F766E]'}`}>
            {issueCount}
          </p>
          <p className="text-xs text-[#727987] mt-1">Degraded providers fall back cleanly</p>
        </div>
        <div className="hairline-card rounded-2xl p-5 bg-white">
          <p className="text-xs font-medium text-[#727987]">Last Telemetry Snapshot</p>
          <p className="text-sm font-bold text-[#10131B] font-mono-num mt-2">
            {checkedAt ? new Date(checkedAt).toLocaleTimeString() : 'Loading...'}
          </p>
          <p className="text-xs text-[#727987] mt-1">Server-verified runtime metrics</p>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 font-medium">
          {errorMsg}
        </div>
      )}

      {/* Integrations Table / Cards */}
      {loading && integrations.length === 0 ? (
        <div className="hairline-card rounded-2xl p-8 bg-white text-center text-sm text-[#727987]">
          Reading server integration telemetry...
        </div>
      ) : (
        <div className="space-y-3">
          {integrations.map((item) => {
            const st = STATUS_STYLE[item.status];
            return (
              <div
                key={item.id}
                className="hairline-card rounded-2xl p-5 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold ${st.bg} ${st.text}`}>
                      {st.icon}
                      {item.status}
                    </span>
                    <h2 className="text-base font-bold text-[#10131B]">{item.name}</h2>
                    <span className="text-xs text-[#727987]">· {item.provider}</span>
                  </div>

                  <p className="text-xs text-[#242A35]">
                    <span className="font-semibold text-[#10131B]">Affected modules:</span>{' '}
                    {item.affectedFeatures.join(' · ')}
                  </p>

                  {item.lastError ? (
                    <p className="text-xs text-red-700 font-medium">
                      Last recorded error: {item.lastError}
                      {item.rateLimited ? ' (Rate limit detected — automatic backoff active)' : ''}
                    </p>
                  ) : (
                    <p className="text-xs text-[#727987]">{item.recommendedAction}</p>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-4 lg:w-80 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 lg:border-l border-[#E7E9EE] lg:pl-5">
                  <div>
                    <p className="text-[11px] text-[#727987]">Freshness</p>
                    <p className="text-xs font-semibold text-[#10131B] mt-0.5">{item.freshnessLabel}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#727987]">Avg Latency</p>
                    <p className="text-xs font-semibold text-[#10131B] font-mono-num mt-0.5">
                      {item.avgLatencyMs !== null ? `${item.avgLatencyMs} ms` : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#727987]">Errors</p>
                    <p className={`text-xs font-semibold font-mono-num mt-0.5 ${item.errorCount > 0 ? 'text-amber-700' : 'text-[#0F766E]'}`}>
                      {item.errorCount}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Privacy & Key Boundary Notice */}
      <div className="rounded-2xl bg-[#10131B] text-white p-5 flex items-start gap-3">
        <Shield className="w-5 h-5 text-[#13B8A6] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="text-sm font-semibold">Strict Data & API Key Isolation</p>
          <p className="text-xs text-slate-300 leading-relaxed">
            Private server keys are never sent to the browser. Google Maps session review text is strictly blocked from server storage, Firestore, and AI prompts—only aggregated owner-supplied survey notes are analyzed inside Customer Voice Intelligence.
          </p>
        </div>
      </div>
    </div>
  );
};
