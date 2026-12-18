import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  BRAND_DESCRIPTION_15,
  BRAND_TAGLINE,
  CHART_SERIES,
  COLOR_TOKENS,
  CONTRAST_AUDIT,
  FONT_FAMILIES,
  MOTION_TOKENS,
  SPACING_SCALE,
  SURFACE_TOKENS,
  TYPE_SCALE,
} from '../styles/tokens';
import {
  CompetitorPositionMap,
  CostShareChart,
  ExpenseDonutChart,
  HorizontalBarChart,
  ProfitWaterfallChart,
  TrendLineChart,
} from './charts';
import {
  Badge,
  Button,
  ChartWrapper,
  CurrencyField,
  DataTable,
  DateField,
  Drawer,
  EmptyState,
  ErrorState,
  Input,
  InsightCard,
  LockedStepCard,
  MetricTile,
  Modal,
  SegmentedControl,
  Select,
  Skeleton,
  Stepper,
  Tabs,
  Toast,
} from './ds';
import { BrandLogo } from './BrandLogo';

interface DesignSystemPageProps {
  onBack: () => void;
}

const SWATCHES: Array<{ name: string; token: string; hex: string; usage: string }> = [
  { name: 'Brand 950', token: '--brand-950', hex: COLOR_TOKENS.brand950, usage: 'Marketing hero, public chrome, workspace sidebar' },
  { name: 'Brand 900', token: '--brand-900', hex: COLOR_TOKENS.brand900, usage: 'Secondary dark marketing bands' },
  { name: 'Brand 800', token: '--brand-800', hex: COLOR_TOKENS.brand800, usage: 'Dark cards, business switcher, active surfaces' },
  { name: 'Canvas', token: '--canvas', hex: COLOR_TOKENS.canvas, usage: 'Warm neutral workspace background' },
  { name: 'Surface', token: '--surface', hex: COLOR_TOKENS.surface, usage: 'Cards, tables, forms, drawers, topbar' },
  { name: 'Border', token: '--border', hex: COLOR_TOKENS.border, usage: '1px structural borders and dividers' },
  { name: 'Text primary', token: '--text-primary', hex: COLOR_TOKENS.textPrimary, usage: 'Headings and body copy on light' },
  { name: 'Text secondary', token: '--text-secondary', hex: COLOR_TOKENS.textSecondary, usage: 'Supporting copy on white (#566374 on canvas for AA)' },
  { name: 'Teal 500', token: '--teal-500', hex: COLOR_TOKENS.teal500, usage: 'Primary CTA fill and active sidebar indicator' },
  { name: 'Teal 600', token: '--teal-600', hex: COLOR_TOKENS.teal600, usage: 'Hover state and active tab rule (#0C7A6E for small text)' },
  { name: 'Amber 500', token: '--amber-500', hex: COLOR_TOKENS.amber500, usage: 'Expense series and warm editorial highlight' },
  { name: 'Success', token: '--success', hex: COLOR_TOKENS.success, usage: 'Positive deltas and healthy indicators' },
  { name: 'Warning', token: '--warning', hex: COLOR_TOKENS.warning, usage: 'Caution states and threshold alerts' },
  { name: 'Danger', token: '--danger', hex: COLOR_TOKENS.danger, usage: 'Real losses, errors, destructive actions' },
];

const DEMO_TREND = [
  { label: 'Oct 2026', revenue: 185000, expenses: 148000, profit: 37000 },
  { label: 'Nov 2026', revenue: 192000, expenses: 156000, profit: 36000 },
  { label: 'Dec 2026', revenue: 210000, expenses: 180200, profit: 29800 },
];

const DEMO_WATERFALL = [
  { label: 'Sales', amount: 210000, kind: 'start' as const },
  { label: 'Stock', amount: 98200, kind: 'subtract' as const },
  { label: 'Rent', amount: 42000, kind: 'subtract' as const },
  { label: 'Staff', amount: 40000, kind: 'subtract' as const },
  { label: 'Profit', amount: 29800, kind: 'total' as const },
];

const DEMO_COSTS = [
  { label: 'Stock & utilities', amount: 98200, sharePct: 46.8, note: 'Variable', tone: 'amber' as const },
  { label: 'Rent', amount: 42000, sharePct: 20.0, note: 'Fixed', tone: 'navy' as const },
  { label: 'Staff pay', amount: 40000, sharePct: 19.0, note: 'Fixed', tone: 'navy' as const },
];

