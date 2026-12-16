import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, FileDown, Printer } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  loadReportSnapshots,
  saveReportSnapshotMetadata,
  trackProductEvent,
} from '../services/firestoreSaasService';
import { analyzeCustomerVoice } from '../engine/customerVoiceEngine';
import { AnalysisResult, BusinessProfile, ReportSnapshotRecord } from '../types/business';
import { formatCurrency, formatPercent } from '../utils/formatters';
import { downloadBusinessReportPDF } from '../utils/pdfReportGenerator';
import { BrandLogo } from './BrandLogo';
import { ReportPublicationSeal } from './graphics/LocalBizVisuals';

interface ReportPreviewPageProps {
  profile: BusinessProfile;
  analysis: AnalysisResult;
}

type ReportPreset =
  | 'consolidated'
  | 'performance'
  | 'financial'
  | 'market'
  | 'customer'
  | 'growth';

export const ReportPreviewPage: React.FC<ReportPreviewPageProps> = ({ profile, analysis }) => {
  const { user } = useAuth();
  const [downloaded, setDownloaded] = useState(false);
  const [snapshots, setSnapshots] = useState<ReportSnapshotRecord[]>([]);
  const [preset, setPreset] = useState<ReportPreset>('consolidated');
  const currency = profile.currencyCode ?? 'INR';
  const intel = analysis.intelligenceV2;
  const customerVoice =
    (profile.customerFeedback?.length ?? 0) > 0
      ? analyzeCustomerVoice(profile.customerFeedback || [], profile.businessName, profile.category)
      : null;

  useEffect(() => {
    if (!user || profile.isDemo) return;
    void loadReportSnapshots(user.uid, profile.id).then(setSnapshots);
  }, [user, profile.id, profile.isDemo]);

  const handleDownload = async () => {
    downloadBusinessReportPDF(profile, analysis);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 3500);

    void trackProductEvent('report_pdf_exported', 'report', {
      userId: user?.uid,
      category: profile.category,
    });

    if (user && !profile.isDemo) {
      const saved = await saveReportSnapshotMetadata(user.uid, profile.id, {
        businessId: profile.id,
        businessName: profile.businessName || 'Business Profile',
        healthScore: analysis.healthScore.overallScore,
        operatingMarginPct: analysis.financials.operatingMarginPct,
        generatedAtLabel: new Date(analysis.generatedAt).toLocaleString('en-IN'),
      });
      setSnapshots((prev) => [saved, ...prev].slice(0, 12));
    }
  };

  const research = profile.discoveredResearch;
  const discoveredCount = research?.connected ? research.competitors.length : 0;

  return (
    <div className="space-y-6">
      <div className="no-print bg-white border border-[#E7E9EE] rounded-[16px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 elevation-1">
        <div className="space-y-1 max-w-2xl">
          <div className="text-xs font-semibold text-[#0F766E]">
            Reports · Complete 17-Section Business Summary
          </div>
          <h2 className="type-page-heading text-[#10131B]">
            View, Print or Download Your Business Report
          </h2>
          <p className="text-sm text-[#727987]">
            Includes your business health summary, sales and cost breakdown, nearby competitors,
            SWOT matrix, top recommendations, 30/60/90-day tasks, and data source notes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold text-[#10131B] bg-[#F5F6F8] hover:bg-slate-200 border border-[#E7E9EE] rounded-[10px] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-4 h-4 text-[#0F766E]" />
            <span>Print Report</span>
          </button>

          <button
            type="button"
            onClick={() => void handleDownload()}
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#10131B] bg-[#13B8A6] hover:bg-[#22d3be] rounded-[10px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {downloaded ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Report Downloaded</span>
              </>
            ) : (
              <>
                <FileDown className="w-4 h-4" />
                <span>Generate Business Report (PDF)</span>
              </>
            )}
          </button>
        </div>
      </div>

      {snapshots.length > 0 && (
        <div className="no-print bg-white border border-[#E7E9EE] rounded-[16px] p-5 elevation-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#10131B] mb-3">
            <Clock className="w-4 h-4 text-[#0F766E]" />
            <span>Saved Export Snapshots ({snapshots.length})</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {snapshots.slice(0, 6).map((snap) => (
              <div
                key={snap.id}
                className="p-3.5 rounded-[12px] bg-[#F5F6F8] border border-[#E7E9EE]"
              >
                <div className="font-semibold text-[#10131B] truncate">{snap.businessName}</div>
                <div className="mt-1 font-mono-num text-[#0F766E]">
                  Health {snap.healthScore}/100 · Margin{' '}
                  {formatPercent(snap.operatingMarginPct, 1, 'N/A')}
                </div>
                <div className="mt-0.5 text-[11px] text-[#727987]">{snap.generatedAtLabel}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Report View Presets + Clickable Publication Section Index */}
      <div className="no-print max-w-4xl mx-auto space-y-3">
        <div className="flex flex-wrap items-center gap-1.5 bg-white border border-[#E7E9EE] rounded-[12px] p-1.5 text-xs elevation-1">
          {[
            { id: 'consolidated', label: 'Consolidated 17-Section' },
            { id: 'performance', label: 'Business Performance' },
            { id: 'financial', label: 'Financial Focus' },
            { id: 'market', label: 'Market & Competitor' },
            { id: 'customer', label: 'Customer Voice' },
            { id: 'growth', label: 'Growth Progress' },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPreset(p.id as ReportPreset)}
              className={`px-3 py-1.5 rounded-[8px] font-semibold cursor-pointer transition-colors ${
                preset === p.id
                  ? 'bg-[#10131B] text-white'
                  : 'text-[#727987] hover:text-[#10131B] hover:bg-[#F5F6F8]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[#727987] mr-1">Jump to Section:</span>
          {[
            { href: '#sec-exec', label: '1–3. Executive & Diagnosis' },
            { href: '#sec-fin', label: '4–5. Health & Financials' },
            { href: '#sec-market', label: '6–11. Market & Actions' },
            { href: '#sec-intel', label: 'Intelligence 2.0 Brief' },
            { href: '#sec-plans', label: '12–16. Growth & Conclusion' },
            { href: '#sec-limits', label: '17. Integrity & Limits' },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="px-3 py-1.5 rounded-[8px] bg-white border border-[#E7E9EE] hover:border-[#13B8A6] font-medium text-[#10131B] transition-colors"
            >
              {item.label}
            </a>
          ))}
        </div>
      </div>

      {/* Executive Preview Document */}
      <div className="bg-white border border-[#E7E9EE] rounded-[20px] overflow-hidden max-w-4xl mx-auto elevation-2">
        <div className="bg-[#10131B] text-white p-8 sm:p-10 print-break-inside-avoid">
          <div className="flex items-start justify-between gap-4">
            <BrandLogo variant="light" />
            <ReportPublicationSeal className="w-16 h-16 shrink-0" />
          </div>
          <div className="mt-6 text-xs uppercase tracking-[0.14em] text-[#13B8A6]">
            LocalBiz AI · Comprehensive 17-Section Consulting Report
          </div>
          <h3 className="mt-2 font-editorial text-3xl sm:text-4xl text-white">
            {analysis.executive.businessName}
          </h3>
          <p className="mt-1.5 text-sm text-[#8E96A4]">
            {analysis.executive.industry} · {analysis.executive.location}
          </p>
          <div className="mt-3 text-xs font-mono-num text-[#8E96A4]">
            Generated: {new Date(analysis.generatedAt).toLocaleString('en-IN')} · Competitor
            Research:{' '}
            {research?.researchedAt
              ? new Date(research.researchedAt).toLocaleString('en-IN')
              : 'Not yet run'}
          </div>
          <div className="mt-6 pt-5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <div className="text-xs text-[#8E96A4]">Business Health Score</div>
              <div className="font-mono-num text-xl font-bold text-white mt-0.5">
                {analysis.healthScore.overallScore}/100 ({analysis.healthScore.bandLabel})
              </div>
            </div>
            <div>
              <div className="text-xs text-[#8E96A4]">Monthly Revenue</div>
              <div className="font-mono-num text-xl font-bold text-white mt-0.5">
                {formatCurrency(analysis.financials.monthlyRevenue, currency, 'Not entered')}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#8E96A4]">Est. Operating Surplus</div>
              <div className="font-mono-num text-xl font-bold text-[#13B8A6] mt-0.5">
                {formatCurrency(
                  analysis.financials.grossOperatingSurplus,
                  currency,
                  'Insufficient data'
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="p-8 sm:p-10 space-y-8 text-sm text-[#171B24]">
          {(preset === 'consolidated' || preset === 'performance') && (
            <section id="sec-exec" className="scroll-mt-6 print-break-inside-avoid">
              <h4 className="font-display font-bold text-lg text-[#10131B] border-b border-[#E7E9EE] pb-2">
                1–3. Executive Summary &amp; Consultant Diagnosis
              </h4>
              <p className="mt-3 leading-relaxed">{analysis.consultantDiagnosis.whatIsHappening}</p>
              <div className="mt-3 text-xs text-[#727987]">
                Top Priorities: {analysis.executive.topThreePriorities.join(' · ')}
              </div>
            </section>
          )}

          {(preset === 'consolidated' || preset === 'financial' || preset === 'performance') && (
            <section id="sec-fin" className="scroll-mt-6 print-break-inside-avoid">
              <h4 className="font-display font-bold text-lg text-[#10131B] border-b border-[#E7E9EE] pb-2">
                4–5. Business Health &amp; Financial Snapshot
              </h4>
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono-num text-xs">
                <div className="p-3.5 border border-[#E7E9EE] rounded-[12px]">
                  <div className="text-[#727987]">Revenue</div>
                  <div className="font-bold text-sm text-[#10131B] mt-0.5">
                    {formatCurrency(analysis.financials.monthlyRevenue, currency, 'Not entered')}
                  </div>
                </div>
                <div className="p-3.5 border border-[#E7E9EE] rounded-[12px]">
                  <div className="text-[#727987]">Operating Margin</div>
                  <div className="font-bold text-sm text-[#10131B] mt-0.5">
                    {formatPercent(analysis.financials.operatingMarginPct, 1, 'Insufficient data')}
                  </div>
                </div>
                <div className="p-3.5 border border-[#E7E9EE] rounded-[12px]">
                  <div className="text-[#727987]">Break-Even Rev</div>
                  <div className="font-bold text-sm text-[#10131B] mt-0.5">
                    {formatCurrency(
                      analysis.financials.estimatedBreakEvenRevenue,
                      currency,
                      'Insufficient data'
                    )}
                  </div>
                </div>
                <div className="p-3.5 border border-[#E7E9EE] rounded-[12px]">
                  <div className="text-[#727987]">Verified Peers</div>
                  <div className="font-bold text-sm text-[#0F766E] mt-0.5">
                    {discoveredCount} discovered
                  </div>
                </div>
              </div>
            </section>
          )}

          {(preset === 'consolidated' || preset === 'market' || preset === 'growth') && (
            <section id="sec-market" className="scroll-mt-6 print-break-inside-avoid">
              <h4 className="font-display font-bold text-lg text-[#10131B] border-b border-[#E7E9EE] pb-2">
                6–11. Competitor Research, Opportunities &amp; Top Recommendations
              </h4>
              <p className="mt-3 text-xs text-[#727987]">
                {research?.connected
                  ? `Verified via ${research.providerSummary}: ${research.marketOverview}`
                  : 'Local Market Intelligence can be run in Competitor Intelligence to embed verified neighborhood findings in the PDF.'}
              </p>
              {research?.offlineIntelligence && (
                <div className="mt-3 p-3.5 rounded-[12px] bg-[#F5F6F8] border border-[#E7E9EE] text-xs space-y-1">
                  <div className="font-semibold text-[#10131B]">
                    Physical Street Potential: {research.offlineIntelligence.overallCommercialPotential} (
                    {research.offlineIntelligence.dataCoverageStatus})
                  </div>
                  <p className="text-[#727987]">
                    {research.offlineIntelligence.sixSectionSummary.commercialActivity}
                  </p>
                  <p className="text-[#0F766E] font-medium">
                    {research.offlineIntelligence.sixSectionSummary.offlineOpportunity}
                  </p>
                </div>
              )}
              <ul className="mt-3 space-y-2 text-xs text-[#727987]">
                {analysis.topStrategicRecommendations.map((r) => (
                  <li key={r.id}>
                    <span className="font-semibold text-[#10131B]">
                      #{r.rank} [{r.tier ?? 'Immediate'} · {r.priority}] {r.recommendedAction}
                    </span>{' '}
                    — {r.whyItMatters} (Cost: {r.estimatedCost} · KPI: {r.successKpi})
                  </li>
                ))}
              </ul>
            </section>
          )}

          {intel && (preset === 'consolidated' || preset === 'performance' || preset === 'customer' || preset === 'growth') && (
            <section id="sec-intel" className="scroll-mt-6 print-break-inside-avoid space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E9EE] pb-2">
                <h4 className="font-display font-bold text-lg text-[#10131B]">
                  Intelligence Engine 2.0 Consulting Brief
                </h4>
                <span className="text-xs font-mono-num text-[#0F766E] font-semibold">
                  Quality Control: {intel.qualityControl.passedCount}/{intel.qualityControl.totalChecks} checks passed
                </span>
              </div>

              {intel.relationships.length > 0 && (
                <div className="space-y-1.5 text-xs">
                  <div className="font-semibold text-[#10131B]">Cross-Metric Discoveries</div>
                  {intel.relationships.map((rel) => (
                    <div key={rel.id} className="p-3 rounded-[10px] bg-[#F5F6F8] border border-[#E7E9EE]">
                      <span className="font-semibold text-[#10131B]">{rel.patternTitle}:</span>{' '}
                      <span className="text-[#242A35]">{rel.diagnosis}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-[10px] border border-[#E7E9EE] space-y-1.5">
                  <div className="font-semibold text-[#10131B]">Leading Root-Cause Hypotheses</div>
                  {intel.hypotheses.slice(0, 3).map((h, i) => (
                    <div key={h.id}>
                      <span className="font-semibold text-[#0F766E]">
                        #{i + 1} {h.issueTitle} ({h.confidence}):
                      </span>{' '}
                      <span className="text-[#242A35]">{h.statement}</span>
                    </div>
                  ))}
                </div>

                <div className="p-3.5 rounded-[10px] border border-red-200 bg-red-50/50 space-y-1.5">
                  <div className="font-semibold text-red-900">What NOT To Do Guardrails</div>
                  {intel.whatNotToDo.slice(0, 3).map((w, i) => (
                    <div key={i} className="text-red-900">
                      <strong>Avoid {w.option}:</strong> {w.whyAvoid}
                    </div>
                  ))}
                </div>
              </div>

              {customerVoice?.sixQuestionSummary && (preset === 'consolidated' || preset === 'customer') && (
                <div className="p-3.5 rounded-[10px] bg-[#F5F6F8] border border-[#E7E9EE] text-xs space-y-1">
                  <div className="font-semibold text-[#10131B]">Customer Voice 6-Question Synthesis</div>
                  <p>
                    <strong>Appreciated:</strong> {customerVoice.sixQuestionSummary.whatCustomersAppreciate}
                  </p>
                  <p>
                    <strong>Complaints &amp; Worsening:</strong> {customerVoice.sixQuestionSummary.mainComplaints}{' '}
                    {customerVoice.sixQuestionSummary.worseningProblems}
                  </p>
                  <p className="text-[#0F766E] font-medium">
                    <strong>Priority Action:</strong> {customerVoice.sixQuestionSummary.priorityActionWithEvidence}
                  </p>
                </div>
              )}

              {intel.whatWeStillNeedToKnow.length > 0 && (
                <div className="p-3.5 rounded-[10px] border border-amber-200 bg-amber-50/50 text-xs space-y-1">
                  <div className="font-semibold text-amber-900">What We Still Need To Know</div>
                  {intel.whatWeStillNeedToKnow.map((gap, i) => (
                    <p key={i} className="text-amber-950">
                      • {gap}
                    </p>
                  ))}
                </div>
              )}
            </section>
          )}

          {(preset === 'consolidated' || preset === 'growth' || preset === 'performance') && (
            <section id="sec-plans" className="scroll-mt-6 print-break-inside-avoid">
              <h4 className="font-display font-bold text-lg text-[#10131B] border-b border-[#E7E9EE] pb-2">
                12–16. Growth Simulations, 30/60/90-Day Plans &amp; Consultant Conclusion
              </h4>
              <p className="mt-3 text-sm leading-relaxed">
                {analysis.consultantSummary.consultantConclusion}
              </p>
            </section>
          )}

          <section id="sec-limits" className="bg-[#F5F6F8] border border-[#E7E9EE] rounded-[12px] p-5 scroll-mt-6 print-break-inside-avoid">
            <h4 className="font-display font-bold text-sm text-[#10131B]">
              17. Research Sources, Data Integrity &amp; Limitations
            </h4>
            <ul className="mt-2 space-y-1.5 text-xs text-[#727987] leading-relaxed">
              {analysis.limitations.map((lim, i) => (
                <li key={i}>• {lim}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};
