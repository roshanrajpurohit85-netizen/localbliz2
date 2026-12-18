export const BRAND_TAGLINE = "Know why your shop's profit moved.";
export const BRAND_DESCRIPTION_15 =
  'Turn your sales, expenses and local market information into a clear understanding of what is happening in your business and what to do next.';

export const FONT_FAMILIES = {
  serif: {
    name: 'Instrument Serif',
    cssVar: 'var(--font-serif)',
    role: 'Landing hero H1 (68-76px), marketing section H2 (46-52px), workspace page headings (38-42px), and empty-state headings (44px)',
    weights: ['400', '400 italic'],
  },
  sans: {
    name: 'DM Sans',
    cssVar: 'var(--font-sans)',
    role: 'Navigation, buttons, body copy, card headings, KPI metric values, forms, tables, and tooltips',
    weights: ['400', '500', '600', '700'],
  },
  mono: {
    name: 'IBM Plex Mono',
    cssVar: 'var(--font-mono)',
    role: 'Micro labels, uppercase eyebrows, data IDs, dates, financial metadata, and compact chart annotations',
    weights: ['400', '500'],
  },
} as const;

export const COLOR_TOKENS = {
  brand950: '#0C1420',
  brand900: '#111C2B',
  brand800: '#172538',
  brand700: '#22354A',
  canvas: '#F5F6F2',
  surface: '#FFFFFF',
  surfaceSecondary: '#EEF1EE',
  surfaceTertiary: '#E8EEEA',
  border: '#E3E8E3',
  borderStrong: '#D4DCD6',

  textPrimary: '#17222D',
  textSecondary: '#687586',
  textSecondaryAA: '#566374',
  textMuted: '#929CA5',
  textInverse: '#F5F6F2',
  textInverseMuted: '#AEBBC8',

  teal500: '#16B8A6',
  teal600: '#109889',
  tealText: '#0C7A6E',
  teal100: '#DDF5F0',
  teal50: '#EDFAF7',

  amber500: '#D49A56',
  amber100: '#F8ECD9',

  success: '#168B72',
  successBg: '#E3F3ED',
  warning: '#B97927',
  warningBg: '#FBF1E2',
  danger: '#C45C58',
  dangerBg: '#F9E8E5',
  info: '#172538',
  infoBg: '#EEF1EE',

  // Backward-compatible keys
  midnight: '#0C1420',
  navy: '#172538',
  bg: '#F5F6F2',
  surfaceSubtle: '#EEF1EE',
  textOnDark: '#F5F6F2',
  textMutedDark: '#AEBBC8',
  teal: '#16B8A6',
  tealHover: '#109889',
  tealBg: '#EDFAF7',
  amber: '#D49A56',
  amberText: '#8F5A16',
  amberBg: '#FBF1E2',
  lavender: '#16B8A6',
  lavenderText: '#0C7A6E',
  lavenderBg: '#EDFAF7',
} as const;

export const CHART_SERIES = [
  '#16B8A6', // Series 1: Teal (sales / positive)
  '#D49A56', // Series 2: Muted amber (expenses / outgoing)
  '#172538', // Series 3: Deep navy (baseline / profit line)
  '#687586', // Series 4: Slate grey (secondary category)
  '#929CA5', // Series 5: Soft slate (other)
] as const;

export const CONTRAST_AUDIT = [
  { pair: 'Primary text on surface', fg: '#17222D', bg: '#FFFFFF', ratio: '15.8:1', pass: true },
  { pair: 'Primary text on canvas', fg: '#17222D', bg: '#F5F6F2', ratio: '14.6:1', pass: true },
  { pair: 'Secondary text on surface', fg: '#687586', bg: '#FFFFFF', ratio: '4.69:1', pass: true },
  { pair: 'Secondary AA text on canvas', fg: '#566374', bg: '#F5F6F2', ratio: '5.58:1', pass: true, note: 'Darkened from #687586 for small text on #F5F6F2' },
  { pair: 'Primary CTA text on Teal 500', fg: '#0C1420', bg: '#16B8A6', ratio: '7.85:1', pass: true },
  { pair: 'Teal text on surface', fg: '#0C7A6E', bg: '#FFFFFF', ratio: '5.18:1', pass: true, note: 'Darkened from #109889 for small inline text' },
  { pair: 'Teal 500 on Brand 950', fg: '#16B8A6', bg: '#0C1420', ratio: '7.85:1', pass: true },
  { pair: 'Inverse text on Brand 950', fg: '#F5F6F2', bg: '#0C1420', ratio: '16.9:1', pass: true },
  { pair: 'Supporting text on Brand 950', fg: '#AEBBC8', bg: '#0C1420', ratio: '9.7:1', pass: true },
  { pair: 'Warning text on surface', fg: '#8F5A16', bg: '#FFFFFF', ratio: '5.92:1', pass: true },
  { pair: 'Danger text on surface', fg: '#9F3C38', bg: '#FFFFFF', ratio: '6.12:1', pass: true },
] as const;

