import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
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
  Badge,
  Button,
  Card,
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
import {
  ConsultantContextEmblem,
  EmptyStateArtwork,
  FinancialCompositionGraphic,
  GrowthOpportunityDiagram,
  MarketLayersVisual,
  OnboardingConstellationGraphic,
  ReportPublicationSeal,
  SentimentNetworkGraphic,
} from './graphics/LocalBizVisuals';

interface DesignSystemPageProps {
  onBack: () => void;
}

const SWATCHES: Array<{ name: string; token: string; hex: string; usage: string }> = [
  { name: 'Midnight', token: '--color-midnight', hex: COLOR_TOKENS.midnight, usage: 'Primary navigation sidebar, dark bands' },
  { name: 'Navy', token: '--color-navy', hex: COLOR_TOKENS.navy, usage: 'Active sidebar surface, primary chart series' },
  { name: 'Background', token: '--color-bg', hex: COLOR_TOKENS.bg, usage: 'App canvas' },
  { name: 'Surface', token: '--color-surface', hex: COLOR_TOKENS.surface, usage: 'Cards, inputs, tables, top bar' },
  { name: 'Border', token: '--color-border', hex: COLOR_TOKENS.border, usage: '1px dividers and card strokes' },
  { name: 'Text primary', token: '--color-text-primary', hex: COLOR_TOKENS.textPrimary, usage: 'Headings and body copy' },
  { name: 'Text secondary', token: '--color-text-secondary', hex: COLOR_TOKENS.textSecondary, usage: 'Muted labels (WCAG AA darkened)' },
  { name: 'Teal (CTA fill)', token: '--color-teal', hex: COLOR_TOKENS.teal, usage: 'Single primary CTA per screen (with Midnight text)' },
  { name: 'Teal text', token: '--color-teal-text', hex: COLOR_TOKENS.tealText, usage: 'Links and teal text on light backgrounds' },
  { name: 'Lavender', token: '--color-lavender', hex: COLOR_TOKENS.lavender, usage: 'AI-related elements on dark only' },
  { name: 'Lavender text', token: '--color-lavender-text', hex: COLOR_TOKENS.lavenderText, usage: 'AI badge text on light surfaces' },
  { name: 'Amber', token: '--color-amber', hex: COLOR_TOKENS.amber, usage: 'Warning indicator fill only' },
  { name: 'Amber text', token: '--color-amber-text', hex: COLOR_TOKENS.amberText, usage: 'Warning text on light surfaces' },
  { name: 'Success', token: '--color-success', hex: COLOR_TOKENS.success, usage: 'Positive metric change / completed' },
  { name: 'Danger', token: '--color-danger', hex: COLOR_TOKENS.danger, usage: 'Deficit, error, destructive action' },
  { name: 'Info', token: '--color-info', hex: COLOR_TOKENS.info, usage: 'Source-attributed neutral metadata' },
];

