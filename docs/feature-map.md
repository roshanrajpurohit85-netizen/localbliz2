# LocalBiz AI — Feature Map (Old → New Information Architecture)

The previous 8-section, 37-page state-only navigation is replaced with **4 primary destinations** plus a **top-right Profile menu**, all **URL-driven** via the browser History API (supporting Back, Forward, Refresh, deep links, and per-section tab persistence).

## Primary Navigation (Exactly 4 Destinations)

1. **Home** (`/home`)
2. **My Business** (`/my-business/overview` | `revenue` | `expenses` | `profitability` | `health-swot` | `reports`)
3. **My Market** (`/my-market/competitors` | `customers` | `market-analysis`)
4. **Assistant** (`/assistant`)

**Profile Menu (top right):**
- Business profile (`/settings/profile`)
- Data connections (`/settings/connections`)
- Notifications (`/settings/notifications`)
- Security (`/settings/security`)
- Account (`/settings/account`)
- Sign out (action)

**Public & Utility Routes:**
- Landing page (`/`)
- Privacy (`/privacy`), Terms (`/terms`), Contact (`/contact`), Data sources (`/data-sources`), Pricing (`/pricing`), Sign in (`/signin`)
- Onboarding (`/onboarding`)
- Actions & Goals full list (`/actions` — linked from Home's "View all" and Assistant/Insights; not a 5th primary nav destination)
- Design System showcase (`/design`)

---

## Old → New Feature Mapping Table

| Old `AppPage` / Feature | Old Location | New Location / URL | Status |
| :--- | :--- | :--- | :--- |
| `dashboard` (DashboardOverview) | Home | `/home` (rebuilt Home: health score, 4 KPIs, max-3 "What changed", 1 primary "Next best action", compact open tasks + "View all") | Rebuilt |
| `section-business` | My Business hub | `/my-business/overview` (section intro + sequential tab workflow) | Consolidated |
| `financials` (Finances & Ledger) | My Business | Split sequentially across `/my-business/revenue` (sales trends, revenue ledger, CSV import), `/my-business/expenses` (rent/staff/other, expense ledger), and `/my-business/profitability` (margin, break-even, hypotheses) | Rebuilt & preserved |
| `kpis` (Monthly KPI Tracker) | My Business | Integrated into `/my-business/overview`, `/my-business/revenue`, and `/my-business/expenses` (add/edit monthly snapshot directly inside Revenue/Overview) | Consolidated |
| `simulator` (What-If Simulator) | Growth Centre | Embedded inside `/my-business/profitability` (clearly labelled `Estimate · Hypothetical`) | Consolidated |
| `comparison` (Before vs. After) | Growth Centre | Embedded inside `/my-business/profitability` summary & `/my-business/reports` | Consolidated |
| `swot` (SWOT Matrix) | My Business | `/my-business/health-swot` (combined with Health Score breakdown, weights, and exact inputs) | Consolidated |
| `reviews` (Weekly/Monthly Reviews) | My Business | Linked inside `/my-business/overview` & `/my-business/reports` (component preserved) | Consolidated |
| `report` / `section-reports` | Reports | `/my-business/reports` (printable & PDF-exportable with cover, executive summary, methodology, data dates, sources) | Rebuilt |
| `form` (Business Setup & Profile) | My Business | `/settings/profile` (Profile menu → Business profile) | Moved |
| `section-market` | My Market hub | `/my-market/competitors` (section intro + sequential tab workflow) | Consolidated |
| `competitors` (Nearby Competitors) | My Market | `/my-market/competitors` (list + map, category filter, compare up to 3, source & date on each) | Rebuilt wrapper + preserved engine |
| `OfflineMarketPanel` | Inside Competitors | Shown only as a clearly labelled `"Coming soon"` card inside `/my-market/competitors` unless verified live data is returned (no unverified offline counts) | Gated / honest |
| `voice` (Customer Feedback Lab) | My Customers | `/my-market/customers` (sentiment + 9 themes with severity, recency, evidence, and linked operational action) | Rebuilt wrapper + preserved engine |
| `opportunities` (Local Opportunities) | My Market | Folded into `/my-market/market-analysis` (unified 11-section report) | Consolidated |
| `presence` (Online Listing Check) | My Market | Accessible as a secondary drawer/link from `/my-market/competitors`; code preserved, hidden from primary nav | Hidden from primary nav (preserved) |
| `customers` (Customer Segments) | My Customers | Folded into `/my-market/customers` & `/my-market/market-analysis` (Section 6: Segments) | Consolidated |
| `marketing` (Marketing Channels) | My Customers | Generic rule-based template library — hidden from primary nav (code preserved in `src/components/MarketingPage.tsx`); channel guidance appears inside Recommendations | Hidden (preserved) |
| `section-customers` | My Customers hub | Replaced by `/my-market/customers` | Consolidated |
| `section-growth` | Growth Centre hub | Compact section on `/home` with "View all" → `/actions` | Consolidated |
| `recommendations` | Growth Centre | `/home` (top "Next best action") + `/actions` (full Recommendation → Task → KPI chain with rejection feedback) | Rebuilt |
| `roadmap` (Action Plan & Tasks) | Growth Centre | `/home` (compact open tasks & goal progress) + `/actions` (full execution board) | Rebuilt |
| `ask` (AI Business Assistant) | AI Business Assistant | `/assistant` (streaming answers, cited data/sources, create task from advice, view/clear business memory) | Rebuilt |
| `connections` (Data Connections) | Settings | `/settings/connections` (Profile menu → Data connections) | Moved & rebuilt |
| `account` (Account & Export) | Settings | `/settings/account` (Profile menu → Account) + `/settings/notifications` + `/settings/security` | Moved & expanded |
| `section-settings` | Settings hub | Replaced by Profile menu + `/settings/*` | Replaced |
| `admin` (Admin Console) | Settings | `/settings/account` (visible link only to verified admin `roshanrajpurohit85@gmail.com`) | Preserved |
| `landing`, `pricing`, `contact`, `signin`, `get-started` | Public | `/`, `/pricing`, `/contact`, `/signin`, plus new `/privacy`, `/terms`, `/data-sources` | Rebuilt |
| `HeroIntelligence3D` (Three.js) | Landing page | Removed from Landing page (file preserved, no 3D hero per spec) | Hidden (preserved) |
