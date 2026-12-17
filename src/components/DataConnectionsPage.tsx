import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Shield } from 'lucide-react';
import type { IntegrationConnectionStatus, IntegrationHealthRecord } from '../types/business';
import { Badge, BadgeVariant, Button, Card, ErrorState, MetricTile, Skeleton } from './ds';

interface DataConnectionsPageProps {
  onBack?: () => void;
  embedded?: boolean;
}

const STATUS_BADGE: Record<IntegrationConnectionStatus, { variant: BadgeVariant; label: string }> = {
  Connected: { variant: 'success', label: 'Connected' },
  Syncing: { variant: 'info', label: 'Checking' },
  Delayed: { variant: 'warning', label: 'Delayed' },
  'Needs Attention': { variant: 'danger', label: 'Needs attention' },
  Disconnected: { variant: 'neutral', label: 'Not connected' },
};

export const DataConnectionsPage: React.FC<DataConnectionsPageProps> = ({
  onBack,
  embedded = false,
}) => {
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
        throw new Error(data?.error || 'Could not retrieve connection status.');
      }
      setIntegrations(Array.isArray(data.integrations) ? data.integrations : []);
      setCheckedAt(data.checkedAt || null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach the server right now.');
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
        throw new Error(data?.error || 'Connection check failed.');
      }
      setIntegrations(Array.isArray(data.integrations) ? data.integrations : []);
      setCheckedAt(data.checkedAt || null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Connection check could not finish.');
    } finally {
      setProbing(false);
    }
  };

  useEffect(() => {
    void loadHealth();
  }, [loadHealth]);

  const connectedCount = integrations.filter((i) => i.status === 'Connected').length;
  const issueCount = integrations.filter(
    (i) => i.status === 'Needs Attention' || i.status === 'Disconnected' || i.status === 'Delayed'
  ).length;
  const staleCount = integrations.filter((i) =>
    /stale|never|not yet|expired|offline/i.test(i.freshnessLabel || '')
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1 max-w-2xl text-left">
          {!embedded && <p className="ds-label text-[#0B7A6F]">Settings · Data connections</p>}
          <h2 className="ds-section-title text-[#10131B]">Connected services &amp; data freshness</h2>
          <p className="text-[14px] text-[#575E6B]">
            See which external services are working and when data was last refreshed. If a service
            is unavailable, LocalBiz AI uses your saved numbers and clearly notes what is missing
            instead of inventing figures.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onBack && !embedded && (
            <Button variant="secondary" onClick={onBack}>
              Back to account
            </Button>
          )}
          <Button variant="primary" loading={probing} onClick={runLiveDiagnostics}>
            {!probing && <RefreshCw className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />}
            <span>{probing ? 'Checking services...' : 'Check connections'}</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricTile
          label="Connected"
          value={`${connectedCount} of ${integrations.length || 5}`}
          subtext="Ready to fetch live updates"
          provenance={{ variant: 'source', label: 'Server check' }}
        />
        <MetricTile
          label="Needs attention or stale"
          value={String(Math.max(issueCount, staleCount))}
          subtext={issueCount > 0 ? 'Fallbacks active; no data invented' : 'All active services current'}
          valueTone={issueCount > 0 ? 'warning' : 'positive'}
          provenance={{ variant: 'calculated' }}
        />
        <MetricTile
          label="Last checked"
          value={checkedAt ? new Date(checkedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—'}
          subtext={checkedAt ? new Date(checkedAt).toLocaleDateString('en-IN') : 'Loading'}
          provenance={{ variant: 'source', label: 'Server time' }}
        />
      </div>

      {errorMsg && (
        <ErrorState
          title="Could not check connections"
          reason={errorMsg}
          onRetry={runLiveDiagnostics}
        />
      )}

      {loading && integrations.length === 0 ? (
        <Card padding="md" className="space-y-3">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </Card>
      ) : (
        <div className="space-y-3">
          {integrations.map((item) => {
            const st = STATUS_BADGE[item.status] ?? STATUS_BADGE.Disconnected;
            const isStale = /stale|never|not yet|expired/i.test(item.freshnessLabel || '');
            return (
              <Card
                key={item.id}
                padding="md"
                className="flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[16px] font-semibold text-[#10131B]">{item.name}</h3>
                    <Badge variant={st.variant}>{st.label}</Badge>
                    {isStale && <Badge variant="warning">May be outdated</Badge>}
                    <span className="text-[12px] text-[#575E6B]">{item.provider}</span>
                  </div>

                  <p className="text-[14px] text-[#171B24]">
                    <span className="font-medium">Used in:</span>{' '}
                    <span className="text-[#575E6B]">{item.affectedFeatures.join(', ')}</span>
                  </p>

                  {item.lastError ? (
                    <p className="text-[12px] text-[#B42318] font-medium">
                      Last error: {item.lastError}
                      {item.rateLimited ? ' (Temporarily rate-limited — try again shortly.)' : ''}
                    </p>
                  ) : item.recommendedAction ? (
                    <p className="text-[12px] text-[#575E6B]">{item.recommendedAction}</p>
                  ) : null}
                </div>

                <div className="grid grid-cols-2 gap-4 lg:w-64 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 lg:border-l border-[#E7E9EE] lg:pl-5">
                  <div>
                    <p className="text-[12px] text-[#575E6B]">Freshness</p>
                    <p className="text-[14px] font-medium text-[#10131B] mt-0.5">
                      {item.freshnessLabel || 'Not run yet'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#575E6B]">Recent errors</p>
                    <p
                      className={`text-[14px] font-semibold ds-num mt-0.5 ${
                        item.errorCount > 0 ? 'text-[#8A4F0B]' : 'text-[#067647]'
                      }`}
                    >
                      {item.errorCount}
                    </p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Card tone="midnight" padding="md" className="flex items-start gap-3">
        <Shield className="w-5 h-5 text-[#13B8A6] shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
        <div className="space-y-1">
          <p className="text-[14px] font-semibold text-white">How your data and Google reviews stay protected</p>
          <p className="text-[14px] text-[#A8B0BE]">
            Private keys remain on the server and are never sent to your browser. Google Maps
            review text is shown only during your active session and is never stored in your
            database or sent to the AI assistant.
          </p>
        </div>
      </Card>
    </div>
  );
};
