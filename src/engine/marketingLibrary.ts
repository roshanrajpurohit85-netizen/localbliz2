import {
  BusinessCategory,
  BusinessProfile,
  FinancialMetrics,
  MarketingRecommendation,
  MarketingStrategySuite,
} from '../types/business';

type MarketingTemplate = Omit<MarketingRecommendation, 'timeline'> & { timeline?: string };

const INDUSTRY_TEMPLATES: Record<BusinessCategory, MarketingTemplate[]> = {
  'Clothing and fashion': [
    {
      id: 'mkt-cloth-insta',
      title: 'Weekly Instagram Styling & Outfit Reels Showcase',
      whyItMatters:
        'Apparel shoppers evaluate fit, fabric drape, and styling ideas visually before visiting a store.',
      implementationSteps: [
        'Film 2–3 short 15-second Reels weekly showing 3 ways to style a featured garment.',
        'Include size availability, price range, and location tags in every caption.',
        'Pin a bio highlight covering store timings, directions, and WhatsApp inquiry link.',
      ],
      estimatedEffort: 'Medium',
      suggestedBudgetRange: '₹0 – ₹3,000 / month',
      requiredResources: 'Smartphone camera, natural storefront light, 2 hrs/week',
      expectedOutcome: 'Higher profile engagement and pre-qualified walk-in store visits.',
      kpiToMonitor: 'Instagram profile visits & DM/WhatsApp inquiries per week',
      priorityLevel: 'High',
      matchedContext: 'Tailored for Clothing and fashion visual discovery',
    },
    {
      id: 'mkt-cloth-wa',
      title: 'WhatsApp Business Catalogue & New-Arrival Broadcasts',
      whyItMatters:
        'Turns one-time festive or weekend shoppers into recurring buyers at near-zero media cost.',
      implementationSteps: [
        'Organize WhatsApp Business Catalog into Casual, Festive, and Accessories collections.',
        'Invite checkout customers to join an opt-in "Early Stock Preview" broadcast list.',
        'Send concise bi-weekly updates with clear pricing and hold-for-pickup options.',
      ],
      estimatedEffort: 'Low',
      suggestedBudgetRange: '₹0 – ₹1,000 / month',
      requiredResources: 'WhatsApp Business app, checkout opt-in register',
      expectedOutcome: 'Measurable repeat purchases from past buyers during seasonal drops.',
      kpiToMonitor: 'Repeat customer orders originating from WhatsApp inquiries',
      priorityLevel: 'High',
      matchedContext: 'Directly improves customer retention',
    },
    {
      id: 'mkt-cloth-seasonal',
      title: 'Complete-Look Capsule Bundles & Seasonal Campaigns',
      whyItMatters:
        'Bundling lifts average transaction value and moves seasonal stock without blanket margin-cutting.',
      implementationSteps: [
        'Create 3 pre-styled outfit bundles with a modest 8–10% bundle advantage.',
        'Display bundled looks prominently on mannequins and Instagram carousels.',
      ],
      estimatedEffort: 'Medium',
      suggestedBudgetRange: '₹1,500 – ₹5,000 / campaign',
      requiredResources: 'In-store display signage & curated inventory pairing',
      expectedOutcome: 'Higher items per bill and healthier seasonal inventory turnover.',
      kpiToMonitor: 'Average Transaction Value (ATV) and bundle units sold',
      priorityLevel: 'Medium',
      matchedContext: 'Expands revenue per walk-in customer',
    },
  ],
  'Restaurant and cafe': [
    {
      id: 'mkt-food-gbp',
      title: 'Local Discovery & Google Maps Menu Optimisation',
      whyItMatters:
        'Local diners search "cafe/restaurant near me" with immediate intent; rich photos and review replies drive walk-ins.',
      implementationSteps: [
        'Upload 15+ natural-light photos of signature dishes, seating, and menu boards.',
        'Keep timings, dining options, and pricing current on Google Business Profile.',
        'Respond to every guest review within 48 hours.',
      ],
      estimatedEffort: 'Low',
      suggestedBudgetRange: '₹0',
      requiredResources: 'Verified Google Business Profile, smartphone photography',
      expectedOutcome: 'Increased Google Maps direction requests and direct table walk-ins.',
      kpiToMonitor: 'Monthly Google Maps direction clicks & direct phone calls',
      priorityLevel: 'High',
      matchedContext: 'High-ROI local hospitality discovery',
    },
    {
      id: 'mkt-food-weekday',
      title: 'Weekday Off-Peak Combo & Direct Ordering Push',
      whyItMatters:
        'Kitchen and rent run 7 days a week; lifting mid-week occupancy improves margin and reduces aggregator commission leakage.',
      implementationSteps: [
        'Introduce 2–3 fast-prep weekday combos priced for nearby offices or students.',
        'Insert a "10% privilege on direct WhatsApp/takeaway re-orders" slip inside delivery bags.',
      ],
      estimatedEffort: 'Medium',
      suggestedBudgetRange: '₹1,000 – ₹3,500 / month',
      requiredResources: 'Printed bag inserts, menu combo pricing',
      expectedOutcome: 'Higher Tuesday–Thursday ticket volume and lower third-party commission share.',
      kpiToMonitor: 'Weekday order count & share of direct vs aggregator orders',
      priorityLevel: 'High',
      matchedContext: 'Addresses fixed overhead and aggregator fees',
    },
  ],
  'Grocery and retail': [
    {
      id: 'mkt-groc-wa',
      title: 'Neighborhood WhatsApp Express Ordering & Scheduled Delivery',
      whyItMatters:
        'Competes with quick-commerce apps by offering familiar neighborhood trust and zero platform fees.',
      implementationSteps: [
        'Display a counter and storefront QR code labeled "Send Your List on WhatsApp".',
        'Guarantee two predictable daily neighborhood delivery windows.',
      ],
      estimatedEffort: 'Low',
      suggestedBudgetRange: '₹500 – ₹1,500 / month',
      requiredResources: 'Printed QR standees, dedicated delivery bicycle/staff slot',
      expectedOutcome: 'Higher monthly order frequency from nearby apartment households.',
      kpiToMonitor: 'Weekly WhatsApp basket orders & average household spend',
      priorityLevel: 'High',
      matchedContext: 'Protects recurring household retail share',
    },
    {
      id: 'mkt-groc-monthly',
      title: 'First-Week Monthly Ration Bundles & Spend Milestones',
      whyItMatters:
        'Secures bulk household staple spending in the first 10 days of each month before families split purchases.',
      implementationSteps: [
        'Design 3 tiered monthly staple kits with transparent savings.',
        'Offer a complimentary staple or 3% credit once a household crosses a monthly spend milestone.',
      ],
      estimatedEffort: 'Medium',
      suggestedBudgetRange: '₹1,000 – ₹2,500 / month',
      requiredResources: 'Simple phone-number billing tracking & printed flyers',
      expectedOutcome: 'Improved family retention and predictable early-month cash flow.',
      kpiToMonitor: 'Repeat household count per month',
      priorityLevel: 'High',
      matchedContext: 'Targets customer retention in grocery retail',
    },
  ],
  Electronics: [
    {
      id: 'mkt-elec-trust',
      title: 'Google Search Trust Positioning & Accessory Attach Bundles',
      whyItMatters:
        'Electronics shoppers verify genuine warranty support locally and respond well to ready-to-use accessory kits.',
      implementationSteps: [
        'Highlight authorized brands, warranty assistance, and setup help on Google Business Profile.',
        'Bundle protection accessories (cases, surge guards, cables) at checkout.',
      ],
      estimatedEffort: 'Low',
      suggestedBudgetRange: '₹0 – ₹2,000 / month',
      requiredResources: 'Google listing updates & checkout display tray',
      expectedOutcome: 'Higher inbound purchase calls and stronger margin per hardware sale.',
      kpiToMonitor: 'Accessory attach rate (% of hardware bills with add-ons)',
      priorityLevel: 'High',
      matchedContext: 'Improves hardware margins via trust and add-ons',
    },
  ],
  'Beauty and personal care': [
    {
      id: 'mkt-beauty-rebook',
      title: 'Visual Portfolio Reels & 28-Day Rebooking Reminders',
      whyItMatters:
        'Clients book beauty services on visible hygiene/skill and predictable 4-week maintenance cycles.',
      implementationSteps: [
        'Share 2 weekly treatment results/hygiene showcases on Instagram.',
        'Send polite WhatsApp rebooking reminders 25 days post-visit with weekday slot perks.',
      ],
      estimatedEffort: 'Low',
      suggestedBudgetRange: '₹500 – ₹2,500 / month',
      requiredResources: 'Client appointment log & consent-based photos',
      expectedOutcome: 'Steadier mid-week chair occupancy and higher client repeat rate.',
      kpiToMonitor: 'Client rebooking rate within 45 days',
      priorityLevel: 'High',
      matchedContext: 'Drives recurring salon appointments',
    },
  ],
  Education: [
    {
      id: 'mkt-edu-demo',
      title: 'Monthly Diagnostic Clinics & Student Outcome Showcases',
      whyItMatters:
        'Learners and parents enroll once teaching clarity and verifiable outcomes are demonstrated.',
      implementationSteps: [
        'Run a free 60-minute diagnostic workshop each month.',
        'Publish student progress stories and subject tips across Google and Instagram.',
      ],
      estimatedEffort: 'Medium',
      suggestedBudgetRange: '₹500 – ₹3,000 / month',
      requiredResources: 'Classroom/online demo slot & feedback sheet',
      expectedOutcome: 'Higher inquiry-to-enrollment conversion rates.',
      kpiToMonitor: 'Demo attendees converted to paid enrollments (%)',
      priorityLevel: 'High',
      matchedContext: 'Builds educational credibility',
    },
  ],
  'Professional services': [
    {
      id: 'mkt-serv-proof',
      title: 'Case-Study Testimonials & Partner Referral Loops',
      whyItMatters:
        'Service buyers rely heavily on domain credibility, turnaround clarity, and peer referrals.',
      implementationSteps: [
        'Collect 5–10 detailed client reviews on Google Business Profile.',
        'Form referral exchanges with 2–3 complementary non-competing local advisors.',
      ],
      estimatedEffort: 'Low',
      suggestedBudgetRange: '₹0 – ₹1,500 / month',
      requiredResources: 'Review request template & partner outreach',
      expectedOutcome: 'Higher-trust inbound consultation inquiries at low CAC.',
      kpiToMonitor: 'Monthly qualified consultation inquiries',
      priorityLevel: 'High',
      matchedContext: 'Trust-driven service growth',
    },
  ],
  Other: [
    {
      id: 'mkt-other-gbp',
      title: 'Local Search Visibility & Direct WhatsApp Retention Loop',
      whyItMatters:
        'Combining free local search discovery with post-sale follow-up builds compounding word of mouth.',
      implementationSteps: [
        'Verify Google Business Profile with photos, hours, and service details.',
        'Follow up 14–30 days after purchase with helpful tips and a referral invite.',
      ],
      estimatedEffort: 'Low',
      suggestedBudgetRange: '₹0 – ₹1,000 / month',
      requiredResources: 'Google Business Profile & WhatsApp Business',
      expectedOutcome: 'Steady organic inquiries and improved repeat customer rate.',
      kpiToMonitor: 'Inbound calls/directions + repeat buyers per month',
      priorityLevel: 'High',
      matchedContext: 'Foundational small-business marketing system',
    },
  ],
};

