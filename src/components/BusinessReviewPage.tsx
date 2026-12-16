import React, { useState } from 'react';
import {
  AlertTriangle,
  CalendarCheck,
  Check,
  CheckCircle2,
  Copy,
  FileCheck2,
  Sparkles,
} from 'lucide-react';
import { generateStructuredBusinessReview } from '../engine/businessReviewEngine';
import {
  AnalysisResult,
  AppPage,
  BusinessProfile,
  BusinessReviewRecord,
  ExecutionTask,
} from '../types/business';

interface BusinessReviewPageProps {
  profile: BusinessProfile;
  analysis: AnalysisResult;
  executionTasks: ExecutionTask[];
  reviews: BusinessReviewRecord[];
  onSaveReview: (review: BusinessReviewRecord) => void;
  onNavigate: (page: AppPage) => void;
}

export const BusinessReviewPage: React.FC<BusinessReviewPageProps> = ({
  profile,
  analysis,
  executionTasks,
  reviews,
  onSaveReview,
  onNavigate,
}) => {
  const [periodType, setPeriodType] = useState<'weekly' | 'monthly'>('monthly');
  const [activeReview, setActiveReview] = useState<BusinessReviewRecord | null>(
    reviews[0] ?? null
  );
  const [copied, setCopied] = useState(false);

  const handleGenerate = () => {
    const generated = generateStructuredBusinessReview({
      profile,
      financials: analysis.financials,
      executionTasks,
      periodType,
    });
    setActiveReview(generated);
    onSaveReview(generated);
  };

  const handleCopy = async () => {
    if (!activeReview) return;
    const summaryText = `${activeReview.periodLabel}\n\n${activeReview.summaryNarrative}\n\nKey Wins:\n${activeReview.keyWins.map((w) => `- ${w}`).join('\n') || '- None logged yet'}\n\nOngoing Bottlenecks:\n${activeReview.ongoingBottlenecks.map((b) => `- ${b}`).join('\n') || '- None detected'}\n\nNext Period Focus:\n${activeReview.nextPeriodFocus.map((n) => `- ${n}`).join('\n')}`;
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-[#0F766E]">
              Business Memory &amp; Review System · Grounded in Logged Workspace History
            </div>
            <h2 className="mt-1 font-display font-bold text-2xl text-[#10131B]">
              Weekly &amp; Monthly Business Reviews
            </h2>
            <p className="mt-1 text-sm text-[#727987] max-w-2xl">
              Generate honest period reviews tracking actual KPI shifts, completed vs. delayed
              actions, customer feedback changes, and market scans without fabricating numbers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex border border-[#E7E9EE] rounded-[10px] overflow-hidden text-xs">
              {(['weekly', 'monthly'] as const).map((pt) => (
                <button
                  key={pt}
                  type="button"
                  onClick={() => setPeriodType(pt)}
                  className={`px-3.5 py-2 font-semibold cursor-pointer ${
                    periodType === pt
                      ? 'bg-[#10131B] text-white'
                      : 'bg-white text-[#727987] hover:bg-slate-50'
                  }`}
                >
                  {pt === 'weekly' ? 'Weekly Check' : 'Monthly Review'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleGenerate}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0F766E] rounded-[10px] cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Generate {periodType === 'weekly' ? 'Weekly' : 'Monthly'} Review</span>
            </button>
          </div>
        </div>
      </section>

      {activeReview ? (
        <section className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs text-[#727987]">
                Generated {new Date(activeReview.generatedAt).toLocaleDateString('en-IN')}
              </div>
              <h3 className="font-display font-bold text-xl text-[#10131B]">
                {activeReview.periodLabel}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#E7E9EE] rounded-[10px] hover:bg-slate-50 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied Summary' : 'Copy Review'}</span>
            </button>
          </div>

          <p className="p-4 rounded-[10px] bg-[#F5F6F8] border border-[#E7E9EE] text-sm text-[#10131B] leading-relaxed">
            {activeReview.summaryNarrative}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono-num">
            <div className="p-3.5 rounded-[10px] border border-[#E7E9EE]">
              <div className="text-[#727987]">Revenue Shift</div>
              <div className="mt-1 font-bold text-base text-[#10131B]">
                {activeReview.metricsSnapshot.revenueDeltaPct !== null
                  ? `${activeReview.metricsSnapshot.revenueDeltaPct > 0 ? '+' : ''}${activeReview.metricsSnapshot.revenueDeltaPct}%`
                  : 'Need 2+ KPIs'}
              </div>
            </div>
            <div className="p-3.5 rounded-[10px] border border-[#E7E9EE]">
              <div className="text-[#727987]">Actions Completed</div>
              <div className="mt-1 font-bold text-base text-emerald-700">
                {activeReview.metricsSnapshot.tasksCompleted}
              </div>
            </div>
            <div className="p-3.5 rounded-[10px] border border-[#E7E9EE]">
              <div className="text-[#727987]">Delayed Actions</div>
              <div className="mt-1 font-bold text-base text-amber-700">
                {activeReview.metricsSnapshot.tasksDelayed}
              </div>
            </div>
            <div className="p-3.5 rounded-[10px] border border-[#E7E9EE]">
              <div className="text-[#727987]">Voice &amp; Market Logs</div>
              <div className="mt-1 font-bold text-base text-[#10131B]">
                {activeReview.metricsSnapshot.feedbackCount} voice ·{' '}
                {activeReview.metricsSnapshot.marketScansCount} scans
              </div>
            </div>
          </div>

          {activeReview.insufficientDataReasons.length > 0 && (
            <div className="p-4 rounded-[10px] bg-amber-50 border border-amber-200 space-y-2 text-xs text-amber-950">
              <div className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-700" />
                <span>Missing Longitudinal Records (Add Real Data to Deepen Reviews)</span>
              </div>
              <ul className="space-y-1">
                {activeReview.insufficientDataReasons.map((r, i) => (
                  <li key={i}>• {r}</li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('kpis')}
                  className="px-2.5 py-1 bg-white border border-amber-300 rounded font-semibold cursor-pointer"
                >
                  Log KPIs
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('roadmap')}
                  className="px-2.5 py-1 bg-white border border-amber-300 rounded font-semibold cursor-pointer"
                >
                  Open Action Centre
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('voice')}
                  className="px-2.5 py-1 bg-white border border-amber-300 rounded font-semibold cursor-pointer"
                >
                  Add Customer Voice
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="border border-[#E7E9EE] rounded-[10px] p-4 space-y-2">
              <div className="font-semibold text-[#10131B] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>Verified Wins</span>
              </div>
              {activeReview.keyWins.length > 0 ? (
                <ul className="space-y-1.5 text-[#171B24]">
                  {activeReview.keyWins.map((w, i) => (
                    <li key={i}>• {w}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-[#727987]">Complete tasks or log positive KPI changes to record wins.</p>
              )}
            </div>

            <div className="border border-[#E7E9EE] rounded-[10px] p-4 space-y-2">
              <div className="font-semibold text-[#10131B] flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-700" />
                <span>Ongoing Bottlenecks</span>
              </div>
              {activeReview.ongoingBottlenecks.length > 0 ? (
                <ul className="space-y-1.5 text-[#171B24]">
                  {activeReview.ongoingBottlenecks.map((b, i) => (
                    <li key={i}>• {b}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-[#727987]">No delayed tasks or margin compression flagged.</p>
              )}
            </div>

            <div className="border border-[#E7E9EE] rounded-[10px] p-4 space-y-2">
              <div className="font-semibold text-[#10131B] flex items-center gap-1.5">
                <FileCheck2 className="w-4 h-4 text-[#0F766E]" />
                <span>Next Period Focus</span>
              </div>
              <ul className="space-y-1.5 text-[#171B24]">
                {activeReview.nextPeriodFocus.map((n, i) => (
                  <li key={i}>• {n}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ) : (
        <section className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-8 text-center space-y-3">
          <CalendarCheck className="w-7 h-7 text-[#0F766E] mx-auto" />
          <h3 className="font-display font-bold text-base text-[#10131B]">
            No Saved Business Reviews Yet
          </h3>
          <p className="text-xs text-[#727987] max-w-md mx-auto">
            Click Generate Monthly Review above to compile your first longitudinal snapshot from
            KPI logs, financial inputs, Action Centre progress, and Customer Voice records.
          </p>
        </section>
      )}

      {reviews.length > 0 && (
        <section className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-3">
          <h3 className="font-display font-bold text-base text-[#10131B]">
            Review Archive ({reviews.length})
          </h3>
          <div className="divide-y divide-[#E7E9EE] border border-[#E7E9EE] rounded-[10px]">
            {reviews.map((rev) => (
              <button
                key={rev.id}
                type="button"
                onClick={() => setActiveReview(rev)}
                className={`w-full text-left p-3.5 text-xs flex items-center justify-between gap-3 hover:bg-slate-50 cursor-pointer ${
                  activeReview?.id === rev.id ? 'bg-[#F5F6F8] font-semibold' : ''
                }`}
              >
                <span className="text-[#10131B]">{rev.periodLabel}</span>
                <span className="text-[#727987] font-mono-num">
                  {new Date(rev.generatedAt).toLocaleDateString('en-IN')}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