const DEMO_POINTS = [
  { id: 'd1', name: 'Sample A', rating: 4.4, reviewCount: 280, priceTier: 'Mid-Range', distanceKm: 0.5 },
  { id: 'd2', name: 'Sample B', rating: 4.1, reviewCount: 120, priceTier: 'Budget', distanceKm: 0.8 },
  { id: 'd3', name: 'Sample C', rating: 4.7, reviewCount: 490, priceTier: 'Premium', distanceKm: 1.2 },
];

const DEMO_DONUT = [
  { label: 'Stock & utilities', amount: 98200, color: '#172538' },
  { label: 'Rent', amount: 42000, color: '#16B8A6' },
  { label: 'Staff pay', amount: 40000, color: '#D49A56' },
];

const DEMO_BARS = [
  { id: 'b1', label: 'Sample C', value: 4.7, valueLabel: '4.7 / 5', meta: '490 reviews · Premium', highlight: true },
  { id: 'b2', label: 'Sample A', value: 4.4, valueLabel: '4.4 / 5', meta: '280 reviews · Mid-Range' },
  { id: 'b3', label: 'Sample B', value: 4.1, valueLabel: '4.1 / 5', meta: '120 reviews · Budget' },
];

export const DesignSystemPage: React.FC<DesignSystemPageProps> = ({ onBack }) => {
  const [tab, setTab] = useState<'overview' | 'revenue' | 'expenses'>('overview');
  const [segment, setSegment] = useState<'monthly' | 'quarterly'>('monthly');
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [amount, setAmount] = useState('125000');

  return (
    <div className="min-h-screen bg-[#F5F6F2] text-[#17222D] text-left">
      <header className="bg-white border-b border-[#E3E8E3] sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo variant="dark" size="sm" />
            <span className="text-[13px] text-[#566374]">· Design system</span>
          </div>
          <Button variant="secondary" size="sm" onClick={onBack}>
            <ArrowLeft className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
            <span>Back to app</span>
          </Button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-16">
        <section className="space-y-3 border-b border-[#E3E8E3] pb-8">
          <p className="text-[11px] uppercase tracking-[0.06em] font-semibold text-[#0C7A6E]">
            LocalBiz AI · Foundations
          </p>
          <h1 className="type-page text-[#17222D]">Design system &amp; components</h1>
          <p className="text-[15px] text-[#566374] max-w-[65ch]">
            Three typefaces, an editorial-to-operational type scale, WCAG AA colours across dark
            marketing and warm light workspace environments, calm restrained motion, and six custom
            SVG charts.
          </p>
          <div className="pt-2 text-[13px] text-[#566374]">
            <span className="font-semibold text-[#17222D]">Tagline:</span> {BRAND_TAGLINE} ·{' '}
            <span className="font-semibold text-[#17222D]">Description:</span>{' '}
            {BRAND_DESCRIPTION_15}
          </div>
        </section>

        {/* Typography */}
        <section className="space-y-6">
          <h2 className="type-section text-[#17222D]">Three-font system &amp; type scale</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Object.values(FONT_FAMILIES).map((f) => (
              <div
                key={f.name}
                className="rounded-[16px] border border-[#E3E8E3] bg-white p-5 space-y-2"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[18px] font-semibold text-[#17222D]">{f.name}</span>
                  <span className="text-[12px] font-mono text-[#566374]">{f.cssVar}</span>
                </div>
                <p className="text-[13px] text-[#566374] leading-[1.5]">{f.role}</p>
                <p className="text-[12.5px] font-mono text-[#17222D]">
                  Weights: {f.weights.join(', ')}
                </p>
              </div>
            ))}
          </div>

          <DataTable
            caption="Typography scale"
            rows={[...TYPE_SCALE]}
            rowKey={(t) => t.role}
            columns={[
              { key: 'role', header: 'Role', render: (t) => <span className="font-semibold">{t.role}</span> },
              { key: 'cls', header: 'Class', render: (t) => `.${t.className}` },
              { key: 'font', header: 'Font', render: (t) => t.font },
              { key: 'size', header: 'Size', align: 'right', render: (t) => t.size },
              { key: 'weight', header: 'Weight', align: 'right', render: (t) => t.weight },
              { key: 'lh', header: 'Line height', align: 'right', render: (t) => t.lineHeight },
            ]}
          />

          <div className="bg-white border border-[#E3E8E3] rounded-[16px] p-6 space-y-3">
            <div className="type-kpi text-[#17222D] tabular-nums">₹1,25,000 · −₹6,200</div>
            <div className="type-page text-[#17222D]">Page title — Instrument Serif</div>
            <div className="type-section text-[#17222D]">Section heading — DM Sans semibold</div>
            <div className="type-lead text-[#17222D]">Lead — DM Sans medium</div>
            <div className="type-body text-[#17222D]">Body — DM Sans regular, 65ch max measure.</div>
            <div className="type-supporting text-[#566374]">Supporting — DM Sans 13px regular.</div>
            <div className="type-label text-[#566374]">Label — IBM Plex Mono 11px uppercase</div>
          </div>
        </section>

        {/* Colours */}
        <section className="space-y-6">
          <h2 className="type-section text-[#0C1420]">Colour palette &amp; WCAG AA audit</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {SWATCHES.map((s) => (
              <div key={s.token} className="bg-white border border-[#E3E8E3] rounded-[8px] overflow-hidden">
                <div className="h-12 border-b border-[#E3E8E3]" style={{ backgroundColor: s.hex }} />
                <div className="p-3.5 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[#0C1420]">{s.name}</span>
                    <span className="text-[13px] tabular-nums text-[#566374]">{s.hex}</span>
                  </div>
                  <p className="text-[13px] text-[#566374]">{s.usage}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-6 pt-2">
            {[
              'Sales / positive (Teal)',
              'Expenses (Amber)',
              'Baseline / profit (Navy)',
              'Secondary (Slate)',
              'Other (Soft slate)',
            ].map((label, i) => (
              <div key={label} className="flex items-center gap-2 text-[13px]">
                <span
                  className="w-3.5 h-3.5 rounded-[3px] shrink-0"
                  style={{ backgroundColor: CHART_SERIES[i] }}
                />
                <span className="text-[#17222D] font-medium">{label}</span>
                <span className="font-mono text-[12px] text-[#566374]">{CHART_SERIES[i]}</span>
              </div>
            ))}
          </div>

          <DataTable
            caption="WCAG AA contrast verification"
            rows={[...CONTRAST_AUDIT]}
            rowKey={(r) => r.pair}
            columns={[
              { key: 'pair', header: 'Combination', render: (r) => r.pair },
              {
                key: 'fg',
                header: 'Sample',
                render: (r) => (
                  <span
                    className="inline-block px-2 py-0.5 rounded-[4px] border border-[#E3E8E3] text-[13px] font-medium"
                    style={{ color: r.fg, backgroundColor: r.bg }}
                  >
                    {r.fg} on {r.bg}
                  </span>
                ),
              },
              { key: 'ratio', header: 'Ratio', align: 'right', render: (r) => r.ratio },
              {
                key: 'status',
                header: 'Result',
                render: (r) => <Badge variant={r.pass ? 'success' : 'danger'}>{r.pass ? 'AA pass' : 'Fail'}</Badge>,
              },
              { key: 'note', header: 'Note', render: (r) => ('note' in r && r.note ? r.note : '—') },
            ]}
          />
        </section>

        {/* Spacing, Motion & Surfaces */}
        <section className="space-y-6">
          <h2 className="type-section text-[#0C1420]">Spacing, motion &amp; surfaces</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-3">
              <h3 className="text-[15px] font-semibold text-[#0C1420]">8px spacing scale</h3>
              <div className="space-y-2">
                {SPACING_SCALE.map((px) => (
                  <div key={px} className="flex items-center gap-3 text-[13px]">
                    <span className="w-12 tabular-nums text-[#566374]">{px}px</span>
                    <div className="h-2.5 rounded-[2px] bg-[#172538]" style={{ width: `${px * 3}px` }} />
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-3">
              <h3 className="text-[15px] font-semibold text-[#0C1420]">Surface rules</h3>
              <div className="border-t border-b border-[#E3E8E3] divide-y divide-[#E3E8E3]">
                {SURFACE_TOKENS.map((s) => (
                  <div key={s.name} className="py-2.5 text-[13px]">
                    <span className="font-semibold text-[#0C1420]">{s.name}</span>{' '}
                    <span className="text-[#566374]">({s.className}) — {s.rule}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <DataTable
            caption="Motion duration tokens"
            rows={[...MOTION_TOKENS]}
            rowKey={(r) => r.name}
            columns={[
              { key: 'name', header: 'Tier', render: (r) => <span className="font-semibold">{r.name}</span> },
              { key: 'dur', header: 'Duration', render: (r) => r.duration },
              { key: 'curve', header: 'Easing', render: (r) => r.curve },
              { key: 'usage', header: 'Usage', render: (r) => r.usage },
            ]}
          />
        </section>

        {/* Four Custom SVG Charts (once each) */}
        <section className="space-y-8">
          <h2 className="type-section text-[#0C1420]">Custom SVG charts</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <ChartWrapper
              findingTitle="TrendLineChart — Expenses rose faster than sales"
              period="Oct – Dec 2026"
              source="Sample data"
              provenanceVariant="sample"
            >
              <TrendLineChart data={DEMO_TREND} height={210} showPeriodToggle={false} />
            </ChartWrapper>
            <ChartWrapper
              findingTitle="ProfitWaterfallChart — ₹2.1L sales to ₹29.8K profit"
              period="Dec 2026"
              source="Sample data"
              provenanceVariant="sample"
            >
              <ProfitWaterfallChart steps={DEMO_WATERFALL} height={210} />
            </ChartWrapper>
            <ChartWrapper
              findingTitle="CostShareChart — Stock is the largest cost"
              period="Dec 2026"
              source="Sample data"
              provenanceVariant="sample"
            >
              <CostShareChart items={DEMO_COSTS} />
            </ChartWrapper>
            <ChartWrapper
              findingTitle="CompetitorPositionMap — Price tier vs rating"
              period="In-area only"
              source="Sample data"
              provenanceVariant="sample"
            >
              <CompetitorPositionMap points={DEMO_POINTS} height={210} />
            </ChartWrapper>
            <ChartWrapper
              findingTitle="ExpenseDonutChart — Monthly expense mix"
              period="Dec 2026"
              source="Sample data"
              provenanceVariant="sample"
            >
              <ExpenseDonutChart slices={DEMO_DONUT} centerLabel="Expenses" />
            </ChartWrapper>
            <ChartWrapper
              findingTitle="HorizontalBarChart — Public rating comparison"
              period="In-area only"
              source="Sample data"
              provenanceVariant="sample"
            >
              <HorizontalBarChart items={DEMO_BARS} maxValue={5} ariaLabel="Sample rating comparison" />
            </ChartWrapper>
          </div>
        </section>

        {/* Core Components */}
        <section className="space-y-8">
          <h2 className="type-section text-[#0C1420]">Core components</h2>

          <div className="space-y-3 pt-4 border-t border-[#E3E8E3]">
            <h3 className="text-[15px] font-semibold text-[#0C1420]">Buttons</h3>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary">Primary CTA</Button>
              <Button variant="dark">Dark</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive">Destructive</Button>
              <Button variant="secondary" disabled>Disabled</Button>
              <div className="inline-flex rounded-[6px] bg-[#0C1420] px-2.5 py-1.5">
                <Button variant="outline-light" size="sm">Outline light</Button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-[#E3E8E3]">
            <Input label="Shop name" placeholder="e.g. Meera Sarees" hint="Shown on reports" />
            <CurrencyField label="Monthly sales" value={amount} onChange={setAmount} hint="Before expenses" />
            <Select
              label="Business type"
              options={[
                { value: 'clothing', label: 'Clothing shop' },
                { value: 'cafe', label: 'Restaurant or café' },
                { value: 'grocery', label: 'Grocery store' },
              ]}
            />
            <DateField label="Entry date" defaultValue="2026-12-17" error="Example validation message" />
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-4 border-t border-[#E3E8E3]">
            <Badge variant="entered" />
            <Badge variant="calculated" />
            <Badge variant="source">Google Places · 17 Dec 2026</Badge>
            <Badge variant="estimate" />
            <Badge variant="ai" />
            <Badge variant="sample" />
            <Badge variant="success">Healthy</Badge>
            <Badge variant="warning">Needs attention</Badge>
            <Badge variant="danger">At risk</Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <MetricTile label="Sales" value="₹2,40,000" delta={{ label: '+9.1%', direction: 'up' }} subtext="vs last month" provenance={{ variant: 'entered' }} />
            <MetricTile label="Expenses" value="₹1,96,000" delta={{ label: '+14.2%', direction: 'up', invertColor: true }} subtext="vs last month" provenance={{ variant: 'entered' }} />
            <MetricTile label="Profit" value="₹44,000" delta={{ label: '−8.3%', direction: 'down' }} subtext="vs last month" provenance={{ variant: 'calculated' }} valueTone="positive" />
            <MetricTile label="Profit margin" value="18.3%" deltaFallback="No previous month" provenance={{ variant: 'calculated' }} />
          </div>

          <Stepper
            steps={[
              { id: '1', label: 'Business profile', status: 'completed' },
              { id: '2', label: 'Add your numbers', status: 'completed' },
              { id: '3', label: 'Health score', status: 'current' },
              { id: '4', label: 'Competitors', status: 'locked' },
            ]}
          />

          <div className="space-y-4 pt-4 border-t border-[#E3E8E3]">
            <Tabs
              ariaLabel="Example tabs"
              activeId={tab}
              onChange={setTab}
              items={[
                { id: 'overview', label: 'Overview' },
                { id: 'revenue', label: 'Revenue', count: 12 },
                { id: 'expenses', label: 'Expenses', locked: true },
              ]}
            />
            <div className="flex flex-wrap items-center gap-3">
              <SegmentedControl
                ariaLabel="Period toggle"
                activeId={segment}
                onChange={setSegment}
                items={[
                  { id: 'monthly', label: 'Monthly' },
                  { id: 'quarterly', label: 'Quarterly' },
                ]}
              />
              <Button variant="secondary" size="sm" onClick={() => setModalOpen(true)}>Open modal</Button>
              <Button variant="secondary" size="sm" onClick={() => setDrawerOpen(true)}>Open drawer</Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setToastMsg('Saved your November numbers.');
                  setTimeout(() => setToastMsg(null), 3000);
                }}
              >
                Trigger toast
              </Button>
            </div>
          </div>

          <div className="border-t border-[#E3E8E3]">
            <InsightCard
              whatHappened="Sales rose ₹18,000, but profit fell ₹6,200 last month."
              whyAndAction="Higher stock purchases and weekend staff pay drove the drop. Check supplier bills before reordering."
              badge={{ variant: 'sample' }}
              actionLabel="Review expenses"
              onAction={() => setTab('expenses')}
              details={<p className="text-[13px] text-[#566374]">Expanded evidence stays hidden until requested.</p>}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <EmptyState
              title="No customer notes yet"
              description="Add five remarks customers shared in person or on WhatsApp to spot repeat issues."
              actionLabel="Add feedback"
              onAction={() => setToastMsg('Add feedback clicked')}
            />
            <ErrorState
              title="Could not load nearby competitors"
              reason="The directory service did not respond in time. Your saved numbers are safe."
              onRetry={() => setToastMsg('Retrying lookup')}
            />
          </div>

          <LockedStepCard
            title="Add one month of numbers to view profitability"
            reason="We need at least your monthly sales and expenses to calculate profit and break-even."
            actionLabel="Add your numbers"
            onAction={() => setToastMsg('Opening numbers form')}
          />

          <Skeleton className="h-10 w-64" />
        </section>
      </main>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Example dialog"
        description="Press Escape or click outside to close."
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="dark" onClick={() => setModalOpen(false)}>Confirm</Button>
          </>
        }
      >
        <p className="text-[15px] text-[#566374]">Flat surface, hairline rule, zero blur.</p>
      </Modal>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Example drawer"
        description="Used for business memory and competitor details."
      >
        <p className="text-[15px] text-[#566374]">Slide-over inspector on a solid white surface.</p>
      </Drawer>

      <Toast message={toastMsg} onDismiss={() => setToastMsg(null)} />
    </div>
  );
};