export const DesignSystemPage: React.FC<DesignSystemPageProps> = ({ onBack }) => {
  const [tab, setTab] = useState<'overview' | 'revenue' | 'expenses'>('overview');
  const [segment, setSegment] = useState<'monthly' | 'quarterly'>('monthly');
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [amount, setAmount] = useState('125000');

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#171B24]">
      <header className="bg-white border-b border-[#E7E9EE] sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <BrandLogo variant="dark" size="sm" />
            <span className="text-[12px] text-[#575E6B] border-l border-[#E7E9EE] pl-4">
              Design system
            </span>
          </div>
          <Button variant="secondary" size="sm" onClick={onBack}>
            <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
            <span>Back to app</span>
          </Button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-12">
        <section className="space-y-2">
          <p className="type-annotation text-[#0B7A6F]">LocalBiz AI · Foundations</p>
          <h1 className="type-report text-[#10131B]">Design system &amp; components</h1>
          <p className="type-body text-[#575E6B] max-w-2xl">
            Three-font hierarchy, 15 semantic type styles, WCAG AA contrast tokens, disciplined
            motion curves, crisp 1px paper cards, selective Midnight stages, and original graphics.
          </p>
        </section>

        {/* Colours */}
        <section className="space-y-4">
          <h2 className="ds-section-title text-[#10131B]">Colour palette</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {SWATCHES.map((s) => (
              <Card key={s.token} padding="none" className="overflow-hidden">
                <div className="h-16 border-b border-[#E7E9EE]" style={{ backgroundColor: s.hex }} />
                <div className="p-4 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] font-semibold text-[#10131B]">{s.name}</span>
                    <span className="text-[12px] ds-num text-[#575E6B]">{s.hex}</span>
                  </div>
                  <p className="text-[12px] text-[#575E6B]">{s.usage}</p>
                </div>
              </Card>
            ))}
          </div>

          <h3 className="text-[16px] font-semibold text-[#10131B] pt-4">
            Colour-blind safe chart series (max 5)
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {['Revenue (Navy)', 'Profit (Teal)', 'Expenses (Amber)', 'Benchmark (Violet)', 'Comparison (Blue)'].map(
              (label, i) => (
                <Card key={label} padding="sm" className="flex items-center gap-3">
                  <span
                    className="w-6 h-6 rounded-[8px] shrink-0"
                    style={{ backgroundColor: CHART_SERIES[i] }}
                  />
                  <div className="min-w-0">
                    <div className="text-[12px] font-semibold text-[#10131B] truncate">{label}</div>
                    <div className="text-[12px] ds-num text-[#575E6B]">{CHART_SERIES[i]}</div>
                  </div>
                </Card>
              )
            )}
          </div>
        </section>

        {/* Contrast audit */}
        <section className="space-y-4">
          <h2 className="ds-section-title text-[#10131B]">WCAG AA contrast verification</h2>
          <DataTable
            columns={[
              { key: 'pair', header: 'Combination', render: (r) => r.pair },
              {
                key: 'fg',
                header: 'Sample',
                render: (r) => (
                  <span
                    className="inline-block px-2.5 py-1 rounded-[8px] border border-[#E7E9EE] text-[12px] font-semibold"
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
                render: (r) => (
                  <Badge variant={r.pass ? 'success' : 'danger'}>{r.pass ? 'AA pass' : 'Fail'}</Badge>
                ),
              },
              {
                key: 'note',
                header: 'Note',
                render: (r) => ('note' in r && r.note ? r.note : '—'),
              },
            ]}
            rows={[...CONTRAST_AUDIT]}
            rowKey={(r) => r.pair}
          />
        </section>

        {/* Typography */}
        <section className="space-y-4">
          <h2 className="type-section text-[#10131B]">Three-font system &amp; 15-style scale</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {Object.values(FONT_FAMILIES).map((f) => (
              <Card key={f.name} padding="md" className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="type-card text-[#10131B]">{f.name}</span>
                  <span className="type-meta text-[#575E6B]">{f.cssVar}</span>
                </div>
                <p className="text-[13px] text-[#575E6B] leading-[1.5]">{f.role}</p>
                <div className="text-[12px] text-[#171B24] pt-1 border-t border-[#E7E9EE]">
                  Weights: {f.weights.join(', ')}
                </div>
              </Card>
            ))}
          </div>

          <Card padding="none">
            <div className="divide-y divide-[#E7E9EE]">
              {TYPE_SCALE.map((t) => (
                <div key={t.role} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-semibold text-[#10131B]">{t.role}</span>
                      <span className="text-[11.5px] text-[#0B7A6F] bg-[#E6F8F5] px-2 py-0.5 rounded-[6px] font-medium">
                        .{t.className}
                      </span>
                    </div>
                    <div className="text-[12px] text-[#575E6B] mt-0.5">
                      {t.font} · {t.size} · weight {t.weight} · line-height {t.lineHeight}
                    </div>
                  </div>
                  <div className="text-[12px] tabular-nums text-[#575E6B]">tracking {t.tracking}</div>
                </div>
              ))}
            </div>
          </Card>
          <Card padding="md" className="space-y-3">
            <div className="type-hero text-[#10131B]">Clarity for local shops.</div>
            <div className="type-report text-[#10131B]">Report masthead — Instrument Serif</div>
            <div className="type-page text-[#10131B]">Page heading — Manrope semibold</div>
            <div className="type-section text-[#10131B]">Section heading — Manrope semibold</div>
            <div className="type-subsection text-[#10131B]">Subsection heading — Manrope 17px</div>
            <div className="type-card text-[#10131B]">Card title — Manrope 15px</div>
            <div className="type-kpi text-[#10131B]">₹1,25,000 · ₹2.4Cr (tabular)</div>
            <div className="type-figure text-[#10131B]">18.3% secondary figure</div>
            <div className="type-body text-[#171B24]">Body reading — Inter 15px regular, line-height 1.60.</div>
            <div className="type-supporting text-[#575E6B]">Supporting text — Inter 14px regular, line-height 1.50.</div>
            <div className="type-meta text-[#575E6B]">Metadata / caption — Inter 12px medium.</div>
            <div className="type-annotation text-[#575E6B]">Annotation / kicker — Manrope 12px uppercase</div>
          </Card>
        </section>

        {/* Motion & Surfaces */}
        <section className="space-y-4">
          <h2 className="type-section text-[#10131B]">Motion timing &amp; surfaces</h2>
          <DataTable
            caption="Motion duration and easing tokens"
            rows={[...MOTION_TOKENS]}
            rowKey={(r) => r.name}
            columns={[
              { key: 'name', header: 'Tier', render: (r) => <span className="font-semibold text-[#10131B]">{r.name}</span> },
              { key: 'dur', header: 'Duration', render: (r) => <span className="tabular-nums">{r.duration} ({r.range})</span> },
              { key: 'curve', header: 'Easing', render: (r) => <span className="text-[12px] text-[#575E6B]">{r.curve}</span> },
              { key: 'usage', header: 'Usage', render: (r) => r.usage },
            ]}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {SURFACE_TOKENS.map((s) => (
              <Card key={s.name} padding="md" className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="type-card text-[#10131B]">{s.name}</span>
                  <span className="text-[11px] text-[#575E6B] bg-[#F5F6F8] px-2 py-0.5 rounded-[6px] border border-[#E7E9EE]">
                    {s.className}
                  </span>
                </div>
                <p className="text-[12.5px] text-[#575E6B] leading-[1.5]">{s.rule}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Spacing & Radii */}
        <section className="space-y-4">
          <h2 className="ds-section-title text-[#10131B]">Spacing, radii &amp; elevation</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card padding="md" className="space-y-3">
              <div className="text-[14px] font-semibold text-[#10131B]">4px spacing scale</div>
              <div className="space-y-2">
                {SPACING_SCALE.map((px) => (
                  <div key={px} className="flex items-center gap-3">
                    <span className="w-12 text-[12px] ds-num text-[#575E6B]">{px}px</span>
                    <div className="h-3 rounded-[4px] bg-[#18243A]" style={{ width: `${px * 3}px` }} />
                  </div>
                ))}
              </div>
            </Card>
            <Card padding="md" className="space-y-4">
              <div className="text-[14px] font-semibold text-[#10131B]">Shape &amp; shadow rules</div>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-[12px] border border-[#E7E9EE] bg-white ds-elevation-sm">
                  <div className="text-[12px] font-semibold">Card radius</div>
                  <div className="text-[12px] text-[#575E6B]">12px · shadow-sm</div>
                </div>
                <div className="p-4 rounded-[8px] border border-[#E7E9EE] bg-white ds-elevation-md">
                  <div className="text-[12px] font-semibold">Control radius</div>
                  <div className="text-[12px] text-[#575E6B]">8px · shadow-md</div>
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* Buttons */}
        <section className="space-y-4">
          <h2 className="ds-section-title text-[#10131B]">Buttons</h2>
          <Card padding="md" className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary">Primary CTA (1 per screen)</Button>
              <Button variant="dark">Dark</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive">Destructive</Button>
              <Button variant="secondary" loading>
                Loading
              </Button>
              <Button variant="secondary" disabled>
                Disabled
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#E7E9EE]">
              <Button variant="secondary" size="sm">
                Small
              </Button>
              <Button variant="secondary" size="md">
                Medium
              </Button>
              <Button variant="secondary" size="lg">
                Large
              </Button>
              <div className="inline-flex items-center gap-2 rounded-[8px] bg-[#10131B] px-3 py-2">
                <Button variant="outline-light" size="sm">
                  Outline light
                </Button>
              </div>
            </div>
          </Card>
        </section>

        {/* Inputs */}
        <section className="space-y-4">
          <h2 className="ds-section-title text-[#10131B]">Form controls</h2>
          <Card padding="md" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Input label="Shop name" placeholder="e.g. Meera Sarees" hint="Shown on reports" />
            <CurrencyField
              label="Monthly revenue"
              value={amount}
              onChange={setAmount}
              hint="Before expenses"
            />
            <Select
              label="Business type"
              options={[
                { value: 'clothing', label: 'Clothing shop' },
                { value: 'cafe', label: 'Restaurant or café' },
                { value: 'grocery', label: 'Grocery store' },
              ]}
            />
            <DateField label="Entry date" defaultValue="2026-12-17" error="Example validation message" />
          </Card>
        </section>

        {/* Badges */}
        <section className="space-y-4">
          <h2 className="ds-section-title text-[#10131B]">Provenance &amp; status badges</h2>
          <Card padding="md" className="flex flex-wrap items-center gap-2">
            <Badge variant="entered" />
            <Badge variant="calculated" />
            <Badge variant="source">From Google Places, 17 Dec 2026</Badge>
            <Badge variant="estimate" />
            <Badge variant="ai" />
            <Badge variant="sample" />
            <Badge variant="success">Healthy</Badge>
            <Badge variant="warning">Needs attention</Badge>
            <Badge variant="danger">At risk</Badge>
            <Badge variant="info">Info</Badge>
            <Badge variant="neutral">Neutral</Badge>
          </Card>
        </section>

        {/* Metric tiles & Stepper */}
        <section className="space-y-4">
          <h2 className="ds-section-title text-[#10131B]">Metric tiles &amp; first-run stepper</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricTile
              label="Revenue"
              value="₹2,40,000"
              glossaryKey="revenue"
              delta={{ label: '+9.1%', direction: 'up' }}
              subtext="vs last month"
              provenance={{ variant: 'entered' }}
            />
            <MetricTile
              label="Expenses"
              value="₹1,96,000"
              glossaryKey="expenses"
              delta={{ label: '+14.2%', direction: 'up', invertColor: true }}
              subtext="vs last month"
              provenance={{ variant: 'entered' }}
            />
            <MetricTile
              label="Profit"
              value="₹44,000"
              glossaryKey="profit"
              delta={{ label: '-8.3%', direction: 'down' }}
              subtext="vs last month"
              provenance={{ variant: 'calculated' }}
              valueTone="positive"
            />
            <MetricTile
              label="Profit margin"
              value="18.3%"
              glossaryKey="profitMargin"
              deltaFallback="No previous month"
              provenance={{ variant: 'calculated' }}
            />
          </div>
          <Stepper
            steps={[
              { id: '1', label: 'Business profile', status: 'completed' },
              { id: '2', label: 'Add your numbers', status: 'completed' },
              { id: '3', label: 'See your health score', status: 'current' },
              { id: '4', label: 'Meet your competitors', status: 'locked' },
              { id: '5', label: 'Take your first action', status: 'locked' },
            ]}
          />
        </section>

        {/* Tabs, InsightCard, ChartWrapper */}
        <section className="space-y-4">
          <h2 className="ds-section-title text-[#10131B]">Tabs, insight cards &amp; overlays</h2>
          <Card padding="md" className="space-y-4">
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
            <SegmentedControl
              ariaLabel="Period toggle"
              activeId={segment}
              onChange={setSegment}
              items={[
                { id: 'monthly', label: 'Monthly' },
                { id: 'quarterly', label: 'Quarterly' },
              ]}
            />
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <Button variant="secondary" onClick={() => setModalOpen(true)}>
                Open modal
              </Button>
              <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
                Open drawer
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setToastMsg('Saved your November numbers.');
                  setTimeout(() => setToastMsg(null), 3000);
                }}
              >
                Trigger toast
              </Button>
            </div>
          </Card>

          <InsightCard
            whatHappened="Sales rose ₹18,000, but profit fell ₹6,200 last month."
            whyAndAction="Likely cause: higher stock purchases and weekend staff pay. Check supplier bills before buying more inventory."
            badge={{ variant: 'sample' }}
            actionLabel="Review expenses"
            onAction={() => setTab('expenses')}
            details={
              <p className="text-[14px] text-[#575E6B]">
                Expanded evidence goes here so the default view stays scannable at two lines.
              </p>
            }
          />

          <ChartWrapper
            findingTitle="Expenses grew faster than revenue over the last 3 months"
            period="Oct 2026 – Dec 2026"
            source="Sample data"
            provenanceVariant="sample"
            footnote="Chart titles always state the finding, never a generic label."
          >
            <Skeleton className="h-32 w-full" />
          </ChartWrapper>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <EmptyState
              illustration={<EmptyStateArtwork />}
              title="No customer notes yet"
              description="Add five remarks customers shared in person or on WhatsApp to spot recurring issues."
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
        </section>

        {/* Original graphics library */}
        <section className="space-y-4">
          <h2 className="type-section text-[#10131B]">Original graphics library</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card padding="md" className="space-y-3">
              <div className="type-meta text-[#575E6B]">Market layers diagram</div>
              <MarketLayersVisual activeLayer={1} />
            </Card>
            <Card padding="md" className="space-y-3">
              <div className="type-meta text-[#575E6B]">Financial composition</div>
              <FinancialCompositionGraphic
                revenue={240000}
                fixedCosts={96000}
                variableCosts={98000}
                surplus={46000}
              />
            </Card>
            <Card padding="md" className="space-y-3">
              <div className="type-meta text-[#575E6B]">Sentiment balance</div>
              <SentimentNetworkGraphic positive={14} neutral={5} negative={3} />
            </Card>
            <Card padding="md" className="space-y-3">
              <div className="type-meta text-[#575E6B]">Onboarding constellation</div>
              <OnboardingConstellationGraphic />
            </Card>
            <Card padding="md" className="space-y-3">
              <div className="type-meta text-[#575E6B]">Growth opportunity flow</div>
              <GrowthOpportunityDiagram />
            </Card>
            <Card padding="md" className="space-y-3">
              <div className="type-meta text-[#575E6B]">Emblems &amp; empty state</div>
              <div className="flex items-center gap-4 pt-2">
                <ReportPublicationSeal className="w-12 h-12" />
                <ConsultantContextEmblem className="w-10 h-10" />
                <EmptyStateArtwork className="w-24" />
              </div>
            </Card>
          </div>
        </section>
      </main>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Example modal dialog"
        description="Press Escape or click outside to close."
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="dark" onClick={() => setModalOpen(false)}>
              Confirm
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-[#575E6B]">
          Modal content uses the same 12px radius, 1px hairline border, and single shadow level.
        </p>
      </Modal>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Example slide-over drawer"
        description="Used for business memory and secondary inspectors."
      >
        <p className="text-[14px] text-[#575E6B]">
          Drawers keep users on their current screen while inspecting detailed history.
        </p>
      </Drawer>

      <Toast message={toastMsg} onDismiss={() => setToastMsg(null)} />
    </div>
  );
};
