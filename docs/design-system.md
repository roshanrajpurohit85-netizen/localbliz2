# LocalBiz AI — Design System (v2)

Live preview route inside the app: **`/design`**

## 1. Visual Principles
1. **One voice, one calm workspace.** Flat `#FFFFFF` cards on `#F5F6F8` canvas, grounded by a `#10131B` Midnight sidebar.
2. **Restraint over decoration.** Zero gradient blobs, zero glassmorphism (`backdrop-blur`), zero neon glow, zero 3D hero, zero parallax, zero looping animations, and zero emoji icons.
3. **One primary action per screen.** Teal (`#13B8A6`) with Midnight text (`#10131B`, `7.46:1`) is reserved strictly for the single primary call to action on any screen.
4. **Honest attribution.** Every number shows where it came from (`Entered by you`, `Calculated`, `From [source, date]`, `Estimate`). AI-generated prose carries `AI explanation` (Lavender). Demo workspaces carry `Sample data` (Amber).
5. **Colour-blind safe & keyboard accessible.** Every status badge combines colour with an icon. Every interactive control exposes `:focus-visible` outline (`2px solid #13B8A6`).

## 2. Colour Tokens & WCAG AA Contrast Audit

| Pair | Foreground | Background | Ratio | Status | Notes |
| --- | --- | --- | ---: | --- | --- |
| Primary text on surface | `#171B24` | `#FFFFFF` | 17.23:1 | Pass (AAA) | — |
| Primary text on canvas | `#171B24` | `#F5F6F8` | 15.94:1 | Pass (AAA) | — |
| Secondary text on surface | `#575E6B` | `#FFFFFF` | 6.52:1 | Pass (AA) | Darkened from `#727987` (4.37:1 fail) |
| Secondary text on canvas | `#575E6B` | `#F5F6F8` | 6.03:1 | Pass (AA) | Darkened from `#727987` (4.05:1 fail) |
| Primary CTA text on Teal | `#10131B` | `#13B8A6` | 7.46:1 | Pass (AAA) | Only button/bar fill |
| Teal text on surface | `#0B7A6F` | `#FFFFFF` | 5.21:1 | Pass (AA) | Darkened from `#13B8A6` (2.49:1 fail) |
| Teal on Midnight | `#13B8A6` | `#10131B` | 7.46:1 | Pass (AAA) | Dark surfaces only |
| Lavender text on AI tint | `#5B3FA8` | `#F3EFFE` | 6.83:1 | Pass (AA) | AI labels only |
| Amber text on warning tint | `#8A4F0B` | `#FDF6EC` | 6.11:1 | Pass (AA) | Darkened from `#E7A85C` (2.07:1 fail) |
| Danger text on danger tint | `#B42318` | `#FEF3F2` | 6.05:1 | Pass (AA) | — |
| Success text on success tint | `#067647` | `#ECFDF3` | 5.40:1 | Pass (AA) | — |
| Muted text on Midnight | `#A8B0BE` | `#10131B` | 8.50:1 | Pass (AAA) | Sidebar labels |

### Accent Restraint
- **Teal (`#13B8A6`)**: Primary CTA button fill (max 1 per screen) and active sidebar marker.
- **Lavender (`#B9A0F5` / `#5B3FA8`)**: Strictly AI-related elements (`AI explanation` badge, assistant indicator).
- **Amber (`#E7A85C` / `#8A4F0B`)**: Strictly warnings, estimates, sample-data notices, and "needs attention" states.

### Colour-Blind Safe Chart Series (max 5)
1. `#18243A` (Navy — revenue / primary)
2. `#13B8A6` (Teal — profit / positive)
3. `#D97706` (Amber-ochre — expenses / warning)
4. `#6D4CC2` (Deep violet — benchmark / AI)
5. `#0284C7` (Clear blue — secondary comparison)

## 3. Typography (2 Fonts, 6-Step Scale)
- **`Inter`** (400, 500, 600, 700): All UI, headings, body copy, and tables.
- **`Instrument Serif`** (400, italic 400): **Strictly** landing-page headline (`<h1>`) and report covers/titles. Never used in buttons, forms, sidebar, or body text.
- **Scale**: `12 / 14 / 16 / 20 / 28 / 40` px.
- **Numerals**: `font-variant-numeric: tabular-nums lining-nums` on every financial figure. Indian grouping (`₹1,25,000`) and compact notation (`₹1.25L`, `₹2.4Cr`).
- **Case**: Sentence case everywhere. `ALL CAPS` allowed only on `12px` `.ds-label` elements (`letter-spacing: 0.04em`).

## 4. Spacing, Radii, Elevation & Motion
- **Spacing**: Strict `4px` base unit (`4, 8, 12, 16, 24, 32, 48, 64` px).
- **Radii**: Strictly two — `12px` (`--radius-card`) for cards/modals/tables and `8px` (`--radius-control`) for buttons/inputs/tabs/badges.
- **Elevation**: Prefer `1px solid #E7E9EE` borders. Maximum two subtle shadows: `--shadow-sm` and `--shadow-md`.
- **Motion**: Functional only (`150–220ms cubic-bezier(0.2, 0, 0, 1)`). Respects `prefers-reduced-motion: reduce`.

## 5. Component Inventory (`src/components/ds/index.tsx`)
`Button`, `Input`, `Select`, `DateField`, `CurrencyField`, `Textarea`, `Card`, `Badge`, `Tooltip`, `MetricTile`, `Tabs`, `SegmentedControl`, `DataTable`, `Modal`, `Drawer`, `Toast`, `EmptyState`, `Skeleton`, `ErrorState`, `ChartWrapper`, `Stepper`, `InsightCard`, `NextTabFooter`, `LockedStepCard`, `SectionHeader`.
