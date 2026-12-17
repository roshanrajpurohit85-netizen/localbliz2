import React, { useId } from 'react';

/**
 * Original Brand SVG Visual System for LocalBiz AI.
 * Aligned to Midnight (#10131B), Navy (#18243A), Porcelain (#FFFFFF / #F5F6F8),
 * Teal (#13B8A6 / #0B7A6F), Amber (#E7A85C / #8A4F0B), and Lavender (#B9A0F5 / #5B3FA8).
 * Zero generic clip-art, zero decorative status dots, WCAG AA accessible label colours.
 */

const FONT_HEAD = 'Manrope, Inter, system-ui, sans-serif';
const FONT_NUM = 'Inter, system-ui, sans-serif';

export const HeroDataFallbackVisual: React.FC<{ className?: string }> = ({ className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const glowId = `lbHeroGlow-${uid}`;
  const flowId = `lbTealFlow-${uid}`;
  return (
    <svg
      viewBox="0 0 460 360"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-full h-auto ${className}`}
      role="img"
      aria-label="Isometric architecture representing connected business metrics, local market radius, and growth actions"
    >
      <defs>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop stopColor="#13B8A6" stopOpacity="0.24" />
          <stop offset="0.6" stopColor="#18243A" stopOpacity="0.14" />
          <stop offset="1" stopColor="#10131B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={flowId} x1="88" y1="226" x2="378" y2="88" gradientUnits="userSpaceOnUse">
          <stop stopColor="#0B7A6F" />
          <stop offset="0.55" stopColor="#13B8A6" />
          <stop offset="1" stopColor="#5EEAD4" />
        </linearGradient>
      </defs>

      <circle cx="235" cy="182" r="154" fill={`url(#${glowId})`} />
      <ellipse cx="230" cy="268" rx="164" ry="72" stroke="rgba(19,184,166,0.16)" strokeDasharray="3 5" />
      <ellipse cx="230" cy="268" rx="124" ry="54" stroke="rgba(255,255,255,0.08)" />

      {/* Stepped obsidian plinth */}
      <polygon points="230,204 344,264 230,324 116,264" fill="#18243A" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" />
      <polygon points="116,264 230,324 230,342 116,282" fill="#0C1018" stroke="rgba(255,255,255,0.08)" />
      <polygon points="344,264 230,324 230,342 344,282" fill="#131926" stroke="rgba(255,255,255,0.08)" />

      {/* Left Column: Shop Numbers */}
      <polygon points="145,168 197,140 197,232 145,260" fill="#141B29" stroke="rgba(255,255,255,0.14)" />
      <polygon points="197,140 245,166 245,258 197,232" fill="#1E283D" stroke="rgba(255,255,255,0.14)" />
      <polygon points="145,168 197,140 245,166 193,194" fill="#25334C" stroke="#5EEAD4" strokeOpacity="0.4" />

      {/* Center Column: Connected Analysis */}
      <polygon points="196,86 248,58 296,84 244,112" fill="#13B8A6" fillOpacity="0.28" stroke="#5EEAD4" strokeWidth="1.2" />
      <polygon points="196,86 244,112 244,226 196,200" fill="#162133" stroke="rgba(19,184,166,0.4)" />
      <polygon points="244,112 296,84 296,198 244,226" fill="#0F1726" stroke="rgba(255,255,255,0.14)" />

      {/* Right Column: Action Outcome */}
      <polygon points="262,146 314,118 356,142 304,170" fill="#1E2A3F" stroke="rgba(231,168,92,0.55)" />
      <polygon points="262,146 304,170 304,268 262,244" fill="#151E2E" stroke="rgba(255,255,255,0.12)" />
      <polygon points="304,170 356,142 356,240 304,268" fill="#101724" stroke="rgba(255,255,255,0.12)" />

      {/* Floating Glass Planes */}
      <polygon points="88,198 158,162 158,204 88,240" fill="#13B8A6" fillOpacity="0.14" stroke="#5EEAD4" strokeOpacity="0.55" strokeWidth="1" />
      <polygon points="294,104 378,64 378,108 294,148" fill="#B9A0F5" fillOpacity="0.14" stroke="#B9A0F5" strokeOpacity="0.55" strokeWidth="1" />

      {/* Conduits */}
      <path
        d="M96 226 C 148 206, 178 164, 244 134 C 294 112, 330 120, 368 88"
        stroke={`url(#${flowId})`}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M170 250 C 204 234, 224 202, 248 184 C 282 158, 314 164, 342 146"
        stroke="#E7A85C"
        strokeWidth="1.6"
        strokeDasharray="4 4"
        strokeLinecap="round"
      />
      <circle cx="244" cy="134" r="4" fill="#13B8A6" />
      <circle cx="368" cy="88" r="3.5" fill="#B9A0F5" />
      <circle cx="342" cy="146" r="3.5" fill="#E7A85C" />
    </svg>
  );
};

export const ChallengeFragmentationDiagram: React.FC<{
  className?: string;
  activeIndex?: number;
}> = ({ className = '', activeIndex }) => {
  const nodes = [
    { y: 24, title: 'Sales & cash books', sub: 'Costs scattered', stroke: '#18243A', path: 'M162 48 C 202 48, 210 118, 246 126' },
    { y: 106, title: 'Nearby competitors', sub: 'Pricing blind spots', stroke: '#0B7A6F', path: 'M162 130 L 246 130' },
    { y: 188, title: 'Customer reviews', sub: 'Silent repeat drop', stroke: '#E7A85C', path: 'M162 212 C 202 212, 210 142, 246 134' },
  ];

  return (
    <svg
      viewBox="0 0 432 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-full h-auto ${className}`}
      role="img"
      aria-label="Diagram showing disconnected business records converging into one clear priority list"
    >
      {nodes.map((node, idx) => {
        const isActive = activeIndex === idx;
        return (
          <g key={node.title}>
            <rect
              x="12"
              y={node.y}
              width="150"
              height="48"
              rx="10"
              fill={isActive ? '#FFFFFF' : '#F9FAFB'}
              stroke={isActive ? '#10131B' : '#E7E9EE'}
              strokeWidth={isActive ? '1.6' : '1'}
            />
            <text x="26" y={node.y + 21} fill="#10131B" fontSize="11.5" fontWeight="600" fontFamily={FONT_HEAD}>
              {node.title}
            </text>
            <text x="26" y={node.y + 37} fill="#575E6B" fontSize="10" fontFamily={FONT_NUM}>
              {node.sub}
            </text>
            <path
              d={node.path}
              stroke={isActive ? '#13B8A6' : node.stroke}
              strokeOpacity={isActive ? 1 : 0.45}
              strokeWidth={isActive ? '2.4' : '1.5'}
              strokeDasharray={isActive ? undefined : '4 4'}
            />
          </g>
        );
      })}

      {/* Right Unified Block */}
      <rect x="246" y="44" width="174" height="172" rx="14" fill="#10131B" stroke="#242A35" />
      <text x="264" y="72" fill="#5EEAD4" fontSize="9.5" fontWeight="600" letterSpacing="0.06em" fontFamily={FONT_HEAD}>
        ONE WORKSPACE
      </text>
      <text x="264" y="95" fill="#FFFFFF" fontSize="15" fontWeight="600" fontFamily={FONT_HEAD}>
        Connected clarity
      </text>
      <line x1="264" y1="110" x2="402" y2="110" stroke="rgba(255,255,255,0.12)" />
      <rect x="264" y="124" width="138" height="32" rx="7" fill="rgba(19,184,166,0.14)" stroke="rgba(19,184,166,0.38)" />
      <text x="275" y="144" fill="#5EEAD4" fontSize="10.5" fontWeight="600" fontFamily={FONT_NUM}>
        What moved &amp; why
      </text>
      <rect x="264" y="166" width="138" height="32" rx="7" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.1)" />
      <text x="275" y="186" fill="#E2E8F0" fontSize="10.5" fontWeight="500" fontFamily={FONT_NUM}>
        One practical next step
      </text>
    </svg>
  );
};

export const FinancialTrajectoryCrest: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 220 68"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-full h-auto ${className}`}
    aria-hidden="true"
  >
    <line x1="8" y1="54" x2="212" y2="54" stroke="#E7E9EE" strokeWidth="1" />
    <line x1="8" y1="34" x2="212" y2="34" stroke="#E7E9EE" strokeDasharray="3 3" strokeWidth="1" />
    <path
      d="M10 49 C 45 48, 72 39, 108 35 C 142 31, 174 16, 208 11 L 208 54 L 10 54 Z"
      fill="#13B8A6"
      fillOpacity="0.12"
    />
    <path
      d="M10 49 C 45 48, 72 39, 108 35 C 142 31, 174 16, 208 11"
      stroke="#0B7A6F"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path
      d="M10 52 C 58 50, 96 47, 134 44 C 166 41, 188 37, 208 36"
      stroke="#18243A"
      strokeOpacity="0.45"
      strokeWidth="1.5"
      strokeDasharray="3 3"
    />
    <circle cx="208" cy="11" r="3.5" fill="#13B8A6" />
  </svg>
);

