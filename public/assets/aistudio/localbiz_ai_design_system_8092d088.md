---
name: "LocalBiz AI"
description: "An editorial fintech design system for independent Indian businesses, pairing cinematic Midnight Navy storytelling with a calm Warm Canvas analytics workspace."
---

## Overview

LocalBiz AI is an intelligent business analytics platform built for independent Indian retail, hospitality, and service owners. The visual language balances **editorial authority** with **financial clarity**: high-contrast serif headlines anchor narrative moments, crisp geometric sans-serif typography structures operational workflows, and monospaced figures keep every rupee, margin, and percentage aligned to the decimal.

The system operates across two deliberate polarities:

- **Cinematic Navy (`#0C1420` / `#111C2B`)** for the marketing experience, persistent application sidebar, and high-focus AI intelligence surfaces.
- **Warm Canvas (`#F5F6F2` / `#FFFFFF`)** for the daily analytical workspace, where restrained **Teal (`#16B8A6`)** signals positive momentum and **Amber (`#D49A56`)** highlights cost pressure, risk, or strategic opportunities.

## Colors

All eight brand colors are preserved verbatim. Companion surface, border, and accessible text tokens are derived from the brand tonal spreads to guarantee WCAG AA (≥ 4.5:1) contrast across both light and dark surfaces.

- **Midnight Navy (`#0C1420`) & Deep Navy (`#111C2B`):** Primary dark backgrounds, marketing hero canvas, and persistent workspace sidebar.
- **Warm Canvas (`#F5F6F2`) & White (`#FFFFFF`):** Workspace page ground and elevated analytical card surfaces.
- **Teal (`#16B8A6`) & Amber (`#D49A56`):** Primary brand accent for growth/profitability and secondary warm accent for expenses, alerts, and recommendations.
- **Primary Text (`#17222D`) & Secondary Text (`#687586`):** High-legibility ink tones on light surfaces.

```yaml
colors:
  midnight-navy: "#0C1420"
  deep-navy: "#111C2B"
  warm-canvas: "#F5F6F2"
  white: "#FFFFFF"
  teal: "#16B8A6"
  amber: "#D49A56"
  primary-text: "#17222D"
  secondary-text: "#687586"
  teal-deep: "#006B5F"
  teal-tint: "#E5F4F0"
  amber-deep: "#835416"
  amber-tint: "#FFEEDF"
  navy-border: "#26313D"
  navy-elevated: "#182538"
  canvas-border: "#E2E5DF"
  canvas-muted: "#EAECE6"
  success: "#006B5F"
  on-success: "#FFFFFF"
  warning: "#835416"
  on-warning: "#FFFFFF"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  light:
    primary: "#006B5F"
    on-primary: "#FFFFFF"
    primary-container: "#E5F4F0"
    on-primary-container: "#003731"
    secondary: "#835416"
    on-secondary: "#FFFFFF"
    surface: "#F5F6F2"
    surface-card: "#FFFFFF"
    surface-subtle: "#EAECE6"
    on-surface: "#17222D"
    on-surface-muted: "#545F6C"
    outline: "#D5D9D2"
  dark:
    primary: "#16B8A6"
    on-primary: "#00201C"
    primary-container: "#003731"
    on-primary-container: "#B4FFF1"
    secondary: "#D49A56"
    on-secondary: "#2B1700"
    surface: "#0C1420"
    surface-card: "#111C2B"
    surface-subtle: "#182538"
    on-surface: "#F5F6F2"
    on-surface-muted: "#A1ACBB"
    outline: "#26313D"
```

## Typography

Three Google Fonts work in strict role separation:

- **Instrument Serif (`headline`):** Editorial display headings, hero statements, and greeting titles. Used sparingly to give financial software warmth and gravitas.
- **DM Sans (`body`):** Navigation, card titles, analytical labels, body copy, and interactive controls.
- **IBM Plex Mono (`mono`):** All currency figures (`₹`), percentage deltas, dates, timestamps, and chart axis ticks, always paired with `tabular-nums`.

