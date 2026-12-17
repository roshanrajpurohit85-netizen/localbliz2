export const FONT_FAMILIES = {
  serif: {
    name: 'Instrument Serif',
    cssVar: 'var(--font-serif)',
    role: 'Landing hero display & editorial report mastheads only',
    weights: ['400', '400 italic'],
  },
  display: {
    name: 'Manrope',
    cssVar: 'var(--font-display)',
    role: 'Page headings, section titles, card titles, nav links, buttons, kickers',
    weights: ['500', '600', '700'],
  },
  sans: {
    name: 'Inter',
    cssVar: 'var(--font-sans)',
    role: 'Body copy, tables, inputs, captions, and tabular lining numerals',
    weights: ['400', '500', '600', '700'],
  },
} as const;

export const COLOR_TOKENS = {
  midnight: '#10131B',
  navy: '#18243A',
  bg: '#F5F6F8',
  surface: '#FFFFFF',
  surfaceSubtle: '#F9FAFB',
  border: '#E7E9EE',
  borderStrong: '#CBD1DC',

  textPrimary: '#171B24',
  textSecondary: '#575E6B', // Adjusted from reference #727987 (4.37:1 FAIL) -> 6.52:1 PASS on #FFFFFF
  textOnDark: '#FFFFFF',
  textMutedDark: '#A8B0BE',

  teal: '#13B8A6',
  tealHover: '#0FA393',
  tealText: '#0B7A6F', // 5.21:1 PASS on #FFFFFF
  tealBg: '#E6F8F5',

  lavender: '#B9A0F5',
  lavenderText: '#5B3FA8', // 7.72:1 PASS on #FFFFFF
  lavenderBg: '#F3EFFE',

  amber: '#E7A85C',
  amberText: '#8A4F0B', // 6.55:1 PASS on #FFFFFF
  amberBg: '#FDF6EC',

  success: '#067647',
  successBg: '#ECFDF3',
  warning: '#8A4F0B',
  warningBg: '#FDF6EC',
  danger: '#B42318',
  dangerBg: '#FEF3F2',
  info: '#1D4ED8',
  infoBg: '#EFF6FF',
} as const;

export const CHART_SERIES = [
  '#18243A', // Series 1: Navy (primary / revenue)
  '#13B8A6', // Series 2: Teal (profit / positive target)
  '#D97706', // Series 3: Amber-ochre (expenses / warning)
  '#6D4CC2', // Series 4: Deep lavender (AI / benchmark)
  '#0284C7', // Series 5: Clear blue (secondary comparison)
] as const;

export const CONTRAST_AUDIT = [
  { pair: 'Primary text on surface', fg: '#171B24', bg: '#FFFFFF', ratio: '17.23:1', pass: true },
  { pair: 'Primary text on background', fg: '#171B24', bg: '#F5F6F8', ratio: '15.94:1', pass: true },
  { pair: 'Secondary text on surface', fg: '#575E6B', bg: '#FFFFFF', ratio: '6.52:1', pass: true, note: 'Darkened from #727987 (4.37:1)' },
  { pair: 'Secondary text on background', fg: '#575E6B', bg: '#F5F6F8', ratio: '6.03:1', pass: true, note: 'Darkened from #727987 (4.05:1)' },
  { pair: 'Primary button text on Teal', fg: '#10131B', bg: '#13B8A6', ratio: '7.46:1', pass: true },
  { pair: 'Teal text on surface', fg: '#0B7A6F', bg: '#FFFFFF', ratio: '5.21:1', pass: true, note: 'Darkened from #13B8A6 (2.49:1)' },
  { pair: 'Teal on Midnight', fg: '#13B8A6', bg: '#10131B', ratio: '7.46:1', pass: true },
  { pair: 'Lavender text on subtle AI bg', fg: '#5B3FA8', bg: '#F3EFFE', ratio: '6.83:1', pass: true },
  { pair: 'Amber text on warning bg', fg: '#8A4F0B', bg: '#FDF6EC', ratio: '6.11:1', pass: true, note: 'Darkened from #E7A85C (2.07:1)' },
  { pair: 'Danger text on danger bg', fg: '#B42318', bg: '#FEF3F2', ratio: '6.05:1', pass: true },
  { pair: 'Success text on success bg', fg: '#067647', bg: '#ECFDF3', ratio: '5.40:1', pass: true },
  { pair: 'Muted text on Midnight', fg: '#A8B0BE', bg: '#10131B', ratio: '8.50:1', pass: true },
] as const;

export const SPACING_SCALE = [4, 8, 12, 16, 24, 32, 48, 64] as const;

