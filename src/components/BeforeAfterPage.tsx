import React from 'react';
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
import { ArrowRight, Info } from 'lucide-react';
import { AnalysisResult, BusinessProfile } from '../types/business';
import {
  formatCurrency,
  formatCurrencyCompact,
  formatNumber,
  formatPercent,
} from '../utils/formatters';

interface BeforeAfterPageProps {
  profile: BusinessProfile;
  analysis: AnalysisResult;
}

export const BeforeAfterPage: React.FC<BeforeAfterPageProps> = ({ profile, analysis }) => {
  const { beforeAfter } = analysis;
  const { current, afterScenario, assumptions } = beforeAfter;
  const currency = profile.currencyCode ?? 'INR';

  const chartData =
    current.revenue !== null
      ? [
          {
            metric: 'Monthly Revenue',
            Today: current.revenue,
            ImprovedScenario: afterScenario.revenue ?? current.revenue,
          },
          {
            metric: 'Operating Expenses',
            Today: current.expenses ?? 0,
            ImprovedScenario: afterScenario.expenses ?? 0,
          },
          {
            metric: 'Operating Surplus',
            Today: current.surplus ?? 0,
            ImprovedScenario: afterScenario.surplus ?? 0,
          },
        ]
      : [];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E3E8E3] rounded-[16px] elevation-1 p-6">
        <div className="text-xs font-medium text-[#0F766E]">
          Illustrative Strategy Impact · {profile.businessName} ({currency})
        </div>
        <h2 className="mt-1 type-page-heading text-[#0C1420]">
          Your Business Today vs. Illustrative Improved Scenario
        </h2>
        <p className="mt-1 text-sm text-[#566374] max-w-3xl">
          Compares your current reported baseline against an illustrative post-strategy scenario
          built strictly on explicit operating assumptions. Implementing recommendations requires
          consistent execution and does not automatically guarantee these financial outcomes.
        </p>
      </div>

      {/* Two Clearly Separated Dashboards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* CURRENT SITUATION */}
        <section className="bg-white border border-[#E3E8E3] rounded-[16px] elevation-1 p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-semibold text-[#566374]">CURRENT SITUATION</div>
            <h3 className="mt-1 font-display font-semibold text-xl text-[#0C1420]">
              Today&apos;s Reported Baseline
            </h3>

            <div className="mt-5 divide-y divide-[#E3E8E3] text-sm">
              <div className="py-3 flex justify-between gap-4">
                <span className="text-[#566374]">Monthly Revenue</span>
                <span className="font-mono-num font-semibold text-[#0C1420]">
                  {formatCurrency(current.revenue, currency)}
                </span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-[#566374]">Monthly Operating Expenses</span>
                <span className="font-mono-num font-semibold text-[#0C1420]">
                  {formatCurrency(current.expenses, currency)}
                </span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-[#566374]">Est. Gross Operating Surplus</span>
                <span
                  className={`font-mono-num font-semibold ${
                    current.surplus === null
                      ? 'text-[#0C1420]'
                      : current.surplus >= 0
                        ? 'text-emerald-700'
                        : 'text-red-700'
                  }`}
                >
                  {formatCurrency(current.surplus, currency)} ({formatPercent(current.marginPct)})
                </span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-[#566374]">Monthly Marketing Spend</span>
                <span className="font-mono-num font-medium text-[#0C1420]">
                  {formatCurrency(current.marketingSpend, currency)}
                </span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-[#566374]">Monthly Customers</span>
                <span className="font-mono-num font-medium text-[#0C1420]">
                  {formatNumber(current.monthlyCustomers)}
                </span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-[#566374]">Customer Retention</span>
                <span className="font-medium text-[#17222D] text-right">
                  {current.retentionLevel}
                </span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-[#566374]">Digital Presence</span>
                <span className="font-medium text-[#17222D] text-right">
                  {current.digitalPresence}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ILLUSTRATIVE IMPROVED SCENARIO */}
        <section className="bg-[#0C1420] text-white rounded-[16px] elevation-2 p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-semibold text-[#16B8A6]">
              ILLUSTRATIVE IMPROVED SCENARIO
            </div>
            <h3 className="mt-1 font-display font-semibold text-xl text-white">
              After Implementing Strategy (Hypothetical)
            </h3>

            <div className="mt-5 divide-y divide-white/15 text-sm">
              <div className="py-3 flex justify-between gap-4">
                <span className="text-slate-300">Scenario Revenue</span>
                <span className="font-mono-num font-semibold text-[#16B8A6]">
                  {formatCurrency(afterScenario.revenue, currency)}
                </span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-slate-300">Scenario Operating Expenses</span>
                <span className="font-mono-num font-semibold text-white">
                  {formatCurrency(afterScenario.expenses, currency)}
                </span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-slate-300">Scenario Operating Surplus</span>
                <span className="font-mono-num font-semibold text-[#16B8A6]">
                  {formatCurrency(afterScenario.surplus, currency)} (
                  {formatPercent(afterScenario.marginPct)})
                </span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-slate-300">Adjusted Marketing Spend</span>
                <span className="font-mono-num font-medium text-white">
                  {formatCurrency(afterScenario.marketingSpend, currency)}
                </span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-slate-300">Scenario Monthly Customers</span>
                <span className="font-mono-num font-medium text-white">
                  {formatNumber(afterScenario.monthlyCustomers)}
                </span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-slate-300">Customer Retention Target</span>
                <span className="font-medium text-slate-100 text-right">
                  {afterScenario.retentionLevel}
                </span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-slate-300">Digital Presence Target</span>
                <span className="font-medium text-slate-100 text-right">
                  {afterScenario.digitalPresence}
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Comparison Chart */}
      {chartData.length > 0 && (
        <div className="bg-white border border-[#E3E8E3] rounded-[16px] elevation-1 p-6">
          <h3 className="font-display font-semibold text-base text-[#0C1420]">
            Visual Comparison: Today vs. Illustrative Improved Scenario
          </h3>
          <p className="text-xs text-[#566374] mt-0.5">
            Demonstrates revenue, expense, and operating surplus changes under the stated scenario
            assumptions ({currency}).
          </p>
          <div className="h-72 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E3E8E3" />
                <XAxis dataKey="metric" tick={{ fontSize: 12, fill: '#566374' }} />
                <YAxis
                  tickFormatter={(v) => formatCurrencyCompact(Number(v), currency)}
                  tick={{ fontSize: 11, fill: '#566374' }}
                />
                <Tooltip formatter={(val: unknown) => formatCurrency(Number(val), currency)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Today" name="Current Situation" fill="#8E96A4" radius={[4, 4, 0, 0]} />
                <Bar
                  dataKey="ImprovedScenario"
                  name="Illustrative Scenario"
                  fill="#16B8A6"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Explicit Assumptions Box */}
      <div className="bg-white border border-[#E3E8E3] rounded-[16px] elevation-1 p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#0C1420]">
          <Info className="w-4 h-4 text-[#0F766E]" />
          <span>Explicit Assumptions Behind the Improved Scenario</span>
        </div>
        <ul className="mt-3 space-y-2 text-sm text-[#566374]">
          {assumptions.map((a, i) => (
            <li key={i} className="flex items-start gap-2">
              <ArrowRight className="w-4 h-4 text-[#16B8A6] mt-0.5 shrink-0" />
              <span>{a}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