export const CompetitorPositioningGraphic: React.FC<{
  peerCount: number;
  directCount: number;
  radiusKm: string;
  className?: string;
}> = ({ peerCount, directCount, radiusKm, className = '' }) => (
  <svg
    viewBox="0 0 260 150"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-full h-auto ${className}`}
    role="img"
    aria-label="Radial competitive discovery field showing target business centred within local radius"
  >
    <rect x="1" y="1" width="258" height="148" rx="12" fill="#10131B" stroke="#242A35" />
    <circle cx="130" cy="76" r="56" stroke="rgba(19,184,166,0.22)" strokeDasharray="3 4" />
    <circle cx="130" cy="76" r="36" stroke="rgba(19,184,166,0.38)" />
    <circle cx="130" cy="76" r="16" fill="#13B8A6" fillOpacity="0.2" stroke="#13B8A6" strokeWidth="1.5" />
    <circle cx="130" cy="76" r="4.5" fill="#13B8A6" />
    {peerCount > 0 && (
      <>
        <circle cx="96" cy="54" r="4" fill="#E7A85C" />
        <circle cx="164" cy="58" r="4" fill="#E7A85C" />
        <circle cx="172" cy="98" r="3.5" fill="#B9A0F5" />
        <circle cx="88" cy="96" r="3.5" fill="#5EEAD4" />
        <circle cx="134" cy="30" r="3" fill="#A8B0BE" />
      </>
    )}
    <text x="16" y="23" fill="#5EEAD4" fontSize="9.5" fontWeight="600" letterSpacing="0.04em" fontFamily={FONT_HEAD}>
      RADIUS {radiusKm}
    </text>
    <text x="16" y="135" fill="#A8B0BE" fontSize="9.5" fontFamily={FONT_NUM} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {peerCount} mapped · {directCount} direct
    </text>
  </svg>
);

export const SentimentNetworkGraphic: React.FC<{
  positive: number;
  neutral: number;
  negative: number;
  className?: string;
}> = ({ positive, neutral, negative, className = '' }) => {
  const sum = positive + neutral + negative;
  const total = Math.max(1, sum);
  const posW = Math.round((positive / total) * 280);
  const neuW = Math.round((neutral / total) * 280);
  const negW = sum > 0 ? Math.max(0, 280 - posW - neuW) : 0;

  return (
    <svg
      viewBox="0 0 320 108"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-full h-auto ${className}`}
      role="img"
      aria-label="Customer sentiment balance based on logged feedback"
    >
      <rect x="1" y="1" width="318" height="106" rx="12" fill="#FFFFFF" stroke="#E7E9EE" />
      <text x="20" y="26" fill="#575E6B" fontSize="10" fontWeight="600" letterSpacing="0.05em" fontFamily={FONT_HEAD}>
        LOGGED SENTIMENT BALANCE
      </text>
      <rect x="20" y="40" width="280" height="12" rx="6" fill="#ECEEF2" />
      {posW > 0 && <rect x="20" y="40" width={posW} height="12" rx="4" fill="#13B8A6" />}
      {neuW > 0 && <rect x={20 + posW} y="40" width={neuW} height="12" fill="#94A3B8" />}
      {negW > 0 && <rect x={20 + posW + neuW} y="40" width={negW} height="12" rx="4" fill="#E7A85C" />}
      <text x="20" y="76" fill="#0B7A6F" fontSize="11.5" fontWeight="600" fontFamily={FONT_NUM} style={{ fontVariantNumeric: 'tabular-nums' }}>
        {positive} positive
      </text>
      <text x="122" y="76" fill="#575E6B" fontSize="11.5" fontWeight="500" fontFamily={FONT_NUM} style={{ fontVariantNumeric: 'tabular-nums' }}>
        {neutral} mixed
      </text>
      <text x="212" y="76" fill="#8A4F0B" fontSize="11.5" fontWeight="600" fontFamily={FONT_NUM} style={{ fontVariantNumeric: 'tabular-nums' }}>
        {negative} friction
      </text>
      <text x="20" y="94" fill="#575E6B" fontSize="9.5" fontFamily={FONT_NUM}>
        From stored customer remarks only ({sum} total)
      </text>
    </svg>
  );
};

