import React, { useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  Info,
  Layers,
  MessageSquareText,
  PlusSquare,
  ShieldAlert,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import {
  BusinessProfile,
  RecommendationDecision,
  RecommendationFeedbackReason,
  RecommendationTier,
  StrategicRecommendation,
} from '../types/business';
import { ProblemToActionJourneyGraphic } from './graphics/LocalBizVisuals';

interface StrategicRecommendationsPageProps {
  profile: BusinessProfile;
  recommendations: StrategicRecommendation[];
  convertedRecommendationIds: string[];
  onConvertToTask: (rec: StrategicRecommendation) => void;
  onUpdateDecision?: (recId: string, decision: RecommendationDecision) => void;
  onAskConsultant?: (rec: StrategicRecommendation) => void;
}

const REJECTION_REASON_OPTIONS: Array<{ value: RecommendationFeedbackReason; label: string }> = [
  { value: 'too_expensive', label: 'Too Expensive' },
  { value: 'already_tried', label: 'Already Tried' },
  { value: 'did_not_work', label: 'Did Not Work' },
  { value: 'not_practical', label: 'Not Practical' },
  { value: 'not_relevant', label: 'Not Relevant' },
];

export const StrategicRecommendationsPage: React.FC<StrategicRecommendationsPageProps> = ({
  profile,
  recommendations,
  convertedRecommendationIds,
  onConvertToTask,
  onUpdateDecision,
  onAskConsultant,
}) => {
  const decisions = profile.recommendationDecisions ?? {};
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editedActionMap, setEditedActionMap] = useState<Record<string, string>>({});
  const [expandedAuditMap, setExpandedAuditMap] = useState<Record<string, boolean>>({});
  const [tierFilter, setTierFilter] = useState<'All' | RecommendationTier>('All');

  const visibleRecommendations =
    tierFilter === 'All'
      ? recommendations
      : recommendations.filter((r) => (r.tier ?? 'Immediate') === tierFilter);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-5">
        <div>
          <div className="text-xs font-semibold text-[#0F766E]">
            Improve My Business · {profile.businessName}
          </div>
          <h2 className="mt-1 type-page-heading text-[#10131B]">
            Practical Ways to Improve Your Business
          </h2>
          <p className="mt-1 text-sm text-[#727987] max-w-3xl">
            Ordered by impact, affordability, and how easy each step is to start. Every suggestion
            follows a transparent 6-part chain from problem and evidence to measurable KPI.
          </p>
        </div>

        <ProblemToActionJourneyGraphic className="max-w-3xl" />

        {/* Interactive Priority vs. Execution Effort Overview Map */}
        {recommendations.length > 0 && (
          <div className="rounded-[12px] bg-[#F5F6F8] border border-[#E7E9EE] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#10131B]">
                Priority &amp; Execution Effort Overview Map
              </span>
              <span className="text-[11px] text-[#727987]">
                Click any node to jump directly to its 15-point brief
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              {(['Easy', 'Moderate', 'Complex'] as const).map((bucket) => {
                const items = recommendations.filter((r) =>
                  bucket === 'Easy'
                    ? r.difficulty === 'Low'
                    : bucket === 'Moderate'
                      ? r.difficulty === 'Medium'
                      : r.difficulty === 'High'
                );
                return (
                  <div
                    key={bucket}
                    className="rounded-[10px] bg-white border border-[#E7E9EE] p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#727987]">
                      <span>{bucket} Effort</span>
                      <span className="font-mono-num text-[#10131B]">{items.length}</span>
                    </div>
                    {items.length === 0 ? (
                      <div className="text-[11px] text-[#727987]">No actions in this band</div>
                    ) : (
                      <div className="space-y-1.5">
                        {items.map((r) => (
                          <a
                            key={r.id}
                            href={`#rec-card-${r.id}`}
                            className="block rounded-md bg-[#F5F6F8] hover:bg-[#13B8A6]/12 border border-[#E7E9EE] hover:border-[#13B8A6] px-2.5 py-1.5 transition-colors"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono-num font-bold text-[#0F766E]">
                                #{r.rank}
                              </span>
                              <span className="text-[10px] font-semibold text-[#727987]">
                                {r.priority}
                              </span>
                            </div>
                            <div className="font-medium text-[#10131B] truncate mt-0.5">
                              {r.title || r.recommendedAction}
                            </div>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="inline-flex flex-wrap rounded-[10px] border border-[#E7E9EE] bg-[#F5F6F8] p-1 text-xs">
            {(['All', 'Immediate', 'Next Steps', 'Longer-Term'] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setTierFilter(tier)}
                className={`px-3 py-1.5 rounded-[7px] font-semibold cursor-pointer transition-colors ${
                  tierFilter === tier
                    ? 'bg-[#10131B] text-white'
                    : 'text-[#727987] hover:text-[#10131B]'
                }`}
              >
                {tier === 'All' ? `All Actions (${recommendations.length})` : tier}
              </button>
            ))}
          </div>
          <span className="text-xs text-[#727987]">
            Rejecting with a reason adapts alternatives automatically
          </span>
        </div>
      </div>

      <div className="space-y-5">
        {visibleRecommendations.map((rec) => {
          const isConverted = convertedRecommendationIds.includes(rec.id);
          const currentDecision = decisions[rec.id];
          const customActionText =
            editedActionMap[rec.id] ?? currentDecision?.editedAction ?? rec.recommendedAction;
          const isEditing = editingId === rec.id;

          const priorityColor =
            rec.priority === 'Critical'
              ? 'text-red-700'
              : rec.priority === 'High'
                ? 'text-[#0F766E]'
                : 'text-amber-700';

          const statusLabel =
            currentDecision?.status === 'accepted'
              ? 'Accepted'
              : currentDecision?.status === 'saved'
                ? 'Saved for Later'
                : currentDecision?.status === 'rejected'
                  ? 'Rejected'
                  : null;

          return (
            <article
              key={rec.id}
              id={`rec-card-${rec.id}`}
              className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-5 scroll-mt-6"
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-[#727987]">
                    Rank #{rec.rank} ·{' '}
                    <span className="font-semibold text-[#10131B]">
                      {rec.tier ?? 'Immediate'}
                    </span>{' '}
                    ·{' '}
                    <span className={`font-semibold ${priorityColor}`}>
                      {rec.priority} Priority
                    </span>{' '}
                    · Difficulty: {rec.difficulty} · Confidence:{' '}
                    <span className="font-semibold text-[#10131B]">{rec.confidenceLevel}</span>
                    {statusLabel && (
                      <>
                        {' '}
                        · Owner Status:{' '}
                        <span className="font-semibold text-[#0F766E]">{statusLabel}</span>
                      </>
                    )}
                  </div>
                  <h3 className="mt-1 font-display font-bold text-xl text-[#10131B]">
                    {rec.title || rec.recommendedAction}
                  </h3>

                  {rec.whyPrioritizedOverAlternatives && (
                    <div className="mt-2 p-2.5 rounded-[8px] bg-[#13B8A6]/10 border border-[#13B8A6]/30 text-xs text-[#0F766E] font-medium">
                      Why prioritized first: {rec.whyPrioritizedOverAlternatives}
                    </div>
                  )}

                  {isEditing ? (
                    <div className="mt-2 flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={customActionText}
                        onChange={(e) =>
                          setEditedActionMap((prev) => ({ ...prev, [rec.id]: e.target.value }))
                        }
                        className="flex-1 rounded-[10px] border border-[#E7E9EE] px-3 py-1.5 text-sm text-[#10131B]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          if (onUpdateDecision) {
                            onUpdateDecision(rec.id, {
                              status: currentDecision?.status ?? 'saved',
                              editedAction: customActionText,
                              updatedAt: new Date().toISOString(),
                            });
                          }
                        }}
                        className="px-3 py-1.5 rounded-[10px] bg-[#0F766E] text-white text-xs font-semibold cursor-pointer"
                      >
                        Done Editing
                      </button>
                    </div>
                  ) : (
                    <p className="mt-1.5 text-sm font-medium text-[#0F766E]">{customActionText}</p>
                  )}
                  {rec.alternativeApproach && (
                    <p className="mt-1 text-xs text-[#727987]">
                      <strong className="text-[#10131B]">Lower-cost alternative:</strong>{' '}
                      {rec.alternativeApproach}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="font-mono-num text-xs font-semibold text-[#10131B] bg-[#F5F6F8] border border-[#E7E9EE] rounded-[10px] px-3 py-2">
                    Est. Cost: {rec.estimatedCost}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onConvertToTask({ ...rec, recommendedAction: customActionText })
                    }
                    disabled={isConverted}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-[10px] transition-colors whitespace-nowrap cursor-pointer ${
                      isConverted
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-[#10131B] text-white hover:bg-[#18243A]'
                    }`}
                  >
                    {isConverted ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>In Action Centre</span>
                      </>
                    ) : (
                      <>
                        <PlusSquare className="w-3.5 h-3.5 text-[#13B8A6]" />
                        <span>Convert to Action Task</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Owner Workflow & Decision Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 pb-2 border-y border-[#E7E9EE] text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  {onUpdateDecision && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateDecision(rec.id, {
                            status: 'accepted',
                            editedAction:
                              customActionText !== rec.recommendedAction
                                ? customActionText
                                : currentDecision?.editedAction,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border font-medium cursor-pointer ${
                          currentDecision?.status === 'accepted'
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-white border-[#E7E9EE] text-[#727987] hover:text-[#10131B]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Accept</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateDecision(rec.id, {
                            status: 'saved',
                            editedAction:
                              customActionText !== rec.recommendedAction
                                ? customActionText
                                : currentDecision?.editedAction,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border font-medium cursor-pointer ${
                          currentDecision?.status === 'saved'
                            ? 'bg-sky-50 border-sky-300 text-sky-800'
                            : 'bg-white border-[#E7E9EE] text-[#727987] hover:text-[#10131B]'
                        }`}
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                        <span>Save for Later</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateDecision(rec.id, {
                            status: 'rejected',
                            reason: currentDecision?.reason ?? 'not_relevant',
                            editedAction:
                              customActionText !== rec.recommendedAction
                                ? customActionText
                                : currentDecision?.editedAction,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border font-medium cursor-pointer ${
                          currentDecision?.status === 'rejected'
                            ? 'bg-red-50 border-red-300 text-red-800'
                            : 'bg-white border-[#E7E9EE] text-[#727987] hover:text-[#10131B]'
                        }`}
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingId(isEditing ? null : rec.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#E7E9EE] text-[#727987] hover:text-[#10131B] font-medium cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{isEditing ? 'Cancel Edit' : 'Customize Action'}</span>
                  </button>
                  {onAskConsultant && (
                    <button
                      type="button"
                      onClick={() =>
                        onAskConsultant({ ...rec, recommendedAction: customActionText })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#13B8A6]/40 bg-[#13B8A6]/10 text-[#0F766E] hover:bg-[#13B8A6]/15 font-medium cursor-pointer"
                    >
                      <MessageSquareText className="w-3.5 h-3.5" />
                      <span>Ask Consultant Clarification</span>
                    </button>
                  )}
                </div>
              </div>

              {onUpdateDecision && currentDecision?.status === 'rejected' && (
                <div className="p-3 rounded-[10px] bg-red-50/70 border border-red-200 flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-red-900">Why doesn&apos;t this fit?</span>
                  {REJECTION_REASON_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        onUpdateDecision(rec.id, {
                          ...currentDecision,
                          status: 'rejected',
                          reason: opt.value,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      className={`px-2.5 py-1 rounded-md border font-medium cursor-pointer transition-colors ${
                        currentDecision.reason === opt.value
                          ? 'bg-red-700 text-white border-red-700'
                          : 'bg-white text-red-800 border-red-200 hover:bg-red-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-[10px] bg-[#F5F6F8]/70 border border-[#E7E9EE] text-sm">
                <div>
                  <div className="text-xs font-semibold text-[#727987]">1. What Is Happening</div>
                  <p className="mt-1 text-[#171B24] font-medium">{rec.problemIdentified}</p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#727987]">2. Supporting Evidence</div>
                  <p className="mt-1 text-[#171B24] text-xs leading-relaxed">{rec.evidence}</p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#727987]">
                    3. Why It Matters (Impact &amp; Cause)
                  </div>
                  <p className="mt-1 text-[#727987] text-xs leading-relaxed">
                    {rec.whyItMatters} {rec.rootCause}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 space-y-3">
                  <div>
                    <div className="text-xs font-semibold text-[#10131B] mb-2">
                      4. What To Do (Step-by-Step Instructions)
                    </div>
                    <ul className="space-y-2">
                      {rec.steps.map((step, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-[#171B24]">
                          <CheckCircle2 className="w-4 h-4 text-[#13B8A6] mt-0.5 shrink-0" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="border border-[#E7E9EE] rounded-[10px] overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedAuditMap((prev) => ({ ...prev, [rec.id]: !prev[rec.id] }))
                      }
                      aria-expanded={Boolean(expandedAuditMap[rec.id])}
                      className="w-full px-3.5 py-2.5 bg-[#F5F6F8] hover:bg-slate-100 flex items-center justify-between gap-2 text-xs font-semibold text-[#10131B] cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5 text-[#0F766E]" />
                        <span>Assumptions, Potential Risks &amp; Data Limitations</span>
                      </span>
                      {expandedAuditMap[rec.id] ? (
                        <ChevronUp className="w-4 h-4 text-[#727987]" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#727987]" />
                      )}
                    </button>
                    {expandedAuditMap[rec.id] && (
                      <div className="p-3.5 space-y-2.5 bg-white border-t border-[#E7E9EE]">
                        <div className="p-3 rounded-[8px] border border-amber-200 bg-amber-50/60 text-xs text-amber-950 flex items-start gap-2">
                          <ShieldAlert className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
                          <div>
                            <span className="font-semibold">Potential Risks &amp; Guardrails: </span>
                            <span>{rec.potentialRisks}</span>
                          </div>
                        </div>

                        <div className="p-3 rounded-[8px] border border-[#E7E9EE] bg-[#F5F6F8] text-xs text-[#727987] flex items-start gap-2">
                          <Info className="w-4 h-4 text-[#0F766E] mt-0.5 shrink-0" />
                          <div>
                            <span className="font-semibold text-[#10131B]">
                              15. Data Limitations &amp; Caveats:{' '}
                            </span>
                            <span>{rec.dataLimitations}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-3 border border-[#E7E9EE] rounded-[10px] p-4 bg-white text-xs">
                  <div className="flex items-start gap-2">
                    <Layers className="w-4 h-4 text-[#0F766E] shrink-0" />
                    <div>
                      <span className="text-[#727987] block">Required Resources</span>
                      <span className="text-[#171B24] font-medium">{rec.requiredResources}</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Wallet className="w-4 h-4 text-[#0F766E] shrink-0" />
                    <div>
                      <span className="text-[#727987] block">5. Effort, Cost &amp; Assumptions</span>
                      <span className="text-[#171B24] font-medium">
                        {rec.difficulty} Effort · {rec.estimatedCost} — {rec.costAssumptions}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#0F766E] shrink-0" />
                    <div>
                      <span className="text-[#727987] block">Expected Outcome (Illustrative, Not Guaranteed)</span>
                      <span className="text-[#171B24] font-medium">{rec.expectedImpact}</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Target className="w-4 h-4 text-[#0F766E] shrink-0" />
                    <div>
                      <span className="text-[#727987] block">6. How Success Is Measured (KPI)</span>
                      <span className="text-[#171B24] font-medium">{rec.successKpi}</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Clock className="w-4 h-4 text-[#0F766E] shrink-0" />
                    <div>
                      <span className="text-[#727987] block">Timeline</span>
                      <span className="text-[#171B24] font-medium">{rec.timeRequired}</span>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

