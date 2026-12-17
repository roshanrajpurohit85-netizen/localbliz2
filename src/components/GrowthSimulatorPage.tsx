import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RotateCcw, Sliders } from 'lucide-react';
import {
  CompetitorScenarioPreset,
  computeCustomScenario,
  getCompetitorInformedPresets,
} from '../engine/scenarioSimulator';
import { AnalysisResult, BusinessProfile } from '../types/business';
import {
  formatCurrency,
  formatCurrencyCompact,
  formatPercent,
} from '../utils/formatters';
import { ScenarioProjectionVisual } from './graphics/LocalBizVisuals';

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

  const chartData = useMemo(() => {
    const baseRow = {
      name: 'Current',
      Revenue: baseRev,
      Surplus: baseSurplus,
    };
    const presetRows = scenarios.map((s) => ({
      name: s.label.replace(' Scenario', ''),
      Revenue: s.scenarioRevenue,
      Surplus: s.scenarioSurplus,
    }));
    const customRow = {
      name: 'Your Custom',
      Revenue: customScenario.scenarioRevenue,
      Surplus: customScenario.scenarioSurplus,
    };
    return [baseRow, ...presetRows, customRow];
  }, [baseRev, baseSurplus, scenarios, customScenario]);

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
      <div className="bg-white border border-[#E7E9EE] rounded-[12px] p-10 text-center max-w-xl mx-auto">
        <Sliders className="w-8 h-8 text-[#0B7A6F] mx-auto" />
        <h2 className="mt-3 type-section text-[#10131B]">
          Add monthly expenses to use the simulator
        </h2>
        <p className="mt-2 text-sm text-[#575E6B]">
          {financials.monthlyRevenue !== null
            ? `You have entered monthly revenue (${formatCurrency(financials.monthlyRevenue, currency)}). `
            : 'Monthly revenue and expenses are needed. '}
          Add your operating expenses to test Conservative, Moderate, and Ambitious surplus
          scenarios.
        </p>
        <button
          type="button"
          onClick={onAddExpenses}
          className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-[#10131B] hover:bg-[#18243A] rounded-[8px] cursor-pointer transition-colors"
        >
          Add financial details
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E7E9EE] rounded-[12px] p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="type-meta text-[#0B7A6F]">
              What-if calculator · {currency}
            </div>
            <h2 className="mt-1 type-section text-[#10131B]">
              Test changes to sales and costs
            </h2>
            <p className="mt-1 text-sm text-[#575E6B] max-w-2xl">
              Adjust any slider to compare baseline performance with a hypothetical scenario.{' '}
              <strong className="font-semibold text-[#10131B]">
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
                className="px-3 py-1.5 text-xs font-medium text-[#171B24] bg-[#F5F6F8] hover:bg-[#E6F8F5] border border-[#E7E9EE] rounded-[8px] cursor-pointer transition-colors"
              >
                {s.label.replace(' Scenario', '')}
              </button>
            ))}
          </div>
        </div>

        {competitorPresets.length > 0 && (
          <div className="pt-3 border-t border-[#E7E9EE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-[#575E6B]">
              <span className="font-semibold text-[#10131B]">
                Market-informed presets:
              </span>{' '}
              Illustrative strategy assumptions informed by nearby competitor gaps (never a
              forecast from public ratings).
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              {competitorPresets.map((cp) => (
                <button
                  key={cp.id}
                  type="button"
                  onClick={() => applyCompetitorPreset(cp)}
                  className="px-3 py-1.5 text-xs font-semibold text-[#0B7A6F] bg-[#E6F8F5] hover:bg-[#13B8A6]/20 border border-[#13B8A6]/35 rounded-[8px] cursor-pointer transition-colors"
                >
                  {cp.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {activeCompetitorNote && (
          <div className="rounded-[8px] bg-[#E6F8F5] border border-[#13B8A6]/35 px-4 py-2.5 text-xs text-[#10131B]">
            {activeCompetitorNote}
          </div>
        )}
      </div>

      {/* Interactive Controls + Layered Scenario Depth Visualizer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-[#E7E9EE] rounded-[12px] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="type-card text-[#10131B]">
              Assumptions (6 controls)
            </h3>
            <button
              type="button"
              onClick={() => applyPreset(1)}
              className="inline-flex items-center gap-1 text-xs text-[#575E6B] hover:text-[#10131B] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset to Moderate
            </button>
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium mb-1">
              <span>Expected Sales Growth (%)</span>
              <span className="tabular-nums text-[#0B7A6F]">
                {salesGrowthPct >= 0 ? `+${salesGrowthPct}%` : `${salesGrowthPct}%`}
              </span>
            </div>
            <input
              type="range"
              min={-10}
              max={50}
              step={1}
              value={salesGrowthPct}
              onChange={(e) => setSalesGrowthPct(Number(e.target.value))}
              className="w-full accent-[#13B8A6]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium mb-1">
              <span>Non-Marketing Expense Reduction (%)</span>
              <span className="tabular-nums text-[#10131B]">{expenseReductionPct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={20}
              step={1}
              value={expenseReductionPct}
              onChange={(e) => setExpenseReductionPct(Number(e.target.value))}
              className="w-full accent-[#10131B]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium mb-1">
              <span>Monthly Marketing Budget ({currency})</span>
              <span className="tabular-nums text-[#0B7A6F]">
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
              className="w-full accent-[#13B8A6]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium mb-1">
              <span>Customer Growth Target (%)</span>
              <span className="tabular-nums text-[#10131B]">+{customerGrowthPct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={40}
              step={2}
              value={customerGrowthPct}
              onChange={(e) => setCustomerGrowthPct(Number(e.target.value))}
              className="w-full accent-[#10131B]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium mb-1">
              <span>Customer Retention Boost (%)</span>
              <span className="tabular-nums text-[#0B7A6F]">+{retentionBoostPct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={35}
              step={1}
              value={retentionBoostPct}
              onChange={(e) => setRetentionBoostPct(Number(e.target.value))}
              className="w-full accent-[#13B8A6]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium mb-1">
              <span>Target Avg. Transaction Value ({currency})</span>
              <span className="tabular-nums text-[#10131B]">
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
              className="w-full accent-[#13B8A6]"
            />
          </div>

          <p className="text-xs text-[#575E6B] bg-[#F5F6F8] border border-[#E7E9EE] rounded-[8px] p-3 leading-relaxed">
            {customScenario.assumptionsSummary}
          </p>
        </div>

        {/* Comparison Chart & Live CSS-3D Scenario Projection */}
        <div className="lg:col-span-7 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-[#E7E9EE] rounded-[12px] p-4">
              <div className="text-[11.5px] text-[#575E6B]">Current revenue</div>
              <div className="mt-1 tabular-nums font-semibold text-base text-[#10131B]">
                {formatCurrency(baseRev, currency)}
              </div>
              <div className="text-[11.5px] text-[#575E6B] tabular-nums">
                Surplus: {formatCurrency(baseSurplus, currency)}
              </div>
            </div>
            <div className="bg-[#10131B] text-white border border-[#18243A] rounded-[12px] p-4">
              <div className="text-[11.5px] text-[#C5CBD6]">Scenario revenue</div>
              <div className="mt-1 tabular-nums font-semibold text-base text-[#5EEAD4]">
                {formatCurrency(customScenario.scenarioRevenue, currency)}
              </div>
              <div className="text-[11.5px] text-[#5EEAD4] tabular-nums">
                {customScenario.revenueDiff >= 0 ? '+' : ''}
                {formatCurrency(customScenario.revenueDiff, currency)}
              </div>
            </div>
            <div className="bg-white border border-[#E7E9EE] rounded-[12px] p-4">
              <div className="text-[11.5px] text-[#575E6B]">Scenario surplus</div>
              <div
                className={`mt-1 tabular-nums font-semibold text-base ${
                  customScenario.scenarioSurplus >= 0 ? 'text-[#067647]' : 'text-[#B42318]'
                }`}
              >
                {formatCurrency(customScenario.scenarioSurplus, currency)}
              </div>
              <div className="text-[11.5px] text-[#575E6B] tabular-nums">
                Diff: {customScenario.surplusDiff >= 0 ? '+' : ''}
                {formatCurrency(customScenario.surplusDiff, currency)}
              </div>
            </div>
            <div className="bg-white border border-[#E7E9EE] rounded-[12px] p-4">
              <div className="text-[11.5px] text-[#575E6B]">Est. margin</div>
              <div className="mt-1 tabular-nums font-semibold text-base text-[#10131B]">
                {formatPercent(customScenario.scenarioMarginPct)}
              </div>
              <div className="text-[11.5px] text-[#575E6B]">Hypothetical</div>
            </div>
          </div>

          <div className="bg-white border border-[#E7E9EE] rounded-[12px] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#10131B]">
                Baseline vs. projected stage
              </span>
              <span className="tabular-nums font-semibold text-[#0B7A6F]">
                {customScenario.surplusDiff >= 0 ? '+' : ''}
                {formatCurrency(customScenario.surplusDiff, currency)} / mo surplus delta
              </span>
            </div>
            <ScenarioProjectionVisual
              baseRevenue={baseRev}
              projRevenue={customScenario.scenarioRevenue}
              baseExpenses={baseExp}
              projExpenses={Math.max(0, customScenario.scenarioRevenue - customScenario.scenarioSurplus)}
              baseProfit={baseSurplus}
              projProfit={customScenario.scenarioSurplus}
              formatCurrency={(n) => formatCurrencyCompact(n, currency)}
            />
          </div>

          <div className="bg-white border border-[#E7E9EE] rounded-[12px] p-6">
            <div className="flex items-start justify-between gap-2">
              <h3 className="type-card text-[#10131B]">
                How much extra monthly surplus does each scenario generate?
              </h3>
              <span className="text-[11.5px] text-[#575E6B] shrink-0">{currency} / month</span>
            </div>
            <p className="text-xs text-[#575E6B] mt-0.5">
              Compares Current baseline with Conservative, Moderate, Ambitious, and Custom slider
              configurations.
            </p>
            <div className="h-72 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E9EE" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#575E6B' }} />
                  <YAxis
                    tickFormatter={(v) => formatCurrencyCompact(Number(v), currency)}
                    tick={{ fontSize: 11.5, fill: '#575E6B' }}
                  />
                  <Tooltip formatter={(val: unknown) => formatCurrency(Number(val), currency)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Revenue" fill="#10131B" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Surplus" fill="#13B8A6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 text-[11.5px] text-[#575E6B]">
              Source: Deterministic scenario formula (non-marketing costs scale linearly minus cost
              reduction %; marketing budget applied directly). Hypothetical projection — not
              guaranteed.
            </p>
          </div>
        </div>
      </div>

      {/* 3 Preset Scenario Breakdown Table */}
      <div className="bg-white border border-[#E7E9EE] rounded-[12px] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E7E9EE]">
          <h3 className="font-display font-bold text-base text-[#10131B]">
            Preset Scenario Assumptions &amp; Outcomes
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#F5F6F8] border-b border-[#E7E9EE] text-xs font-semibold text-[#575E6B]">
                <th className="py-3 px-4">Scenario</th>
                <th className="py-3 px-4 text-right">Scenario Revenue</th>
                <th className="py-3 px-4 text-right">Scenario Surplus</th>
                <th className="py-3 px-4 text-right">Surplus Change</th>
                <th className="py-3 px-4 text-right">Est. Margin</th>
                <th className="py-3 px-4">Driving Assumptions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E9EE]">
              {scenarios.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4 font-semibold text-[#10131B]">{s.label}</td>
                  <td className="py-3.5 px-4 text-right tabular-nums">
                    {formatCurrency(s.scenarioRevenue, currency)}
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums font-semibold text-emerald-700">
                    {formatCurrency(s.scenarioSurplus, currency)}
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums text-[#0B7A6F]">
                    {s.surplusDiff >= 0 ? '+' : ''}
                    {formatCurrency(s.surplusDiff, currency)}
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums">
                    {formatPercent(s.scenarioMarginPct)}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#575E6B] max-w-md">
                    {s.assumptionsSummary}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
