import React from 'react';

/**
 * Custom Brand SVG Visual System for LocalBiz AI
 * Geometric, financial-intelligence-inspired artwork aligned to Obsidian (#10131B),
 * Porcelain (#FFFFFF/#F5F6F8), Teal (#13B8A6), Warm Amber (#E7A85C), and Soft Lavender (#B9A0F5).
 * Zero generic clip-art, zero decorative brain orbs, zero status dots.
 */

export const HeroDataFallbackVisual: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 460 360"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-full h-auto ${className}`}
    role="img"
    aria-label="Isometric architecture representing connected business metrics, local market radius, and strategic growth streams"
  >
    <defs>
      <linearGradient id="lbHeroGlow" x1="60" y1="30" x2="390" y2="330" gradientUnits="userSpaceOnUse">
        <stop stopColor="#13B8A6" stopOpacity="0.28" />
        <stop offset="0.55" stopColor="#18243A" stopOpacity="0.16" />
        <stop offset="1" stopColor="#B9A0F5" stopOpacity="0.18" />
      </linearGradient>
      <linearGradient id="lbTealFlow" x1="88" y1="220" x2="378" y2="112" gradientUnits="userSpaceOnUse">
        <stop stopColor="#0F766E" />
        <stop offset="0.6" stopColor="#13B8A6" />
        <stop offset="1" stopColor="#5EEAD4" />
      </linearGradient>
    </defs>

    {/* Subtle geometric grid backdrop */}
    <circle cx="235" cy="180" r="142" fill="url(#lbHeroGlow)" />
    <path d="M55 245L230 145L405 245" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
    <path d="M55 215L230 115L405 215" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
    <path d="M90 278L230 198L370 278" stroke="rgba(19,184,166,0.2)" strokeWidth="1" />

    {/* Isometric Obsidian Pedestal Base */}
    <polygon points="230,204 344,264 230,324 116,264" fill="#18243A" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" />
    <polygon points="116,264 230,324 230,342 116,282" fill="#0C1018" stroke="rgba(255,255,255,0.08)" />
    <polygon points="344,264 230,324 230,342 344,282" fill="#131926" stroke="rgba(255,255,255,0.08)" />

    {/* Left Block: Internal Financials */}
    <polygon points="145,168 197,140 197,232 145,260" fill="#141B29" stroke="rgba(255,255,255,0.14)" />
    <polygon points="197,140 245,166 245,258 197,232" fill="#1E283D" stroke="rgba(255,255,255,0.14)" />
    <polygon points="145,168 197,140 245,166 193,194" fill="#25334C" stroke="#13B8A6" strokeOpacity="0.45" />

    {/* Center Tall Tower: Intelligence Synthesis */}
    <polygon points="196,86 248,58 296,84 244,112" fill="#13B8A6" fillOpacity="0.28" stroke="#5EEAD4" strokeWidth="1.2" />
    <polygon points="196,86 244,112 244,226 196,200" fill="#162133" stroke="rgba(19,184,166,0.4)" />
    <polygon points="244,112 296,84 296,198 244,226" fill="#0F1726" stroke="rgba(255,255,255,0.14)" />

    {/* Right Block: Local Market Radius */}
    <polygon points="262,158 314,130 356,154 304,182" fill="#1E2A3F" stroke="rgba(231,168,92,0.5)" />
    <polygon points="262,158 304,182 304,268 262,244" fill="#151E2E" stroke="rgba(255,255,255,0.12)" />
    <polygon points="304,182 356,154 356,240 304,268" fill="#101724" stroke="rgba(255,255,255,0.12)" />

    {/* Translucent Glass Data Planes */}
    <polygon points="88,198 158,162 158,204 88,240" fill="#13B8A6" fillOpacity="0.14" stroke="#5EEAD4" strokeOpacity="0.55" strokeWidth="1" />
    <polygon points="294,104 378,64 378,108 294,148" fill="#B9A0F5" fillOpacity="0.14" stroke="#B9A0F5" strokeOpacity="0.55" strokeWidth="1" />

    {/* Luminous Conduits Connecting Pillars */}
    <path
      d="M96 226 C 148 206, 178 164, 244 134 C 294 112, 330 120, 368 88"
      stroke="url(#lbTealFlow)"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <path
      d="M170 250 C 204 234, 224 202, 248 184 C 282 158, 314 174, 342 156"
      stroke="#E7A85C"
      strokeWidth="1.8"
      strokeDasharray="4 4"
      strokeLinecap="round"
    />
    <circle cx="244" cy="134" r="4.5" fill="#13B8A6" />
    <circle cx="368" cy="88" r="4" fill="#B9A0F5" />
    <circle cx="342" cy="156" r="3.5" fill="#E7A85C" />
  </svg>
);

