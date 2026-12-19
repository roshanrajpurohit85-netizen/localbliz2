import React, { useMemo, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import type {
  AnalysisResult,
  BusinessProfile,
  ExecutionTask,
  ExecutionTaskStatus,
  RecommendationDecision,
  RecommendationFeedbackReason,
  StrategicRecommendation,
} from '../types/business';
import {
  Badge,
  Button,
  EmptyState,
  Input,
  Modal,
  SectionHeader,
  SegmentedControl,
  Select,
} from './ds';

interface ActionsPageProps {
  profile: BusinessProfile;
  analysis: AnalysisResult;
  executionTasks: ExecutionTask[];
  convertedRecommendationIds: string[];
  onConvertToTask: (rec: StrategicRecommendation) => void;
  onUpdateDecision: (recId: string, decision: RecommendationDecision) => void;
  onAskConsultant: (rec: StrategicRecommendation) => void;
  onUpsertTask: (task: ExecutionTask) => void;
  onDeleteTask: (taskId: string) => void;
  onNavigatePath: (path: string) => void;
}

const REJECT_REASONS: Array<{ id: RecommendationFeedbackReason; label: string }> = [
  { id: 'too_expensive', label: 'Too expensive' },
  { id: 'already_tried', label: 'Already tried' },
  { id: 'did_not_work', label: 'Did not work' },
  { id: 'not_practical', label: 'Not practical' },
  { id: 'not_relevant', label: 'Not relevant' },
];

const TASK_STATUSES: ExecutionTaskStatus[] = [
  'Not Started',
  'In Progress',
  'Completed',
  'Delayed',
];

const OUTCOME_OPTIONS: Array<{
  value: NonNullable<ExecutionTask['outcomeResult']>;
  label: string;
}> = [
  { value: 'Pending Measurement', label: 'Pending measurement' },
  { value: 'Improved', label: 'Improved' },
  { value: 'Neutral', label: 'No change' },
  { value: 'Did Not Work', label: 'Did not work' },
];

export const ActionsPage: React.FC<ActionsPageProps> = ({
  profile,
  analysis,
  executionTasks,
  convertedRecommendationIds,
  onConvertToTask,
  onUpdateDecision,
  onAskConsultant,
  onUpsertTask,
  onDeleteTask,
  onNavigatePath,
}) => {
  const [view, setView] = useState<'tasks' | 'recommendations'>('recommendations');
  const [expandedRecId, setExpandedRecId] = useState<string | null>(null);
  const [showAllRecs, setShowAllRecs] = useState(false);
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [tTitle, setTTitle] = useState('');
  const [tKpi, setTKpi] = useState('');
  const [tDeadline, setTDeadline] = useState('');

  const decisions = profile.recommendationDecisions || {};
  const whatNotToDo = analysis.intelligenceV2?.whatNotToDo || [];

  const activeRecs = useMemo(
    () =>
      analysis.topStrategicRecommendations.filter(
        (r) => decisions[r.id]?.status !== 'rejected'
      ),
    [analysis.topStrategicRecommendations, decisions]
  );

  const visibleRecs = useMemo(
    () => (showAllRecs ? activeRecs : activeRecs.slice(0, 3)),
    [activeRecs, showAllRecs]
  );

  const rejectedCount = analysis.topStrategicRecommendations.length - activeRecs.length;

  const visibleTasks = useMemo(
    () => executionTasks.filter((t) => t.status !== 'Archived'),
    [executionTasks]
  );

  const taskStats = useMemo(() => {
    let done = 0;
    let inProgress = 0;
    let delayed = 0;
    for (const t of visibleTasks) {
      if (t.status === 'Completed') done += 1;
      else if (t.status === 'In Progress') inProgress += 1;
      else if (t.status === 'Delayed') delayed += 1;
    }
    return { done, inProgress, delayed, total: visibleTasks.length };
  }, [visibleTasks]);

  const firstUnconvertedId = useMemo(
    () => activeRecs.find((r) => !convertedRecommendationIds.includes(r.id))?.id ?? null,
    [activeRecs, convertedRecommendationIds]
  );

  const handleAddCustomTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tTitle.trim()) return;
    onUpsertTask({
      id: `task-custom-${Date.now()}`,
      businessId: profile.id,
      ownerId: 'local',
      title: tTitle.trim(),
      objective: 'Owner-created action',
      description: '',
      horizon: 'short',
      priority: 'High',
      status: 'Not Started',
      deadline: tDeadline,
      estimatedCost: 'Owner-defined',
      estimatedEffort: 'Owner-defined',
      kpi: tKpi.trim() || 'Review after 14 days',
      notes: '',
      sourceModule: 'Actions',
    });
    setTTitle('');
    setTKpi('');
    setTDeadline('');
    setNewTaskOpen(false);
    setView('tasks');
  };

  const progressPct = taskStats.total > 0 ? Math.round((taskStats.done / taskStats.total) * 100) : 0;

  return (
    <div className="space-y-8 ds-enter text-left">
      <div>
        <button
          type="button"
          onClick={() => onNavigatePath('/home')}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#566374] hover:text-[#0C1420] mb-2 cursor-pointer transition-colors duration-150"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
          <span>Back to Home</span>
        </button>
        <SectionHeader
          eyebrow="Actions & tasks"
          title="Actions & tasks"
          description="Turn one finding into a tracked task and record whether it worked."
          action={
            <Button variant="secondary" onClick={() => setNewTaskOpen(true)}>
              <Plus className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              <span>Add task</span>
            </Button>
          }
        />
      </div>

      <SegmentedControl
        ariaLabel="Actions view"
        activeId={view}
        onChange={setView}
        items={[
          { id: 'recommendations', label: 'Recommendations', count: activeRecs.length },
          { id: 'tasks', label: 'My tasks', count: visibleTasks.length },
        ]}
      />

      {view === 'recommendations' && (
        <div className="space-y-6">
          {whatNotToDo.length > 0 && (
            <section className="py-4 border-y border-[#E3E8E3] space-y-2">
              <div className="text-[11px] uppercase tracking-[0.06em] font-semibold text-[#8F5A16]">
                Hold off on right now
              </div>
              <ul className="space-y-1.5 text-[15px] text-[#17222D] max-w-[65ch]">
                {whatNotToDo.slice(0, 3).map((w) => (
                  <li key={w.option}>
                    <strong className="font-semibold">{w.option}:</strong>{' '}
                    <span className="text-[#566374]">{w.whyAvoid}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {activeRecs.length === 0 ? (
            <EmptyState
              title="No active recommendations"
              description={
                rejectedCount > 0
                  ? `You dismissed all ${rejectedCount} suggestions. Clear business memory inside Assistant if you want to restore them.`
                  : 'Add at least one month of numbers to see practical next steps.'
              }
              actionLabel={rejectedCount > 0 ? 'Open Assistant' : 'Add your numbers'}
              onAction={() =>
                onNavigatePath(rejectedCount > 0 ? '/assistant' : '/my-business/overview')
              }
            />
          ) : (
            <div className="space-y-4">
              <div className="border-t border-[#E3E8E3] divide-y divide-[#E3E8E3]">
                {visibleRecs.map((rec, idx) => {
                  const converted = convertedRecommendationIds.includes(rec.id);
                  const isPrimaryAction = !converted && rec.id === firstUnconvertedId;
                  const isExpanded = expandedRecId === rec.id;
                  return (
                    <article key={rec.id} id={`rec-card-${rec.id}`} className="py-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-3 text-[13px] text-[#566374] tabular-nums">
                          <span className="font-semibold text-[#0C7A6E]">
                            {String(idx + 1).padStart(2, '0')} · {rec.tier || `Priority ${idx + 1}`}
                          </span>
                          <span>
                            {rec.difficulty} effort · {rec.estimatedCost} · {rec.timeRequired}
                          </span>
                        </div>
                        {converted ? (
                          <Badge variant="success">Added to tasks</Badge>
                        ) : (
                          <Badge variant="estimate">Estimate</Badge>
                        )}
                      </div>

                      <div className="space-y-1 max-w-[65ch]">
                        <h2 className="text-[18px] font-semibold text-[#0C1420] leading-[1.35]">
                          {rec.title}
                        </h2>
                        <p
                          className={`text-[15px] text-[#17222D] leading-[1.55] ${
                            isExpanded ? '' : 'line-clamp-2'
                          }`}
                        >
                          {rec.recommendedAction}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Button
                          variant={isPrimaryAction ? 'primary' : 'secondary'}
                          size="sm"
                          disabled={converted}
                          onClick={() => {
                            onConvertToTask(rec);
                            onUpdateDecision(rec.id, {
                              status: 'accepted',
                              updatedAt: new Date().toISOString(),
                            });
                          }}
                        >
                          {converted ? 'Already in tasks' : 'Convert to task'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-expanded={isExpanded}
                          onClick={() => setExpandedRecId(isExpanded ? null : rec.id)}
                        >
                          <span>{isExpanded ? 'Hide' : 'See why'}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                          )}
                        </Button>
                      </div>

                      {isExpanded && (
                        <div className="space-y-4 pt-4 border-t border-[#E3E8E3]">
                          <p className="text-[15px] text-[#566374] max-w-[65ch]">
                            <strong className="font-semibold text-[#0C1420]">Why it matters:</strong>{' '}
                            {rec.whyItMatters}
                          </p>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-[13px] text-[#566374] leading-[1.55]">
                            <div>
                              <div className="text-[11px] uppercase tracking-[0.06em] font-semibold text-[#0C1420]">
                                Evidence
                              </div>
                              <p className="mt-1">{rec.evidence}</p>
                            </div>
                            <div>
                              <div className="text-[11px] uppercase tracking-[0.06em] font-semibold text-[#0C1420]">
                                Lower-cost option
                              </div>
                              <p className="mt-1">
                                {rec.alternativeApproach ||
                                  'Test on one category or shelf before rolling out.'}
                              </p>
                            </div>
                            <div>
                              <div className="text-[11px] uppercase tracking-[0.06em] font-semibold text-[#0C1420]">
                                Cost, risk &amp; measure
                              </div>
                              <p className="mt-1">
                                Cost: {rec.estimatedCost} · Measure: {rec.successKpi}
                              </p>
                              <p className="mt-1">Risk: {rec.potentialRisks}</p>
                            </div>
                          </div>

                          <div className="pt-3 border-t border-[#E3E8E3] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                            <Button variant="ghost" size="sm" onClick={() => onAskConsultant(rec)}>
                              Ask Assistant
                            </Button>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[13px] text-[#566374] mr-1">Not right?</span>
                              {REJECT_REASONS.map((r) => (
                                <button
                                  key={r.id}
                                  type="button"
                                  onClick={() =>
                                    onUpdateDecision(rec.id, {
                                      status: 'rejected',
                                      reason: r.id,
                                      updatedAt: new Date().toISOString(),
                                    })
                                  }
                                  className="px-2.5 py-1 rounded-[6px] border border-[#E3E8E3] text-[13px] text-[#566374] hover:text-[#17222D] hover:bg-white cursor-pointer transition-colors duration-150"
                                >
                                  {r.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              {activeRecs.length > 3 && (
                <div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowAllRecs((prev) => !prev)}
                  >
                    {showAllRecs ? 'Show top 3 only' : `Show all (${activeRecs.length})`}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {view === 'tasks' && (
        <div className="space-y-6">
          {visibleTasks.length > 0 && (
            <div className="space-y-2 max-w-xl">
              <div className="flex items-baseline justify-between gap-3 text-[13px] tabular-nums">
                <span className="font-semibold text-[#0C1420]">
                  {taskStats.done} of {taskStats.total} completed
                </span>
                <span className="text-[#566374]">
                  {taskStats.inProgress} in progress
                  {taskStats.delayed > 0 ? ` · ${taskStats.delayed} delayed` : ''}
                </span>
              </div>
              <div className="h-[4px] w-full bg-[#E2E5EB] rounded-[2px] overflow-hidden">
                <div
                  className="h-full w-full bg-[#0B7A6E] origin-left transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  style={{ transform: `scaleX(${Math.max(0, Math.min(100, progressPct)) / 100})` }}
                />
              </div>
            </div>
          )}

          {visibleTasks.length === 0 ? (
            <EmptyState
              title="No tasks yet"
              description="Convert a recommendation or add your own task to track progress and outcomes."
              actionLabel="Browse recommendations"
              onAction={() => setView('recommendations')}
            />
          ) : (
            <div className="border-t border-b border-[#E3E8E3] divide-y divide-[#E3E8E3]">
              {visibleTasks.map((task) => (
                <div
                  key={task.id}
                  className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0 max-w-[65ch]">
                    <h3 className="text-[15px] font-semibold text-[#0C1420]">{task.title}</h3>
                    {task.description && (
                      <p className="text-[13px] text-[#566374]">{task.description}</p>
                    )}
                    <p className="text-[13px] text-[#566374]">
                      Measure: <span className="text-[#17222D]">{task.kpi}</span>
                      {task.deadline ? ` · Due ${task.deadline}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Select
                      aria-label="Task status"
                      value={task.status}
                      onChange={(e) =>
                        onUpsertTask({ ...task, status: e.target.value as ExecutionTaskStatus })
                      }
                      options={TASK_STATUSES.map((s) => ({ value: s, label: s }))}
                      className="h-8 text-[13px]"
                    />
                    <Select
                      aria-label="Outcome"
                      value={task.outcomeResult || 'Pending Measurement'}
                      onChange={(e) =>
                        onUpsertTask({
                          ...task,
                          outcomeResult: e.target.value as ExecutionTask['outcomeResult'],
                        })
                      }
                      options={OUTCOME_OPTIONS}
                      className="h-8 text-[13px]"
                    />
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label="Delete task"
                      className="w-8 h-8 rounded-[6px] inline-flex items-center justify-center text-[#566374] hover:text-[#9F3C38] hover:bg-white cursor-pointer transition-colors duration-150"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <Modal
        open={newTaskOpen}
        onClose={() => setNewTaskOpen(false)}
        title="Add a custom task"
        footer={
          <>
            <Button variant="secondary" onClick={() => setNewTaskOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="custom-task-form" variant="dark">
              Save task
            </Button>
          </>
        }
      >
        <form id="custom-task-form" onSubmit={handleAddCustomTask} className="space-y-4">
          <Input
            label="What will you do?"
            required
            placeholder="e.g. Review top 5 supplier invoices"
            value={tTitle}
            onChange={(e) => setTTitle(e.target.value)}
          />
          <Input
            label="How will you measure success?"
            placeholder="e.g. Lower monthly stock cost by ₹5,000"
            value={tKpi}
            onChange={(e) => setTKpi(e.target.value)}
          />
          <Input
            label="Target date (optional)"
            type="date"
            value={tDeadline}
            onChange={(e) => setTDeadline(e.target.value)}
          />
        </form>
      </Modal>
    </div>
  );
};
