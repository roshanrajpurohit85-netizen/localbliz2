import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Clock, Target, Wallet } from 'lucide-react';
import { BusinessProfile, MarketingStrategySuite } from '../types/business';
import { formatCurrency } from '../utils/formatters';

interface MarketingPageProps {
  profile: BusinessProfile;
  strategy: MarketingStrategySuite;
}

export const MarketingPage: React.FC<MarketingPageProps> = ({ profile, strategy }) => {
  const currency = profile.currencyCode ?? 'INR';
  const [priorityFilter, setPriorityFilter] = useState<'All' | 'High' | 'Medium'>('All');

  const filtered =
    priorityFilter === 'All'
      ? strategy.recommendations
      : strategy.recommendations.filter((r) => r.priorityLevel === priorityFilter);

  const allocChartData = strategy.budgetAllocation.map((b) => ({
    name: b.category.split(' (')[0],
    SharePct: b.sharePct,
    Amount: b.monthlyAmount ?? 0,
  }));

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-[#0F766E] font-medium">
            Advanced Marketing Strategy · {profile.category} · {profile.targetAgeGroup}
          </div>
          <h2 className="mt-1 font-display font-bold text-2xl text-[#10131B]">
            Marketing Analysis & Action Plan
          </h2>
          <p className="mt-1 text-sm text-[#727987] max-w-2xl">
            Complete channel audit, recommended marketing mix, {currency} budget allocation proposal,
            and 30-day execution schedule. No campaign performance history is fabricated.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-[10px] self-start shrink-0">
          {(['All', 'High', 'Medium'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setPriorityFilter(lvl)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                priorityFilter === lvl
                  ? 'bg-white text-[#10131B] shadow-sm'
                  : 'text-[#727987] hover:text-[#10131B]'
              }`}
            >
              {lvl === 'All' ? 'All Priorities' : `${lvl} Priority`}
            </button>
          ))}
        </div>
      </div>

      {/* A. Channel Assessment & B. Brand Positioning */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6">
          <h3 className="font-display font-bold text-base text-[#10131B]">
            A. Current Marketing Channel Assessment
          </h3>
          <div className="mt-4 divide-y divide-[#E7E9EE]">
            {strategy.channelAssessment.map((item) => (
              <div key={item.channel} className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-sm text-[#10131B]">{item.channel}</div>
                  <div className="text-xs text-[#727987]">{item.note}</div>
                </div>
                <span className="text-xs font-medium text-[#0F766E] shrink-0">{item.status}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 bg-[#10131B] text-white rounded-[16px] elevation-2 p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs text-[#13B8A6] font-medium">B. Brand Positioning</div>
            <h3 className="mt-1 font-display font-bold text-lg text-white">
              Recommended Positioning Statement
            </h3>
            <p className="mt-3 text-sm text-slate-200 leading-relaxed">
              {strategy.brandPositioning}
            </p>
          </div>
          <div className="mt-4 pt-4 border-t border-white/15">
            <div className="text-xs text-slate-400 mb-2">Recommended Mix</div>
            <ul className="space-y-1 text-xs text-slate-200">
              {strategy.recommendedMix.map((m, i) => (
                <li key={i}>• {m}</li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* C. Budget Allocation Proposal + Chart */}
      <section className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-6">
          <h3 className="font-display font-bold text-base text-[#10131B]">
            C. Suggested Marketing Budget Allocation
          </h3>
          <p className="text-xs text-[#727987] mt-0.5">
            Proposed 40/30/20/10 allocation prioritizing organic discovery and customer retention.
          </p>
          <div className="mt-4 space-y-3">
            {strategy.budgetAllocation.map((b) => (
              <div key={b.category} className="border border-[#E7E9EE] rounded-[10px] p-3">
                <div className="flex justify-between text-xs font-semibold text-[#10131B]">
                  <span>{b.category}</span>
                  <span className="font-mono-num text-[#0F766E]">
                    {b.sharePct}% {b.monthlyAmount !== null ? `(${formatCurrency(b.monthlyAmount, currency)})` : ''}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#727987]">{b.rationale}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="lg:col-span-6 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={allocChartData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#E7E9EE" />
              <XAxis type="number" domain={[0, 50]} unit="%" tick={{ fontSize: 11, fill: '#727987' }} />
              <YAxis type="category" dataKey="name" width={145} tick={{ fontSize: 11, fill: '#171B24' }} />
              <Tooltip formatter={(val: any) => `${val}%`} />
              <Bar dataKey="SharePct" name="Suggested Share %" fill="#13B8A6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* D. Acquisition & Retention + 30-Day Action Plan */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-4">
          <h3 className="font-display font-bold text-base text-[#10131B]">
            D. Acquisition & Retention Strategies
          </h3>
          <div>
            <div className="text-xs font-semibold text-[#0F766E] mb-1.5">
              Customer Acquisition
            </div>
            <ul className="space-y-1.5 text-sm text-[#171B24]">
              {strategy.acquisitionStrategies.map((s, i) => (
                <li key={i}>• {s}</li>
              ))}
            </ul>
          </div>
          <div className="pt-3 border-t border-[#E7E9EE]">
            <div className="text-xs font-semibold text-[#0F766E] mb-1.5">
              Customer Retention
            </div>
            <ul className="space-y-1.5 text-sm text-[#171B24]">
              {strategy.retentionStrategies.map((s, i) => (
                <li key={i}>• {s}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6">
          <h3 className="font-display font-bold text-base text-[#10131B]">
            E. 30-Day Marketing Action Plan
          </h3>
          <div className="mt-4 space-y-3">
            {strategy.thirtyDayActionPlan.map((w) => (
              <div key={w.week} className="p-3 rounded-[10px] bg-[#F5F6F8] border border-[#E7E9EE]">
                <div className="text-xs font-mono-num font-bold text-[#0F766E]">
                  {w.week} · {w.focus}
                </div>
                <p className="mt-1 text-xs text-[#171B24] leading-relaxed">{w.action}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Detailed Playbook Recommendations */}
      <div className="space-y-5">
        <h3 className="font-display font-bold text-lg text-[#10131B]">
          Detailed Channel Recommendations
        </h3>
        {filtered.map((rec, idx) => (
          <article key={rec.id} className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <div className="text-xs text-[#727987]">
                  0{idx + 1}. {rec.priorityLevel} Priority · {rec.matchedContext}
                </div>
                <h4 className="mt-1 font-display font-bold text-xl text-[#10131B]">{rec.title}</h4>
              </div>
              <div className="text-xs font-medium text-[#10131B] bg-[#F5F6F8] border border-[#E7E9EE] rounded-[10px] px-3 py-2 shrink-0">
                Effort: {rec.estimatedEffort}
              </div>
            </div>

            <p className="mt-3 text-sm text-[#171B24] leading-relaxed">
              <span className="font-semibold text-[#10131B]">Why recommended: </span>
              {rec.whyItMatters}
            </p>

            <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 pt-5 border-t border-[#E7E9EE]">
              <div className="lg:col-span-7">
                <div className="text-xs font-semibold text-[#10131B] mb-2">How to Execute</div>
                <ul className="space-y-2">
                  {rec.implementationSteps.map((step, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-[#727987]">
                      <CheckCircle2 className="w-4 h-4 text-[#13B8A6] mt-0.5 shrink-0" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-5 space-y-2.5 bg-[#F5F6F8] border border-[#E7E9EE] rounded-[10px] p-4 text-xs">
                <div className="flex items-start gap-2">
                  <Wallet className="w-4 h-4 text-[#0F766E] shrink-0" />
                  <div>
                    <span className="text-[#727987] block">Estimated Cost</span>
                    <span className="font-mono-num font-semibold text-[#10131B]">
                      {rec.suggestedBudgetRange}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-[#0F766E] shrink-0" />
                  <div>
                    <span className="text-[#727987] block">Timeline &amp; Resources</span>
                    <span className="text-[#171B24]">
                      {rec.timeline} · {rec.requiredResources}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Target className="w-4 h-4 text-[#0F766E] shrink-0" />
                  <div>
                    <span className="text-[#727987] block">KPI to Monitor</span>
                    <span className="font-medium text-[#10131B]">{rec.kpiToMonitor}</span>
                  </div>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
