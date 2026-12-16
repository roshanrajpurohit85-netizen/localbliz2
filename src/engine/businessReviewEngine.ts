import {
  BusinessProfile,
  BusinessReviewRecord,
  ExecutionTask,
  FinancialMetrics,
} from '../types/business';
import { formatCurrency, formatPercent } from '../utils/formatters';

export function generateStructuredBusinessReview(params: {
  profile: BusinessProfile;
  financials: FinancialMetrics;
  executionTasks: ExecutionTask[];
  periodType: 'weekly' | 'monthly';
}): BusinessReviewRecord {
  const { profile, financials, executionTasks, periodType } = params;
  const currency = profile.currencyCode ?? 'INR';
  const kpis = [...(profile.kpiHistory || [])];
  const feedback = profile.customerFeedback || [];
  const ledger = profile.financialLedger || [];

  const completedTasks = executionTasks.filter((t) => t.status === 'Completed');
  const baselineDone = profile.completedTaskIds?.length || 0;
  const totalDone = Math.max(completedTasks.length, baselineDone);
  const delayedTasks = executionTasks.filter((t) => t.status === 'Delayed');

  const insufficientDataReasons: string[] = [];
  if (kpis.length < 2) {
    insufficientDataReasons.push(
      `Only ${kpis.length} monthly KPI record(s) logged — at least 2 periods are required to measure month-over-month revenue and surplus velocity.`
    );
  }
  if (!financials.hasCoreFinancials && ledger.length === 0) {
    insufficientDataReasons.push(
      'Core monthly revenue/expenses or itemized ledger entries are not yet recorded.'
    );
  }
  if (executionTasks.length === 0 && baselineDone === 0) {
    insufficientDataReasons.push(
      'No Action Centre tasks have been logged or updated with completion outcomes yet.'
    );
  }

  let revenueDeltaPct: number | null = null;
  let surplusDeltaPct: number | null = null;

  if (kpis.length >= 2) {
    const prev = kpis[kpis.length - 2];
    const curr = kpis[kpis.length - 1];
    if (prev.revenue > 0) {
      revenueDeltaPct = Number((((curr.revenue - prev.revenue) / prev.revenue) * 100).toFixed(1));
    }
    const prevSurplus = prev.revenue - prev.expenses;
    const currSurplus = curr.revenue - curr.expenses;
    if (Math.abs(prevSurplus) > 0) {
      surplusDeltaPct = Number(
        (((currSurplus - prevSurplus) / Math.abs(prevSurplus)) * 100).toFixed(1)
      );
    }
  }

  const marketScansCount =
    (profile.discoveredResearch?.connected ? 1 : 0) +
    (profile.visibilityGridHistory?.length || 0);

  const hasSufficientData = kpis.length >= 2 || totalDone > 0 || feedback.length > 0 || ledger.length > 0;

  const keyWins: string[] = [];
  if (revenueDeltaPct !== null && revenueDeltaPct > 0) {
    keyWins.push(
      `Logged KPI revenue moved up +${revenueDeltaPct}% in ${kpis[kpis.length - 1].monthLabel} (${formatCurrency(kpis[kpis.length - 1].revenue, currency)}).`
    );
  }
  if (totalDone > 0) {
    keyWins.push(
      `${totalDone} Action Centre priority item(s) completed${completedTasks.some((t) => t.outcomeResult === 'Improved') ? ' with positive logged outcomes' : ''}.`
    );
  }
  if (profile.discoveredResearch?.connected) {
    keyWins.push(
      `Local Market Intelligence verified ${profile.discoveredResearch.competitors.length} area peers around ${profile.location || 'your locality'}.`
    );
  }
  if (feedback.filter((f) => f.sentiment === 'Positive').length > 0) {
    keyWins.push(
      `${feedback.filter((f) => f.sentiment === 'Positive').length} positive customer feedback record(s) logged in Customer Voice.`
    );
  }

  const ongoingBottlenecks: string[] = [];
  if (revenueDeltaPct !== null && revenueDeltaPct < 0) {
    ongoingBottlenecks.push(
      `Logged revenue declined ${revenueDeltaPct}% between ${kpis[kpis.length - 2].monthLabel} and ${kpis[kpis.length - 1].monthLabel}.`
    );
  }
  if (financials.isDeficit || (financials.operatingMarginPct !== null && financials.operatingMarginPct < 12)) {
    ongoingBottlenecks.push(
      `Thin operating margin (${formatPercent(financials.operatingMarginPct)}) keeps cash buffer tight against fixed overhead.`
    );
  }
  if (delayedTasks.length > 0) {
    ongoingBottlenecks.push(
      `${delayedTasks.length} execution task(s) are currently marked Delayed (${delayedTasks.slice(0, 2).map((d) => d.title).join('; ')}).`
    );
  }
  const negFeedback = feedback.filter((f) => f.sentiment === 'Negative').length;
  if (negFeedback > 0) {
    ongoingBottlenecks.push(
      `${negFeedback} negative customer voice record(s) need response drafts and operational follow-up.`
    );
  }

  const periodLabel =
    periodType === 'weekly'
      ? `Weekly Operations Check · ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`
      : `Monthly Business Review · ${new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}`;

  const summaryNarrative = hasSufficientData
    ? `${profile.businessName || 'Your business'} ${periodType} review reflects ${kpis.length} KPI period(s), ${totalDone} completed action item(s), ${feedback.length} customer voice note(s), and ${marketScansCount} local market/grid scan(s). ${
        revenueDeltaPct !== null
          ? `Latest logged turnover changed by ${revenueDeltaPct > 0 ? '+' : ''}${revenueDeltaPct}%.`
          : 'Log at least two monthly KPI entries to measure true period-over-period growth.'
      }`
    : `Insufficient longitudinal records yet to produce a comparative ${periodType} trend review for ${profile.businessName || 'your business'}. Add KPI snapshots, complete Action Centre tasks, or upload Customer Voice notes first—LocalBiz AI will never fabricate progress metrics.`;

  const nextPeriodFocus: string[] = [
    kpis.length < 2
      ? 'Record your latest monthly revenue, expenses, and customer count in KPI Tracking.'
      : 'Audit top cost category vs. logged turnover before approving new promotional spend.',
    delayedTasks.length > 0
      ? `Unblock or re-scope delayed task: "${delayedTasks[0].title}".`
      : 'Convert 1 accepted Strategic Recommendation into an Action Centre sprint with a target deadline.',
    feedback.length === 0
      ? 'Log or upload at least 5 real customer feedback entries in Customer Voice.'
      : 'Draft and send thoughtful replies to recent customer feedback and verify recurring friction points.',
  ];

  return {
    id: `rev-${periodType}-${Date.now()}`,
    periodType,
    periodLabel,
    generatedAt: new Date().toISOString(),
    hasSufficientData,
    insufficientDataReasons,
    summaryNarrative,
    keyWins,
    ongoingBottlenecks,
    metricsSnapshot: {
      revenueDeltaPct,
      surplusDeltaPct,
      tasksCompleted: totalDone,
      tasksDelayed: delayedTasks.length,
      feedbackCount: feedback.length,
      marketScansCount,
    },
    nextPeriodFocus,
  };
}
