# Screen Captures (`/docs/screens`)

## Status: Not captured (no headless browser in container)

Rendered screenshots of the `refine/v3` routes could not be captured inside this execution environment because no headless Chromium, Chrome, Firefox, or Playwright browser binary is installed (`/root/.cache/ms-playwright` is empty). In accordance with the project's verification rules, no screenshots were fabricated, stubbed, or copied from earlier builds, and no browser binary was installed.

## Routes Verified via HTTP `200` (Manual Visual Check Recommended)

Every route below returned HTTP `200` with `<title>LocalBiz AI` from the local dev server on port 3000. Open them in a real desktop (`1440×900`, `1280×800`) and mobile (`390×844`) browser to perform visual pixel inspection:

| Route | Purpose |
|---|---|
| `/` | Landing page (flat Midnight hero, interactive *Urban Threads* `ProfitWaterfallChart`, 3-tab preview, shop photos, pricing, FAQ) |
| `/home` | Workspace Home (strict 5-element layout) |
| `/my-business/overview` | My Business — Overview (`TrendLineChart` / `ProfitWaterfallChart` toggle) |
| `/my-business/revenue` | My Business — Revenue |
| `/my-business/expenses` | My Business — Expenses (`CostShareChart`) |
| `/my-business/profitability` | My Business — Profitability (≤ 3 insights + open hairline hypotheses) |
| `/my-business/health-swot` | My Business — Health & SWOT (flat 2D horizontal bars) |
| `/my-business/reports` | My Business — Reports (flat Midnight masthead) |
| `/my-market/competitors` | My Market — Competitors (strict search, summary line, 4 honest states, map, separate outside-area list) |
| `/my-market/market-analysis` | My Market — Market Analysis (`CompetitorPositionMap`) |
| `/my-market/reviews` | My Market — Reviews (9-theme sortable `DataTable`) |
| `/assistant` | Assistant (open hairline thread, Lavender on AI replies only) |
| `/actions` | Actions & tasks (top 3 + `Show all (N)` toggle, via profile menu) |
| `/settings/business` | Settings (via profile menu) |
| `/design` | Design system reference (2 fonts, 7-step scale, contrast audit, tokens, all 4 custom SVG charts) |