export const SPACING_SCALE = [4, 8, 12, 16, 20, 24, 32, 48, 64] as const;

export const TYPE_SCALE = [
  { role: 'Hero display', className: 'type-hero', font: 'Instrument Serif', size: '68-76px', weight: '400', lineHeight: '0.99', tracking: '-0.02em' },
  { role: 'Marketing H2', className: 'type-section-display', font: 'Instrument Serif', size: '46-52px', weight: '400', lineHeight: '1.06', tracking: '-0.02em' },
  { role: 'Page heading', className: 'type-page', font: 'Instrument Serif', size: '38-42px', weight: '400', lineHeight: '1.08', tracking: '-0.015em' },
  { role: 'Metric value', className: 'type-kpi', font: 'DM Sans', size: '30-34px', weight: '600', lineHeight: '1.12', tracking: '-0.025em' },
  { role: 'Card heading', className: 'type-card', font: 'DM Sans', size: '20px', weight: '600', lineHeight: '1.28', tracking: '-0.015em' },
  { role: 'Subheading', className: 'type-lead', font: 'DM Sans', size: '18px', weight: '500', lineHeight: '1.35', tracking: '-0.01em' },
  { role: 'Body', className: 'type-body', font: 'DM Sans', size: '15.5px', weight: '400', lineHeight: '1.60', tracking: '0' },
  { role: 'Supporting', className: 'type-supporting', font: 'DM Sans', size: '13.5px', weight: '400', lineHeight: '1.50', tracking: '0' },
  { role: 'Micro label', className: 'type-label', font: 'IBM Plex Mono', size: '11px', weight: '500', lineHeight: '1.30', tracking: '0.08em' },
] as const;

export const MOTION_TOKENS = [
  { name: 'Press / micro', duration: '100ms', range: '100ms', curve: 'cubic-bezier(0.22, 1, 0.36, 1)', usage: 'Button scale press (0.98)' },
  { name: 'Hover / underline', duration: '180ms', range: '180-200ms', curve: 'cubic-bezier(0.22, 1, 0.36, 1)', usage: 'Card lift (-3px), button lift (-2px), nav underline expand' },
  { name: 'Workspace switch', duration: '200ms', range: '180-250ms', curve: 'cubic-bezier(0.22, 1, 0.36, 1)', usage: 'Page fade + 8px shift, sidebar collapse/expand' },
  { name: 'Scroll reveal', duration: '600ms', range: '550-650ms', curve: 'cubic-bezier(0.22, 1, 0.36, 1)', usage: 'Section & card entrance (y: 24 -> 0, 80ms stagger)' },
  { name: 'Charts & counters', duration: '650-1200ms', range: '650-1200ms', curve: 'cubic-bezier(0.22, 1, 0.36, 1)', usage: 'Waterfall bars (650ms), donut (700ms), lines (900ms), KPI counter (900-1200ms)' },
] as const;

export const SURFACE_TOKENS = [
  { name: 'Brand 950 stage', className: 'bg-[#0C1420]', rule: 'Cinematic marketing backdrop, sticky navbar, footer, and workspace sidebar.' },
  { name: 'Brand 800 card', className: 'bg-[#172538]', rule: 'Raised containers on dark stages such as business switcher and insight cards.' },
  { name: 'Canvas', className: 'bg-[#F5F6F2]', rule: 'Warm editorial workspace backdrop and alternating light marketing sections.' },
  { name: 'Surface', className: 'bg-white', rule: 'Primary workspace card container (16px radius, 1px #E3E8E3 border, subtle shadow).' },
  { name: 'Surface secondary', className: 'bg-[#EEF1EE]', rule: 'Nested controls, table headers, and subtle recessed panels.' },
] as const;