export const TYPE_SCALE = [
  { role: 'Hero display', className: 'type-hero', font: 'Instrument Serif', size: 'clamp(44px, 5.4vw, 76px)', weight: '400', lineHeight: '1.03', tracking: '-0.025em' },
  { role: 'Report title', className: 'type-report', font: 'Instrument Serif', size: 'clamp(30px, 3.2vw, 44px)', weight: '400', lineHeight: '1.08', tracking: '-0.02em' },
  { role: 'Page heading', className: 'type-page', font: 'Manrope', size: 'clamp(24px, 2.4vw, 34px)', weight: '600', lineHeight: '1.18', tracking: '-0.025em' },
  { role: 'Section heading', className: 'type-section', font: 'Manrope', size: 'clamp(20px, 1.9vw, 26px)', weight: '600', lineHeight: '1.25', tracking: '-0.02em' },
  { role: 'Subsection heading', className: 'type-subsection', font: 'Manrope', size: '17px', weight: '600', lineHeight: '1.32', tracking: '-0.015em' },
  { role: 'Card title', className: 'type-card', font: 'Manrope', size: '15px', weight: '600', lineHeight: '1.35', tracking: '-0.01em' },
  { role: 'KPI figure', className: 'type-kpi', font: 'Inter (tabular)', size: 'clamp(26px, 2.3vw, 34px)', weight: '600', lineHeight: '1.10', tracking: '-0.03em' },
  { role: 'Secondary figure', className: 'type-figure', font: 'Inter (tabular)', size: '20px', weight: '600', lineHeight: '1.20', tracking: '-0.02em' },
  { role: 'Body reading', className: 'type-body', font: 'Inter', size: '15px', weight: '400', lineHeight: '1.60', tracking: '0' },
  { role: 'Supporting text', className: 'type-supporting', font: 'Inter', size: '14px', weight: '400', lineHeight: '1.50', tracking: '0' },
  { role: 'Navigation label', className: 'type-nav', font: 'Manrope', size: '14px', weight: '500', lineHeight: '1.25', tracking: '-0.005em' },
  { role: 'Button label', className: 'type-btn', font: 'Manrope', size: '14px', weight: '600', lineHeight: '1.20', tracking: '-0.005em' },
  { role: 'Metadata / caption', className: 'type-meta', font: 'Inter', size: '12px', weight: '500', lineHeight: '1.40', tracking: '0' },
  { role: 'Chart tick / axis', className: 'type-chart', font: 'Inter (tabular)', size: '11px', weight: '500', lineHeight: '1.20', tracking: '0' },
  { role: 'Annotation / kicker', className: 'type-annotation', font: 'Manrope (caps)', size: '12px', weight: '600', lineHeight: '1.30', tracking: '0.06em' },
] as const;

export const MOTION_TOKENS = [
  { name: 'Micro', duration: '150ms', range: '120–180ms', curve: 'cubic-bezier(0.2, 0, 0, 1)', usage: 'Button press, hover border, interactive tile lift' },
  { name: 'Component', duration: '220ms', range: '180–280ms', curve: 'cubic-bezier(0.16, 1, 0.3, 1)', usage: 'Tab indicator slide, modal/drawer open, expander' },
  { name: 'Page transition', duration: '320ms', range: '250–450ms', curve: 'cubic-bezier(0.16, 1, 0.3, 1)', usage: 'Workspace view cross-fade, product stage switch' },
  { name: 'Story reveal', duration: '560ms', range: '400–700ms', curve: 'cubic-bezier(0.16, 1, 0.3, 1)', usage: 'Landing scroll reveal, once-per-session KPI count-up' },
] as const;

export const SURFACE_TOKENS = [
  { name: 'Canvas', className: 'bg-[#F5F6F8]', rule: 'Workspace outer canvas; keeps crisp separation from white data cards.' },
  { name: 'Paper card', className: 'ds-card', rule: 'Default surface: 1px #E7E9EE hairline border, 12px radius, subtle 1px shadow.' },
  { name: 'Interactive card', className: 'ds-card ds-card-interactive', rule: 'Clickable KPI tiles & linked cards: -2px hover lift and strengthened border.' },
  { name: 'Midnight stage', className: 'ds-stage-midnight', rule: 'Reserved for landing hero, Next Action spotlight, and editorial report mastheads.' },
  { name: 'Frosted bar', className: 'ds-glass-bar', rule: 'Sticky light top bars only; never placed over WebGL canvases or every card.' },
  { name: 'Dark floating panel', className: 'ds-glass-dark', rule: 'Non-WebGL dark floating overlays only.' },
] as const;
