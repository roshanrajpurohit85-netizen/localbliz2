import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  SkipForward,
  Sparkles,
} from 'lucide-react';
import {
  BUSINESS_CHALLENGE_OPTIONS,
  BUSINESS_OBJECTIVE_OPTIONS,
  MARKETING_CHANNEL_OPTIONS,
} from '../data/demoBusiness';
import { AppPage, BusinessProfile, MarketingChannel } from '../types/business';
import { formatINR, safeNumber } from '../utils/formatters';

interface ProgressiveEnrichmentPanelProps {
  profile: BusinessProfile;
  onSaveProfileUpdate: (updated: BusinessProfile, label: string) => void;
  onNavigate: (page: AppPage) => void;
}

type SectionKey = 'financials' | 'marketing' | 'customers' | 'competitors' | 'objectives';

export const ProgressiveEnrichmentPanel: React.FC<ProgressiveEnrichmentPanelProps> = ({
  profile,
  onSaveProfileUpdate,
  onNavigate,
}) => {
  const [openKey, setOpenKey] = useState<SectionKey | null>(null);

  // Local editable drafts synced on open
  const [revenue, setRevenue] = useState<number | null>(profile.monthlyRevenue);
  const [expenses, setExpenses] = useState<number | null>(profile.monthlyOperatingExpenses);
  const [rent, setRent] = useState<number | null>(profile.monthlyRent);
  const [payroll, setPayroll] = useState<number | null>(profile.employeeExpenses);
  const [mktBudget, setMktBudget] = useState<number | null>(profile.monthlyMarketingBudget);

  const [channels, setChannels] = useState<MarketingChannel[]>(profile.marketingChannels);
  const [social, setSocial] = useState(profile.socialMediaPresence);
  const [mktChallenges, setMktChallenges] = useState(profile.marketingChallenges);

  const [ageGroup, setAgeGroup] = useState(profile.targetAgeGroup);
  const [custTier, setCustTier] = useState(profile.targetCustomerCategory);
  const [monthlyCustomers, setMonthlyCustomers] = useState<number | null>(
    profile.estimatedMonthlyCustomers
  );
  const [avgTicket, setAvgTicket] = useState<number | null>(profile.averageTransactionValue);
  const [retChallenges, setRetChallenges] = useState(profile.customerRetentionChallenges);

  const [challenges, setChallenges] = useState<string[]>(profile.challenges);
  const [objectives, setObjectives] = useState<string[]>(profile.objectives);
  const [growthPct, setGrowthPct] = useState<number>(profile.targetGrowthPercentage);

  const handleToggleOpen = (key: SectionKey) => {
    if (openKey === key) {
      setOpenKey(null);
      return;
    }
    // Sync from latest profile
    setRevenue(profile.monthlyRevenue);
    setExpenses(profile.monthlyOperatingExpenses);
    setRent(profile.monthlyRent);
    setPayroll(profile.employeeExpenses);
    setMktBudget(profile.monthlyMarketingBudget);
    setChannels(profile.marketingChannels);
    setSocial(profile.socialMediaPresence);
    setMktChallenges(profile.marketingChallenges);
    setAgeGroup(profile.targetAgeGroup);
    setCustTier(profile.targetCustomerCategory);
    setMonthlyCustomers(profile.estimatedMonthlyCustomers);
    setAvgTicket(profile.averageTransactionValue);
    setRetChallenges(profile.customerRetentionChallenges);
    setChallenges(profile.challenges);
    setObjectives(profile.objectives);
    setGrowthPct(profile.targetGrowthPercentage);
    setOpenKey(key);
  };

  const skipped = new Set(profile.skippedSections ?? []);

  const sections: Array<{
    key: SectionKey;
    letter: string;
    title: string;
    prompt: string;
    whyNeeded: string;
    estTime: string;
    completed: boolean;
  }> = [
    {
      key: 'financials',
      letter: 'A',
      title: 'Financial Information',
      prompt: 'Add monthly revenue & expenses to unlock profitability, margin & break-even math.',
      whyNeeded: 'Separates operating surplus, expense ratio, rent burden, and growth scenarios.',
      estTime: '~45 sec',
      completed: profile.monthlyRevenue !== null && profile.monthlyOperatingExpenses !== null,
    },
    {
      key: 'marketing',
      letter: 'B',
      title: 'Marketing Information',
      prompt: 'Add your marketing channels to unlock personalised marketing mix & 30-day plans.',
      whyNeeded: 'Diagnoses digital visibility gaps and tailors zero/low-budget campaigns.',
      estTime: '~40 sec',
      completed: profile.marketingChannels.length > 0,
    },
    {
      key: 'customers',
      letter: 'C',
      title: 'Customer Information',
      prompt: 'Add customer volume and ticket size to unlock Ideal Customer Profile & retention metrics.',
      whyNeeded: 'Validates average transaction value and turns customer hypotheses into hard math.',
      estTime: '~35 sec',
      completed:
        profile.estimatedMonthlyCustomers !== null || profile.averageTransactionValue !== null,
    },
    {
      key: 'competitors',
      letter: 'D',
      title: 'Competitor Information',
      prompt: 'Add competitor information to unlock side-by-side positioning & differentiation.',
      whyNeeded: 'Highlights pricing tiers and marketing channels where peers leave gaps.',
      estTime: '~60 sec',
      completed: profile.competitors.length > 0,
    },
    {
      key: 'objectives',
      letter: 'E',
      title: 'Challenges & Objectives',
      prompt: 'Select key challenges and goals to sharpen your Top 5 Strategic Recommendations.',
      whyNeeded: 'Ranks roadmap actions and sets your illustrative monthly revenue target.',
      estTime: '~30 sec',
      completed: profile.objectives.length > 0 && profile.challenges.length > 0,
    },
  ];

  const completedTotal = sections.filter((s) => s.completed).length;

  const handleSkip = (key: SectionKey) => {
    const nextSkipped = Array.from(new Set([...(profile.skippedSections ?? []), key]));
    onSaveProfileUpdate({ ...profile, skippedSections: nextSkipped }, `Skipped ${key} for now`);
    setOpenKey(null);
  };

  const toggleChannel = (ch: MarketingChannel) => {
    if (ch === 'None') {
      setChannels(channels.includes('None') ? [] : ['None']);
      return;
    }
    const clean = channels.filter((c) => c !== 'None');
    setChannels(clean.includes(ch) ? clean.filter((c) => c !== ch) : [...clean, ch]);
  };

  const toggleArr = (arr: string[], setArr: (v: string[]) => void, item: string) => {
    setArr(arr.includes(item) ? arr.filter((i) => i !== item) : [...arr, item]);
  };

  const inputClass =
    'w-full rounded-[10px] border border-[#E7E9EE] bg-white px-3 py-2 text-sm text-[#171B24] focus:outline-none focus:ring-2 focus:ring-[#13B8A6]/40 focus:border-[#13B8A6]';

  return (
    <section className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 overflow-hidden">
      <div className="px-6 py-5 border-b border-[#E7E9EE] flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#F5F6F8]/60">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[#0F766E]">
            <Sparkles className="w-4 h-4" />
            <span>Progressive Report Enrichment · Optional</span>
          </div>
          <h3 className="mt-1 font-display font-bold text-lg text-[#10131B]">
            Unlock Deeper Insights at Your Own Pace ({completedTotal}/5 sections enriched)
          </h3>
          <p className="text-xs text-[#727987] mt-0.5">
            Every detail you add immediately recalculates your Business Health Score, SWOT, TOWS, and
            consulting recommendations—without losing existing entries.
          </p>
        </div>
        <div className="font-mono-num text-xs font-semibold text-[#10131B] shrink-0">
          {Math.round((completedTotal / sections.length) * 100)}% Deep Coverage
        </div>
      </div>

      <div className="divide-y divide-[#E7E9EE]">
        {sections.map((sec) => {
          const isOpen = openKey === sec.key;
          const isSkipped = !sec.completed && skipped.has(sec.key);

          return (
            <div key={sec.key} className="bg-white">
              <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono-num font-bold text-[#10131B]">
                      {sec.letter}. {sec.title}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="inline-flex items-center gap-1 text-[#727987]">
                      <Clock className="w-3 h-3" /> {sec.estTime}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    {sec.completed ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                      </span>
                    ) : isSkipped ? (
                      <span className="text-[#727987]">Skipped for now</span>
                    ) : (
                      <span className="text-amber-700 font-medium">Optional · Pending</span>
                    )}
                  </div>
                  <p className="mt-1 text-sm font-medium text-[#171B24]">{sec.prompt}</p>
                  <p className="text-xs text-[#727987] mt-0.5">{sec.whyNeeded}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!sec.completed && !isOpen && (
                    <button
                      type="button"
                      onClick={() => handleSkip(sec.key)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#727987] hover:text-[#10131B] rounded-md cursor-pointer"
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                      <span>Skip</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      sec.key === 'competitors'
                        ? onNavigate('competitors')
                        : handleToggleOpen(sec.key)
                    }
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-[10px] transition-colors whitespace-nowrap cursor-pointer ${
                      isOpen
                        ? 'bg-slate-100 text-[#10131B]'
                        : sec.completed
                          ? 'bg-white border border-[#E7E9EE] text-[#171B24] hover:bg-slate-50'
                          : 'bg-[#10131B] text-white hover:bg-[#18243A]'
                    }`}
                  >
                    <span>
                      {sec.key === 'competitors'
                        ? sec.completed
                          ? 'Manage Competitors'
                          : 'Add Competitors'
                        : isOpen
                          ? 'Close'
                          : sec.completed
                            ? 'Update'
                            : 'Add Details'}
                    </span>
                    {sec.key !== 'competitors' && (
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    )}
                  </button>
                </div>
              </div>

              {/* Expandable Inline Form */}
              {isOpen && sec.key === 'financials' && (
                <div className="px-6 pb-6 pt-2 bg-[#F5F6F8]/50 border-t border-[#E7E9EE] space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#171B24] mb-1">
                        Monthly Revenue (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={revenue ?? ''}
                        onChange={(e) => setRevenue(safeNumber(e.target.value))}
                        placeholder="e.g., 250000"
                        className={`${inputClass} font-mono-num`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#171B24] mb-1">
                        Operating Expenses (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={expenses ?? ''}
                        onChange={(e) => setExpenses(safeNumber(e.target.value))}
                        placeholder="e.g., 160000"
                        className={`${inputClass} font-mono-num`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#171B24] mb-1">
                        Monthly Rent (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={rent ?? ''}
                        onChange={(e) => setRent(safeNumber(e.target.value))}
                        placeholder="e.g., 48000"
                        className={`${inputClass} font-mono-num`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#171B24] mb-1">
                        Employee Payroll (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={payroll ?? ''}
                        onChange={(e) => setPayroll(safeNumber(e.target.value))}
                        placeholder="e.g., 54000"
                        className={`${inputClass} font-mono-num`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#171B24] mb-1">
                        Marketing Budget (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={mktBudget ?? ''}
                        onChange={(e) => setMktBudget(safeNumber(e.target.value))}
                        placeholder="e.g., 10000"
                        className={`${inputClass} font-mono-num`}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-[#727987] font-mono-num">
                      {revenue !== null && expenses !== null
                        ? `Preview Operating Surplus: ${formatINR(revenue - expenses)}`
                        : 'Enter monthly revenue and operating expenses to preview margin'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onSaveProfileUpdate(
                          {
                            ...profile,
                            monthlyRevenue: revenue,
                            monthlyOperatingExpenses: expenses,
                            monthlyRent: rent,
                            employeeExpenses: payroll,
                            monthlyMarketingBudget: mktBudget,
                          },
                          'Financial details saved & report recalculated'
                        );
                        setOpenKey(null);
                      }}
                      className="px-4 py-2 text-xs font-semibold text-[#10131B] bg-[#13B8A6] hover:bg-[#22d3be] rounded-[10px] cursor-pointer"
                    >
                      Save & Update Report
                    </button>
                  </div>
                </div>
              )}

              {isOpen && sec.key === 'marketing' && (
                <div className="px-6 pb-6 pt-2 bg-[#F5F6F8]/50 border-t border-[#E7E9EE] space-y-4">
                  <div>
                    <div className="text-xs font-medium text-[#171B24] mb-2">
                      Active Marketing Channels
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {MARKETING_CHANNEL_OPTIONS.map((ch) => {
                        const active = channels.includes(ch);
                        return (
                          <button
                            key={ch}
                            type="button"
                            onClick={() => toggleChannel(ch)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border text-xs font-medium cursor-pointer ${
                              active
                                ? 'bg-[#10131B] text-white border-[#10131B]'
                                : 'bg-white text-[#171B24] border-[#E7E9EE]'
                            }`}
                          >
                            {active && <Check className="w-3 h-3 text-[#13B8A6]" />}
                            <span>{ch}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#171B24] mb-1">
                        Social Media Presence
                      </label>
                      <select
                        value={social}
                        onChange={(e) => setSocial(e.target.value as any)}
                        className={inputClass}
                      >
                        <option value="Strong & Active">Strong & Active</option>
                        <option value="Moderate / Occasional">Moderate / Occasional</option>
                        <option value="Minimal / Inactive">Minimal / Inactive</option>
                        <option value="None">None</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#171B24] mb-1">
                        Key Marketing Challenge (Optional)
                      </label>
                      <input
                        type="text"
                        value={mktChallenges}
                        onChange={(e) => setMktChallenges(e.target.value)}
                        placeholder="e.g., Low Instagram reach"
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        onSaveProfileUpdate(
                          {
                            ...profile,
                            marketingChannels: channels,
                            socialMediaPresence: social,
                            marketingChallenges: mktChallenges,
                          },
                          'Marketing details saved & strategy updated'
                        );
                        setOpenKey(null);
                      }}
                      className="px-4 py-2 text-xs font-semibold text-[#10131B] bg-[#13B8A6] hover:bg-[#22d3be] rounded-[10px] cursor-pointer"
                    >
                      Save & Update Report
                    </button>
                  </div>
                </div>
              )}

              {isOpen && sec.key === 'customers' && (
                <div className="px-6 pb-6 pt-2 bg-[#F5F6F8]/50 border-t border-[#E7E9EE] space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#171B24] mb-1">
                        Target Age Group
                      </label>
                      <select
                        value={ageGroup}
                        onChange={(e) => setAgeGroup(e.target.value as any)}
                        className={inputClass}
                      >
                        <option value="Gen Z (16–24)">Gen Z (16–24)</option>
                        <option value="Young Adults (25–35)">Young Adults (25–35)</option>
                        <option value="Families & Mid-Career (36–50)">
                          Families & Mid-Career (36–50)
                        </option>
                        <option value="Seniors (50+)">Seniors (50+)</option>
                        <option value="All Age Groups">All Age Groups</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#171B24] mb-1">
                        Spending Tier
                      </label>
                      <select
                        value={custTier}
                        onChange={(e) => setCustTier(e.target.value as any)}
                        className={inputClass}
                      >
                        <option value="Budget-Conscious Shoppers">Budget-Conscious Shoppers</option>
                        <option value="Middle-Income Everyday Buyers">
                          Middle-Income Everyday Buyers
                        </option>
                        <option value="Premium / Lifestyle Buyers">
                          Premium / Lifestyle Buyers
                        </option>
                        <option value="Students & Youth">Students & Youth</option>
                        <option value="Local Businesses (B2B)">Local Businesses (B2B)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#171B24] mb-1">
                        Est. Monthly Customers
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={monthlyCustomers ?? ''}
                        onChange={(e) => setMonthlyCustomers(safeNumber(e.target.value))}
                        placeholder="e.g., 250"
                        className={`${inputClass} font-mono-num`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#171B24] mb-1">
                        Avg Transaction Value (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={avgTicket ?? ''}
                        onChange={(e) => setAvgTicket(safeNumber(e.target.value))}
                        placeholder="e.g., 800"
                        className={`${inputClass} font-mono-num`}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#171B24] mb-1">
                      Retention Challenge Notes (Optional)
                    </label>
                    <input
                      type="text"
                      value={retChallenges}
                      onChange={(e) => setRetChallenges(e.target.value)}
                      placeholder="e.g., One-time festive buyers rarely return"
                      className={inputClass}
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        onSaveProfileUpdate(
                          {
                            ...profile,
                            targetAgeGroup: ageGroup,
                            targetCustomerCategory: custTier,
                            estimatedMonthlyCustomers: monthlyCustomers,
                            averageTransactionValue: avgTicket,
                            customerRetentionChallenges: retChallenges,
                          },
                          'Customer profile saved & insights updated'
                        );
                        setOpenKey(null);
                      }}
                      className="px-4 py-2 text-xs font-semibold text-[#10131B] bg-[#13B8A6] hover:bg-[#22d3be] rounded-[10px] cursor-pointer"
                    >
                      Save & Update Report
                    </button>
                  </div>
                </div>
              )}

              {isOpen && sec.key === 'objectives' && (
                <div className="px-6 pb-6 pt-2 bg-[#F5F6F8]/50 border-t border-[#E7E9EE] space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="text-xs font-medium text-[#171B24] mb-2">
                        Primary Challenges
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {BUSINESS_CHALLENGE_OPTIONS.map((ch) => {
                          const active = challenges.includes(ch);
                          return (
                            <button
                              key={ch}
                              type="button"
                              onClick={() => toggleArr(challenges, setChallenges, ch)}
                              className={`px-2.5 py-1.5 rounded-md border text-xs cursor-pointer ${
                                active
                                  ? 'bg-[#10131B] text-white border-[#10131B]'
                                  : 'bg-white text-[#171B24] border-[#E7E9EE]'
                              }`}
                            >
                              {ch}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs font-medium text-[#171B24] mb-2">
                        Business Objectives
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {BUSINESS_OBJECTIVE_OPTIONS.map((obj) => {
                          const active = objectives.includes(obj);
                          return (
                            <button
                              key={obj}
                              type="button"
                              onClick={() => toggleArr(objectives, setObjectives, obj)}
                              className={`px-2.5 py-1.5 rounded-md border text-xs cursor-pointer ${
                                active
                                  ? 'bg-[#13B8A6]/20 text-[#10131B] border-[#0F766E] font-medium'
                                  : 'bg-white text-[#171B24] border-[#E7E9EE]'
                              }`}
                            >
                              {obj}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-medium mb-1">
                      <span>Target Revenue Growth Scenario</span>
                      <span className="font-mono-num text-[#0F766E]">+{growthPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={50}
                      step={5}
                      value={growthPct}
                      onChange={(e) => setGrowthPct(Number(e.target.value))}
                      className="w-full accent-[#13B8A6]"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        onSaveProfileUpdate(
                          {
                            ...profile,
                            challenges,
                            objectives,
                            targetGrowthPercentage: growthPct,
                          },
                          'Objectives & challenges saved'
                        );
                        setOpenKey(null);
                      }}
                      className="px-4 py-2 text-xs font-semibold text-[#10131B] bg-[#13B8A6] hover:bg-[#22d3be] rounded-[10px] cursor-pointer"
                    >
                      Save & Update Report
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
