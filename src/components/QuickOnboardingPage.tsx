import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  ChevronDown,
  Coffee,
  Cpu,
  GraduationCap,
  Loader2,
  MapPin,
  Package,
  Shirt,
  ShoppingBag,
  Sparkles,
  Store,
} from 'lucide-react';
import { createEmptyBusinessProfile } from '../data/demoBusiness';
import { BusinessCategory, BusinessProfile, BusinessType } from '../types/business';
import { formatINR, safeNumber } from '../utils/formatters';
import { BrandLogo } from './BrandLogo';

interface QuickOnboardingPageProps {
  onCompleteQuickSetup: (profile: BusinessProfile) => void;
  onOpenFullForm: () => void;
  onCancel: () => void;
  onLoadSampleDemo?: () => void;
}

const INDUSTRY_CARDS: Array<{
  category: BusinessCategory;
  defaultType: BusinessType;
  desc: string;
  sampleOffering: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    category: 'Clothing and fashion',
    defaultType: 'Retail Storefront',
    desc: 'Apparel, boutiques & footwear',
    sampleOffering: 'Curated casualwear, kurtis & footwear',
    icon: Shirt,
  },
  {
    category: 'Restaurant and cafe',
    defaultType: 'Food & Hospitality',
    desc: 'Cafes, bakeries & dining',
    sampleOffering: 'Specialty coffee, snacks & quick-service meals',
    icon: Coffee,
  },
  {
    category: 'Grocery and retail',
    defaultType: 'Retail Storefront',
    desc: 'Supermarkets & daily essentials',
    sampleOffering: 'Daily groceries, staples & home essentials',
    icon: ShoppingBag,
  },
  {
    category: 'Electronics',
    defaultType: 'Retail Storefront',
    desc: 'Gadgets, appliances & repair',
    sampleOffering: 'Mobile accessories, laptops & repair service',
    icon: Cpu,
  },
  {
    category: 'Beauty and personal care',
    defaultType: 'Service Provider',
    desc: 'Salons, spas & cosmetics',
    sampleOffering: 'Hair styling, grooming & skincare services',
    icon: Sparkles,
  },
  {
    category: 'Education',
    defaultType: 'Service Provider',
    desc: 'Coaching, tutoring & skills',
    sampleOffering: 'Commerce coaching & skill workshops',
    icon: GraduationCap,
  },
  {
    category: 'Professional services',
    defaultType: 'Service Provider',
    desc: 'Consulting, tax & agencies',
    sampleOffering: 'GST filing, bookkeeping & SME advisory',
    icon: Briefcase,
  },
  {
    category: 'Other',
    defaultType: 'Retail Storefront',
    desc: 'Local shops & startups',
    sampleOffering: 'Custom local products & neighborhood services',
    icon: Store,
  },
];

const QUICK_LOCATIONS = [
  'Vashi, Navi Mumbai',
  'Mumbai',
  'Pune',
  'Thane',
  'Bengaluru',
  'Delhi NCR',
];

const QUICK_REVENUES = [75000, 150000, 250000, 400000];

