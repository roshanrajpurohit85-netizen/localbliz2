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
  Card,
  EmptyState,
  Input,
  Modal,
  SectionHeader,
  SegmentedControl,
  Select,
} from './ds';
import {
  ActionTimelineGraphic,
  EmptyStateArtwork,
  ImpactEffortItem,
  ImpactEffortMatrixGraphic,
  ProblemToActionJourneyGraphic,
} from './graphics/LocalBizVisuals';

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

  const matrixItems = useMemo<ImpactEffortItem[]>(
    () =>
      activeRecs.map((rec) => {
        const diff = (rec.difficulty || '').toLowerCase();
        const effort: ImpactEffortItem['effort'] =
          diff === 'low' || diff === 'medium' || diff === 'high' ? diff : 'medium';
        const impact: ImpactEffortItem['impact'] =
          rec.priority === 'Critical' || rec.priority === 'High' ? 'high' : 'medium';
        return {
          id: rec.id,
          title: rec.title,
          impact,
          effort,
          priority: rec.priority,
        };
      }),
    [activeRecs]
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

  return (
    <div className="space-y-6 ds-enter">
      <div>
        <button
          type="button"
          onClick={() => onNavigatePath('/home')}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#575E6B] hover:text-[#10131B] mb-2 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
          <span>Back to Home</span>
        </button>
        <SectionHeader
          eyebrow="Growth & Actions"
          title="Growth & Actions"
          description="Priority steps and tracked tasks."
          whyItMatters="Pick one practical step, turn it into a tracked task, and record whether it worked so future advice stays sharp."
          action={
            <Button variant="secondary" onClick={() => setNewTaskOpen(true)}>
              <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Add custom task</span>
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
        <div className="space-y-4">
          {whatNotToDo.length > 0 && (
            <Card tone="subtle" padding="md" className="space-y-2">
              <div className="ds-label text-[#8A4F0B]">What to avoid right now</div>
              <ul className="space-y-1.5 text-[14px] text-[#171B24]">
                {whatNotToDo.map((w) => (
                  <li key={w.option}>
                    <strong>{w.option}:</strong> <span className="text-[#575E6B]">{w.whyAvoid}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <div className="rounded-[12px] border border-[#E7E9EE] bg-white px-4 py-3 overflow-x-auto">
            <ProblemToActionJourneyGraphic className="min-w-[520px] max-w-[780px]" />
          </div>

          {activeRecs.length >= 2 && (
            <Card padding="md" className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="type-card text-[#10131B]">Impact vs. effort</h2>
                <span className="type-meta text-[#575E6B]">Select a point to inspect</span>
              </div>
              <ImpactEffortMatrixGraphic
                items={matrixItems}
                activeId={expandedRecId}
                onSelect={(id) => {
                  setExpandedRecId(id);
                  document
                    .getElementById(`rec-card-${id}`)
                    ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }}
                className="max-w-[640px]"
              />
            </Card>
          )}

          {activeRecs.length === 0 ? (
            <EmptyState
              illustration={<EmptyStateArtwork />}
              title="No active recommendations"
              description={
                rejectedCount > 0
                  ? `You dismissed all ${rejectedCount} suggestions. Clear business memory inside Assistant if you want to restore them.`
                  : 'Add at least one month of numbers to generate tailored recommendations.'
              }
              actionLabel={rejectedCount > 0 ? 'Open Assistant' : 'Add your numbers'}
              onAction={() => onNavigatePath(rejectedCount > 0 ? '/assistant' : '/my-business/overview')}
            />
          ) : (
            <div className="space-y-3">
              {activeRecs.map((rec, idx) => {
                const converted = convertedRecommendationIds.includes(rec.id);
                const isPrimaryAction = !converted && rec.id === firstUnconvertedId;
                const isExpanded = expandedRecId === rec.id;
                return (
                  <div key={rec.id} id={`rec-card-${rec.id}`}>
                    <Card
                      padding="md"
                      className={`space-y-3.5 transition-colors ${
                        isExpanded ? 'border-[#CBD1DC]' : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="type-meta text-[#0B7A6F]">
                            {String(idx + 1).padStart(2, '0')} · {rec.tier || `Priority ${idx + 1}`}
                          </span>
                          <span className="text-[12.5px] text-[#575E6B] tabular-nums">
                            {rec.difficulty} effort · {rec.estimatedCost} · {rec.timeRequired}
                          </span>
                        </div>
                        {converted ? (
                          <Badge variant="success">Added to tasks</Badge>
                        ) : (
                          <Badge variant="estimate">Estimate</Badge>
                        )}
                      </div>

                      <div className="space-y-1">
                        <h2 className="type-card text-[#10131B]">{rec.title}</h2>
                        <p
                          className={`type-body text-[#374151] ${
                            isExpanded ? '' : 'line-clamp-1'
                          }`}
                        >
                          {rec.recommendedAction}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap items-center gap-2">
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
                            <span>{isExpanded ? 'Hide details' : 'Details'}</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                            )}
                          </Button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="space-y-4 pt-3.5 border-t border-[#E7E9EE]">
                          <p className="type-body text-[#575E6B]">
                            <strong className="font-semibold text-[#10131B]">Why it matters:</strong>{' '}
                            {rec.whyItMatters}
                          </p>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[13px] text-[#575E6B] leading-[1.55]">
                            <div>
                              <div className="font-semibold text-[#10131B]">Evidence</div>
                              <p className="mt-1">{rec.evidence}</p>
                            </div>
                            <div>
                              <div className="font-semibold text-[#10131B]">Lower-cost option</div>
                              <p className="mt-1">
                                {rec.alternativeApproach ||
                                  'Test on one category or shelf before rolling out.'}
                              </p>
                            </div>
                            <div>
                              <div className="font-semibold text-[#10131B]">Cost, risk &amp; measure</div>
                              <p className="mt-1">
                                Cost: {rec.estimatedCost} · Success KPI: {rec.successKpi}
                              </p>
                              <p className="mt-1">Risk: {rec.potentialRisks}</p>
                            </div>
                          </div>

                          <div className="pt-3 border-t border-[#E7E9EE] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                            <Button variant="ghost" size="sm" onClick={() => onAskConsultant(rec)}>
                              Ask Assistant
                            </Button>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[12px] text-[#575E6B] mr-1">Not right?</span>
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
                                  className="px-2.5 py-1 rounded-[8px] border border-[#E7E9EE] text-[12px] text-[#575E6B] hover:text-[#171B24] hover:bg-[#F0F2F5] cursor-pointer transition-colors"
                                >
                                  {r.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </Card>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {view === 'tasks' && (
        <div className="space-y-4">
          {visibleTasks.length > 0 && (
            <Card padding="md" className="space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="type-card text-[#10131B]">Execution progress</h2>
                <span className="text-[12.5px] text-[#575E6B] tabular-nums">
                  {taskStats.done} of {taskStats.total} completed
                </span>
              </div>
              <ActionTimelineGraphic
                done={taskStats.done}
                inProgress={taskStats.inProgress}
                delayed={taskStats.delayed}
                total={taskStats.total}
                className="max-w-[560px]"
              />
            </Card>
          )}

          {visibleTasks.length === 0 ? (
            <EmptyState
              illustration={<EmptyStateArtwork />}
              title="No tasks yet"
              description="Convert a recommendation or add your own custom task to track progress and outcomes."
              actionLabel="Browse recommendations"
              onAction={() => setView('recommendations')}
            />
          ) : (
            visibleTasks.map((task) => (
              <Card key={task.id} padding="md" className="space-y-3">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-[16px] font-semibold text-[#10131B]">{task.title}</h3>
                    {task.description && (
                      <p className="text-[14px] text-[#575E6B]">{task.description}</p>
                    )}
                    <p className="text-[12px] text-[#575E6B]">
                      Success KPI: <strong className="text-[#10131B]">{task.kpi}</strong>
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
                      className="h-9 text-[12px]"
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
                      className="h-9 text-[12px]"
                    />
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label="Delete task"
                      className="w-9 h-9 rounded-[8px] inline-flex items-center justify-center text-[#575E6B] hover:text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              </Card>
            ))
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