export const ChallengeFragmentationDiagram: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 420 260"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-full h-auto ${className}`}
    role="img"
    aria-label="Diagram showing disconnected business inputs converging into unified operational decisions"
  >
    {/* Left fragmented nodes */}
    <rect x="18" y="24" width="136" height="44" rx="10" fill="#FFFFFF" stroke="#E7E9EE" />
    <text x="34" y="44" fill="#10131B" fontSize="11" fontWeight="700" fontFamily="Manrope, sans-serif">POS &amp; Cash Notes</text>
    <text x="34" y="59" fill="#727987" fontSize="9.5" fontFamily="JetBrains Mono, monospace">Costs scattered</text>

    <rect x="18" y="108" width="136" height="44" rx="10" fill="#FFFFFF" stroke="#E7E9EE" />
    <text x="34" y="128" fill="#10131B" fontSize="11" fontWeight="700" fontFamily="Manrope, sans-serif">Unmapped Street Peers</text>
    <text x="34" y="143" fill="#727987" fontSize="9.5" fontFamily="JetBrains Mono, monospace">Blind pricing</text>

    <rect x="18" y="192" width="136" height="44" rx="10" fill="#FFFFFF" stroke="#E7E9EE" />
    <text x="34" y="212" fill="#10131B" fontSize="11" fontWeight="700" fontFamily="Manrope, sans-serif">Ignored Customer Voice</text>
    <text x="34" y="227" fill="#727987" fontSize="9.5" fontFamily="JetBrains Mono, monospace">Silent repeat drop</text>

    {/* Broken dashed links turning into crisp converging flows */}
    <path d="M154 46 C 198 46, 206 116, 244 126" stroke="#CBD5E1" strokeWidth="1.75" strokeDasharray="4 4" />
    <path d="M154 130 L 244 130" stroke="#13B8A6" strokeWidth="2.2" />
    <path d="M154 214 C 198 214, 206 144, 244 134" stroke="#E7A85C" strokeWidth="1.75" strokeDasharray="4 4" />

    {/* Right Unified Command Block */}
    <rect x="244" y="52" width="158" height="156" rx="16" fill="#10131B" stroke="#18243A" />
    <text x="262" y="80" fill="#13B8A6" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">LOCALBIZ ENGINE</text>
    <text x="262" y="102" fill="#FFFFFF" fontSize="13.5" fontWeight="700" fontFamily="Manrope, sans-serif">Unified Clarity</text>
    <line x1="262" y1="116" x2="384" y2="116" stroke="rgba(255,255,255,0.12)" />
    <rect x="262" y="128" width="122" height="22" rx="6" fill="rgba(19,184,166,0.14)" stroke="rgba(19,184,166,0.35)" />
    <text x="272" y="143" fill="#5EEAD4" fontSize="10" fontFamily="JetBrains Mono, monospace">True Operating Surplus</text>
    <rect x="262" y="158" width="122" height="22" rx="6" fill="rgba(255,255,255,0.06)" />
    <text x="272" y="173" fill="#E2E8F0" fontSize="10" fontFamily="JetBrains Mono, monospace">Verified Priority Queue</text>
  </svg>
);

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
      stroke="#0F766E"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path
      d="M10 52 C 58 50, 96 47, 134 44 C 166 41, 188 37, 208 36"
      stroke="#10131B"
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
    aria-label="Radial competitive discovery field showing target business centered within local radius"
  >
    <rect x="1" y="1" width="258" height="148" rx="12" fill="#10131B" stroke="#18243A" />
    <circle cx="130" cy="76" r="56" stroke="rgba(19,184,166,0.22)" strokeDasharray="3 4" />
    <circle cx="130" cy="76" r="36" stroke="rgba(19,184,166,0.38)" />
    <circle cx="130" cy="76" r="16" fill="#13B8A6" fillOpacity="0.2" stroke="#13B8A6" strokeWidth="1.5" />
    <circle cx="130" cy="76" r="5" fill="#13B8A6" />
    {/* Observed peer coordinates around the field */}
    {peerCount > 0 && (
      <>
        <circle cx="96" cy="54" r="4" fill="#E7A85C" />
        <circle cx="164" cy="58" r="4" fill="#E7A85C" />
        <circle cx="172" cy="98" r="3.5" fill="#B9A0F5" />
        <circle cx="88" cy="96" r="3.5" fill="#5EEAD4" />
        <circle cx="134" cy="30" r="3" fill="#94A3B8" />
      </>
    )}
    <text x="16" y="24" fill="#5EEAD4" fontSize="9.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
      RADIUS {radiusKm}
    </text>
    <text x="16" y="135" fill="#94A3B8" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
      {peerCount} MAPPED · {directCount} DIRECT
    </text>
  </svg>
);