export const ReportPublicationSeal: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 72 72"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect x="2" y="2" width="68" height="68" rx="14" fill="#10131B" stroke="rgba(19,184,166,0.45)" strokeWidth="1.5" />
    <path d="M18 46L30 34L39 42L54 24" stroke="#13B8A6" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="54" cy="24" r="3.5" fill="#5EEAD4" />
    <line x1="18" y1="54" x2="54" y2="54" stroke="rgba(255,255,255,0.2)" strokeWidth="1.2" />
  </svg>
);

export const ConsultantContextEmblem: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 44 44"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect x="2" y="2" width="40" height="40" rx="10" fill="#10131B" stroke="#242A35" />
    <path d="M14 29V18M22 29V13M30 29V21" stroke="#13B8A6" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="22" cy="13" r="2.2" fill="#B9A0F5" />
  </svg>
);

export const ActionTimelineGraphic: React.FC<{
  done: number;
  inProgress: number;
  delayed: number;
  total: number;
  className?: string;
}> = ({ done, inProgress, delayed, total, className = '' }) => (
  <svg
    viewBox="0 0 320 62"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-full h-auto ${className}`}
    role="img"
    aria-label={`Task progress: ${done} of ${total} completed, ${inProgress} active, ${delayed} delayed`}
  >
    <rect x="1" y="1" width="318" height="60" rx="10" fill="#10131B" stroke="#242A35" />
    <text x="16" y="22" fill="#5EEAD4" fontSize="9.5" fontWeight="600" letterSpacing="0.05em" fontFamily={FONT_HEAD}>
      TASK PROGRESS · {done}/{total} DONE
    </text>
    <line x1="16" y1="37" x2="304" y2="37" stroke="rgba(255,255,255,0.16)" strokeWidth="4" strokeLinecap="round" />
    {total > 0 && done > 0 && (
      <line
        x1="16"
        y1="37"
        x2={16 + Math.round((done / total) * 288)}
        y2="37"
        stroke="#13B8A6"
        strokeWidth="4"
        strokeLinecap="round"
      />
    )}
    <text x="16" y="52" fill="#A8B0BE" fontSize="9.5" fontFamily={FONT_NUM} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {inProgress} in progress · {delayed} delayed
    </text>
  </svg>
);

export const EmptyStateArtwork: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 128 84"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-28 h-auto ${className}`}
    aria-hidden="true"
  >
    <rect x="8" y="12" width="112" height="60" rx="10" fill="#F5F6F8" stroke="#E7E9EE" />
    <rect x="20" y="24" width="44" height="6" rx="3" fill="#CBD1DC" />
    <rect x="20" y="38" width="68" height="5" rx="2.5" fill="#E7E9EE" />
    <rect x="20" y="50" width="52" height="5" rx="2.5" fill="#E7E9EE" />
    <rect x="88" y="24" width="20" height="20" rx="6" fill="#E6F8F5" stroke="#13B8A6" strokeWidth="1.25" />
    <path d="M94 34L97 37L102.5 31" stroke="#0B7A6F" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/**
 * Interactive 3-Layer Local Market Architecture Diagram
 * (Layer 1: Online Peers, Layer 2: Open-Map Corridors, Layer 3: Street Survey Validation)
 */
