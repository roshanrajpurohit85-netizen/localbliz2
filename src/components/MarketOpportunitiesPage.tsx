import React from 'react';
import {
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { ArrowRight, Compass, Lightbulb, Target } from 'lucide-react';
import { AnalysisResult, AppPage, BusinessProfile } from '../types/business';

interface MarketOpportunitiesPageProps {
  profile: BusinessProfile;
  analysis: AnalysisResult;
  onNavigate: (page: AppPage) => void;
}

export const MarketOpportunitiesPage: React.FC<MarketOpportunitiesPageProps> = ({
  profile,
  analysis,
  onNavigate,
}) => {
  const { marketOpportunities, competitorSynthesis, swot } = analysis;
  const underservedNeeds = profile.discoveredResearch?.underservedNeeds ?? [];

  const scatterData = marketOpportunities.map((item) => ({
    x: item.difficultyScore,
    y: item.impactScore,
    z: 160,
    title: item.title,
    category: item.category,
    isHypothesis: item.isHypothesis,
  }));

  return (
    <div className="space-y-6">
      <section className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#0F766E]">
            Market &amp; Growth Opportunity Map · {profile.location}
          </div>
          <h2 className="mt-1 font-display font-bold text-2xl text-[#10131B]">
            Market Opportunities &amp; Competitive Gaps
          </h2>
          <p className="mt-1 text-sm text-[#727987] max-w-2xl">
            Prioritized growth levers connecting your unit economics, customer behavior, and local
            competitor gaps. Opportunities labeled as hypotheses should be validated with a 30-day
            small-scale test.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('swot')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#10131B] bg-[#13B8A6]/15 hover:bg-[#13B8A6]/25 border border-[#13B8A6]/40 rounded-[10px] cursor-pointer"
          >
            <span>SWOT &amp; TOWS Matrix</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('competitors')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#10131B] hover:bg-[#18243A] rounded-[10px] cursor-pointer"
          >
            <span>Competitor Intelligence</span>
          </button>
        </div>
      </section>

      {/* Opportunity Matrix ScatterChart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="text-xs font-medium text-[#0F766E]">
                Impact vs. Execution Difficulty Matrix
              </div>
              <h3 className="mt-0.5 font-display font-bold text-base text-[#10131B]">
                Which opportunities create the most upside for the least effort?
              </h3>
            </div>
            <span className="text-[11px] text-[#727987]">Scale: 0–100 Analytical Score</span>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 16, right: 20, bottom: 16, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E9EE" />
                <XAxis
                  type="number"
                  dataKey="x"
                  domain={[0, 100]}
                  name="Execution Difficulty"
                  tick={{ fontSize: 11, fill: '#727987' }}
                  label={{
                    value: 'Execution Difficulty (Lower = Easier)',
                    position: 'insideBottom',
                    offset: -8,
                    fontSize: 11,
                    fill: '#727987',
                  }}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  domain={[40, 100]}
                  name="Business Impact"
                  tick={{ fontSize: 11, fill: '#727987' }}
                  label={{
                    value: 'Expected Impact',
                    angle: -90,
                    position: 'insideLeft',
                    fontSize: 11,
                    fill: '#727987',
                  }}
                />
                <ZAxis type="number" dataKey="z" range={[120, 220]} />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="bg-white border border-[#E7E9EE] rounded-[10px] p-3 shadow-sm text-xs max-w-xs">
                        <div className="font-semibold text-[#10131B]">{d.title}</div>
                        <div className="text-[#0F766E] mt-0.5">{d.category}</div>
                        <div className="mt-1 font-mono-num text-[#727987]">
                          Impact: {d.y}/100 · Difficulty: {d.x}/100
                        </div>
                      </div>
                    );
                  }}
                />
                <Scatter data={scatterData}>
                  {scatterData.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={entry.x <= 35 && entry.y >= 75 ? '#13B8A6' : '#10131B'}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>

          <p className="text-xs text-[#727987] leading-relaxed">
            <strong>Interpretation:</strong> Top-left teal points represent quick-win levers (high
            impact, low difficulty) to execute within the next 30 days before attempting heavier
            positioning or expansion moves.
          </p>
        </div>

        {/* Underserved Needs & Competitive Gap Snapshot */}
        <div className="lg:col-span-5 bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#0F766E]">
            <Compass className="w-4 h-4" />
            <span>Competitive Gap &amp; Underserved Needs</span>
          </div>

          <p className="text-sm text-[#171B24] leading-relaxed">
            {competitorSynthesis.marketingGapSummary}
          </p>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#10131B]">
              Underserved Buyer Needs Identified
            </div>
            {underservedNeeds.length > 0 ? (
              <ul className="space-y-1.5 text-xs text-[#727987]">
                {underservedNeeds.map((need, idx) => (
                  <li key={idx} className="p-2.5 rounded-[10px] bg-[#F5F6F8] border border-[#E7E9EE]">
                    • {need}
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="space-y-1.5 text-xs text-[#727987]">
                {competitorSynthesis.differentiationOpportunities.map((opp, idx) => (
                  <li key={idx} className="p-2.5 rounded-[10px] bg-[#F5F6F8] border border-[#E7E9EE]">
                    • {opp}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="pt-3 border-t border-[#E7E9EE] text-xs text-[#727987]">
            Also surfaced in SWOT: <strong className="text-[#10131B]">{swot.opportunities.length}</strong>{' '}
            external market opportunities paired with <strong className="text-[#10131B]">{swot.tows.length}</strong>{' '}
            TOWS strategic combinations.
          </div>
        </div>
      </div>

      {/* Prioritized Opportunity Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {marketOpportunities.map((item) => (
          <article
            key={item.id}
            className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-5 flex flex-col justify-between space-y-3"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#0F766E]">{item.category}</span>
                <span className="font-medium text-[#727987]">
                  {item.isHypothesis ? 'Strategic Hypothesis' : 'Evidence-Backed'}
                </span>
              </div>
              <h3 className="mt-1 font-display font-bold text-base text-[#10131B] flex items-start gap-2">
                <Lightbulb className="w-4 h-4 text-[#0F766E] mt-1 shrink-0" />
                <span>{item.title}</span>
              </h3>
              <p className="mt-2 text-sm text-[#171B24] leading-relaxed">{item.actionSummary}</p>
            </div>

            <div className="pt-3 border-t border-[#E7E9EE] space-y-2">
              <div className="text-xs text-[#727987]">
                <strong className="text-[#171B24]">Basis:</strong> {item.evidenceBasis}
              </div>
              <div className="flex items-center justify-between text-xs font-mono-num text-[#10131B]">
                <span className="inline-flex items-center gap-1">
                  <Target className="w-3.5 h-3.5 text-[#0F766E]" />
                  Impact: {item.impactScore}/100
                </span>
                <span>Difficulty: {item.difficultyScore}/100</span>
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
};