export const SentimentNetworkGraphic: React.FC<{
  positive: number;
  neutral: number;
  negative: number;
  className?: string;
}> = ({ positive, neutral, negative, className = '' }) => {
  const total = Math.max(1, positive + neutral + negative);
  const posW = Math.round((positive / total) * 196);
  const neuW = Math.round((neutral / total) * 196);
  const negW = Math.max(0, 196 - posW - neuW);

  return (
    <svg
      viewBox="0 0 240 112"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-full h-auto ${className}`}
      role="img"
      aria-label="Customer sentiment distribution proportional diagram"
    >
      <rect x="1" y="1" width="238" height="110" rx="12" fill="#F5F6F8" stroke="#E7E9EE" />
      <text x="20" y="26" fill="#727987" fontSize="10" fontWeight="600" fontFamily="Manrope, sans-serif">
        LOGGED SENTIMENT BALANCE
      </text>
      <rect x="20" y="40" width="196" height="14" rx="7" fill="#E7E9EE" />
      {posW > 0 && <rect x="20" y="40" width={posW} height="14" rx="5" fill="#13B8A6" />}
      {neuW > 0 && <rect x={20 + posW} y="40" width={neuW} height="14" fill="#94A3B8" />}
      {negW > 0 && <rect x={20 + posW + neuW} y="40" width={negW} height="14" rx="5" fill="#E7A85C" />}
      <text x="20" y="78" fill="#0F766E" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
        +{positive} Positive
      </text>
      <text x="98" y="78" fill="#475569" fontSize="10.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
        {neutral} Mixed
      </text>
      <text x="164" y="78" fill="#B45309" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
        {negative} Friction
      </text>
      <text x="20" y="96" fill="#727987" fontSize="9" fontFamily="Manrope, sans-serif">
        Reflects stored owner-logged reviews only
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
    <path d="M18 46L30 34L39 42L54 24" stroke="#13B8A6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="54" cy="24" r="3.5" fill="#5EEAD4" />
    <line x1="18" y1="54" x2="54" y2="54" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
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
    <rect x="2" y="2" width="40" height="40" rx="10" fill="#10131B" stroke="#18243A" />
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
    viewBox="0 0 280 56"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-full h-auto ${className}`}
    aria-hidden="true"
  >
    <rect x="1" y="1" width="278" height="54" rx="10" fill="#10131B" stroke="#18243A" />
    <text x="14" y="21" fill="#5EEAD4" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
      EXECUTION CADENCE · {done}/{total} DONE
    </text>
    <line x1="14" y1="36" x2="266" y2="36" stroke="rgba(255,255,255,0.16)" strokeWidth="3" strokeLinecap="round" />
    {total > 0 && (
      <line
        x1="14"
        y1="36"
        x2={14 + Math.round((done / total) * 252)}
        y2="36"
        stroke="#13B8A6"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    )}
    <text x="14" y="49" fill="#94A3B8" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
      ACTIVE {inProgress} · ATTENTION {delayed}
    </text>
  </svg>
);