export const MarketLayersVisual: React.FC<{
  className?: string;
  activeLayer?: 1 | 2 | 3;
  onSelectLayer?: (layer: 1 | 2 | 3) => void;
}> = ({ className = '', activeLayer, onSelectLayer }) => {
  const interactive = Boolean(onSelectLayer);
  const opacityFor = (layer: 1 | 2 | 3) => (!activeLayer || activeLayer === layer ? 1 : 0.42);
  const liftFor = (layer: 1 | 2 | 3) => (activeLayer === layer ? -4 : 0);

  return (
    <svg
      viewBox="0 0 360 210"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-full h-auto ${className}`}
      role="img"
      aria-label="Three-layer local market diagram: online-listed businesses, open-map commercial corridors, and street-survey validation"
    >
      <rect x="1" y="1" width="358" height="208" rx="12" fill="#10131B" stroke="#242A35" />

      {/* Vertical alignment spine */}
      <line x1="196" y1="36" x2="196" y2="178" stroke="rgba(255,255,255,0.12)" strokeDasharray="3 4" />

      {/* Layer 3: Street Survey Validation */}
      <g
        transform={`translate(0, ${liftFor(3)})`}
        opacity={opacityFor(3)}
        onClick={() => onSelectLayer?.(3)}
        style={{ cursor: interactive ? 'pointer' : 'default', transition: 'opacity 180ms ease, transform 220ms ease' }}
      >
        <polygon
          points="196,128 318,156 196,184 74,156"
          fill="#141C2B"
          stroke="#E7A85C"
          strokeWidth={activeLayer === 3 ? '1.8' : '1.1'}
        />
        <text x="18" y="182" fill="#E7A85C" fontSize="9" fontWeight="600" letterSpacing="0.05em" fontFamily={FONT_HEAD}>
          03 · FIELD SURVEYS
        </text>
      </g>

      {/* Layer 2: Open-Map Corridors */}
      <g
        transform={`translate(0, ${liftFor(2)})`}
        opacity={opacityFor(2)}
        onClick={() => onSelectLayer?.(2)}
        style={{ cursor: interactive ? 'pointer' : 'default', transition: 'opacity 180ms ease, transform 220ms ease' }}
      >
        <polygon
          points="196,82 308,108 196,134 84,108"
          fill="#13B8A6"
          fillOpacity={activeLayer === 2 ? '0.24' : '0.14'}
          stroke="#13B8A6"
          strokeWidth={activeLayer === 2 ? '1.8' : '1.1'}
        />
        <line x1="140" y1="95" x2="252" y2="121" stroke="#5EEAD4" strokeOpacity="0.35" strokeWidth="1" />
        <line x1="252" y1="95" x2="140" y2="121" stroke="#5EEAD4" strokeOpacity="0.35" strokeWidth="1" />
        <text x="18" y="112" fill="#5EEAD4" fontSize="9" fontWeight="600" letterSpacing="0.05em" fontFamily={FONT_HEAD}>
          02 · MAP CORRIDORS
        </text>
      </g>

      {/* Layer 1: Online Peers */}
      <g
        transform={`translate(0, ${liftFor(1)})`}
        opacity={opacityFor(1)}
        onClick={() => onSelectLayer?.(1)}
        style={{ cursor: interactive ? 'pointer' : 'default', transition: 'opacity 180ms ease, transform 220ms ease' }}
      >
        <polygon
          points="196,36 294,60 196,84 98,60"
          fill="#18243A"
          stroke={activeLayer === 1 ? '#FFFFFF' : '#A8B0BE'}
          strokeOpacity={activeLayer === 1 ? '0.85' : '0.45'}
          strokeWidth={activeLayer === 1 ? '1.6' : '1.1'}
        />
        <circle cx="196" cy="60" r="5" fill="#13B8A6" stroke="#FFFFFF" strokeWidth="1.5" />
        <circle cx="158" cy="56" r="3.5" fill="#E7A85C" />
        <circle cx="232" cy="62" r="3.5" fill="#E7A85C" />
        <circle cx="212" cy="48" r="3" fill="#B9A0F5" />
        <text x="18" y="34" fill="#FFFFFF" fontSize="9" fontWeight="600" letterSpacing="0.05em" fontFamily={FONT_HEAD}>
          01 · ONLINE PEERS
        </text>
      </g>
    </svg>
  );
};

export const FinancialCompositionGraphic: React.FC<{
  revenue: number;
  fixedCosts: number;
  variableCosts: number;
  surplus: number;
  unitLabel?: string;
  className?: string;
}> = ({ revenue, fixedCosts, variableCosts, surplus, unitLabel = '₹100', className = '' }) => {
  const safeRev = Math.max(1, revenue);
  const fixedPct = Math.min(100, Math.max(0, Math.round((fixedCosts / safeRev) * 100)));
  const varPct = Math.min(100 - fixedPct, Math.max(0, Math.round((variableCosts / safeRev) * 100)));
  const marginPct = Math.max(0, 100 - fixedPct - varPct);

  const wTotal = 280;
  const fixedW = Math.round((fixedPct / 100) * wTotal);
  const varW = Math.round((varPct / 100) * wTotal);
  const marginW = Math.max(0, wTotal - fixedW - varW);

  return (
    <svg
      viewBox="0 0 320 108"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-full h-auto ${className}`}
      role="img"
      aria-label="Proportional breakdown of monthly sales into fixed costs, variable costs, and operating profit"
    >
      <rect x="1" y="1" width="318" height="106" rx="12" fill="#FFFFFF" stroke="#E7E9EE" />
      <text x="20" y="25" fill="#10131B" fontSize="10" fontWeight="600" letterSpacing="0.04em" fontFamily={FONT_HEAD}>
        WHERE EACH {unitLabel} OF SALES GOES
      </text>
      <rect x="20" y="38" width={wTotal} height="16" rx="6" fill="#ECEEF2" />
      {fixedW > 0 && <rect x="20" y="38" width={fixedW} height="16" rx="4" fill="#18243A" />}
      {varW > 0 && <rect x={20 + fixedW} y="38" width={varW} height="16" fill="#64748B" />}
      {marginW > 0 && surplus >= 0 && (
        <rect x={20 + fixedW + varW} y="38" width={marginW} height="16" rx="4" fill="#13B8A6" />
      )}
      <text x="20" y="76" fill="#10131B" fontSize="10.5" fontWeight="600" fontFamily={FONT_NUM} style={{ fontVariantNumeric: 'tabular-nums' }}>
        Fixed {fixedPct}%
      </text>
      <text x="116" y="76" fill="#575E6B" fontSize="10.5" fontWeight="600" fontFamily={FONT_NUM} style={{ fontVariantNumeric: 'tabular-nums' }}>
        Variable {varPct}%
      </text>
      <text
        x="220"
        y="76"
        fill={surplus >= 0 ? '#0B7A6F' : '#B42318'}
        fontSize="10.5"
        fontWeight="600"
        fontFamily={FONT_NUM}
        style={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {surplus >= 0 ? `Profit ${marginPct}%` : 'Deficit'}
      </text>
      <text x="20" y="94" fill="#575E6B" fontSize="9.5" fontFamily={FONT_NUM}>
        Calculated from entered sales and operating expenses
      </text>
    </svg>
  );
};

