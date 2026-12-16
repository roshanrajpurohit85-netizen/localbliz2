import React from 'react';
import { ArrowDownRight, ArrowUpRight, ShieldAlert, TrendingUp } from 'lucide-react';
import { BusinessProfile, SwotAnalysisResult, SwotItem } from '../types/business';

interface SwotPageProps {
  profile: BusinessProfile;
  swot: SwotAnalysisResult;
}

const QuadrantCard: React.FC<{
  title: string;
  subtitle: string;
  items: SwotItem[];
  tone: 'emerald' | 'red' | 'teal' | 'amber';
  icon: React.ComponentType<{ className?: string }>;
}> = ({ title, subtitle, items, tone, icon: Icon }) => {
  const headerTone =
    tone === 'emerald'
      ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
      : tone === 'red'
        ? 'text-red-800 bg-red-50 border-red-200'
        : tone === 'teal'
          ? 'text-[#0F766E] bg-[#13B8A6]/10 border-[#13B8A6]/30'
          : 'text-amber-800 bg-amber-50 border-amber-200';

  return (
    <section className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 overflow-hidden flex flex-col">
      <div className={`px-5 py-4 border-b flex items-center justify-between gap-3 ${headerTone}`}>
        <div>
          <h3 className="font-display font-bold text-lg">{title}</h3>
          <p className="text-xs opacity-85">{subtitle}</p>
        </div>
        <Icon className="w-5 h-5 shrink-0" />
      </div>

      <div className="p-5 divide-y divide-[#E7E9EE] flex-1">
        {items.map((item) => (
          <div key={item.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <h4 className="font-display font-semibold text-sm text-[#10131B]">
                {item.observation}
              </h4>
              {item.isHypothesis && (
                <span className="text-[11px] font-medium text-amber-700 shrink-0">
                  Hypothesis
                </span>
              )}
            </div>
            <div className="text-xs text-[#727987] space-y-1 leading-relaxed">
              <div>
                <span className="font-semibold text-[#171B24]">Supporting info: </span>
                {item.supportingInfo}
              </div>
              <div>
                <span className="font-semibold text-[#171B24]">Business impact: </span>
                {item.businessImpact}
              </div>
              <div>
                <span className="font-semibold text-[#0F766E]">Suggested response: </span>
                {item.suggestedResponse}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export const SwotPage: React.FC<SwotPageProps> = ({ profile, swot }) => {
  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6">
        <div className="text-xs text-[#0F766E] font-medium">
          Deep Strategic Matrix · {profile.businessName}
        </div>
        <h2 className="mt-1 font-display font-bold text-2xl text-[#10131B]">
          Deep SWOT & TOWS Strategic Analysis
        </h2>
        <p className="mt-2 text-sm text-[#727987] max-w-3xl leading-relaxed">
          Each SWOT point breaks down the observation, supporting evidence from your profile,
          commercial impact, and concrete response—followed by a dynamic TOWS matrix pairing internal
          and external factors into actionable strategies.
        </p>
      </div>

      {/* Four-Quadrant Deep SWOT */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <QuadrantCard
          title="Strengths"
          subtitle="Internal advantages grounded in your profile"
          items={swot.strengths}
          tone="emerald"
          icon={ArrowUpRight}
        />
        <QuadrantCard
          title="Weaknesses"
          subtitle="Internal gaps or cost/digital constraints"
          items={swot.weaknesses}
          tone="red"
          icon={ArrowDownRight}
        />
        <QuadrantCard
          title="Opportunities"
          subtitle="External growth levers matched to your category"
          items={swot.opportunities}
          tone="teal"
          icon={TrendingUp}
        />
        <QuadrantCard
          title="Threats"
          subtitle="External market and cost exposures"
          items={swot.threats}
          tone="amber"
          icon={ShieldAlert}
        />
      </div>

      {/* TOWS Strategic Matrix */}
      <section className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-4">
        <div>
          <div className="text-xs font-medium text-[#0F766E]">Actionable Strategy Pairing</div>
          <h3 className="mt-1 font-display font-bold text-xl text-[#10131B]">
            TOWS Strategic Matrix
          </h3>
          <p className="text-xs text-[#727987] mt-0.5">
            Converts SWOT findings into four strategic action quadrants (SO, WO, ST, WT).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {swot.tows.map((t) => (
            <div key={t.id} className="border border-[#E7E9EE] rounded-[16px] p-5 bg-[#F5F6F8]/60">
              <div className="text-xs font-mono-num font-bold text-[#0F766E]">{t.quadrant}</div>
              <h4 className="mt-1 font-display font-semibold text-base text-[#10131B]">
                {t.title}
              </h4>
              <p className="mt-2 text-sm text-[#171B24] leading-relaxed">{t.description}</p>
              <p className="mt-2.5 text-[11px] text-[#727987]">
                Paired factors: {t.pairedFactors}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