export const EmptyStateArtwork: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 120 76"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-28 h-auto mx-auto ${className}`}
    aria-hidden="true"
  >
    <rect x="10" y="12" width="100" height="54" rx="10" fill="#F5F6F8" stroke="#E7E9EE" />
    <line x1="24" y1="30" x2="66" y2="30" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
    <line x1="24" y1="42" x2="88" y2="42" stroke="#E2E8F0" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="90" cy="28" r="8" fill="#13B8A6" fillOpacity="0.18" stroke="#0F766E" strokeWidth="1.5" />
    <path d="M87 28L89.5 30.5L93.5 25.5" stroke="#0F766E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/**
 * Multi-Layer Local Market Architecture Diagram (Layer 1 Online Peers + Layer 2 OSM Activity + Layer 3 Validated Field Surveys)
 */
export const MarketLayersVisual: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 320 200"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-full h-auto ${className}`}
    role="img"
    aria-label="Three-layer local market diagram showing online-listed businesses, open-map commercial zones, and street-survey validated opportunities"
  >
    <rect x="1" y="1" width="318" height="198" rx="14" fill="#10131B" stroke="#18243A" />

    {/* Layer 3: Street Survey Validation Base */}
    <polygon points="160,126 276,154 160,182 44,154" fill="#141C2B" stroke="#E7A85C" strokeOpacity="0.7" strokeWidth="1.2" />
    <text x="20" y="176" fill="#E7A85C" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
      3. FIELD SURVEY VALIDATION
    </text>

    {/* Layer 2: OpenStreetMap Activity Grid */}
    <polygon points="160,82 268,108 160,134 52,108" fill="#13B8A6" fillOpacity="0.14" stroke="#13B8A6" strokeOpacity="0.7" strokeWidth="1.2" />
    <line x1="106" y1="95" x2="214" y2="121" stroke="#13B8A6" strokeOpacity="0.35" strokeWidth="1" />
    <line x1="214" y1="95" x2="106" y2="121" stroke="#13B8A6" strokeOpacity="0.35" strokeWidth="1" />
    <text x="20" y="114" fill="#5EEAD4" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
      2. OPEN-MAP CORRIDORS (ODbL)
    </text>

    {/* Layer 1: Online-Listed Peers */}
    <polygon points="160,36 254,60 160,84 66,60" fill="#18243A" fillOpacity="0.88" stroke="#94A3B8" strokeOpacity="0.5" strokeWidth="1.2" />
    <circle cx="160" cy="60" r="5" fill="#13B8A6" stroke="#FFFFFF" strokeWidth="1.5" />
    <circle cx="122" cy="56" r="3.5" fill="#EF4444" />
    <circle cx="196" cy="62" r="3.5" fill="#EF4444" />
    <circle cx="174" cy="48" r="3" fill="#38BDF8" />
    <text x="20" y="34" fill="#E2E8F0" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
      1. GOOGLE MAPS ONLINE PEERS
    </text>
  </svg>
);