export const ProblemToActionJourneyGraphic: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <svg
    viewBox="0 0 640 52"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-full h-auto ${className}`}
    role="img"
    aria-label="Six-step recommendation methodology: Issue, Evidence, Impact, Action, Effort and Cost, and Measure"
  >
    {[
      { x: 4, label: '1. Issue' },
      { x: 110, label: '2. Evidence' },
      { x: 216, label: '3. Impact' },
      { x: 322, label: '4. Action' },
      { x: 428, label: '5. Effort' },
      { x: 534, label: '6. Measure' },
    ].map((node, idx) => (
      <g key={node.label}>
        <rect
          x={node.x}
          y="8"
          width="96"
          height="34"
          rx="8"
          fill={idx === 3 ? '#10131B' : '#FFFFFF'}
          stroke={idx === 3 ? '#13B8A6' : '#E7E9EE'}
        />
        <text
          x={node.x + 48}
          y="29"
          textAnchor="middle"
          fill={idx === 3 ? '#5EEAD4' : '#171B24'}
          fontSize="10.5"
          fontWeight="600"
          fontFamily={FONT_HEAD}
        >
          {node.label}
        </text>
        {idx < 5 && (
          <path
            d={`M${node.x + 100} 25 L${node.x + 108} 25`}
            stroke="#13B8A6"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        )}
      </g>
    ))}
  </svg>
);

export const HypothesisEvidenceDiagram: React.FC<{
  hypothesesCount: number;
  contradictionCount: number;
  confidenceLabel: string;
  className?: string;
}> = ({ hypothesesCount, contradictionCount, confidenceLabel, className = '' }) => (
  <svg
    viewBox="0 0 300 108"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-full h-auto ${className}`}
    role="img"
    aria-label="Multi-hypothesis evidence weighting diagram comparing primary cause against alternative causes"
  >
    <rect x="1" y="1" width="298" height="106" rx="12" fill="#10131B" stroke="#242A35" />
    <text x="16" y="23" fill="#5EEAD4" fontSize="9" fontWeight="600" letterSpacing="0.05em" fontFamily={FONT_HEAD}>
      EVIDENCE WEIGHTING · {hypothesesCount} HYPOTHESES
    </text>
    <rect x="16" y="36" width="160" height="12" rx="4" fill="#1E293B" />
    <rect x="16" y="36" width="132" height="12" rx="4" fill="#13B8A6" />
    <text x="184" y="45" fill="#E2E8F0" fontSize="9.5" fontFamily={FONT_HEAD}>
      Primary cause
    </text>
    <rect x="16" y="56" width="160" height="10" rx="4" fill="#1E293B" />
    <rect x="16" y="56" width="76" height="10" rx="4" fill="#E7A85C" />
    <text x="184" y="64" fill="#A8B0BE" fontSize="9" fontFamily={FONT_HEAD}>
      Alternative cause
    </text>
    <text x="16" y="88" fill="#A8B0BE" fontSize="9.5" fontFamily={FONT_NUM} style={{ fontVariantNumeric: 'tabular-nums' }}>
      Confidence: {confidenceLabel} · Conflicts: {contradictionCount}
    </text>
  </svg>
);

