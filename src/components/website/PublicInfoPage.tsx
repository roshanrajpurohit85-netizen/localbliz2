import React, { useState } from 'react';
import { CheckCircle2, LogIn } from 'lucide-react';
import { SAAS_PLAN_LIST, PlanId } from '../../config/plans';
import { submitCommercialLead } from '../../services/firestoreSaasService';
import { Badge, Button, Card, ErrorState, Input, Textarea } from '../ds';
import { PublicFooter } from './PublicFooter';
import { PublicHeader } from './PublicHeader';

interface PublicInfoPageProps {
  kind: 'pricing' | 'contact' | 'privacy' | 'terms' | 'data-sources' | 'signin';
  isAuthenticated: boolean;
  hasSavedProfile: boolean;
  currentPlanId?: PlanId;
  userEmail?: string | null;
  authError?: string | null;
  onGoogleSignIn: () => Promise<void> | void;
  onNavigatePath: (path: string) => void;
  onStartQuickSetup: () => void;
  onOpenWorkspace: () => void;
  onLoadSampleDemo: () => void;
}

export const PublicInfoPage: React.FC<PublicInfoPageProps> = ({
  kind,
  isAuthenticated,
  hasSavedProfile,
  currentPlanId = 'free',
  userEmail,
  authError,
  onGoogleSignIn,
  onNavigatePath,
  onStartQuickSetup,
  onOpenWorkspace,
  onLoadSampleDemo,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState(userEmail || '');
  const [businessName, setBusinessName] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [sendErr, setSendErr] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    setSending(true);
    setSendErr(null);
    try {
      await submitCommercialLead({
        type: 'contact',
        name: name.trim(),
        email: email.trim(),
        businessName: businessName.trim() || undefined,
        message: message.trim() || undefined,
      });
      setSent(true);
    } catch (err) {
      setSendErr(
        err instanceof Error
          ? err.message
          : 'Could not send your message right now. Please try again shortly.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#171B24] flex flex-col">
      <PublicHeader
        isAuthenticated={isAuthenticated}
        hasSavedProfile={hasSavedProfile}
        onNavigatePath={onNavigatePath}
        onStart={onStartQuickSetup}
        onOpenWorkspace={onOpenWorkspace}
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-12 text-left space-y-8">
        {kind === 'signin' && (
          <div className="max-w-md mx-auto">
            <Card padding="lg" className="space-y-5">
              <div className="space-y-1.5">
                <p className="ds-label text-[#0B7A6F]">Account</p>
                <h1 className="ds-page-title text-[#10131B]">Sign in to LocalBiz AI</h1>
                <p className="text-[14px] text-[#575E6B]">
                  Sign in with Google to save your shop’s numbers safely across devices, run AI
                  explanations, and sync monthly records.
                </p>
              </div>

              {authError && <ErrorState title="Sign-in did not complete" reason={authError} />}

              {isAuthenticated ? (
                <div className="space-y-3">
                  <p className="text-[14px] text-[#067647] font-medium">
                    Signed in as {userEmail || 'your Google account'}.
                  </p>
                  <Button variant="primary" fullWidth onClick={onOpenWorkspace}>
                    Open workspace
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    loading={signingIn}
                    onClick={async () => {
                      setSigningIn(true);
                      try {
                        await onGoogleSignIn();
                      } finally {
                        setSigningIn(false);
                      }
                    }}
                  >
                    {!signingIn && <LogIn className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />}
                    <span>Continue with Google</span>
                  </Button>
                  <Button variant="secondary" fullWidth onClick={onStartQuickSetup}>
                    Try without an account first
                  </Button>
                  <Button variant="ghost" fullWidth onClick={onLoadSampleDemo}>
                    View sample shop
                  </Button>
                </div>
              )}

              <p className="text-[12px] text-[#575E6B] pt-2 border-t border-[#E7E9EE]">
                Guest workspaces stay in this browser until you sign in. By continuing, you agree to
                our{' '}
                <button
                  type="button"
                  onClick={() => onNavigatePath('/terms')}
                  className="text-[#0B7A6F] underline cursor-pointer"
                >
                  terms
                </button>{' '}
                and{' '}
                <button
                  type="button"
                  onClick={() => onNavigatePath('/privacy')}
                  className="text-[#0B7A6F] underline cursor-pointer"
                >
                  privacy policy
                </button>
                .
              </p>
            </Card>
          </div>
        )}

        {kind === 'pricing' && (
          <>
            <div className="space-y-2 max-w-2xl">
              <p className="ds-label text-[#0B7A6F]">Pricing</p>
              <h1 className="ds-page-title text-[#10131B]">Simple plans, free during beta</h1>
              <p className="text-[14px] text-[#575E6B]">
                Every independent shop can start on the Explore free tier without entering payment
                details. Paid plans are activated only on request after reviewing your usage.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {SAAS_PLAN_LIST.map((plan) => {
                const isCurrent = isAuthenticated && currentPlanId === plan.id;
                return (
                  <Card key={plan.id} padding="md" className="h-full flex flex-col justify-between gap-6">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-[16px] font-semibold text-[#10131B]">{plan.name}</h2>
                        {isCurrent ? (
                          <Badge variant="success">Current plan</Badge>
                        ) : (
                          <Badge variant={plan.id === 'free' ? 'calculated' : 'neutral'}>
                            {plan.badge}
                          </Badge>
                        )}
                      </div>
                      <div className="ds-metric-lg text-[#10131B]">
                        {plan.monthlyPriceInr === 0
                          ? '₹0'
                          : `₹${plan.monthlyPriceInr.toLocaleString('en-IN')}`}
                        <span className="text-[14px] font-normal text-[#575E6B]"> / month</span>
                      </div>
                      <p className="text-[12px] text-[#575E6B]">{plan.pricingNote}</p>
                      <p className="text-[14px] text-[#171B24]">{plan.tagline}</p>
                      <ul className="space-y-2 pt-3 border-t border-[#E7E9EE] text-[14px] text-[#171B24]">
                        {plan.highlights.map((h) => (
                          <li key={h}>· {h}</li>
                        ))}
                      </ul>
                    </div>
                    <Button
                      variant={plan.id === 'free' ? 'primary' : 'secondary'}
                      fullWidth
                      onClick={() =>
                        plan.id === 'free' ? onStartQuickSetup() : onNavigatePath('/contact')
                      }
                    >
                      {plan.id === 'free' ? 'Start free' : 'Request access'}
                    </Button>
                  </Card>
                );
              })}
            </div>
          </>
        )}

        {kind === 'contact' && (
          <div className="max-w-xl space-y-6">
            <div className="space-y-2">
              <p className="ds-label text-[#0B7A6F]">Contact</p>
              <h1 className="ds-page-title text-[#10131B]">Talk to the LocalBiz AI team</h1>
              <p className="text-[14px] text-[#575E6B]">
                Questions about setting up your shop, multi-branch access, or data privacy? Send a
                note below.
              </p>
            </div>
            {sent ? (
              <Card padding="lg" className="space-y-3">
                <div className="inline-flex items-center gap-2 text-[#067647] font-semibold">
                  <CheckCircle2 className="w-5 h-5" strokeWidth={1.75} />
                  <span>Message received</span>
                </div>
                <p className="text-[14px] text-[#575E6B]">
                  Thank you, {name}. We saved your note and will reply to {email}.
                </p>
              </Card>
            ) : (
              <Card padding="lg">
                <form onSubmit={handleContactSubmit} className="space-y-4">
                  <Input label="Your name" required value={name} onChange={(e) => setName(e.target.value)} />
                  <Input
                    label="Email address"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <Input
                    label="Business name (optional)"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                  />
                  <Textarea
                    label="How can we help?"
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                  {sendErr && <ErrorState title="Could not send message" reason={sendErr} />}
                  <Button type="submit" variant="primary" loading={sending}>
                    Send message
                  </Button>
                </form>
              </Card>
            )}
          </div>
        )}

        {kind === 'data-sources' && (
          <div className="max-w-3xl space-y-6">
            <div className="space-y-2">
              <p className="ds-label text-[#0B7A6F]">Transparency</p>
              <h1 className="ds-page-title text-[#10131B]">Data sources &amp; methodology</h1>
              <p className="text-[14px] text-[#575E6B]">
                Every figure inside LocalBiz AI is labelled with its origin. When a number cannot be
                verified, we leave it blank and explain how you can check it yourself.
              </p>
            </div>
            <Card padding="lg" className="space-y-5 text-[14px] text-[#171B24]">
              <section className="space-y-1.5">
                <h2 className="text-[16px] font-semibold text-[#10131B]">1. Your entered records</h2>
                <p className="text-[#575E6B]">
                  Sales, operating expenses, rent, staff pay, marketing spend, monthly KPI rows,
                  ledger entries, and customer feedback notes typed or uploaded by you are badged{' '}
                  <strong>Entered by you</strong>.
                </p>
              </section>
              <section className="space-y-1.5 pt-4 border-t border-[#E7E9EE]">
                <h2 className="text-[16px] font-semibold text-[#10131B]">2. Deterministic calculations</h2>
                <p className="text-[#575E6B]">
                  Profit, operating margin, expense share, break-even estimate, revenue per staff,
                  and the 0–100 health score are calculated with fixed TypeScript formulas—never
                  generated by a language model. Missing inputs are excluded rather than replaced
                  with guesses. Badged <strong>Calculated</strong>.
                </p>
              </section>
              <section className="space-y-1.5 pt-4 border-t border-[#E7E9EE]">
                <h2 className="text-[16px] font-semibold text-[#10131B]">3. Public directory lookups</h2>
                <p className="text-[#575E6B]">
                  When you search nearby competitors, LocalBiz AI queries public listing services
                  (Google Places / Maps when configured, and OpenStreetMap Overpass for open street
                  data). Each row shows the source and date accessed. Google Maps review text is
                  kept strictly in your current browser session and is never stored or sent to AI
                  models.
                </p>
              </section>
              <section className="space-y-1.5 pt-4 border-t border-[#E7E9EE]">
                <h2 className="text-[16px] font-semibold text-[#10131B]">4. AI explanations</h2>
                <p className="text-[#575E6B]">
                  Plain-English summaries and answers in the Assistant are labelled{' '}
                  <strong>AI explanation</strong> and list which of your records were inspected.
                </p>
              </section>
              <section className="space-y-1.5 pt-4 border-t border-[#E7E9EE]">
                <h2 className="text-[16px] font-semibold text-[#10131B]">5. What we never invent</h2>
                <p className="text-[#575E6B]">
                  Private competitor revenue, exact neighbourhood market size, CAGR forecasts,
                  supplier wholesale quotes, or unlisted offline shop counts. Where published data
                  is unavailable, reports state this explicitly.
                </p>
              </section>
            </Card>
          </div>
        )}

        {kind === 'privacy' && (
          <div className="max-w-3xl space-y-6">
            <div className="space-y-2">
              <p className="ds-label text-[#0B7A6F]">Legal</p>
              <h1 className="ds-page-title text-[#10131B]">Privacy policy</h1>
              <p className="text-[12px] text-[#575E6B]">Last updated: December 2026</p>
            </div>
            <Card padding="lg" className="space-y-4 text-[14px] text-[#575E6B]">
              <p>
                <strong className="text-[#10131B]">Local-first guest mode:</strong> If you use
                LocalBiz AI without signing in, your business profile, monthly figures, and notes
                are stored strictly in your own browser&apos;s local storage.
              </p>
              <p>
                <strong className="text-[#10131B]">Cloud storage when signed in:</strong> Signing in
                with Google stores your workspace in Firebase Firestore under your authenticated
                user ID. Database security rules prevent any other user from reading or modifying
                your business records.
              </p>
              <p>
                <strong className="text-[#10131B]">Google Maps content:</strong> Verbatim review
                snippets retrieved during competitor lookup stay in browser memory for your current
                session only. They are stripped before saving and are never forwarded to language
                models.
              </p>
              <p>
                <strong className="text-[#10131B]">Your rights:</strong> You can export a JSON copy
                of your workspace or delete all saved data at any time from Settings → Account.
              </p>
            </Card>
          </div>
        )}

        {kind === 'terms' && (
          <div className="max-w-3xl space-y-6">
            <div className="space-y-2">
              <p className="ds-label text-[#0B7A6F]">Legal</p>
              <h1 className="ds-page-title text-[#10131B]">Terms of use</h1>
              <p className="text-[12px] text-[#575E6B]">Last updated: December 2026</p>
            </div>
            <Card padding="lg" className="space-y-4 text-[14px] text-[#575E6B]">
              <p>
                <strong className="text-[#10131B]">Decision-support tool only:</strong> LocalBiz AI
                organises the figures you enter and provides plain-English operational guidance. It
                is not a chartered accountant, tax advisor, legal counsel, or audited financial
                statement.
              </p>
              <p>
                <strong className="text-[#10131B]">Accuracy of inputs:</strong> Calculations depend
                on the numbers you provide. Operating profit shown in the app does not deduct GST,
                income tax, depreciation, or loan EMIs unless you include them in expenses.
              </p>
              <p>
                <strong className="text-[#10131B]">Acceptable use:</strong> Do not upload
                third-party personal data without permission or attempt to automate scraping of
                external directory endpoints.
              </p>
            </Card>
          </div>
        )}
      </main>

      <PublicFooter onNavigatePath={onNavigatePath} />
    </div>
  );
};
