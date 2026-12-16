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
      <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-10 text-center max-w-xl mx-auto">
        <Sliders className="w-8 h-8 text-[#0F766E] mx-auto" />
        <h2 className="mt-3 font-display font-bold text-xl text-[#10131B]">
          Add Monthly Expenses to Unlock Growth Simulator
        </h2>
        <p className="mt-2 text-sm text-[#727987]">
          {financials.monthlyRevenue !== null
            ? `You have entered monthly revenue (${formatCurrency(financials.monthlyRevenue, currency)}). `
            : 'Monthly revenue and expenses are needed. '}
          Adding your operating expenses enables Conservative, Moderate, and Ambitious surplus
          simulations.
        </p>
        <button
          type="button"
          onClick={onAddExpenses}
          className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-[#10131B] hover:bg-[#18243A] rounded-[10px] cursor-pointer"
        >
          Add Financial Details
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-[#0F766E]">
              Improve My Business · What-If Calculator ({currency})
            </div>
            <h2 className="mt-1 type-page-heading text-[#10131B]">
              Test &ldquo;What-If&rdquo; Changes to Sales &amp; Costs
            </h2>
            <p className="mt-1 text-sm text-[#727987] max-w-2xl">
              Slide the controls below to see how higher sales, lower costs, or a larger average
              bill could change estimated monthly profit.{' '}
              <strong className="text-[#10131B]">
                Hypothetical Projection — Not a Guaranteed Outcome.
              </strong>
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            {scenarios.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => applyPreset(i)}
                className="px-3 py-1.5 text-xs font-medium text-[#171B24] bg-[#F5F6F8] hover:bg-[#13B8A6]/15 border border-[#E7E9EE] rounded-[10px] cursor-pointer transition-colors"
              >
                Load {s.label.replace(' Scenario', '')}
              </button>
            ))}
          </div>
        </div>

        {competitorPresets.length > 0 && (
          <div className="pt-3 border-t border-[#E7E9EE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-[#727987]">
              <span className="font-semibold text-[#10131B]">
                Local Market Intelligence Scenarios:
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
                  className="px-3 py-1.5 text-xs font-semibold text-[#0F766E] bg-[#13B8A6]/10 hover:bg-[#13B8A6]/20 border border-[#13B8A6]/30 rounded-[10px] cursor-pointer"
                >
                  {cp.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {activeCompetitorNote && (
          <div className="rounded-[10px] bg-[#13B8A6]/10 border border-[#13B8A6]/30 px-4 py-2.5 text-xs text-[#10131B]">
            {activeCompetitorNote}
          </div>
        )}
      </div>

      {/* Interactive Controls + Layered Scenario Depth Visualizer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-[#10131B]">
              Scenario Assumptions (6 Controls)
            </h3>
            <button
              type="button"
              onClick={() => applyPreset(1)}
              className="inline-flex items-center gap-1 text-xs text-[#727987] hover:text-[#10131B] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset to Moderate
            </button>
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium mb-1">
              <span>Expected Sales Growth (%)</span>
              <span className="font-mono-num text-[#0F766E]">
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
              <span className="font-mono-num text-[#10131B]">{expenseReductionPct}%</span>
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
              <span className="font-mono-num text-[#0F766E]">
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
              <span className="font-mono-num text-[#10131B]">+{customerGrowthPct}%</span>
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
              <span className="font-mono-num text-[#0F766E]">+{retentionBoostPct}%</span>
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
              <span className="font-mono-num text-[#10131B]">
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

          <p className="text-xs text-[#727987] bg-[#F5F6F8] border border-[#E7E9EE] rounded-[10px] p-3 leading-relaxed">
            {customScenario.assumptionsSummary}
          </p>
        </div>

        {/* Comparison Chart & Dimensional Metric Planes */}
        <div className="lg:col-span-7 space-y-5 depth-stage">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-4 depth-plane">
              <div className="text-[11px] text-[#727987]">Current Revenue</div>
              <div className="mt-1 font-mono-num font-bold text-base text-[#10131B]">
                {formatCurrency(baseRev, currency)}
              </div>
              <div className="text-[11px] text-[#727987] font-mono-num">
                Surplus: {formatCurrency(baseSurplus, currency)}
              </div>
            </div>
            <div className="bg-[#10131B] text-white border border-[#18243A] rounded-[16px] elevation-2 p-4 depth-plane">
              <div className="text-[11px] text-slate-400">Scenario Revenue</div>
              <div className="mt-1 font-mono-num font-bold text-base text-[#13B8A6]">
                {formatCurrency(customScenario.scenarioRevenue, currency)}
              </div>
              <div className="text-[11px] text-[#5EEAD4] font-mono-num">
                {customScenario.revenueDiff >= 0 ? '+' : ''}
                {formatCurrency(customScenario.revenueDiff, currency)}
              </div>
            </div>
            <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-4 depth-plane">
              <div className="text-[11px] text-[#727987]">Scenario Surplus</div>
              <div
                className={`mt-1 font-mono-num font-bold text-base ${
                  customScenario.scenarioSurplus >= 0 ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {formatCurrency(customScenario.scenarioSurplus, currency)}
              </div>
              <div className="text-[11px] text-[#727987] font-mono-num">
                Diff: {customScenario.surplusDiff >= 0 ? '+' : ''}
                {formatCurrency(customScenario.surplusDiff, currency)}
              </div>
            </div>
            <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-4 depth-plane">
              <div className="text-[11px] text-[#727987]">Est. Margin</div>
              <div className="mt-1 font-mono-num font-bold text-base text-[#10131B]">
                {formatPercent(customScenario.scenarioMarginPct)}
              </div>
              <div className="text-[11px] text-[#727987]">Hypothetical</div>
            </div>
          </div>

          <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#10131B]">
                Hypothetical Surplus Comparison (Current vs. Custom What-If)
              </span>
              <span className="font-mono-num font-bold text-[#0F766E]">
                {customScenario.surplusDiff >= 0 ? '+' : ''}
                {formatCurrency(customScenario.surplusDiff, currency)} / mo delta
              </span>
            </div>
            <div className="space-y-1.5 text-[11px] font-mono-num">
              <div className="flex items-center gap-2">
                <span className="w-24 text-[#727987] shrink-0">Current</span>
                <div className="flex-1 h-2.5 rounded-full bg-[#F5F6F8] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#10131B] transition-all duration-200"
                    style={{
                      width: `${Math.max(
                        4,
                        Math.min(
                          100,
                          Math.round(
                            (Math.max(0, baseSurplus) /
                              Math.max(1, baseSurplus, customScenario.scenarioSurplus)) *
                              100
                          )
                        )
                      )}%`,
                    }}
                  />
                </div>
                <span className="w-24 text-right text-[#10131B]">
                  {formatCurrency(baseSurplus, currency)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-24 text-[#0F766E] font-semibold shrink-0">What-If</span>
                <div className="flex-1 h-2.5 rounded-full bg-[#F5F6F8] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      customScenario.scenarioSurplus >= 0 ? 'bg-[#13B8A6]' : 'bg-red-500'
                    }`}
                    style={{
                      width: `${Math.max(
                        4,
                        Math.min(
                          100,
                          Math.round(
                            (Math.max(0, customScenario.scenarioSurplus) /
                              Math.max(1, baseSurplus, customScenario.scenarioSurplus)) *
                              100
                          )
                        )
                      )}%`,
                    }}
                  />
                </div>
                <span className="w-24 text-right font-semibold text-[#0F766E]">
                  {formatCurrency(customScenario.scenarioSurplus, currency)}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display font-bold text-base text-[#10131B]">
                How much extra monthly surplus does each scenario generate?
              </h3>
              <span className="text-[11px] text-[#727987] shrink-0">{currency} / Month</span>
            </div>
            <p className="text-xs text-[#727987] mt-0.5">
              Compares Current baseline with Conservative, Moderate, Ambitious, and Custom slider
              configurations.
            </p>
            <div className="h-72 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E9EE" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#727987' }} />
                  <YAxis
                    tickFormatter={(v) => formatCurrencyCompact(Number(v), currency)}
                    tick={{ fontSize: 11, fill: '#727987' }}
                  />
                  <Tooltip formatter={(val: unknown) => formatCurrency(Number(val), currency)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Revenue" fill="#10131B" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Surplus" fill="#13B8A6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 text-[11px] text-[#727987]">
              Source: Deterministic scenario formula (non-marketing costs scale linearly minus cost
              reduction %; marketing budget applied directly). Hypothetical Projection — Not
              Guaranteed.
            </p>
          </div>
        </div>
      </div>

      {/* 3 Preset Scenario Breakdown Table */}
      <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E7E9EE]">
          <h3 className="font-display font-bold text-base text-[#10131B]">
            Preset Scenario Assumptions &amp; Outcomes
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#F5F6F8] border-b border-[#E7E9EE] text-xs font-semibold text-[#727987]">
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
                  <td className="py-3.5 px-4 text-right font-mono-num">
                    {formatCurrency(s.scenarioRevenue, currency)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-emerald-700">
                    {formatCurrency(s.scenarioSurplus, currency)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num text-[#0F766E]">
                    {s.surplusDiff >= 0 ? '+' : ''}
                    {formatCurrency(s.surplusDiff, currency)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num">
                    {formatPercent(s.scenarioMarginPct)}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#727987] max-w-md">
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