export const QuickOnboardingPage: React.FC<QuickOnboardingPageProps> = ({
  onCompleteQuickSetup,
  onOpenFullForm,
  onCancel,
  onLoadSampleDemo,
}) => {
  const [businessName, setBusinessName] = useState('');
  const [category, setCategory] = useState<BusinessCategory>('Clothing and fashion');
  const [businessType, setBusinessType] = useState<BusinessType>('Retail Storefront');
  const [location, setLocation] = useState('');
  const [mainOffering, setMainOffering] = useState('');
  const [showOptionalRevenue, setShowOptionalRevenue] = useState(false);
  const [monthlyRevenue, setMonthlyRevenue] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const selectedCard =
    INDUSTRY_CARDS.find((c) => c.category === category) ?? INDUSTRY_CARDS[0];

  const filledCount =
    (businessName.trim() ? 1 : 0) +
    (category ? 1 : 0) +
    (location.trim() ? 1 : 0) +
    (mainOffering.trim() ? 1 : 0);

  const handleSelectIndustry = (card: (typeof INDUSTRY_CARDS)[number]) => {
    setCategory(card.category);
    setBusinessType(card.defaultType);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!location.trim()) {
      setError('Please enter your city or neighborhood so we can find nearby competitors.');
      return;
    }
    if (!mainOffering.trim()) {
      setError('Please tell us what you mainly sell (for example: casual clothing or coffee).');
      return;
    }

    setError('');
    setIsGenerating(true);

    setTimeout(() => {
      const base = createEmptyBusinessProfile();
      const profile: BusinessProfile = {
        ...base,
        isQuickStart: true,
        businessName: businessName.trim() || `${category.split(' ')[0]} Venture`,
        category,
        industry: mainOffering.trim(),
        businessType,
        location: location.trim(),
        monthlyRevenue,
        updatedAt: new Date().toISOString(),
      };
      setIsGenerating(false);
      onCompleteQuickSetup(profile);
    }, 350);
  };

  return (
    <div className="min-h-screen bg-[#F5F6F8] pb-16">
      <header className="bg-white/90 backdrop-blur-md border-b border-[#E7E9EE] sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button type="button" onClick={onCancel} className="cursor-pointer">
            <BrandLogo />
          </button>
          <div className="flex items-center gap-2.5">
            {onLoadSampleDemo && (
              <button
                type="button"
                onClick={onLoadSampleDemo}
                className="px-3.5 py-2 text-xs font-semibold text-[#0F766E] hover:text-[#10131B] border border-[#13B8A6]/40 bg-[#13B8A6]/10 hover:bg-[#13B8A6]/20 rounded-[8px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore a Demo Business
              </button>
            )}
            <button
              type="button"
              onClick={onOpenFullForm}
              className="px-3.5 py-2 text-xs font-medium text-[#727987] hover:text-[#10131B] border border-[#E7E9EE] bg-white hover:bg-slate-50 rounded-[8px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Detailed Setup Form
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#727987] hover:text-[#10131B] mb-3 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </button>
            <p className="text-xs font-semibold text-[#0F766E]">
              Quick 30-Second Setup
            </p>
            <h1 className="mt-1 font-editorial text-3xl sm:text-4xl text-[#10131B] tracking-tight">
              Understand your business. Find your next opportunity.
            </h1>
            <p className="mt-1.5 text-sm text-[#727987] max-w-2xl">
              Answer 4 everyday questions below. You do not need spreadsheets or competitor names—we
              find nearby stores automatically and let you add numbers whenever you are ready.
            </p>
          </div>

          <div className="bg-white border border-[#E7E9EE] rounded-[12px] elevation-1 px-4 py-2.5 shrink-0">
            <div className="text-[11px] text-[#727987]">Setup Progress</div>
            <div className="mt-0.5 font-mono-num text-sm font-bold text-[#10131B]">
              {filledCount} / 4 answered
            </div>
          </div>
        </div>

        {/* Simple 3-Step Visual Preview */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          {[
            { num: '1', title: 'Add basic info', desc: 'Your category, neighborhood & main offering' },
            { num: '2', title: 'Discover nearby market', desc: 'We map nearby competitors on Google Maps' },
            { num: '3', title: 'Get clear next steps', desc: 'See what needs attention & what to do first' },
          ].map((s) => (
            <div
              key={s.num}
              className="bg-white border border-[#E7E9EE] rounded-[12px] p-4 flex items-start gap-3"
            >
              <span className="w-6 h-6 rounded-[6px] bg-[#10131B] text-[#13B8A6] font-mono-num font-bold flex items-center justify-center shrink-0">
                {s.num}
              </span>
              <div>
                <div className="font-semibold text-[#10131B]">{s.title}</div>
                <div className="text-[#727987] mt-0.5">{s.desc}</div>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 sm:p-8 space-y-8"
        >
          {/* Q1: Business Name (Optional) */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor="quick-biz-name"
                className="font-display font-semibold text-base text-[#10131B]"
              >
                1. What is your business called?
              </label>
              <span className="text-xs text-[#727987]">Optional — skip if undecided</span>
            </div>
            <input
              id="quick-biz-name"
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="e.g., Studio Nine Menswear, Aroma Corner Cafe, or leave blank"
              className="w-full rounded-[10px] border border-[#E7E9EE] bg-white px-4 py-3 text-sm text-[#10131B] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#13B8A6]/40 focus:border-[#0F766E]"
            />
          </div>

          {/* Q2: Category Cards */}
          <div>
            <div className="mb-3">
              <div className="font-display font-semibold text-base text-[#10131B]">
                2. What kind of business do you run?
              </div>
              <p className="text-xs text-[#727987] mt-0.5">
                Helps us compare you only against relevant shops in your neighborhood.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {INDUSTRY_CARDS.map((card) => {
                const Icon = card.icon;
                const selected = category === card.category;
                return (
                  <button
                    key={card.category}
                    type="button"
                    onClick={() => handleSelectIndustry(card)}
                    className={`p-3.5 rounded-[12px] border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                      selected
                        ? 'bg-[#10131B] text-white border-[#10131B] shadow-sm'
                        : 'bg-[#F5F6F8] text-[#10131B] border-[#E7E9EE] hover:border-[#0F766E] hover:bg-white'
                    }`}
                  >
                    <Icon
                      className={`w-5 h-5 ${selected ? 'text-[#13B8A6]' : 'text-[#0F766E]'}`}
                    />
                    <div>
                      <div className="font-display font-semibold text-xs sm:text-sm leading-snug">
                        {card.category}
                      </div>
                      <div
                        className={`text-[11px] mt-0.5 ${
                          selected ? 'text-slate-300' : 'text-[#727987]'
                        }`}
                      >
                        {card.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Q3: Location */}
          <div>
            <label
              htmlFor="quick-location"
              className="block font-display font-semibold text-base text-[#10131B] mb-2"
            >
              3. Where is your shop or business located? *
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-[#727987] absolute left-3.5 top-3.5" />
              <input
                id="quick-location"
                type="text"
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  setError('');
                }}
                placeholder="e.g., Sector 17, Vashi, Navi Mumbai"
                className="w-full rounded-[10px] border border-[#E7E9EE] bg-white pl-10 pr-4 py-3 text-sm text-[#171B24] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#13B8A6]/40 focus:border-[#13B8A6]"
              />
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {QUICK_LOCATIONS.map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => {
                    setLocation(city);
                    setError('');
                  }}
                  className={`px-2.5 py-1 text-xs rounded-md border transition-colors cursor-pointer ${
                    location === city
                      ? 'bg-[#13B8A6]/15 border-[#0F766E] text-[#10131B] font-medium'
                      : 'bg-white border-[#E7E9EE] text-[#727987] hover:text-[#10131B]'
                  }`}
                >
                  {city}
                </button>
              ))}
            </div>
          </div>

          {/* Q4: Main Product or Service */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor="quick-offering"
                className="font-display font-semibold text-base text-[#10131B]"
              >
                4. What do you mainly sell or offer? *
              </label>
              <button
                type="button"
                onClick={() => {
                  setMainOffering(selectedCard.sampleOffering);
                  setError('');
                }}
                className="text-xs font-medium text-[#0F766E] hover:underline cursor-pointer"
              >
                Use sample for {category.split(' ')[0]}
              </button>
            </div>
            <div className="relative">
              <Package className="w-4 h-4 text-[#727987] absolute left-3.5 top-3.5" />
              <input
                id="quick-offering"
                type="text"
                value={mainOffering}
                onChange={(e) => {
                  setMainOffering(e.target.value);
                  setError('');
                }}
                placeholder={`e.g., ${selectedCard.sampleOffering}`}
                className="w-full rounded-[10px] border border-[#E7E9EE] bg-white pl-10 pr-4 py-3 text-sm text-[#171B24] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#13B8A6]/40 focus:border-[#13B8A6]"
              />
            </div>
          </div>

          {/* Optional Collapsed Revenue Add-on */}
          <div className="border border-[#E7E9EE] rounded-[12px] bg-[#F5F6F8]/60">
            <button
              type="button"
              onClick={() => setShowOptionalRevenue((v) => !v)}
              className="w-full px-4 py-3 flex items-center justify-between text-xs font-semibold text-[#10131B] cursor-pointer"
            >
              <span>
                Optional: Already know your approximate monthly sales?
                {monthlyRevenue !== null ? ` (${formatINR(monthlyRevenue)})` : ''}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[#727987] transition-transform ${
                  showOptionalRevenue ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showOptionalRevenue && (
              <div className="px-4 pb-4 pt-1 space-y-3 border-t border-[#E7E9EE]">
                <input
                  type="number"
                  min={0}
                  value={monthlyRevenue ?? ''}
                  onChange={(e) => setMonthlyRevenue(safeNumber(e.target.value))}
                  placeholder="Optional monthly sales in INR, e.g. 200000"
                  className="w-full rounded-[10px] border border-[#E7E9EE] bg-white px-4 py-2.5 text-sm font-mono-num text-[#171B24]"
                />
                <div className="flex flex-wrap gap-2">
                  {QUICK_REVENUES.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setMonthlyRevenue(amt)}
                      className={`px-2.5 py-1 text-xs font-mono-num rounded-md border cursor-pointer ${
                        monthlyRevenue === amt
                          ? 'bg-[#10131B] text-white border-[#10131B]'
                          : 'bg-white border-[#E7E9EE] text-[#727987]'
                      }`}
                    >
                      {formatINR(amt)}
                    </button>
                  ))}
                  {monthlyRevenue !== null && (
                    <button
                      type="button"
                      onClick={() => setMonthlyRevenue(null)}
                      className="px-2.5 py-1 text-xs text-slate-600 hover:text-red-700 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="p-3 rounded-[10px] bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="pt-4 border-t border-[#E7E9EE] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-[#727987]">
              Next: LocalBiz AI finds nearby competitors in {location.trim() || 'your area'} and
              opens your business summary.
            </p>
            <button
              type="submit"
              disabled={isGenerating}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-[#10131B] bg-[#13B8A6] hover:bg-[#22d3be] rounded-[10px] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Setting Up Workspace...</span>
                </>
              ) : (
                <>
                  <span>Analyse My Business</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
};
