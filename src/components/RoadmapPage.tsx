import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  Columns3,
  Info,
  List,
  Plus,
  Search,
  StickyNote,
  Target,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  BusinessProfile,
  ExecutionTask,
  ExecutionTaskStatus,
  RoadmapTask,
} from '../types/business';
import { getCurrencySymbol } from '../utils/formatters';
import { ActionTimelineGraphic } from './graphics/LocalBizVisuals';

interface RoadmapPageProps {
  profile: BusinessProfile;
  roadmapTasks: RoadmapTask[];
  executionTasks: ExecutionTask[];
  onUpsertTask: (task: ExecutionTask) => void;
  onDeleteTask: (taskId: string) => void;
  onToggleBaselineTask: (taskId: string) => void;
}

const ALL_STATUSES: ExecutionTaskStatus[] = [
  'Not Started',
  'In Progress',
  'Completed',
  'Delayed',
  'Needs Review',
];

const OUTCOME_RESULTS: Array<NonNullable<ExecutionTask['outcomeResult']>> = [
  'Pending Measurement',
  'Improved',
  'Neutral',
  'Did Not Work',
];

const STATUS_STYLE: Record<ExecutionTaskStatus, string> = {
  'Not Started': 'bg-slate-100 text-slate-700 border-[#E7E9EE]',
  'In Progress': 'bg-sky-50 text-sky-800 border-sky-200',
  Completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Delayed: 'bg-red-50 text-red-800 border-red-200',
  'Needs Review': 'bg-amber-50 text-amber-800 border-amber-200',
  Archived: 'bg-slate-100 text-slate-500 border-[#E7E9EE]',
};

