import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import type { CurrencyCode } from '../../types/business';
import {
  formatCurrency,
  formatCurrencyCompact,
  formatPercent,
  formatSignedCurrency,
} from '../../utils/formatters';

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function useContainerWidth(fallback = 640): [React.RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(fallback);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 40) setWidth(Math.round(w));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return [ref, width];
}

function niceTicks(min: number, max: number, count = 4): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0];
  if (min === max) return [0, max || 1];
  const rawStep = (max - min) / Math.max(1, count - 1);
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / mag;
  const niceNorm = norm <= 1.5 ? 1 : norm <= 3 ? 2 : norm <= 7 ? 5 : 10;
  const step = niceNorm * mag;
  const start = Math.floor(min / step) * step;
  const end = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= end + step * 0.01; v += step) {
    ticks.push(Math.round(v * 1000) / 1000);
    if (ticks.length > 8) break;
  }
  return ticks;
}

/* ============================================================================
   1. TrendLineChart — Teal sales line + soft area gradient, muted amber costs,
      optional profit line, 900ms draw-in, hover crosshair & tooltip
   ============================================================================ */
export interface TrendPoint {
  label: string;
  revenue: number;
  expenses: number;
  profit?: number;
}

export type RangeOption = '3M' | '6M' | '12M';

export interface TrendLineChartProps {
  data: TrendPoint[];
  currency?: CurrencyCode;
  height?: number;
  showProfit?: boolean;
  showArea?: boolean;
  dashedExpenses?: boolean;
  hideEndLabels?: boolean;
  showPeriodToggle?: boolean;
  controlledRange?: RangeOption;
  onRangeChange?: (r: RangeOption) => void;
  theme?: 'light' | 'dark';
  ariaLabel?: string;
  className?: string;
}

