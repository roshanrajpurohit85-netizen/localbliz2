import React, { useMemo, useState } from 'react';
import { RotateCcw, Sliders } from 'lucide-react';
import {
  CompetitorScenarioPreset,
  computeCustomScenario,
  getCompetitorInformedPresets,
} from '../engine/scenarioSimulator';
import { AnalysisResult, BusinessProfile } from '../types/business';
import {
  formatCurrency,
  formatPercent,
  formatSignedCurrency,
} from '../utils/formatters';
import { CostShareChart } from './charts';
import { Button, DataTable } from './ds';

interface GrowthSimulatorPageProps {
  profile: BusinessProfile;
  analysis: AnalysisResult;
  onAddExpenses: () => void;
}

export const GrowthSimulatorPage: React.FC<GrowthSimulatorPageProps> = ({
  profile,
  analysis,
  onAddExpenses,
}) => {
  const { financials, scenarios } = analysis;
  const currency = profile.currencyCode ?? 'INR';
  const baseRev = financials.monthlyRevenue ?? 0;
  const baseExp = financials.monthlyOperatingExpenses ?? 0;
  const baseSurplus = baseRev - baseExp;
  const baseMkt = financials.monthlyMarketingBudget ?? 0;
  const baseAtv =
    financials.calculatedAvgTransactionValue ?? financials.reportedAvgTransactionValue ?? 500;

  const [salesGrowthPct, setSalesGrowthPct] = useState(15);
  const [expenseReductionPct, setExpenseReductionPct] = useState(4);
  const [marketingBudget, setMarketingBudget] = useState(
    baseMkt > 0 ? Math.round(baseMkt * 1.25) : Math.round(baseRev * 0.04)
  );
  const [customerGrowthPct, setCustomerGrowthPct] = useState(10);
  const [retentionBoostPct, setRetentionBoostPct] = useState(10);
  const [avgTransactionValue, setAvgTransactionValue] = useState(Math.round(baseAtv * 1.05));
  const [activeCompetitorNote, setActiveCompetitorNote] = useState<string | null>(null);

  const competitorPresets = useMemo(
    () => getCompetitorInformedPresets(profile, financials),
    [profile, financials]
  );

  const customScenario = useMemo(
    () =>
      computeCustomScenario(financials, {
        salesGrowthPct,
        expenseReductionPct,
        marketingBudget,
        customerGrowthPct,
        retentionBoostPct,
        avgTransactionValue,
        currencyCode: currency,
      }),
    [
      financials,
      salesGrowthPct,
      expenseReductionPct,
      marketingBudget,
      customerGrowthPct,
      retentionBoostPct,
      avgTransactionValue,
      currency,
    ]
  );

  const comparisonItems = useMemo(() => {
    const revPct = baseRev > 0 ? ((customScenario.scenarioRevenue - baseRev) / baseRev) * 100 : null;
    return [
      {
        label: 'Current sales',
        amount: Math.max(0, baseRev),
        sharePct: null,
        note: 'Baseline',
        tone: 'slate' as const,
      },
      {
        label: 'Scenario sales',
        amount: Math.max(0, customScenario.scenarioRevenue),
        sharePct: revPct !== null ? Math.abs(revPct) : null,
        note: revPct !== null ? (revPct >= 0 ? 'increase' : 'decrease') : 'Hypothetical',
        tone: 'navy' as const,
      },
      {
        label: 'Current profit',
        amount: Math.max(0, baseSurplus),
        sharePct: baseRev > 0 ? (baseSurplus / baseRev) * 100 : null,
        note: baseSurplus < 0 ? `Loss: ${formatCurrency(baseSurplus, currency)}` : 'of sales',
        tone: 'slate' as const,
      },
      {
        label: 'Scenario profit',
        amount: Math.max(0, customScenario.scenarioSurplus),
        sharePct:
          customScenario.scenarioRevenue > 0
            ? (customScenario.scenarioSurplus / customScenario.scenarioRevenue) * 100
            : null,
        note:
          customScenario.scenarioSurplus < 0
            ? `Loss: ${formatCurrency(customScenario.scenarioSurplus, currency)}`
            : `${formatSignedCurrency(customScenario.surplusDiff, currency)} vs baseline`,
        tone: customScenario.scenarioSurplus >= baseSurplus ? ('teal' as const) : ('amber' as const),
      },
    ];
  }, [baseRev, baseSurplus, customScenario, currency]);

  const applyPreset = (idx: number) => {
    const s = scenarios[idx];
    if (!s) return;
    setActiveCompetitorNote(null);
    setSalesGrowthPct(s.salesGrowthPct);
    setExpenseReductionPct(s.expenseReductionPct);
    setMarketingBudget(s.marketingBudget);
    setCustomerGrowthPct(s.customerGrowthPct);
    setRetentionBoostPct(s.retentionBoostPct);
    setAvgTransactionValue(s.avgTransactionValue);
  };

  const applyCompetitorPreset = (preset: CompetitorScenarioPreset) => {
    setActiveCompetitorNote(preset.rationale);
    setSalesGrowthPct(preset.salesGrowthPct);
    setExpenseReductionPct(preset.expenseReductionPct);
    setMarketingBudget(preset.marketingBudget);
    setCustomerGrowthPct(preset.customerGrowthPct);
    setRetentionBoostPct(preset.retentionBoostPct);
    setAvgTransactionValue(preset.avgTransactionValue);
  };

  if (!financials.hasCoreFinancials) {
    return (
      <div className="border-t border-b border-[#E3E8E3] py-8 max-w-xl text-left space-y-3">
        <Sliders className="w-5 h-5 text-[#0C7A6E]" strokeWidth={1.5} aria-hidden="true" />
        <h3 className="text-[18px] font-semibold text-[#0C1420]">
          Add monthly expenses to test scenarios
        </h3>
        <p className="text-[15px] text-[#566374] max-w-[65ch]">
          {financials.monthlyRevenue !== null
            ? `You entered monthly sales (${formatCurrency(financials.monthlyRevenue, currency)}). `
            : 'Monthly sales and expenses are needed. '}
          Add your operating expenses to compare Conservative, Moderate, and Ambitious estimates.
        </p>
        <Button variant="dark" size="sm" onClick={onAddExpenses}>
          Add financial details
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8 text-left">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E3E8E3]">
        <div className="space-y-1 max-w-[65ch]">
          <p className="text-[15px] text-[#566374]">
            Move any slider to test a hypothetical change against your baseline.{' '}
            <strong className="font-semibold text-[#0C1420]">
              Estimate only — not a guaranteed outcome.
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          {scenarios.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => applyPreset(i)}
              className="px-3 py-1.5 text-[13px] font-medium text-[#17222D] bg-white hover:bg-[#F5F6F2] border border-[#E3E8E3] rounded-[6px] cursor-pointer transition-colors duration-150"
            >
              {s.label.replace(' Scenario', '')}
            </button>
          ))}
        </div>
      </div>

      {competitorPresets.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[13px]">
          <p className="text-[#566374] max-w-[60ch]">
            <span className="font-semibold text-[#0C1420]">Local-market presets:</span>{' '}
            Illustrative assumptions drawn from nearby competitor gaps — not a forecast from public
            ratings.
          </p>
          <div className="flex flex-wrap gap-2 shrink-0">
            {competitorPresets.map((cp) => (
              <button
                key={cp.id}
                type="button"
                onClick={() => applyCompetitorPreset(cp)}
                className="px-3 py-1.5 text-[13px] font-medium text-[#0C7A6E] bg-white hover:bg-[#F5F6F2] border border-[#E3E8E3] rounded-[6px] cursor-pointer transition-colors duration-150"
              >
                {cp.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {activeCompetitorNote && (
        <p className="text-[13px] text-[#17222D] py-2 border-y border-[#E3E8E3]">
          {activeCompetitorNote}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-semibold text-[#0C1420]">Assumptions (6 controls)</h3>
            <button
              type="button"
              onClick={() => applyPreset(1)}
              className="inline-flex items-center gap-1 text-[13px] text-[#566374] hover:text-[#0C1420] cursor-pointer transition-colors duration-150"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          <div className="space-y-4">
            <label className="block space-y-1">
              <div className="flex justify-between text-[13px]">
                <span className="text-[#17222D]">Expected sales change</span>
                <span className="tabular-nums font-semibold text-[#0C7A6E]">
                  {salesGrowthPct > 0
                    ? `+${salesGrowthPct}%`
                    : salesGrowthPct < 0
                      ? `−${Math.abs(salesGrowthPct)}%`
                      : '0%'}
                </span>
              </div>
              <input
                type="range"
                min={-10}
                max={50}
                step={1}
                value={salesGrowthPct}
                onChange={(e) => setSalesGrowthPct(Number(e.target.value))}
                className="w-full accent-[#16B8A6]"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-[13px]">
                <span className="text-[#17222D]">Non-marketing cost cut</span>
                <span className="tabular-nums font-semibold text-[#0C1420]">
                  {expenseReductionPct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={20}
                step={1}
                value={expenseReductionPct}
                onChange={(e) => setExpenseReductionPct(Number(e.target.value))}
                className="w-full accent-[#0C1420]"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-[13px]">
                <span className="text-[#17222D]">Monthly marketing budget</span>
                <span className="tabular-nums font-semibold text-[#0C7A6E]">
                  {formatCurrency(marketingBudget, currency)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(30000, Math.round(baseRev * 0.15))}
                step={1000}
                value={marketingBudget}
                onChange={(e) => setMarketingBudget(Number(e.target.value))}
                className="w-full accent-[#16B8A6]"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-[13px]">
                <span className="text-[#17222D]">Customer growth target</span>
                <span className="tabular-nums font-semibold text-[#0C1420]">
                  +{customerGrowthPct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={40}
                step={2}
                value={customerGrowthPct}
                onChange={(e) => setCustomerGrowthPct(Number(e.target.value))}
                className="w-full accent-[#0C1420]"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-[13px]">
                <span className="text-[#17222D]">Repeat-customer lift</span>
                <span className="tabular-nums font-semibold text-[#0C7A6E]">
                  +{retentionBoostPct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={35}
                step={1}
                value={retentionBoostPct}
                onChange={(e) => setRetentionBoostPct(Number(e.target.value))}
                className="w-full accent-[#16B8A6]"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-[13px]">
                <span className="text-[#17222D]">Target average bill</span>
                <span className="tabular-nums font-semibold text-[#0C1420]">
                  {formatCurrency(avgTransactionValue, currency)}
                </span>
              </div>
              <input
                type="range"
                min={Math.max(100, Math.round(baseAtv * 0.7))}
                max={Math.max(1000, Math.round(baseAtv * 1.6))}
                step={50}
                value={avgTransactionValue}
                onChange={(e) => setAvgTransactionValue(Number(e.target.value))}
                className="w-full accent-[#16B8A6]"
              />
            </label>
          </div>

          <p className="text-[13px] text-[#566374] pt-3 border-t border-[#E3E8E3] leading-[1.5]">
            {customScenario.assumptionsSummary}
          </p>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="pt-3 border-t border-[#E3E8E3]">
              <div className="text-[11px] uppercase tracking-[0.06em] text-[#566374]">
                Current sales
              </div>
              <div className="mt-1 tabular-nums font-semibold text-[18px] text-[#0C1420]">
                {formatCurrency(baseRev, currency)}
              </div>
              <div className="text-[13px] text-[#566374] tabular-nums">
                Profit {formatCurrency(baseSurplus, currency)}
              </div>
            </div>
            <div className="pt-3 border-t border-[#0C1420]">
              <div className="text-[11px] uppercase tracking-[0.06em] text-[#566374]">
                Scenario sales
              </div>
              <div className="mt-1 tabular-nums font-semibold text-[18px] text-[#0C1420]">
                {formatCurrency(customScenario.scenarioRevenue, currency)}
              </div>
              <div className="text-[13px] text-[#0C7A6E] tabular-nums">
                {formatSignedCurrency(customScenario.revenueDiff, currency)}
              </div>
            </div>
            <div className="pt-3 border-t border-[#E3E8E3]">
              <div className="text-[11px] uppercase tracking-[0.06em] text-[#566374]">
                Scenario profit
              </div>
              <div
                className={`mt-1 tabular-nums font-semibold text-[18px] ${
                  customScenario.scenarioSurplus >= 0 ? 'text-[#0C7A6E]' : 'text-[#9F3C38]'
                }`}
              >
                {formatCurrency(customScenario.scenarioSurplus, currency)}
              </div>
              <div className="text-[13px] text-[#566374] tabular-nums">
                {formatSignedCurrency(customScenario.surplusDiff, currency)}
              </div>
            </div>
            <div className="pt-3 border-t border-[#E3E8E3]">
              <div className="text-[11px] uppercase tracking-[0.06em] text-[#566374]">
                Est. margin
              </div>
              <div className="mt-1 tabular-nums font-semibold text-[18px] text-[#0C1420]">
                {formatPercent(customScenario.scenarioMarginPct)}
              </div>
              <div className="text-[13px] text-[#566374]">Hypothetical</div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E3E8E3] space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-[15px] font-semibold text-[#0C1420]">
                Baseline vs. custom scenario ({currency} / month)
              </h3>
              <span
                className={`text-[13px] font-semibold tabular-nums ${
                  customScenario.surplusDiff >= 0 ? 'text-[#0C7A6E]' : 'text-[#9F3C38]'
                }`}
              >
                {formatSignedCurrency(customScenario.surplusDiff, currency)} monthly profit
              </span>
            </div>
            <CostShareChart items={comparisonItems} currency={currency} />
            <p className="text-[13px] text-[#566374]">
              Formula: non-marketing costs scale with your cost-cut percentage; marketing budget is
              applied directly. Hypothetical only.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-[18px] font-semibold text-[#0C1420]">
          Preset scenario assumptions &amp; outcomes
        </h3>
        <DataTable
          caption="Preset scenarios compared with current baseline"
          rows={scenarios}
          rowKey={(s) => s.id}
          columns={[
            {
              key: 'label',
              header: 'Scenario',
              sortValue: (s) => s.label,
              render: (s) => (
                <span className="font-semibold text-[#0C1420]">
                  {s.label.replace(' Scenario', '')}
                </span>
              ),
            },
            {
              key: 'rev',
              header: 'Scenario sales',
              align: 'right',
              sortValue: (s) => s.scenarioRevenue,
              render: (s) => formatCurrency(s.scenarioRevenue, currency),
            },
            {
              key: 'profit',
              header: 'Scenario profit',
              align: 'right',
              sortValue: (s) => s.scenarioSurplus,
              render: (s) => (
                <span
                  className={
                    s.scenarioSurplus >= 0
                      ? 'font-semibold text-[#0C7A6E]'
                      : 'font-semibold text-[#9F3C38]'
                  }
                >
                  {formatCurrency(s.scenarioSurplus, currency)}
                </span>
              ),
            },
            {
              key: 'diff',
              header: 'Change',
              align: 'right',
              sortValue: (s) => s.surplusDiff,
              render: (s) => (
                <span className={s.surplusDiff >= 0 ? 'text-[#0C7A6E]' : 'text-[#9F3C38]'}>
                  {formatSignedCurrency(s.surplusDiff, currency)}
                </span>
              ),
            },
            {
              key: 'margin',
              header: 'Est. margin',
              align: 'right',
              sortValue: (s) => s.scenarioMarginPct ?? -999,
              render: (s) => formatPercent(s.scenarioMarginPct),
            },
            {
              key: 'assumptions',
              header: 'Driving assumptions',
              render: (s) => (
                <span className="text-[13px] text-[#566374]">{s.assumptionsSummary}</span>
              ),
            },
          ]}
        />
      </div>
    </div>
  );
};