export const RoadmapPage: React.FC<RoadmapPageProps> = ({
  profile,
  roadmapTasks,
  executionTasks,
  onUpsertTask,
  onDeleteTask,
  onToggleBaselineTask,
}) => {
  const [viewMode, setViewMode] = useState<'list' | 'kanban' | 'calendar'>('list');
  const [horizonFilter, setHorizonFilter] = useState<'all' | 'short' | 'medium' | 'sixty' | 'long'>(
    'all'
  );
  const [statusFilter, setStatusFilter] = useState<'all' | ExecutionTaskStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'High' | 'Medium' | 'Standard'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);

  const defaultZeroCost = `${getCurrencySymbol(profile.currencyCode ?? 'INR').trim()}0`;

  // Create custom task form state
  const [title, setTitle] = useState('');
  const [objective, setObjective] = useState('');
  const [horizon, setHorizon] = useState<'short' | 'medium' | 'sixty' | 'long'>('medium');
  const [priority, setPriority] = useState<'High' | 'Medium' | 'Standard'>('High');
  const [deadline, setDeadline] = useState('');
  const [estimatedCost, setEstimatedCost] = useState(defaultZeroCost);
  const [kpi, setKpi] = useState('');
  const [notes, setNotes] = useState('');
  const [stepsText, setStepsText] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [newStepDraft, setNewStepDraft] = useState<Record<string, string>>({});
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<ExecutionTaskStatus | null>(null);

  // Merge stored ExecutionTasks with deterministic roadmap baseline items (preserving any customized statuses)
  const mergedTasks = useMemo<Array<ExecutionTask & { isBaseline: boolean }>>(() => {
    const byId = new Map(executionTasks.map((t) => [t.id, t]));
    const result: Array<ExecutionTask & { isBaseline: boolean }> = [];

    for (const rt of roadmapTasks) {
      const override = byId.get(rt.id);
      if (override) {
        result.push({ ...override, isBaseline: true });
      } else {
        const isDone = profile.completedTaskIds.includes(rt.id);
        result.push({
          id: rt.id,
          businessId: profile.id,
          ownerId: 'local',
          title: rt.title,
          objective: rt.objective,
          description: rt.description,
          horizon: rt.horizon,
          priority: rt.priority,
          status: isDone ? 'Completed' : 'Not Started',
          deadline: '',
          estimatedCost: rt.estimatedCost,
          estimatedEffort: rt.estimatedEffort,
          kpi: rt.kpi,
          notes: '',
          sourceModule: rt.sourceModule,
          isBaseline: true,
        });
      }
    }

    for (const et of executionTasks) {
      if (!roadmapTasks.some((r) => r.id === et.id) && et.status !== 'Archived') {
        result.push({ ...et, isBaseline: false });
      }
    }

    return result;
  }, [roadmapTasks, executionTasks, profile.completedTaskIds, profile.id]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mergedTasks.filter((t) => {
      if (horizonFilter !== 'all' && t.horizon !== horizonFilter) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (q) {
        const match =
          t.title.toLowerCase().includes(q) ||
          t.objective.toLowerCase().includes(q) ||
          t.kpi.toLowerCase().includes(q) ||
          t.sourceModule.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [mergedTasks, horizonFilter, statusFilter, priorityFilter, searchQuery]);

  const completedCount = mergedTasks.filter((t) => t.status === 'Completed').length;
  const inProgressCount = mergedTasks.filter((t) => t.status === 'In Progress').length;
  const delayedCount = mergedTasks.filter((t) => t.status === 'Delayed').length;
  const progressPct =
    mergedTasks.length > 0 ? Math.round((completedCount / mergedTasks.length) * 100) : 0;

  const handleCreateCustomTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const parsedSteps = stepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const newTask: ExecutionTask = {
      id: `task-custom-${Date.now()}`,
      businessId: profile.id,
      ownerId: 'owner',
      title: title.trim(),
      objective: objective.trim() || 'Custom execution milestone',
      description: objective.trim() || title.trim(),
      horizon,
      priority,
      status: 'Not Started',
      deadline,
      estimatedCost: estimatedCost.trim() || defaultZeroCost,
      estimatedEffort: 'Owner assigned',
      kpi: kpi.trim() || 'Verify outcome in Monthly KPI Tracker',
      notes: notes.trim(),
      steps: parsedSteps.length > 0 ? parsedSteps : undefined,
      outcomeResult: 'Pending Measurement',
      sourceModule: 'Custom Execution Task',
    };
    onUpsertTask(newTask);
    setTitle('');
    setObjective('');
    setDeadline('');
    setEstimatedCost(defaultZeroCost);
    setKpi('');
    setNotes('');
    setStepsText('');
    setShowCreateForm(false);
  };

  const handleStatusChange = (
    task: ExecutionTask & { isBaseline: boolean },
    nextStatus: ExecutionTaskStatus
  ) => {
    onUpsertTask({
      ...task,
      status: nextStatus,
      outcomeResult:
        nextStatus === 'Completed' && !task.outcomeResult
          ? 'Pending Measurement'
          : task.outcomeResult,
    });
    if (task.isBaseline) {
      const wasDone = profile.completedTaskIds.includes(task.id);
      const shouldBeDone = nextStatus === 'Completed';
      if (wasDone !== shouldBeDone) {
        onToggleBaselineTask(task.id);
      }
    }
  };

  const handleAddStep = (task: ExecutionTask & { isBaseline: boolean }) => {
    const val = (newStepDraft[task.id] || '').trim();
    if (!val) return;
    const nextSteps = [...(task.steps || []), val];
    onUpsertTask({ ...task, steps: nextSteps });
    setNewStepDraft((prev) => ({ ...prev, [task.id]: '' }));
  };

  const handleRemoveStep = (task: ExecutionTask & { isBaseline: boolean }, idx: number) => {
    const nextSteps = (task.steps || []).filter((_, i) => i !== idx);
    onUpsertTask({ ...task, steps: nextSteps });
  };

  const calendarGroups = useMemo(() => {
    const withDates = filteredTasks
      .filter((t) => Boolean(t.deadline))
      .sort((a, b) => a.deadline.localeCompare(b.deadline));
    const withoutDates = filteredTasks.filter((t) => !t.deadline);
    return { withDates, withoutDates };
  }, [filteredTasks]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-[#0F766E]">
              Improve My Business · {profile.businessName}
            </div>
            <h2 className="mt-1 type-page-heading text-[#10131B]">
              Your Action Plan &amp; Weekly Tasks
            </h2>
            <p className="mt-1 text-sm text-[#727987]">
              Organize your tasks in List, Board, or Calendar view, check off steps, and note
              whether each change improved sales or repeat visits.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <ActionTimelineGraphic
              done={completedCount}
              inProgress={inProgressCount}
              delayed={delayedCount}
              total={mergedTasks.length}
              className="w-56 hidden xl:block"
            />
            <div className="inline-flex rounded-[10px] border border-[#E7E9EE] bg-slate-50 p-1 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md font-semibold cursor-pointer ${
                  viewMode === 'list' ? 'bg-[#10131B] text-white' : 'text-[#727987] hover:text-[#10131B]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>List</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md font-semibold cursor-pointer ${
                  viewMode === 'kanban' ? 'bg-[#10131B] text-white' : 'text-[#727987] hover:text-[#10131B]'
                }`}
              >
                <Columns3 className="w-3.5 h-3.5" />
                <span>Kanban</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('calendar')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md font-semibold cursor-pointer ${
                  viewMode === 'calendar' ? 'bg-[#10131B] text-white' : 'text-[#727987] hover:text-[#10131B]'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5" />
                <span>Calendar</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#10131B] hover:bg-[#18243A] rounded-[10px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#13B8A6]" />
              <span>{showCreateForm ? 'Cancel New Task' : 'Create Custom Task'}</span>
            </button>
          </div>
        </div>

        {/* Summary Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="p-3.5 rounded-[10px] bg-[#F5F6F8] border border-[#E7E9EE]">
            <div className="text-[11px] text-[#727987]">Completion Progress</div>
            <div className="mt-1 font-mono-num font-bold text-lg text-[#10131B]">
              {completedCount}/{mergedTasks.length} ({progressPct}%)
            </div>
          </div>
          <div className="p-3.5 rounded-[10px] bg-[#F5F6F8] border border-[#E7E9EE]">
            <div className="text-[11px] text-[#727987]">In Progress</div>
            <div className="mt-1 font-mono-num font-bold text-lg text-sky-700">
              {inProgressCount}
            </div>
          </div>
          <div className="p-3.5 rounded-[10px] bg-[#F5F6F8] border border-[#E7E9EE]">
            <div className="text-[11px] text-[#727987]">Delayed / Attention</div>
            <div className="mt-1 font-mono-num font-bold text-lg text-red-700">{delayedCount}</div>
          </div>
          <div className="p-3.5 rounded-[10px] bg-[#F5F6F8] border border-[#E7E9EE]">
            <div className="text-[11px] text-[#727987]">KPI Records Logged</div>
            <div className="mt-1 font-mono-num font-bold text-lg text-[#0F766E]">
              {profile.kpiHistory.length} mo
            </div>
          </div>
        </div>

        <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#13B8A6] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-[10px]">
            {[
              { key: 'all', label: 'All Phases' },
              { key: 'short', label: '7 Days' },
              { key: 'medium', label: '30 Days' },
              { key: 'sixty', label: '60 Days' },
              { key: 'long', label: '90 Days' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setHorizonFilter(tab.key as typeof horizonFilter)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  horizonFilter === tab.key
                    ? 'bg-white text-[#10131B] shadow-sm'
                    : 'text-[#727987] hover:text-[#10131B]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks or KPIs..."
                className="rounded-[10px] border border-[#E7E9EE] pl-8 pr-3 py-1.5 text-xs text-[#10131B] bg-white"
              />
            </div>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as typeof priorityFilter)}
              className="rounded-[10px] border border-[#E7E9EE] px-2.5 py-1.5 text-xs font-medium text-[#10131B] bg-white"
            >
              <option value="all">All Priorities</option>
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Standard">Standard Priority</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="rounded-[10px] border border-[#E7E9EE] px-3 py-1.5 text-xs font-medium text-[#10131B] bg-white"
            >
              <option value="all">All Statuses</option>
              {ALL_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Create Custom Task Drawer */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateCustomTask}
          className="bg-white border border-[#13B8A6] rounded-[16px] p-6 space-y-4"
        >
          <h3 className="font-display font-bold text-lg text-[#10131B]">
            Add Custom Execution Task
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#727987] mb-1">Task Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Print QR review cards for checkout desk"
                className="w-full rounded-[10px] border border-[#E7E9EE] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#727987] mb-1">
                Target KPI / Metric
              </label>
              <input
                type="text"
                value={kpi}
                onChange={(e) => setKpi(e.target.value)}
                placeholder="e.g., 15 new Google reviews in 30 days"
                className="w-full rounded-[10px] border border-[#E7E9EE] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#727987] mb-1">Time Horizon</label>
              <select
                value={horizon}
                onChange={(e) => setHorizon(e.target.value as typeof horizon)}
                className="w-full rounded-[10px] border border-[#E7E9EE] px-3 py-2 text-sm bg-white"
              >
                <option value="short">First 7 Days</option>
                <option value="medium">First 30 Days</option>
                <option value="sixty">First 60 Days</option>
                <option value="long">First 90 Days</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#727987] mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as typeof priority)}
                className="w-full rounded-[10px] border border-[#E7E9EE] px-3 py-2 text-sm bg-white"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Standard">Standard</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#727987] mb-1">Target Deadline</label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full rounded-[10px] border border-[#E7E9EE] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#727987] mb-1">Estimated Cost</label>
              <input
                type="text"
                value={estimatedCost}
                onChange={(e) => setEstimatedCost(e.target.value)}
                className="w-full rounded-[10px] border border-[#E7E9EE] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#727987] mb-1">
                Objective &amp; Notes
              </label>
              <textarea
                rows={2}
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                placeholder="What outcome this task drives and how you will execute it..."
                className="w-full rounded-[10px] border border-[#E7E9EE] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#727987] mb-1">
                Checklist Steps (Optional, 1 per line)
              </label>
              <textarea
                rows={2}
                value={stepsText}
                onChange={(e) => setStepsText(e.target.value)}
                placeholder="Design counter placard&#10;Test QR link with staff&#10;Review customer signups weekly"
                className="w-full rounded-[10px] border border-[#E7E9EE] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2 text-xs font-semibold text-[#727987] hover:text-[#10131B] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0f766e] rounded-[10px] cursor-pointer"
            >
              Save Execution Task
            </button>
          </div>
        </form>
      )}

      {/* VIEW MODE 1: LIST VIEW */}
      {viewMode === 'list' && (
        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 divide-y divide-[#E7E9EE] overflow-hidden">
          {filteredTasks.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#727987]">
              No execution tasks match the selected filters.
            </div>
          ) : (
            filteredTasks.map((task) => {
              const isDone = task.status === 'Completed';
              return (
                <div
                  key={task.id}
                  className={`p-5 transition-colors ${isDone ? 'bg-slate-50/70' : 'bg-white'}`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#727987]">
                        <span className="font-semibold text-[#0F766E]">
                          {task.horizon === 'short'
                            ? '7 Days'
                            : task.horizon === 'medium'
                              ? '30 Days'
                              : task.horizon === 'sixty'
                                ? '60 Days'
                                : '90 Days'}
                        </span>
                        <span>·</span>
                        <span>{task.priority} Priority</span>
                        <span>·</span>
                        <span>{task.sourceModule}</span>
                      </div>

                      <h4
                        className={`font-display font-semibold text-base ${
                          isDone ? 'line-through text-[#727987]' : 'text-[#10131B]'
                        }`}
                      >
                        {task.title}
                      </h4>

                      {task.objective && (
                        <p className="text-xs font-medium text-[#0F766E]">
                          Objective: {task.objective}
                        </p>
                      )}
                      {task.description && task.description !== task.objective && (
                        <p className="text-sm text-[#727987] leading-relaxed">{task.description}</p>
                      )}

                      <div className="pt-1 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#171B24]">
                        <span className="inline-flex items-center gap-1.5 font-mono-num">
                          <Wallet className="w-3.5 h-3.5 text-[#0F766E]" />
                          {task.estimatedCost}
                        </span>
                        {task.estimatedEffort && (
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-[#0F766E]" />
                            {task.estimatedEffort}
                          </span>
                        )}
                        {task.kpi && (
                          <span className="inline-flex items-center gap-1.5">
                            <Target className="w-3.5 h-3.5 text-[#0F766E]" />
                            KPI: {task.kpi}
                          </span>
                        )}
                      </div>

                      {/* Step Checklist Management */}
                      <div className="pt-2 space-y-1.5">
                        {task.steps && task.steps.length > 0 && (
                          <ul className="space-y-1">
                            {task.steps.map((st, sIdx) => (
                              <li
                                key={sIdx}
                                className="flex items-center justify-between gap-2 text-xs text-[#171B24] bg-[#F5F6F8] px-2.5 py-1 rounded border border-[#E7E9EE]"
                              >
                                <span className="inline-flex items-center gap-1.5">
                                  <CheckCircle2 className="w-3 h-3 text-[#0F766E] shrink-0" />
                                  <span>{st}</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveStep(task, sIdx)}
                                  className="text-slate-400 hover:text-red-600 text-[11px] cursor-pointer"
                                >
                                  Remove
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                        <div className="flex gap-1.5 max-w-md">
                          <input
                            type="text"
                            value={newStepDraft[task.id] || ''}
                            onChange={(e) =>
                              setNewStepDraft((prev) => ({ ...prev, [task.id]: e.target.value }))
                            }
                            placeholder="Add sub-step..."
                            className="flex-1 rounded-md border border-[#E7E9EE] px-2.5 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddStep(task)}
                            className="px-2.5 py-1 rounded-md border border-[#E7E9EE] text-xs font-medium text-[#10131B] hover:bg-slate-50 cursor-pointer"
                          >
                            + Step
                          </button>
                        </div>
                      </div>

                      {/* Final Outcome Recording (Distinct from Task Completion) */}
                      {(task.status === 'Completed' || task.outcomeResult || task.outcomeNotes) && (
                        <div className="mt-2 p-3 rounded-[10px] bg-[#F5F6F8] border border-[#E7E9EE] grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
                          <div className="sm:col-span-4">
                            <label className="block text-[10px] font-semibold text-[#727987] mb-1">
                              Measured Business Outcome
                            </label>
                            <select
                              value={task.outcomeResult || 'Pending Measurement'}
                              onChange={(e) =>
                                onUpsertTask({
                                  ...task,
                                  outcomeResult: e.target.value as ExecutionTask['outcomeResult'],
                                })
                              }
                              className="w-full rounded border border-[#E7E9EE] bg-white px-2 py-1 text-xs font-medium text-[#10131B]"
                            >
                              {OUTCOME_RESULTS.map((o) => (
                                <option key={o} value={o}>
                                  {o}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="sm:col-span-8">
                            <label className="block text-[10px] font-semibold text-[#727987] mb-1">
                              Outcome Result Notes
                            </label>
                            <input
                              type="text"
                              value={task.outcomeNotes || ''}
                              onChange={(e) =>
                                onUpsertTask({ ...task, outcomeNotes: e.target.value })
                              }
                              placeholder="Record actual observed impact (e.g., +12 new Google reviews logged)..."
                              className="w-full rounded border border-[#E7E9EE] bg-white px-2.5 py-1 text-xs"
                            />
                          </div>
                        </div>
                      )}

                      {editingNoteId === task.id ? (
                        <div className="pt-2 flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            placeholder="Add execution progress notes or blockers..."
                            className="flex-1 rounded-[10px] border border-[#E7E9EE] px-3 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              onUpsertTask({ ...task, notes: noteDraft });
                              setEditingNoteId(null);
                            }}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#10131B] rounded-[10px] cursor-pointer"
                          >
                            Save Note
                          </button>
                        </div>
                      ) : task.notes ? (
                        <div className="pt-1 text-xs text-[#727987] bg-[#F5F6F8] px-3 py-2 rounded-[10px] border border-[#E7E9EE]">
                          <strong className="text-[#10131B]">Note:</strong> {task.notes}
                        </div>
                      ) : null}
                    </div>

                    {/* Task Controls */}
                    <div className="flex flex-wrap lg:flex-col items-end gap-2 shrink-0">
                      <select
                        value={task.status}
                        onChange={(e) =>
                          handleStatusChange(task, e.target.value as ExecutionTaskStatus)
                        }
                        aria-label={`Execution status for ${task.title}`}
                        className={`rounded-[10px] border px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${STATUS_STYLE[task.status]}`}
                      >
                        {ALL_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center gap-2">
                        <label className="inline-flex items-center gap-1 text-[11px] text-[#727987] border border-[#E7E9EE] rounded-md px-2 py-1 bg-[#F5F6F8]">
                          <Calendar className="w-3 h-3 text-[#0F766E]" />
                          <input
                            type="date"
                            value={task.deadline}
                            onChange={(e) =>
                              onUpsertTask({ ...task, deadline: e.target.value })
                            }
                            className="bg-transparent text-[11px] text-[#10131B] focus:outline-none"
                          />
                        </label>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteId(task.id);
                            setNoteDraft(task.notes || '');
                          }}
                          className="p-1.5 rounded-md border border-[#E7E9EE] text-[#727987] hover:text-[#10131B] cursor-pointer"
                          title="Edit execution note"
                        >
                          <StickyNote className="w-3.5 h-3.5" />
                        </button>

                        {!task.isBaseline && (
                          <button
                            type="button"
                            onClick={() => onDeleteTask(task.id)}
                            className="p-1.5 rounded-md border border-[#E7E9EE] text-[#727987] hover:text-red-700 cursor-pointer"
                            title="Delete custom task"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* VIEW MODE 2: KANBAN BOARD (Drag-and-Drop + Accessible Select Fallback) */}
      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 items-start">
          {ALL_STATUSES.map((statusCol) => {
            const colTasks = filteredTasks.filter((t) => t.status === statusCol);
            const isDropTarget = dragOverCol === statusCol;
            return (
              <div
                key={statusCol}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverCol !== statusCol) setDragOverCol(statusCol);
                }}
                onDragLeave={() => {
                  if (dragOverCol === statusCol) setDragOverCol(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
                  setDragOverCol(null);
                  setDraggedTaskId(null);
                  if (!taskId) return;
                  const droppedTask = mergedTasks.find((t) => t.id === taskId);
                  if (droppedTask && droppedTask.status !== statusCol) {
                    handleStatusChange(droppedTask, statusCol);
                  }
                }}
                className={`bg-white border rounded-[16px] elevation-1 p-3 space-y-3 min-h-[220px] transition-all ${
                  isDropTarget
                    ? 'border-[#13B8A6] ring-2 ring-[#13B8A6]/30 bg-[#13B8A6]/[0.03]'
                    : 'border-[#E7E9EE]'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold text-[#10131B] pb-2 border-b border-[#E7E9EE]">
                  <span>{statusCol}</span>
                  <span className="font-mono-num text-[#727987]">{colTasks.length}</span>
                </div>
                {colTasks.length === 0 ? (
                  <div className="text-[11px] text-[#727987] py-6 text-center border border-dashed border-[#E7E9EE] rounded-[10px]">
                    {isDropTarget ? 'Drop task here' : 'No tasks'}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {colTasks.map((task) => (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={(e) => {
                          setDraggedTaskId(task.id);
                          e.dataTransfer.setData('text/plain', task.id);
                          e.dataTransfer.effectAllowed = 'move';
                        }}
                        onDragEnd={() => {
                          setDraggedTaskId(null);
                          setDragOverCol(null);
                        }}
                        className={`rounded-[10px] border border-[#E7E9EE] bg-[#F5F6F8]/70 p-3 space-y-2 text-xs cursor-grab active:cursor-grabbing transition-opacity ${
                          draggedTaskId === task.id ? 'opacity-50' : 'opacity-100 hover:border-[#13B8A6]/60'
                        }`}
                      >
                        <div className="text-[10px] text-[#0F766E] font-semibold">
                          {task.priority} · {task.horizon}
                        </div>
                        <div className="font-semibold text-[#10131B] leading-snug">{task.title}</div>
                        {task.deadline && (
                          <div className="text-[10px] text-[#727987] font-mono-num">
                            Due: {task.deadline}
                          </div>
                        )}
                        <select
                          value={task.status}
                          aria-label={`Move ${task.title} to column`}
                          onChange={(e) =>
                            handleStatusChange(task, e.target.value as ExecutionTaskStatus)
                          }
                          className="w-full rounded border border-[#E7E9EE] bg-white px-2 py-1 text-[11px]"
                        >
                          {ALL_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              Move → {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW MODE 3: DEADLINE CALENDAR VIEW */}
      {viewMode === 'calendar' && (
        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-5">
          <div>
            <h3 className="font-display font-bold text-base text-[#10131B]">
              Scheduled Deadlines ({calendarGroups.withDates.length} with target dates)
            </h3>
            <p className="text-xs text-[#727987]">
              Tasks ordered chronologically by target deadline. Set dates directly below to schedule
              unscheduled tasks.
            </p>
          </div>

          {calendarGroups.withDates.length === 0 ? (
            <div className="p-6 rounded-[10px] bg-[#F5F6F8] border border-[#E7E9EE] text-xs text-[#727987] text-center">
              No tasks have target deadlines assigned yet. Pick a date on any unscheduled task below.
            </div>
          ) : (
            <div className="space-y-2.5">
              {calendarGroups.withDates.map((task) => (
                <div
                  key={task.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-[10px] border border-[#E7E9EE] text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono-num font-bold text-[#0F766E] shrink-0">
                      {task.deadline}
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-[#10131B] truncate">{task.title}</div>
                      <div className="text-[11px] text-[#727987]">
                        {task.priority} · {task.kpi}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`px-2 py-1 rounded border text-[11px] font-semibold ${STATUS_STYLE[task.status]}`}>
                      {task.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {calendarGroups.withoutDates.length > 0 && (
            <div className="pt-4 border-t border-[#E7E9EE] space-y-2.5">
              <div className="text-xs font-semibold text-[#727987]">
                Unscheduled Tasks ({calendarGroups.withoutDates.length})
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {calendarGroups.withoutDates.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-[10px] border border-[#E7E9EE] bg-[#F5F6F8]/50 text-xs"
                  >
                    <span className="font-medium text-[#10131B] truncate">{task.title}</span>
                    <input
                      type="date"
                      value={task.deadline}
                      onChange={(e) => onUpsertTask({ ...task, deadline: e.target.value })}
                      className="rounded border border-[#E7E9EE] bg-white px-2 py-1 text-[11px] shrink-0"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Honest Outcomes Disclaimer */}
      <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-4 flex items-start gap-3 text-xs text-[#727987]">
        <Info className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-[#10131B]">Execution vs. Financial Outcome Note:</strong>{' '}
          Checking off execution tasks measures implementation discipline, not automatic revenue
          gains. Record actual measured outcomes above and log monthly KPIs in{' '}
          <span className="font-semibold text-[#10131B]">KPI Tracking</span> to verify whether
          operating surplus improves.
        </p>
      </div>
    </div>
  );
};