export const TrendLineChart: React.FC<TrendLineChartProps> = ({
  data,
  currency = 'INR',
  height = 250,
  showProfit = true,
  showArea = true,
  dashedExpenses = true,
  hideEndLabels = false,
  showPeriodToggle = true,
  controlledRange,
  onRangeChange,
  theme = 'light',
  ariaLabel = 'Monthly revenue and expenses trend',
  className = '',
}) => {
  const reduced = useReducedMotion();
  const gradId = useId().replace(/:/g, '');
  const [wrapRef, width] = useContainerWidth(640);
  const inView = useInView(wrapRef, { once: true, amount: 0.2 });
  const [internalRange, setInternalRange] = useState<RangeOption>(() =>
    data.length <= 3 ? '3M' : data.length <= 6 ? '6M' : '12M'
  );
  const range = controlledRange ?? internalRange;
  const setRange = (r: RangeOption) => {
    setInternalRange(r);
    onRangeChange?.(r);
  };
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const isDark = theme === 'dark';
  const gridStroke = isDark ? 'rgba(255,255,255,0.08)' : '#E2E5DF';
  const zeroStroke = isDark ? 'rgba(255,255,255,0.18)' : '#D5D9D2';
  const axisFill = isDark ? '#A1ACBB' : '#545F6C';
  const salesColor = '#16B8A6';
  const salesLabel = isDark ? '#16B8A6' : '#006B5F';
  const costColor = '#D49A56';
  const costLabel = isDark ? '#D49A56' : '#835416';
  const profitColor = isDark ? '#F5F6F2' : '#0C1420';

  const visible = useMemo(() => {
    const n = range === '3M' ? 3 : range === '6M' ? 6 : 12;
    return data.slice(-n).map((d) => ({
      ...d,
      profit: typeof d.profit === 'number' ? d.profit : d.revenue - d.expenses,
    }));
  }, [data, range]);

  const showInlineEndLabels = !hideEndLabels && width >= 480;
  const pad = { top: 20, right: showInlineEndLabels ? 68 : 14, bottom: 28, left: 52 };
  const plotW = Math.max(120, width - pad.left - pad.right);
  const plotH = Math.max(100, height - pad.top - pad.bottom);

  const { ticks, minV, maxV } = useMemo(() => {
    const vals: number[] = [];
    for (const d of visible) {
      vals.push(d.revenue, d.expenses);
      if (showProfit) vals.push(d.profit);
    }
    const rawMin = Math.min(0, ...(vals.length ? vals : [0]));
    const rawMax = Math.max(...(vals.length ? vals : [100]));
    const t = niceTicks(rawMin, rawMax, 4);
    return { ticks: t, minV: t[0], maxV: t[t.length - 1] };
  }, [visible, showProfit]);

  const xAt = (i: number) =>
    visible.length <= 1 ? pad.left + plotW / 2 : pad.left + (i / (visible.length - 1)) * plotW;
  const yAt = (v: number) =>
    pad.top + plotH - ((v - minV) / Math.max(1, maxV - minV)) * plotH;

  const linePath = (getter: (d: (typeof visible)[number]) => number) =>
    visible
      .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(getter(d)).toFixed(1)}`)
      .join(' ');

  const areaPath = useMemo(() => {
    if (visible.length === 0) return '';
    const baseY = yAt(Math.max(minV, 0)).toFixed(1);
    const pts = visible
      .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(d.revenue).toFixed(1)}`)
      .join(' ');
    return `${pts} L ${xAt(visible.length - 1).toFixed(1)} ${baseY} L ${xAt(0).toFixed(1)} ${baseY} Z`;
  }, [visible, minV, maxV, plotW, plotH, pad.left, pad.top]);

  const biggestShiftIdx = useMemo(() => {
    if (visible.length < 3) return -1;
    let bestIdx = -1;
    let bestAbs = 0;
    for (let i = 1; i < visible.length; i++) {
      const diff = Math.abs(visible[i].profit - visible[i - 1].profit);
      if (diff > bestAbs) {
        bestAbs = diff;
        bestIdx = i;
      }
    }
    return bestAbs > 0 ? bestIdx : -1;
  }, [visible]);

  const handlePointer = (e: React.MouseEvent<SVGSVGElement>) => {
    if (visible.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = e.clientX - rect.left - pad.left;
    const ratio = Math.max(0, Math.min(1, relX / plotW));
    const idx = visible.length === 1 ? 0 : Math.round(ratio * (visible.length - 1));
    setActiveIdx(idx);
  };

  if (visible.length === 0) return null;

  const last = visible[visible.length - 1];
  const lastX = xAt(visible.length - 1);
  const labelStep = visible.length > 7 ? 2 : 1;
  const active = activeIdx !== null ? visible[activeIdx] : null;
  const tooltipX = activeIdx !== null ? xAt(activeIdx) : 0;
  const tooltipOnLeft = tooltipX > width * 0.62;
  const shouldDraw = reduced || inView;

  return (
    <div className={`space-y-3 ${className}`}>
      {showPeriodToggle && data.length > 3 && !controlledRange && (
        <div className="flex items-center justify-end gap-1.5" role="group" aria-label="Chart range">
          {(['3M', '6M', '12M'] as RangeOption[]).map((opt) => {
            const on = range === opt;
            return (
              <button
                key={opt}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setRange(opt);
                  setActiveIdx(null);
                }}
                className={`font-mono text-[11px] px-2.5 py-1 rounded-[7px] border transition-colors duration-150 cursor-pointer tabular-nums ${
                  on
                    ? isDark
                      ? 'bg-[#172538] border-[#16B8A6] text-[#F5F6F2]'
                      : 'bg-[#0C1420] border-[#0C1420] text-[#F5F6F2]'
                    : isDark
                      ? 'bg-transparent border-white/10 text-[#AEBBC8] hover:text-white'
                      : 'bg-[#F5F6F2] border-[#E3E8E3] text-[#566374] hover:text-[#17222D]'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      )}

      <div ref={wrapRef} className="relative w-full select-none">
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={ariaLabel}
          className="block w-full overflow-visible"
          onMouseMove={handlePointer}
          onMouseLeave={() => setActiveIdx(null)}
        >
          <defs>
            <linearGradient id={`salesArea-${gradId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#16B8A6" stopOpacity={isDark ? 0.28 : 0.2} />
              <stop offset="100%" stopColor="#16B8A6" stopOpacity="0" />
            </linearGradient>
            <clipPath id={`lineClip-${gradId}`}>
              <motion.rect
                x={0}
                y={-20}
                height={height + 40}
                initial={reduced ? { width } : { width: 0 }}
                animate={{ width: shouldDraw ? width : 0 }}
                transition={{ duration: 0.75, delay: 0.08, ease: EASE }}
              />
            </clipPath>
          </defs>

          {ticks.map((t) => {
            const y = yAt(t);
            const isZero = t === 0 && minV < 0;
            return (
              <g key={t}>
                <line
                  x1={pad.left}
                  x2={pad.left + plotW}
                  y1={y}
                  y2={y}
                  stroke={isZero ? zeroStroke : gridStroke}
                  strokeWidth={1}
                />
                <text
                  x={pad.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill={axisFill}
                  fontSize={10.5}
                  fontFamily="var(--font-mono)"
                  className="tabular-nums"
                >
                  {formatCurrencyCompact(t, currency)}
                </text>
              </g>
            );
          })}

          {visible.map((d, i) => {
            if (i % labelStep !== 0 && i !== visible.length - 1) return null;
            const short = d.label.replace(/\s+\d{4}$/, '');
            return (
              <text
                key={`${d.label}-${i}`}
                x={xAt(i)}
                y={height - 6}
                textAnchor={i === 0 ? 'start' : i === visible.length - 1 ? 'end' : 'middle'}
                fill={axisFill}
                fontSize={10.5}
                fontFamily="var(--font-mono)"
                className="tabular-nums"
              >
                {short}
              </text>
            );
          })}

          {showArea && areaPath && (
            <motion.path
              d={areaPath}
              fill={`url(#salesArea-${gradId})`}
              clipPath={`url(#lineClip-${gradId})`}
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: shouldDraw ? 1 : 0 }}
              transition={{ duration: 0.75, delay: 0.08, ease: EASE }}
            />
          )}

          {/* Expenses line (muted amber, dashed by default — clipped left-to-right so dashes stay crisp) */}
          <motion.path
            d={linePath((d) => d.expenses)}
            fill="none"
            stroke={costColor}
            strokeWidth={2}
            strokeDasharray={dashedExpenses ? '5 4' : undefined}
            strokeLinecap="round"
            strokeLinejoin="round"
            clipPath={dashedExpenses ? `url(#lineClip-${gradId})` : undefined}
            initial={
              reduced ? false : dashedExpenses ? { opacity: 0.9 } : { pathLength: 0, opacity: 0.4 }
            }
            animate={
              dashedExpenses
                ? { opacity: shouldDraw ? 1 : 0 }
                : shouldDraw
                  ? { pathLength: 1, opacity: 1 }
                  : { pathLength: 0, opacity: 0.4 }
            }
            transition={{ duration: 0.75, delay: 0.08, ease: EASE }}
          />

          {/* Sales line (teal) */}
          <motion.path
            d={linePath((d) => d.revenue)}
            fill="none"
            stroke={salesColor}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reduced ? false : { pathLength: 0 }}
            animate={shouldDraw ? { pathLength: 1 } : { pathLength: 0 }}
            transition={{ duration: 0.75, ease: EASE }}
          />

          {/* Profit line (deep navy, subtle dashed — clipped left-to-right) */}
          {showProfit && (
            <motion.path
              d={linePath((d) => d.profit)}
              fill="none"
              stroke={profitColor}
              strokeWidth={1.6}
              strokeDasharray="4 4"
              strokeLinecap="round"
              strokeLinejoin="round"
              clipPath={`url(#lineClip-${gradId})`}
              initial={reduced ? false : { opacity: 0.75 }}
              animate={{ opacity: shouldDraw ? 0.85 : 0 }}
              transition={{ duration: 0.75, delay: 0.12, ease: EASE }}
            />
          )}

          {/* Subtle end nodes */}
          {shouldDraw && visible.length > 0 && (
            <g aria-hidden="true">
              <circle cx={lastX} cy={yAt(last.revenue)} r={3.5} fill={salesColor} stroke={isDark ? '#111C2B' : '#FFFFFF'} strokeWidth={1.5} />
              <circle cx={lastX} cy={yAt(last.expenses)} r={3} fill={costColor} stroke={isDark ? '#111C2B' : '#FFFFFF'} strokeWidth={1.5} />
            </g>
          )}

          {showProfit && biggestShiftIdx > 0 && activeIdx === null && !isDark && (() => {
            const pt = visible[biggestShiftIdx];
            const prev = visible[biggestShiftIdx - 1];
            const delta = pt.profit - prev.profit;
            const cx = xAt(biggestShiftIdx);
            const cy = yAt(pt.profit);
            return (
              <g aria-hidden="true">
                <circle
                  cx={cx}
                  cy={cy}
                  r={3.5}
                  fill="#FFFFFF"
                  stroke={delta < 0 ? '#C45C58' : '#168B72'}
                  strokeWidth={1.75}
                />
                <text
                  x={cx}
                  y={cy - 9}
                  textAnchor="middle"
                  fontSize={10.5}
                  fontWeight={600}
                  fontFamily="var(--font-mono)"
                  fill={delta < 0 ? '#9F3C38' : '#0C7A6E'}
                  className="tabular-nums"
                >
                  {formatSignedCurrency(delta, currency)}
                </text>
              </g>
            );
          })()}

          {showInlineEndLabels && (
            <g aria-hidden="true" fontSize={11} fontWeight={600}>
              <text x={lastX + 10} y={yAt(last.revenue) + 4} fill={salesLabel}>
                Sales
              </text>
              <text x={lastX + 10} y={yAt(last.expenses) + 4} fill={costLabel}>
                Expenses
              </text>
              {showProfit && (
                <text x={lastX + 10} y={yAt(last.profit) + 4} fill={profitColor}>
                  Profit
                </text>
              )}
            </g>
          )}

          {visible.map((d, i) => (
            <circle
              key={`hit-${i}`}
              cx={xAt(i)}
              cy={yAt(d.revenue)}
              r={12}
              fill="transparent"
              tabIndex={0}
              role="button"
              aria-label={`${d.label}: sales ${formatCurrency(d.revenue, currency)}, expenses ${formatCurrency(d.expenses, currency)}, profit ${formatCurrency(d.profit, currency)}`}
              onFocus={() => setActiveIdx(i)}
              onBlur={() => setActiveIdx(null)}
              className="outline-none cursor-pointer"
            />
          ))}

          {activeIdx !== null && active && (
            <g aria-hidden="true">
              <line
                x1={xAt(activeIdx)}
                x2={xAt(activeIdx)}
                y1={pad.top}
                y2={pad.top + plotH}
                stroke={isDark ? '#F5F6F2' : '#0C1420'}
                strokeWidth={1}
                strokeDasharray="2 3"
                opacity={0.35}
              />
              <circle cx={xAt(activeIdx)} cy={yAt(active.revenue)} r={4.5} fill={salesColor} stroke="#FFFFFF" strokeWidth={1.5} />
              <circle cx={xAt(activeIdx)} cy={yAt(active.expenses)} r={4} fill={costColor} stroke="#FFFFFF" strokeWidth={1.5} />
              {showProfit && (
                <circle cx={xAt(activeIdx)} cy={yAt(active.profit)} r={3.5} fill={profitColor} stroke="#FFFFFF" strokeWidth={1.25} />
              )}
            </g>
          )}
        </svg>

        {active && activeIdx !== null && (
          <div
            className="pointer-events-none absolute top-2 z-20 min-w-[184px] rounded-[10px] bg-[#0C1420] border border-[#22354A] px-3.5 py-2.5 text-[13px] text-[#F5F6F2] ds-elevation-md"
            style={{
              left: tooltipOnLeft ? Math.max(4, tooltipX - 196) : Math.min(width - 192, tooltipX + 12),
            }}
          >
            <div className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#AEBBC8] mb-1.5">
              {active.label}
            </div>
            <div className="flex justify-between gap-4 tabular-nums">
              <span className="text-[#16B8A6]">Sales</span>
              <span className="font-semibold">{formatCurrency(active.revenue, currency)}</span>
            </div>
            <div className="flex justify-between gap-4 tabular-nums">
              <span className="text-[#D49A56]">Expenses</span>
              <span>{formatCurrency(active.expenses, currency)}</span>
            </div>
            {showProfit && (
              <div className="flex justify-between gap-4 tabular-nums border-t border-white/10 mt-1.5 pt-1.5">
                <span className="text-[#AEBBC8]">Profit</span>
                <span className="font-semibold">{formatCurrency(active.profit, currency)}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {!hideEndLabels && width < 480 && (
        <div className={`flex flex-wrap items-center gap-4 text-[12.5px] ${isDark ? 'text-[#AEBBC8]' : 'text-[#566374]'}`}>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-[2.5px] bg-[#16B8A6] rounded-full inline-block" />
            Sales
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-[2px] bg-[#D49A56] rounded-full inline-block" />
            Expenses
          </span>
          {showProfit && (
            <span className="inline-flex items-center gap-1.5">
              <span className={`w-3 h-[2px] border-t border-dashed ${isDark ? 'border-[#F5F6F2]' : 'border-[#172538]'} inline-block`} />
              Profit
            </span>
          )}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   2. ProfitWaterfallChart — Animated rising bars (650ms, stagger 50ms)
   ============================================================================ */
export interface WaterfallStep {
  label: string;
  amount: number;
  kind: 'start' | 'subtract' | 'total';
}

export interface ProfitWaterfallChartProps {
  steps: WaterfallStep[];
  currency?: CurrencyCode;
  height?: number;
  compact?: boolean;
  hideAxis?: boolean;
  theme?: 'light' | 'dark';
  className?: string;
}

export const ProfitWaterfallChart: React.FC<ProfitWaterfallChartProps> = ({
  steps,
  currency = 'INR',
  height = 236,
  compact = false,
  hideAxis = false,
  theme = 'light',
  className = '',
}) => {
  const reduced = useReducedMotion();
  const [wrapRef, width] = useContainerWidth(640);
  const inView = useInView(wrapRef, { once: true, amount: 0.2 });
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const isDark = theme === 'dark';

  const computed = useMemo(() => {
    let running = 0;
    return steps.map((s) => {
      if (s.kind === 'start') {
        running = s.amount;
        return { ...s, from: 0, to: s.amount };
      }
      if (s.kind === 'subtract') {
        const next = running - s.amount;
        const bar = { ...s, from: next, to: running };
        running = next;
        return bar;
      }
      return { ...s, from: 0, to: s.amount };
    });
  }, [steps]);

  const suppressAxis = compact || hideAxis;
  const pad = compact
    ? { top: 20, right: 6, bottom: 26, left: 6 }
    : hideAxis
      ? { top: 26, right: 8, bottom: 30, left: 8 }
      : { top: 26, right: 12, bottom: 32, left: 52 };
  const plotW = Math.max(140, width - pad.left - pad.right);
  const plotH = Math.max(84, height - pad.top - pad.bottom);

  const allVals = computed.flatMap((c) => [c.from, c.to]);
  const ticks = niceTicks(Math.min(0, ...allVals), Math.max(1, ...allVals), 4);
  const minV = ticks[0];
  const maxV = ticks[ticks.length - 1];
  const yAt = (v: number) =>
    pad.top + plotH - ((v - minV) / Math.max(1, maxV - minV)) * plotH;

  const slotW = plotW / Math.max(1, computed.length);
  const barW = Math.min(compact ? 52 : 66, Math.max(16, slotW * 0.56));
  const revenueBase = computed[0]?.amount || 0;
  const shouldAnimate = reduced || inView;

  return (
    <div ref={wrapRef} className={`relative w-full select-none ${className}`}>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Profit waterfall from sales to operating profit"
        className="block w-full overflow-visible"
      >
        {!suppressAxis &&
          ticks.map((t) => (
            <g key={t}>
              <line
                x1={pad.left}
                x2={pad.left + plotW}
                y1={yAt(t)}
                y2={yAt(t)}
                stroke={
                  t === 0
                    ? isDark
                      ? 'rgba(255,255,255,0.2)'
                      : '#D5D9D2'
                    : isDark
                      ? 'rgba(255,255,255,0.08)'
                      : '#E2E5DF'
                }
                strokeWidth={1}
              />
              <text
                x={pad.left - 8}
                y={yAt(t) + 4}
                textAnchor="end"
                fontSize={10.5}
                fontFamily="var(--font-mono)"
                fill={isDark ? '#929CA5' : '#687586'}
                className="tabular-nums"
              >
                {formatCurrencyCompact(t, currency)}
              </text>
            </g>
          ))}

        {computed.map((c, i) => {
          const cx = pad.left + slotW * i + slotW / 2;
          const x = cx - barW / 2;
          const yTop = yAt(Math.max(c.from, c.to));
          const yBot = yAt(Math.min(c.from, c.to));
          const h = Math.max(3, yBot - yTop);
          const fill =
            c.kind === 'start'
              ? isDark
                ? '#16B8A6'
                : '#0C1420'
              : c.kind === 'total'
                ? c.amount < 0
                  ? '#BA1A1A'
                  : '#16B8A6'
                : '#D49A56';
          const next = computed[i + 1];
          const connectorVal = c.kind === 'subtract' ? c.from : c.to;

          return (
            <g
              key={`${c.label}-${i}`}
              tabIndex={0}
              role="button"
              aria-label={`${c.label}: ${formatCurrency(c.kind === 'subtract' ? -c.amount : c.amount, currency)}`}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              onFocus={() => setHoverIdx(i)}
              onBlur={() => setHoverIdx(null)}
              className="cursor-pointer outline-none"
            >
              {next && (
                <line
                  x1={x + barW}
                  x2={pad.left + slotW * (i + 1) + slotW / 2 - barW / 2}
                  y1={yAt(connectorVal)}
                  y2={yAt(connectorVal)}
                  stroke={isDark ? 'rgba(255,255,255,0.2)' : '#D4DCD6'}
                  strokeDasharray="2 3"
                  strokeWidth={1}
                />
              )}
              <motion.rect
                x={x}
                width={barW}
                rx={compact ? 4 : 5}
                fill={fill}
                initial={reduced ? { y: yTop, height: h, opacity: 1 } : { y: yBot, height: 0, opacity: 0.25 }}
                animate={
                  shouldAnimate
                    ? { y: yTop, height: h, opacity: hoverIdx === null || hoverIdx === i ? 0.96 : 0.42 }
                    : { y: yBot, height: 0, opacity: 0.25 }
                }
                transition={{
                  duration: 0.55,
                  delay: shouldAnimate ? i * 0.06 : 0,
                  ease: EASE,
                  opacity: { duration: 0.16, delay: 0 },
                }}
              />
              <motion.text
                x={cx}
                y={yTop - 7}
                textAnchor="middle"
                fontSize={compact ? 10 : 11}
                fontWeight={600}
                fontFamily="var(--font-mono)"
                fill={
                  c.kind === 'total' && c.amount < 0
                    ? isDark
                      ? '#E58A86'
                      : '#BA1A1A'
                    : c.kind === 'subtract'
                      ? isDark
                        ? '#D49A56'
                        : '#835416'
                      : c.kind === 'total'
                        ? isDark
                          ? '#16B8A6'
                          : '#006B5F'
                        : isDark
                          ? '#F5F6F2'
                          : '#17222D'
                }
                className="tabular-nums"
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: shouldAnimate ? 1 : 0 }}
                transition={{ duration: 0.35, delay: 0.28 + i * 0.06, ease: EASE }}
              >
                {c.kind === 'subtract'
                  ? `−${formatCurrencyCompact(c.amount, currency)}`
                  : formatCurrencyCompact(c.amount, currency)}
              </motion.text>
              <text
                x={cx}
                y={height - (compact ? 6 : 10)}
                textAnchor="middle"
                fontSize={compact ? 10.5 : 11.5}
                fontWeight={500}
                fill={isDark ? '#AEBBC8' : '#566374'}
              >
                {c.label}
              </text>
            </g>
          );
        })}
      </svg>

      {!compact && hoverIdx !== null && computed[hoverIdx] && (() => {
        const c = computed[hoverIdx];
        const share = revenueBase > 0 ? (Math.abs(c.amount) / revenueBase) * 100 : null;
        return (
          <div className={`mt-1.5 text-[13px] tabular-nums ${isDark ? 'text-[#AEBBC8]' : 'text-[#566374]'}`}>
            <span className={`font-semibold ${isDark ? 'text-[#F5F6F2]' : 'text-[#17222D]'}`}>{c.label}:</span>{' '}
            {formatCurrency(c.kind === 'subtract' ? -c.amount : c.amount, currency)}
            {share !== null ? ` (${formatPercent(share)} of sales)` : ''}
          </div>
        );
      })()}
    </div>
  );
};

/* ============================================================================
   3. ExpenseDonutChart — Animated SVG donut (stroke-dasharray 700ms) + legend
   ============================================================================ */
export interface DonutSlice {
  label: string;
  amount: number;
  color?: string;
}

const DEFAULT_DONUT_PALETTE = ['#0C1420', '#16B8A6', '#D49A56', '#687586', '#929CA5'];

export interface ExpenseDonutChartProps {
  slices: DonutSlice[];
  currency?: CurrencyCode;
  size?: number;
  thickness?: number;
  theme?: 'light' | 'dark';
  centerLabel?: string;
  compactLegend?: boolean;
  className?: string;
}

export const ExpenseDonutChart: React.FC<ExpenseDonutChartProps> = ({
  slices,
  currency = 'INR',
  size = 168,
  thickness = 20,
  theme = 'light',
  centerLabel = 'Total',
  compactLegend = false,
  className = '',
}) => {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const isDark = theme === 'dark';

  const positive = useMemo(() => slices.filter((s) => s.amount > 0), [slices]);
  const total = useMemo(() => positive.reduce((sum, s) => sum + s.amount, 0), [positive]);

  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const gapPx = positive.length > 1 ? 1.5 : 0;

  let cumulative = 0;
  const arcs = positive.map((s, idx) => {
    const share = total > 0 ? s.amount / total : 0;
    const rawLen = share * circumference;
    const dashLen = Math.max(0, rawLen - gapPx);
    const offset = -cumulative;
    cumulative += rawLen;
    return {
      ...s,
      sharePct: share * 100,
      dashLen,
      offset,
      color: s.color || DEFAULT_DONUT_PALETTE[idx % DEFAULT_DONUT_PALETTE.length],
    };
  });

  const active = hoverIdx !== null ? arcs[hoverIdx] : null;
  const shouldAnimate = reduced || inView;

  if (positive.length === 0 || total <= 0) {
    return (
      <div className={`text-[13.5px] ${isDark ? 'text-[#AEBBC8]' : 'text-[#566374]'} py-6`}>
        Add individual expense categories to see how outgoing costs split.
      </div>
    );
  }

  return (
    <div ref={ref} className={`flex flex-col gap-5 ${className}`}>
      <div className="relative mx-auto flex items-center justify-center" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label="Expense breakdown donut chart"
          className="-rotate-90"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={isDark ? 'rgba(255,255,255,0.08)' : '#EEF1EE'}
            strokeWidth={thickness}
          />
          {arcs.map((arc, i) => (
            <motion.circle
              key={arc.label}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={arc.color}
              strokeWidth={hoverIdx === i ? thickness + 3 : thickness}
              strokeLinecap="butt"
              strokeDashoffset={arc.offset}
              initial={
                reduced
                  ? { strokeDasharray: `${arc.dashLen} ${circumference}` }
                  : { strokeDasharray: `0 ${circumference}` }
              }
              animate={
                shouldAnimate
                  ? { strokeDasharray: `${arc.dashLen} ${circumference}` }
                  : { strokeDasharray: `0 ${circumference}` }
              }
              transition={{ duration: 0.65, delay: i * 0.06, ease: EASE }}
              opacity={hoverIdx === null || hoverIdx === i ? 1 : 0.45}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              className="cursor-pointer transition-[stroke-width,opacity] duration-[160ms]"
            />
          ))}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
          <span className={`font-sans text-[11px] font-medium ${isDark ? 'text-[#A1ACBB]' : 'text-[#545F6C]'}`}>
            {active ? active.label : centerLabel}
          </span>
          <span className={`font-mono text-[20px] font-semibold tracking-[-0.02em] tabular-nums mt-0.5 ${isDark ? 'text-[#F5F6F2]' : 'text-[#0C1420]'}`}>
            {formatCurrencyCompact(active ? active.amount : total, currency)}
          </span>
          {active && (
            <span className={`font-mono text-[10.5px] tabular-nums ${isDark ? 'text-[#16B8A6]' : 'text-[#006B5F]'}`}>
              {formatPercent(active.sharePct)}
            </span>
          )}
        </div>
      </div>

      <ul className="space-y-2" aria-label="Expense categories">
        {arcs.map((arc, i) => (
          <li
            key={arc.label}
            onMouseEnter={() => setHoverIdx(i)}
            onMouseLeave={() => setHoverIdx(null)}
            className={`flex items-center justify-between gap-3 text-[13px] rounded-[8px] px-2 py-1 -mx-2 transition-colors duration-150 cursor-default ${
              hoverIdx === i ? (isDark ? 'bg-white/[0.05]' : 'bg-[#F5F6F2]') : ''
            }`}
          >
            <span className="inline-flex items-center gap-2.5 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: arc.color }}
                aria-hidden="true"
              />
              <span className={`truncate font-medium ${isDark ? 'text-[#F5F6F2]' : 'text-[#17222D]'}`}>
                {arc.label}
              </span>
            </span>
            {compactLegend ? (
              <span className={`font-mono text-[12px] tabular-nums whitespace-nowrap shrink-0 ${isDark ? 'text-[#A1ACBB]' : 'text-[#545F6C]'}`}>
                <span className={`font-semibold ${isDark ? 'text-[#F5F6F2]' : 'text-[#17222D]'}`}>
                  {Math.round(arc.sharePct)}%
                </span>
                <span className="mx-1.5 opacity-50">·</span>
                <span>{formatCurrencyCompact(arc.amount, currency)}</span>
              </span>
            ) : (
              <span className="tabular-nums whitespace-nowrap shrink-0 flex items-center gap-2">
                <span className={`font-mono text-[12.5px] font-semibold ${isDark ? 'text-[#F5F6F2]' : 'text-[#17222D]'}`}>
                  {formatCurrency(arc.amount, currency)}
                </span>
                <span className={`font-mono text-[11px] w-11 text-right ${isDark ? 'text-[#A1ACBB]' : 'text-[#545F6C]'}`}>
                  {formatPercent(arc.sharePct)}
                </span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};

/* ============================================================================
   4. CostShareChart — minimal direct-labelled horizontal comparison bars
   ============================================================================ */
export interface CostShareItem {
  label: string;
  amount: number;
  sharePct: number | null;
  note?: string;
  tone?: 'navy' | 'amber' | 'teal' | 'slate';
}

export const CostShareChart: React.FC<{
  items: CostShareItem[];
  currency?: CurrencyCode;
  className?: string;
}> = ({ items, currency = 'INR', className = '' }) => {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const shouldAnimate = reduced || inView;
  const maxAmt = Math.max(1, ...items.map((i) => i.amount));
  const toneFill: Record<NonNullable<CostShareItem['tone']>, string> = {
    navy: '#172538',
    amber: '#D49A56',
    teal: '#109889',
    slate: '#687586',
  };

  return (
    <div ref={ref} className={`space-y-3.5 ${className}`} role="list" aria-label="Cost breakdown">
      {items.map((item, idx) => {
        const pctWidth = Math.max(2, (item.amount / maxAmt) * 100);
        return (
          <div key={item.label} role="listitem" className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
              <span className="text-[#17222D] font-medium">
                {item.label}
                {item.note && <span className="text-[#566374] font-normal"> · {item.note}</span>}
              </span>
              <span className="tabular-nums text-[#17222D] font-semibold whitespace-nowrap">
                {formatCurrency(item.amount, currency)}
                {item.sharePct !== null && (
                  <span className="font-mono text-[11.5px] text-[#687586] font-normal ml-2">
                    {formatPercent(item.sharePct)}
                  </span>
                )}
              </span>
            </div>
            <div className="h-[7px] w-full bg-[#EEF1EE] rounded-[4px] overflow-hidden">
              <motion.div
                className="h-full rounded-[4px]"
                style={{ backgroundColor: toneFill[item.tone || 'navy'] }}
                initial={reduced ? { width: `${pctWidth}%` } : { width: '0%' }}
                animate={{ width: shouldAnimate ? `${pctWidth}%` : '0%' }}
                transition={{ duration: 0.55, delay: idx * 0.06, ease: EASE }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* ============================================================================
   5. HorizontalBarChart — Animated competitor/metric comparison bars
   ============================================================================ */
export interface HorizontalBarItem {
  id: string;
  label: string;
  value: number;
  valueLabel: string;
  meta?: string;
  highlight?: boolean;
}

export const HorizontalBarChart: React.FC<{
  items: HorizontalBarItem[];
  maxValue?: number;
  ariaLabel?: string;
  className?: string;
}> = ({ items, maxValue, ariaLabel = 'Comparison bar chart', className = '' }) => {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const ceiling = maxValue ?? Math.max(1, ...items.map((i) => i.value));
  const shouldAnimate = reduced || inView;

  return (
    <div ref={ref} role="list" aria-label={ariaLabel} className={`space-y-3 ${className}`}>
      {items.map((item, idx) => {
        const pct = Math.max(2, Math.min(100, (item.value / ceiling) * 100));
        return (
          <div key={item.id} role="listitem" className="space-y-1">
            <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
              <span className="truncate font-medium text-[#17222D]">
                {item.label}
                {item.meta && <span className="text-[#566374] font-normal ml-1.5 text-[12.5px]">{item.meta}</span>}
              </span>
              <span className="font-mono text-[12px] font-medium text-[#17222D] tabular-nums shrink-0">
                {item.valueLabel}
              </span>
            </div>
            <div className="h-[8px] w-full rounded-[4px] bg-[#EEF1EE] overflow-hidden">
              <motion.div
                className="h-full rounded-[4px]"
                style={{ backgroundColor: item.highlight ? '#16B8A6' : '#22354A' }}
                initial={reduced ? { width: `${pct}%` } : { width: '0%' }}
                animate={{ width: shouldAnimate ? `${pct}%` : '0%' }}
                transition={{ duration: 0.55, delay: idx * 0.06, ease: EASE }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* ============================================================================
   6. CompetitorPositionMap — Price tier (X) vs Public rating (Y), strictly in-area
   ============================================================================ */
export interface CompetitorPlotPoint {
  id: string;
  name: string;
  rating: number;
  reviewCount: number;
  priceTier: string;
  distanceKm?: number | null;
}

const PRICE_TIERS = ['Budget', 'Mid-Range', 'Premium', 'Luxury', 'Unlisted'] as const;

function normalizePriceBucket(raw: string): number {
  const s = (raw || '').toLowerCase();
  if (s.includes('budget') || s.includes('low') || s.includes('inexpensive') || s === '₹') return 0;
  if (s.includes('mid') || s.includes('moderate') || s === '₹₹') return 1;
  if (s.includes('premium') || s.includes('expensive') || s.includes('upper') || s === '₹₹₹') return 2;
  if (s.includes('luxury') || s.includes('very') || s === '₹₹₹₹') return 3;
  return 4;
}

export const CompetitorPositionMap: React.FC<{
  points: CompetitorPlotPoint[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  height?: number;
  className?: string;
}> = ({ points, selectedId, onSelect, height = 220, className = '' }) => {
  const [wrapRef, width] = useContainerWidth(640);
  const [hoverId, setHoverId] = useState<string | null>(null);

  const pad = { top: 16, right: 20, bottom: 28, left: 38 };
  const plotW = Math.max(180, width - pad.left - pad.right);
  const plotH = Math.max(100, height - pad.top - pad.bottom);

  const maxReviews = Math.max(10, ...points.map((p) => p.reviewCount || 0));
  const colW = plotW / PRICE_TIERS.length;

  const plotted = useMemo(() => {
    const bucketSeen = new Map<number, number>();
    return points.map((p) => {
      const b = normalizePriceBucket(p.priceTier);
      const idxInBucket = bucketSeen.get(b) ?? 0;
      bucketSeen.set(b, idxInBucket + 1);
      const jitter = ((idxInBucket % 5) - 2) * Math.min(10, colW * 0.12);
      const cx = pad.left + b * colW + colW / 2 + jitter;
      const clampedRating = Math.max(1, Math.min(5, p.rating));
      const cy = pad.top + plotH - ((clampedRating - 1) / 4) * plotH;
      const r = 5 + Math.sqrt(Math.max(0, p.reviewCount) / maxReviews) * 8.5;
      return { ...p, cx, cy, r };
    });
  }, [points, colW, pad.left, pad.top, plotH, maxReviews]);

  const active = plotted.find((p) => p.id === (hoverId || selectedId)) || null;

  return (
    <div ref={wrapRef} className={`relative w-full select-none ${className}`}>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="In-area competitors plotted by price tier and public rating"
        className="block w-full"
      >
        {[1, 2, 3, 4, 5].map((r) => {
          const y = pad.top + plotH - ((r - 1) / 4) * plotH;
          return (
            <g key={r}>
              <line x1={pad.left} x2={pad.left + plotW} y1={y} y2={y} stroke="#E3E8E3" strokeWidth={1} />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                fontSize={10.5}
                fontFamily="var(--font-mono)"
                fill="#687586"
                className="tabular-nums"
              >
                {r}.0
              </text>
            </g>
          );
        })}

        {PRICE_TIERS.map((tier, i) => (
          <text
            key={tier}
            x={pad.left + i * colW + colW / 2}
            y={height - 8}
            textAnchor="middle"
            fontSize={11}
            fill="#566374"
          >
            {tier}
          </text>
        ))}

        {plotted.map((pt) => {
          const isSelected = pt.id === selectedId;
          const isHovered = pt.id === hoverId;
          return (
            <circle
              key={pt.id}
              cx={pt.cx}
              cy={pt.cy}
              r={isHovered || isSelected ? pt.r + 1.5 : pt.r}
              fill={isSelected ? '#16B8A6' : '#172538'}
              fillOpacity={isSelected || isHovered ? 0.95 : 0.72}
              stroke={isSelected ? '#0C1420' : '#FFFFFF'}
              strokeWidth={1.5}
              tabIndex={0}
              role="button"
              aria-label={`${pt.name}: rating ${pt.rating.toFixed(1)}, ${pt.reviewCount} reviews, price ${pt.priceTier}`}
              onClick={() => onSelect?.(pt.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect?.(pt.id);
                }
              }}
              onMouseEnter={() => setHoverId(pt.id)}
              onMouseLeave={() => setHoverId(null)}
              onFocus={() => setHoverId(pt.id)}
              onBlur={() => setHoverId(null)}
              className="cursor-pointer outline-none transition-[r] duration-150"
            />
          );
        })}
      </svg>

      {active && (
        <div className="mt-1.5 text-[13px] text-[#566374] tabular-nums">
          <span className="font-semibold text-[#17222D]">{active.name}</span> ·{' '}
          {active.rating.toFixed(1)} / 5 ({active.reviewCount.toLocaleString('en-IN')} reviews) ·{' '}
          {active.priceTier || 'Unlisted'}
          {typeof active.distanceKm === 'number' ? ` · ${active.distanceKm.toFixed(1)} km` : ''}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   7. InlineSparkline — compact 58x20 trend line
   ============================================================================ */
export const InlineSparkline: React.FC<{
  data: number[];
  stroke?: string;
  className?: string;
}> = ({ data, stroke = '#16B8A6', className = '' }) => {
  if (data.length < 2) return null;
  const w = 58;
  const h = 20;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const pts = data
    .map((v, i) => `${((i / (data.length - 1)) * (w - 4) + 2).toFixed(1)},${(h - 3 - ((v - min) / span) * (h - 6)).toFixed(1)}`)
    .join(' ');
  const lastY = h - 3 - ((data[data.length - 1] - min) / span) * (h - 6);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
      <polyline points={pts} stroke={stroke} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={w - 2} cy={lastY} r={2.2} fill={stroke} />
    </svg>
  );
};