export function generateMarketingRecommendations(
  profile: BusinessProfile,
  metrics: FinancialMetrics
): MarketingRecommendation[] {
  const base: MarketingTemplate[] = [
    ...(INDUSTRY_TEMPLATES[profile.category] ?? INDUSTRY_TEMPLATES.Other),
  ];
  const activeChannels = profile.marketingChannels.filter((c) => c !== 'None');

  if (!activeChannels.includes('Google Business Profile') && !base.some((r) => r.id.includes('gbp'))) {
    base.unshift({
      id: 'mkt-ctx-gbp',
      title: 'Claim & Optimize Google Business Profile for Local Search',
      whyItMatters: `Google Business Profile is currently missing from your active channels. Shoppers in ${profile.location || 'your area'} regularly check Maps ratings before visiting.`,
      implementationSteps: [
        'Verify storefront/service location on Google Business Profile.',
        'Upload 10+ clear exterior, interior, and product/service photos.',
        'Collect 10–15 authentic customer reviews over the next 30 days.',
      ],
      estimatedEffort: 'Low',
      suggestedBudgetRange: '₹0 (Organic local SEO)',
      requiredResources: 'Google account, smartphone photos, 2 hours setup',
      expectedOutcome: 'Increased local Maps impressions, calls, and walk-in directions.',
      kpiToMonitor: 'Monthly Google Business Profile views, calls & direction clicks',
      priorityLevel: 'High',
      matchedContext: 'Triggered because Google Business Profile is not active',
    });
  }

  if (
    profile.socialMediaPresence === 'Minimal / Inactive' ||
    profile.socialMediaPresence === 'None' ||
    profile.challenges.includes('Poor online presence')
  ) {
    base.push({
      id: 'mkt-ctx-cadence',
      title: '30-Day Consistent Digital Presence Baseline Plan',
      whyItMatters: `With social presence at "${profile.socialMediaPresence}", prospective buyers checking online may doubt store activity.`,
      implementationSteps: [
        'Update bio, phone/WhatsApp link, and store location across active profiles.',
        'Batch-shoot 8–10 authentic photos/clips in one session to post twice weekly.',
      ],
      estimatedEffort: 'Medium',
      suggestedBudgetRange: '₹0 – ₹1,500 / month',
      requiredResources: 'Smartphone & 90 mins/week content batching',
      expectedOutcome: 'Credible, active digital storefront supporting walk-ins.',
      kpiToMonitor: 'Weekly posting consistency & profile inquiry clicks',
      priorityLevel: 'Medium',
      matchedContext: `Triggered by "${profile.socialMediaPresence}" social status`,
    });
  }

  if (
    (metrics.monthlyMarketingBudget !== null && metrics.monthlyMarketingBudget <= 5000) ||
    profile.challenges.includes('Limited marketing budget')
  ) {
    base.push({
      id: 'mkt-ctx-zerocost',
      title: 'Zero-Budget Hyperlocal Cross-Promotions & Referral Cards',
      whyItMatters:
        'When marketing cash is tight, partnering with adjacent non-competing local businesses expands reach without paid ad burn.',
      implementationSteps: [
        'Partner with 2–3 nearby non-competing shops serving the same audience.',
        'Exchange printed counter privilege cards and track redemptions.',
      ],
      estimatedEffort: 'Low',
      suggestedBudgetRange: '₹300 – ₹800 (printing)',
      requiredResources: 'Simple printed privilege slips',
      expectedOutcome: 'Incremental local footfall shared across partner shops.',
      kpiToMonitor: 'Number of partner referral cards redeemed per month',
      priorityLevel: 'Medium',
      matchedContext: 'Calibrated for lean marketing budget',
    });
  }

  const seen = new Set<string>();
  return base
    .filter((r) => {
      if (seen.has(r.id)) return false;
      seen.add(r.id);
      return true;
    })
    .slice(0, 5)
    .map((r) => ({
      ...r,
      timeline:
        r.timeline ||
        (r.estimatedEffort === 'Low' ? 'Days 1–14' : r.estimatedEffort === 'Medium' ? 'Days 15–45' : '60–90 Days'),
    }));
}