/**
 * Dimensional Cash-Flow Composition Visual (Fixed Overhead vs Variable Costs vs Operating Surplus)
 */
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

  const wTotal = 260;
  const fixedW = Math.round((fixedPct / 100) * wTotal);
  const varW = Math.round((varPct / 100) * wTotal);
  const marginW = Math.max(0, wTotal - fixedW - varW);

  return (
    <svg
      viewBox="0 0 300 108"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-full h-auto ${className}`}
      role="img"
      aria-label="Proportional breakdown of monthly sales into fixed costs, variable costs, and operating profit"
    >
      <rect x="1" y="1" width="298" height="106" rx="12" fill="#F5F6F8" stroke="#E7E9EE" />
      <text x="20" y="24" fill="#10131B" fontSize="10" fontWeight="700" fontFamily="Manrope, sans-serif">
        WHERE EACH {unitLabel} OF SALES GOES
      </text>
      <rect x="20" y="36" width={wTotal} height="18" rx="6" fill="#E7E9EE" />
      {fixedW > 0 && <rect x="20" y="36" width={fixedW} height="18" rx="4" fill="#10131B" />}
      {varW > 0 && <rect x={20 + fixedW} y="36" width={varW} height="18" fill="#64748B" />}
      {marginW > 0 && surplus >= 0 && (
        <rect x={20 + fixedW + varW} y="36" width={marginW} height="18" rx="4" fill="#13B8A6" />
      )}
      <text x="20" y="76" fill="#10131B" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
        Fixed {fixedPct}%
      </text>
      <text x="108" y="76" fill="#475569" fontSize="9.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
        Variable {varPct}%
      </text>
      <text
        x="206"
        y="76"
        fill={surplus >= 0 ? '#0F766E' : '#B91C1C'}
        fontSize="9.5"
        fontWeight="700"
        fontFamily="JetBrains Mono, monospace"
      >
        {surplus >= 0 ? `Surplus ${marginPct}%` : 'Deficit'}
      </text>
      <text x="20" y="94" fill="#727987" fontSize="8.5" fontFamily="Manrope, sans-serif">
        Calculated strictly from entered sales and operating expenses
      </text>
    </svg>
  );
};

/**
 * Problem-to-Action 6-Stage Journey Strip for Strategic Recommendations
 */
export const ProblemToActionJourneyGraphic: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <svg
    viewBox="0 0 640 54"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-full h-auto ${className}`}
    role="img"
    aria-label="Six-step recommendation methodology: What is happening, evidence, impact, owner action, effort or cost, and success measurement"
  >
    {[
      { x: 4, label: '1. Issue' },
      { x: 110, label: '2. Evidence' },
      { x: 216, label: '3. Impact' },
      { x: 322, label: '4. Action' },
      { x: 428, label: '5. Effort/Cost' },
      { x: 534, label: '6. Measure KPI' },
    ].map((node, idx) => (
      <g key={node.label}>
        <rect
          x={node.x}
          y="8"
          width="96"
          height="36"
          rx="8"
          fill={idx === 3 ? '#10131B' : '#FFFFFF'}
          stroke={idx === 3 ? '#13B8A6' : '#E7E9EE'}
        />
        <text
          x={node.x + 48}
          y="30"
          textAnchor="middle"
          fill={idx === 3 ? '#5EEAD4' : '#171B24'}
          fontSize="10"
          fontWeight="700"
          fontFamily="Manrope, sans-serif"
        >
          {node.label}
        </text>
        {idx < 5 && (
          <path
            d={`M${node.x + 100} 26 L${node.x + 108} 26`}
            stroke="#13B8A6"
            strokeWidth="1.75"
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
    <rect x="1" y="1" width="298" height="106" rx="12" fill="#10131B" stroke="#18243A" />
    <text x="16" y="22" fill="#5EEAD4" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono, monospace">
      INTELLIGENCE ENGINE 2.0 · {hypothesesCount} HYPOTHESES
    </text>
    {/* Leading cause bar */}
    <rect x="16" y="34" width="160" height="12" rx="4" fill="#1E293B" />
    <rect x="16" y="34" width="132" height="12" rx="4" fill="#13B8A6" />
    <text x="184" y="43" fill="#E2E8F0" fontSize="9" fontFamily="Manrope, sans-serif">
      Primary Cause
    </text>
    {/* Secondary cause bar */}
    <rect x="16" y="54" width="160" height="10" rx="4" fill="#1E293B" />
    <rect x="16" y="54" width="76" height="10" rx="4" fill="#E7A85C" />
    <text x="184" y="62" fill="#94A3B8" fontSize="8.5" fontFamily="Manrope, sans-serif">
      Alternative Cause
    </text>
    <text x="16" y="88" fill="#94A3B8" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
      CONFIDENCE: {confidenceLabel.toUpperCase()} · CONFLICTS: {contradictionCount}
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
              : '#94A3B8';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="60" height="60" rx="16" fill="#10131B" stroke={accent} strokeOpacity="0.45" strokeWidth="1.4" />
      <circle cx="32" cy="32" r="18" stroke={accent} strokeOpacity="0.24" strokeWidth="1.2" strokeDasharray="3 3" />
      {section === 'business' && (
        <path d="M20 42V28M32 42V20M44 42V32" stroke={accent} strokeWidth="2.8" strokeLinecap="round" />
      )}
      {section === 'market' && (
        <>
          <circle cx="32" cy="32" r="10" stroke={accent} strokeWidth="2" />
          <circle cx="32" cy="32" r="3.5" fill={accent} />
        </>
      )}
      {section === 'customers' && (
        <path d="M22 36C24.5 29 39.5 29 42 36M26 26C26 23.5 38 23.5 38 26" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
      )}
      {section === 'growth' && (
        <path d="M20 40L29 31L36 36L45 23" stroke={accent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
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