export const SectionHubEmblem: React.FC<{
  section: 'business' | 'market' | 'customers' | 'growth' | 'reports' | 'settings';
  className?: string;
}> = ({ section, className = '' }) => {
  const accent =
    section === 'business'
      ? '#13B8A6'
      : section === 'market'
        ? '#38BDF8'
        : section === 'customers'
          ? '#E7A85C'
          : section === 'growth'
            ? '#B9A0F5'
            : section === 'reports'
              ? '#5EEAD4'
              : '#A8B0BE';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="60" height="60" rx="14" fill="#10131B" stroke={accent} strokeOpacity="0.45" strokeWidth="1.4" />
      <circle cx="32" cy="32" r="18" stroke={accent} strokeOpacity="0.22" strokeWidth="1.2" strokeDasharray="3 3" />
      {section === 'business' && (
        <path d="M20 42V28M32 42V20M44 42V32" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
      )}
      {section === 'market' && (
        <>
          <circle cx="32" cy="32" r="10" stroke={accent} strokeWidth="2" />
          <circle cx="32" cy="32" r="3.5" fill={accent} />
        </>
      )}
      {section === 'customers' && (
        <path d="M22 36C24.5 29 39.5 29 42 36M26 26C26 23.5 38 23.5 38 26" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
      )}
      {section === 'growth' && (
        <path d="M20 40L29 31L36 36L45 23" stroke={accent} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {section === 'reports' && (
        <>
          <rect x="22" y="19" width="20" height="26" rx="3" stroke={accent} strokeWidth="2" />
          <line x1="27" y1="27" x2="37" y2="27" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <line x1="27" y1="33" x2="35" y2="33" stroke={accent} strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {section === 'settings' && (
        <>
          <circle cx="32" cy="32" r="6" stroke={accent} strokeWidth="2.2" />
          <path d="M32 19V23M32 41V45M19 32H23M41 32H45" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
};

/* ============================================================================
   New Original Brand Assets (Reports, Onboarding, Opportunities, Matrix, 3D)
   ============================================================================ */

export const ReportCoverGraphic: React.FC<{ className?: string }> = ({ className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `lbReportGrad-${uid}`;
  return (
    <svg
      viewBox="0 0 260 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-full h-auto ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="260" y2="180" gradientUnits="userSpaceOnUse">
          <stop stopColor="#13B8A6" stopOpacity="0.28" />
          <stop offset="1" stopColor="#18243A" stopOpacity="0.06" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="258" height="178" rx="12" fill={`url(#${gradId})`} stroke="rgba(255,255,255,0.12)" />
      <circle cx="196" cy="54" r="76" stroke="rgba(255,255,255,0.08)" />
      <circle cx="196" cy="54" r="46" stroke="rgba(19,184,166,0.28)" />
      <line x1="24" y1="142" x2="236" y2="142" stroke="rgba(255,255,255,0.16)" />
      <rect x="34" y="98" width="22" height="44" rx="4" fill="#18243A" stroke="rgba(255,255,255,0.18)" />
      <rect x="68" y="76" width="22" height="66" rx="4" fill="#22304A" stroke="rgba(255,255,255,0.2)" />
      <rect x="102" y="54" width="22" height="88" rx="4" fill="#13B8A6" fillOpacity="0.82" />
      <path d="M142 126 C 166 112, 184 82, 224 58" stroke="#5EEAD4" strokeWidth="2" strokeLinecap="round" />
      <circle cx="224" cy="58" r="4" fill="#E7A85C" />
    </svg>
  );
};

export const OnboardingConstellationGraphic: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 280 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-full h-auto ${className}`}
    role="img"
    aria-label="Three connected steps: business profile, monthly numbers, and next actions"
  >
    <line x1="56" y1="54" x2="140" y2="54" stroke="#CBD1DC" strokeWidth="1.5" strokeDasharray="4 4" />
    <line x1="140" y1="54" x2="224" y2="54" stroke="#13B8A6" strokeWidth="1.8" />
    <circle cx="56" cy="54" r="22" fill="#FFFFFF" stroke="#18243A" strokeWidth="1.5" />
    <text x="56" y="58" textAnchor="middle" fill="#10131B" fontSize="12" fontWeight="600" fontFamily={FONT_HEAD}>01</text>
    <text x="56" y="96" textAnchor="middle" fill="#575E6B" fontSize="10.5" fontFamily={FONT_NUM}>Shop profile</text>

    <circle cx="140" cy="54" r="22" fill="#10131B" stroke="#13B8A6" strokeWidth="1.6" />
    <text x="140" y="58" textAnchor="middle" fill="#5EEAD4" fontSize="12" fontWeight="600" fontFamily={FONT_HEAD}>02</text>
    <text x="140" y="96" textAnchor="middle" fill="#10131B" fontSize="10.5" fontWeight="600" fontFamily={FONT_NUM}>Monthly numbers</text>

    <circle cx="224" cy="54" r="22" fill="#E6F8F5" stroke="#0B7A6F" strokeWidth="1.5" />
    <text x="224" y="58" textAnchor="middle" fill="#0B7A6F" fontSize="12" fontWeight="600" fontFamily={FONT_HEAD}>03</text>
    <text x="224" y="96" textAnchor="middle" fill="#575E6B" fontSize="10.5" fontFamily={FONT_NUM}>Clear action</text>
  </svg>
);

export const GrowthOpportunityDiagram: React.FC<{
  insight?: string;
  opportunity?: string;
  outcome?: string;
  className?: string;
}> = ({
  insight = 'Verified signal',
  opportunity = 'Focused lever',
  outcome = 'Tracked result',
  className = '',
}) => (
  <svg
    viewBox="0 0 380 88"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-full h-auto ${className}`}
    role="img"
    aria-label="Growth path from verified signal to focused lever to tracked result"
  >
    <rect x="4" y="14" width="108" height="60" rx="10" fill="#FFFFFF" stroke="#E7E9EE" />
    <text x="16" y="34" fill="#575E6B" fontSize="9" fontWeight="600" letterSpacing="0.05em" fontFamily={FONT_HEAD}>INSIGHT</text>
    <text x="16" y="54" fill="#10131B" fontSize="11.5" fontWeight="600" fontFamily={FONT_HEAD}>{insight.slice(0, 16)}</text>

    <path d="M116 44 H132" stroke="#18243A" strokeWidth="1.5" strokeLinecap="round" />
    <rect x="136" y="14" width="108" height="60" rx="10" fill="#FDF6EC" stroke="#E7A85C" />
    <text x="148" y="34" fill="#8A4F0B" fontSize="9" fontWeight="600" letterSpacing="0.05em" fontFamily={FONT_HEAD}>OPPORTUNITY</text>
    <text x="148" y="54" fill="#10131B" fontSize="11.5" fontWeight="600" fontFamily={FONT_HEAD}>{opportunity.slice(0, 16)}</text>

    <path d="M248 44 H264" stroke="#0B7A6F" strokeWidth="1.5" strokeLinecap="round" />
    <rect x="268" y="14" width="108" height="60" rx="10" fill="#10131B" stroke="#13B8A6" />
    <text x="280" y="34" fill="#5EEAD4" fontSize="9" fontWeight="600" letterSpacing="0.05em" fontFamily={FONT_HEAD}>OUTCOME</text>
    <text x="280" y="54" fill="#FFFFFF" fontSize="11.5" fontWeight="600" fontFamily={FONT_HEAD}>{outcome.slice(0, 16)}</text>
  </svg>
);

export interface ImpactEffortItem {
  id: string;
  title: string;
  impact: 'high' | 'medium' | 'low';
  effort: 'low' | 'medium' | 'high';
  priority?: string;
}

export const ImpactEffortMatrixGraphic: React.FC<{
  items: ImpactEffortItem[];
  activeId?: string | null;
  onSelect?: (id: string) => void;
  className?: string;
}> = ({ items, activeId, onSelect, className = '' }) => {
  const xFor = (effort: ImpactEffortItem['effort'], idx: number) => {
    const base = effort === 'low' ? 105 : effort === 'medium' ? 190 : 275;
    return base + ((idx % 3) - 1) * 18;
  };
  const yFor = (impact: ImpactEffortItem['impact'], idx: number) => {
    const base = impact === 'high' ? 56 : impact === 'medium' ? 110 : 162;
    return base + (Math.floor(idx / 3) % 2) * 16 - 6;
  };

  return (
    <svg
      viewBox="0 0 360 212"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-full h-auto ${className}`}
      role="img"
      aria-label="Impact versus effort matrix plotting active recommendations"
    >
      <rect x="40" y="16" width="300" height="170" rx="10" fill="#FFFFFF" stroke="#E7E9EE" />
      {/* Quick-win quadrant subtle tint */}
      <rect x="41" y="17" width="149" height="84" rx="9" fill="#E6F8F5" fillOpacity="0.65" />
      <line x1="190" y1="16" x2="190" y2="186" stroke="#E7E9EE" strokeDasharray="4 4" />
      <line x1="40" y1="101" x2="340" y2="101" stroke="#E7E9EE" strokeDasharray="4 4" />

      <text x="50" y="32" fill="#0B7A6F" fontSize="9.5" fontWeight="600" fontFamily={FONT_HEAD}>
        Quick wins
      </text>
      <text x="200" y="32" fill="#575E6B" fontSize="9.5" fontWeight="500" fontFamily={FONT_HEAD}>
        Major projects
      </text>
      <text x="50" y="177" fill="#575E6B" fontSize="9.5" fontWeight="500" fontFamily={FONT_HEAD}>
        Easy extras
      </text>
      <text x="200" y="177" fill="#575E6B" fontSize="9.5" fontWeight="500" fontFamily={FONT_HEAD}>
        Reconsider
      </text>

      {/* Axis captions */}
      <text x="190" y="203" textAnchor="middle" fill="#575E6B" fontSize="9.5" fontWeight="600" fontFamily={FONT_HEAD}>
        Effort (Low → High)
      </text>
      <text
        x="18"
        y="101"
        textAnchor="middle"
        fill="#575E6B"
        fontSize="9.5"
        fontWeight="600"
        fontFamily={FONT_HEAD}
        transform="rotate(-90 18 101)"
      >
        Impact
      </text>

      {items.slice(0, 12).map((item, idx) => {
        const cx = xFor(item.effort, idx);
        const cy = yFor(item.impact, idx);
        const isActive = activeId === item.id;
        const fill =
          item.impact === 'high' && item.effort === 'low'
            ? '#13B8A6'
            : item.impact === 'high'
              ? '#10131B'
              : '#E7A85C';
        return (
          <g
            key={item.id}
            onClick={() => onSelect?.(item.id)}
            style={{ cursor: onSelect ? 'pointer' : 'default' }}
          >
            <title>{item.title}</title>
            {isActive && <circle cx={cx} cy={cy} r="13" fill="#13B8A6" fillOpacity="0.22" />}
            <circle cx={cx} cy={cy} r="9" fill={fill} stroke="#FFFFFF" strokeWidth="1.5" />
            <text
              x={cx}
              y={cy + 3}
              textAnchor="middle"
              fill={fill === '#10131B' ? '#FFFFFF' : '#10131B'}
              fontSize="8.5"
              fontWeight="700"
              fontFamily={FONT_NUM}
            >
              {idx + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

export const ScenarioProjectionVisual: React.FC<{
  baseRevenue: number;
  projRevenue: number;
  baseExpenses: number;
  projExpenses: number;
  baseProfit: number;
  projProfit: number;
  formatCurrency: (n: number) => string;
  className?: string;
}> = ({
  baseRevenue,
  projRevenue,
  baseExpenses,
  projExpenses,
  baseProfit,
  projProfit,
  formatCurrency,
  className = '',
}) => {
  const peak = Math.max(1, Math.abs(baseRevenue), Math.abs(projRevenue), Math.abs(baseExpenses), Math.abs(projExpenses));
  const pct = (v: number) => Math.max(6, Math.min(100, Math.round((Math.abs(v) / peak) * 100)));
  const profitDelta = projProfit - baseProfit;

  const groups = [
    { label: 'Sales', base: baseRevenue, proj: projRevenue, projColor: 'bg-[#18243A]' },
    { label: 'Expenses', base: baseExpenses, proj: projExpenses, projColor: 'bg-[#64748B]' },
    { label: 'Profit', base: baseProfit, proj: projProfit, projColor: projProfit >= 0 ? 'bg-[#13B8A6]' : 'bg-[#B42318]' },
  ];

  return (
    <div className={`rounded-[12px] ds-stage-midnight border border-[#242A35] p-5 text-white ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/10">
        <div>
          <p className="ds-label text-[#5EEAD4]">Live scenario stage</p>
          <p className="text-[13px] text-[#A8B0BE] mt-0.5">Baseline vs adjusted monthly estimate</p>
        </div>
        <span
          className={`text-[13px] font-semibold ds-num ${
            profitDelta >= 0 ? 'text-[#5EEAD4]' : 'text-[#F3D19C]'
          }`}
        >
          {profitDelta >= 0 ? '+' : ''}
          {formatCurrency(profitDelta)}/mo profit
        </span>
      </div>

      <div className="pt-6 pb-2" style={{ perspective: '900px' }}>
        <div
          className="grid grid-cols-3 gap-4 sm:gap-6 items-end h-44 px-2 pb-3 border-b border-white/15"
          style={{ transform: 'rotateX(10deg)', transformOrigin: 'bottom center' }}
        >
          {groups.map((g) => (
            <div key={g.label} className="flex flex-col items-center gap-2 h-full justify-end">
              <div className="flex items-end gap-2 w-full justify-center h-full">
                <div className="w-7 sm:w-9 h-full flex items-end">
                  <div
                    className="w-full rounded-t-[5px] bg-white/18 border border-white/15 transition-all duration-300 ease-out"
                    style={{ height: `${pct(g.base)}%` }}
                    title={`Baseline ${g.label}: ${formatCurrency(g.base)}`}
                  />
                </div>
                <div className="w-7 sm:w-9 h-full flex items-end">
                  <div
                    className={`w-full rounded-t-[5px] ${g.projColor} border border-white/20 transition-all duration-300 ease-out`}
                    style={{ height: `${pct(g.proj)}%` }}
                    title={`Projected ${g.label}: ${formatCurrency(g.proj)}`}
                  />
                </div>
              </div>
              <div className="text-center pt-1">
                <div className="font-display text-[12px] font-semibold text-white">{g.label}</div>
                <div className="text-[11px] ds-num text-[#A8B0BE]">{formatCurrency(g.proj)}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-5 pt-3 text-[11.5px] text-[#A8B0BE]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-[2px] bg-white/25 inline-block" aria-hidden="true" />
          Current baseline
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-[2px] bg-[#13B8A6] inline-block" aria-hidden="true" />
          Projected with sliders
        </span>
      </div>
    </div>
  );
};