export function generateMarketingStrategySuite(
  profile: BusinessProfile,
  metrics: FinancialMetrics
): MarketingStrategySuite {
  const recommendations = generateMarketingRecommendations(profile, metrics);
  const activeChannels = profile.marketingChannels.filter((c) => c !== 'None');
  const budget = metrics.monthlyMarketingBudget;

  const channelAssessment: MarketingStrategySuite['channelAssessment'] = [
    {
      channel: 'Google Business Profile',
      status: activeChannels.includes('Google Business Profile') ? 'Active' : 'Missing Gap',
      note: activeChannels.includes('Google Business Profile')
        ? 'Keep photos, seasonal hours, and review replies updated weekly.'
        : 'Highest-priority ₹0 gap—local buyers search Maps before visiting.',
    },
    {
      channel: 'WhatsApp Business',
      status: activeChannels.includes('WhatsApp') ? 'Active' : 'Untapped Retention Lever',
      note: activeChannels.includes('WhatsApp')
        ? 'Shift from ad-hoc chats to an organized Catalog + bi-weekly opt-in updates.'
        : 'Ideal low-cost retention tool for repeat orders and new stock alerts.',
    },
    {
      channel: 'Instagram / Facebook',
      status:
        activeChannels.includes('Instagram') || activeChannels.includes('Facebook')
          ? `Active (${profile.socialMediaPresence})`
          : 'Inactive',
      note:
        profile.socialMediaPresence === 'Strong & Active'
          ? 'Strong top-of-funnel visibility; link posts directly to WhatsApp/store offers.'
          : 'Consistent 2x/week visual proof is needed so online visitors trust the brand.',
    },
    {
      channel: 'Referrals & Offline',
      status:
        activeChannels.includes('Referrals') || activeChannels.includes('Offline advertising')
          ? 'Active'
          : 'Underutilized',
      note: 'Formalize word-of-mouth with trackable checkout referral cards.',
    },
  ];

  const budgetAllocation: MarketingStrategySuite['budgetAllocation'] = [
    {
      category: 'Local Search & Organic Content (GBP + Reels)',
      sharePct: 40,
      monthlyAmount: budget !== null ? Math.round(budget * 0.4) : null,
      rationale: 'Builds compounding local discovery and trust without ongoing click fees.',
    },
    {
      category: 'Retention & WhatsApp / Loyalty Perks',
      sharePct: 30,
      monthlyAmount: budget !== null ? Math.round(budget * 0.3) : null,
      rationale: 'Increases repeat visits from existing customers at lower cost than cold acquisition.',
    },
    {
      category: 'Targeted Hyperlocal Promotions (2–5km)',
      sharePct: 20,
      monthlyAmount: budget !== null ? Math.round(budget * 0.2) : null,
      rationale: 'Drives weekend/seasonal awareness around proven bestselling items.',
    },
    {
      category: 'In-Store Signage, QR & Referral Print',
      sharePct: 10,
      monthlyAmount: budget !== null ? Math.round(budget * 0.1) : null,
      rationale: 'Captures walk-in phone numbers and Google reviews right at checkout.',
    },
  ];

  return {
    channelAssessment,
    recommendedMix: [
      '40% Local Discovery (Google Business Profile + Visual Social Proof)',
      '30% Customer Retention (WhatsApp Catalog + Repeat Visit Privileges)',
      '20% Targeted Seasonal / Off-Peak Offers',
      '10% In-Store Referral & Review Capture Materials',
    ],
    budgetAllocation,
    acquisitionStrategies: [
      `Capture high-intent searchers in ${profile.location || 'your neighborhood'} via verified Google Maps photos and 15+ reviews.`,
      `Run focused weekend or off-peak local promotions tailored to ${profile.targetAgeGroup}.`,
      'Partner with 2 complementary nearby businesses for mutual privilege voucher sharing.',
    ],
    retentionStrategies: [
      'Build an opt-in WhatsApp buyer list at checkout with early access or member perks.',
      'Introduce a 2nd-visit or 5th-visit loyalty milestone instead of store-wide discounting.',
      'Send concise 21-day post-purchase check-ins or curated seasonal lookbooks/offers.',
    ],
    brandPositioning: `Position ${profile.businessName || 'your business'} as the trusted, high-value neighborhood specialist for ${profile.targetCustomerCategory.toLowerCase()} in ${profile.location || 'your area'}—competing on curated quality, convenience, and personal service rather than matching bottom-tier discounts.`,
    thirtyDayActionPlan: [
      {
        week: 'Week 1',
        focus: 'Foundation & Listings',
        action: 'Verify/update Google Business Profile, upload 10 photos, and set up checkout QR for reviews & WhatsApp opt-in.',
      },
      {
        week: 'Week 2',
        focus: 'Catalog & Offer Packaging',
        action: 'Launch WhatsApp Business Catalog with top 10 offerings and 2 value-added bundles.',
      },
      {
        week: 'Week 3',
        focus: 'Content & Local Reach',
        action: 'Publish 2–3 authentic product/customer proof posts and distribute referral cards in bags/bills.',
      },
      {
        week: 'Week 4',
        focus: 'Review & Refine',
        action: 'Measure inquiries by source, count repeat visits, and drop low-response tactics.',
      },
    ],
    recommendations,
  };
}
