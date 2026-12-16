import React from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { HealthScoreBreakdown } from '../types/business';

interface HealthScoreGaugeProps {
  healthScore: HealthScoreBreakdown;
}

export const HealthScoreGauge: React.FC<HealthScoreGaugeProps> = ({ healthScore }) => {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, healthScore.overallScore));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const ringColor =
    clamped >= 80
      ? '#16A34A'
      : clamped >= 60
        ? '#13B8A6'
        : clamped >= 40
          ? '#D97706'
          : '#DC2626';

  const bandTextColor =
    clamped >= 80
      ? 'text-emerald-700'
      : clamped >= 60
        ? 'text-[#0F766E]'
        : clamped >= 40
          ? 'text-amber-700'
          : 'text-red-700';

  const radarData = healthScore.components.map((c) => ({
    pillar: c.label.replace(' Effectiveness', '').replace(' Management', '').replace(' Presence', '').replace(' Planning', ''),
    Pct: c.score !== null ? Math.round((c.score / c.maxScore) * 100) : 0,
    available: c.score !== null,
  }));

  return (
    <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left: Circular Score + Summary */}
        <div className="lg:col-span-7 flex flex-col sm:flex-row sm:items-center gap-6">
          <div className="relative w-36 h-36 shrink-0 mx-auto sm:mx-0 flex items-center justify-center">
            <svg
              className="w-36 h-36 -rotate-90"
              viewBox="0 0 128 128"
              aria-label={`Business Health Score ${clamped} out of 100`}
            >
              <circle cx="64" cy="64" r={radius} fill="none" stroke="#E7E9EE" strokeWidth="10" />
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke={ringColor}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono-num text-3xl font-bold text-[#10131B]">{clamped}</span>
              <span className="text-[11px] text-[#727987]">out of 100</span>
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="text-xs text-[#727987]">
              Overall Business Health ·{' '}
              <span className="font-mono-num font-semibold text-[#10131B]">
                {healthScore.dataCompletenessPct}% of your business details entered
              </span>{' '}
              ({healthScore.confidenceLevel} accuracy)
            </div>
            <h2 className={`mt-1 font-display font-bold text-2xl ${bandTextColor}`}>
              {healthScore.bandLabel}
            </h2>
            <p className="mt-2 text-xs text-[#727987] leading-relaxed">
              {healthScore.methodologyNote}
            </p>

            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-[10px] bg-emerald-50/70 border border-emerald-200">
                <span className="text-emerald-800 block font-medium">What Is Helping Most</span>
                <span className="text-[#10131B] font-semibold">{healthScore.strongestArea}</span>
              </div>
              <div className="p-2.5 rounded-[10px] bg-amber-50/70 border border-amber-200">
                <span className="text-amber-800 block font-medium">What Needs Improving</span>
                <span className="text-[#10131B] font-semibold">{healthScore.weakestArea}</span>
              </div>
            </div>
            <p className="mt-2.5 text-[11px] text-[#727987]">
              Calculated purely from the numbers and local market details you have shared so far.
            </p>
          </div>
        </div>

        {/* Right: Business Health Radar Chart */}
        <div className="lg:col-span-5 border border-[#E7E9EE] rounded-[16px] p-3 bg-[#F5F6F8]/50">
          <div className="text-xs font-semibold text-[#10131B] px-2 pt-1">
            Score Across 5 Business Areas (% of max)
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                <PolarGrid stroke="#E7E9EE" />
                <PolarAngleAxis dataKey="pillar" tick={{ fontSize: 11, fill: '#727987' }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Radar
                  name="Score %"
                  dataKey="Pct"
                  stroke="#13B8A6"
                  fill="#13B8A6"
                  fillOpacity={0.28}
                />
                <Tooltip formatter={(v: any) => `${v}%`} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 5 Weighted Component Cards */}
      <div className="pt-5 border-t border-[#E7E9EE] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {healthScore.components.map((comp) => {
          const pct = comp.score !== null ? Math.round((comp.score / comp.maxScore) * 100) : 0;
          const barColor =
            comp.score === null
              ? 'bg-slate-300'
              : pct >= 80
                ? 'bg-emerald-600'
                : pct >= 60
                  ? 'bg-[#13B8A6]'
                  : pct >= 40
                    ? 'bg-amber-500'
                    : 'bg-red-600';

          return (
            <div key={comp.key} className="border border-[#E7E9EE] rounded-[10px] p-3.5 bg-[#F5F6F8]/60 flex flex-col justify-between">
              <div>
                <div className="text-xs font-medium text-[#727987] truncate">
                  {comp.label} ({comp.weightPct}%)
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <span className="font-mono-num text-lg font-bold text-[#10131B]">
                    {comp.score !== null ? `${comp.score}/${comp.maxScore}` : 'Not entered yet'}
                  </span>
                </div>
                <div className="text-[11px] font-medium text-[#727987] mt-0.5">{comp.status}</div>
                <div className="mt-2 h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                  <div className={`h-full ${barColor}`} style={{ width: `${pct}%` }} />
                </div>
                <ul className="mt-2.5 space-y-1 text-[11px] text-[#727987] leading-snug">
                  {comp.factors.slice(0, 2).map((f, i) => (
                    <li key={i}>• {f}</li>
                  ))}
                </ul>
              </div>
              <div className="mt-2.5 pt-2 border-t border-[#E7E9EE] space-y-1 text-[11px] leading-snug">
                <div className="text-[#727987]">Based on: {comp.evidenceUsed}</div>
                <div className="text-[#0F766E]">Tip: {comp.recommendedImprovement}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