```yaml
typography:
  display-xl:
    fontFamily: "Instrument Serif"
    fontSize: 64px
    fontWeight: 400
    lineHeight: 68px
    letterSpacing: -0.02em
  display-xl-mobile:
    fontFamily: "Instrument Serif"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 36px
    letterSpacing: -0.01em
  display-lg:
    fontFamily: "Instrument Serif"
    fontSize: 48px
    fontWeight: 400
    lineHeight: 52px
    letterSpacing: -0.015em
  display-lg-mobile:
    fontFamily: "Instrument Serif"
    fontSize: 30px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: "Instrument Serif"
    fontSize: 34px
    fontWeight: 400
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: "Instrument Serif"
    fontSize: 26px
    fontWeight: 400
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: "DM Sans"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: "DM Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.005em
  body-lg:
    fontFamily: "DM Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0em
  body-md:
    fontFamily: "DM Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0em
  body-sm:
    fontFamily: "DM Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0em
  label-lg:
    fontFamily: "DM Sans"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0em
  label-md:
    fontFamily: "DM Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: "DM Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.05em
  mono-kpi:
    fontFamily: "IBM Plex Mono"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.02em
  mono-md:
    fontFamily: "IBM Plex Mono"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: -0.01em
  mono-sm:
    fontFamily: "IBM Plex Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0em
```

## Layout & Spacing

Desktop screens use a **12-column analytical grid** inside a persistent **256px Midnight Navy sidebar** and a **64px minimal top bar**. Marketing pages use a **1280px centered editorial container** with generous vertical breathing room. All spacing derives from a **4px base unit** with an **8px primary rhythm**.

- **Card padding:** `24px` (`gutter-lg`) on analytical cards; `16px` (`gutter-md`) on compact floating overlays.
- **Grid gutters:** `24px` (`gutter-lg`) between primary dashboard modules; `16px` (`gutter-md`) between KPI cards.
- **Page padding:** `32px` (`gutter-xl`) horizontal and vertical inside the workspace canvas.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  hero-section: 72px
  sidebar-width: 256px
```

## Elevation & Depth

Depth is achieved through **surface contrast and restrained dimensional shadows**, never heavy drop shadows or glowing neon blobs.

- **Workspace Cards:** Pure `#FFFFFF` cards sit cleanly on `#F5F6F2` Warm Canvas with a subtle `1px solid #E2E5DF` hairline border and a whisper-soft ambient shadow (`0 1px 3px rgba(12, 20, 32, 0.04), 0 8px 24px rgba(12, 20, 32, 0.04)`).
- **Hero Multilayered Composition:** Floating dark-navy and crisp-white analytical cards use subtle 3D perspective (`perspective(1200px) rotateY(-4deg) rotateX(2deg)`) and layered Z-depth shadows (`0 24px 48px -12px rgba(4, 9, 17, 0.65)`) over a softly scrimmed store photograph.
- **Interactive Hover Lift:** Cards elevate subtly (`translateY(-2px)`) with a crisp border shift rather than dramatic scaling.

## Shapes

Corners are architectural and composed—soft enough to feel welcoming, tight enough to read as serious financial tooling.

- **KPI & Analytical Cards:** `16px` (`lg`)
- **Nested Sub-cards & Insight Panels:** `12px` (`md`)
- **Buttons, Inputs & Navigation Items:** `8px` (`DEFAULT`)
- **Status Pills & Trend Badges:** `9999px` (`full`)

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Motion is **deliberate, architectural, and restrained**—never decorative or bouncy. Transitions use `transform` and `opacity` exclusively so layouts remain rock-solid, and every animation respects `prefers-reduced-motion`.

- **Entrance Reveals:** Cards stagger in gently (`280ms`, `cubic-bezier(0.16, 1, 0.3, 1)`) with a `12px` upward settle.
- **Card Depth & Hover States:** Analytical cards lift `2px` over `180ms` with subtle shadow deepening.
- **Chart Reveals:** SVG trend paths draw left-to-right over `700ms`, while waterfall and donut segments animate in `450ms` staggered intervals.
- **Panel Transitions:** Drawer, tab, and AI response transitions settle smoothly in `220ms`.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  card-hover:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 280ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  chart-reveal:
    duration: 700ms
    delay: 100ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
  panel-transition:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Copy is **concise, financially literate, and grounded in Indian retail operations**.

- **Tone:** Calm, insightful, and respectful of the business owner's time—like a trusted chartered accountant paired with a sharp retail strategist. Avoid hype ("Supercharge", "Revolutionize", "Seamlessly").
- **Capitalization:** Sentence case for headings, labels, and navigation; `UPPERCASE` with wide tracking reserved strictly for tiny category eyebrows (`11px`).
- **Currency & Numbers:** Format Indian Rupees with the `₹` symbol and Indian numbering (`₹14,82,400`, `₹4.82L`, `₹1.24Cr`). Always pair metrics with a clear comparison period (`vs last month`, `MoM`).
- **Action Labels:** Verb-first, outcome-specific (`Connect POS or Tally`, `Review Margin Alert`, `Ask LocalBiz AI`, `Explore Competitor Pricing`).
- **Empty & AI States:** Acknowledge zero-data states warmly without blame, explain what connecting data unlocks, and offer a single clear primary action.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
