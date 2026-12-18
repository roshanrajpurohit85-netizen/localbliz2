import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Edit3,
  Loader2,
  Sparkles,
} from 'lucide-react';
import {
  ACQUISITION_METHOD_OPTIONS,
  BUSINESS_CATEGORIES,
  BUSINESS_CHALLENGE_OPTIONS,
  BUSINESS_OBJECTIVE_OPTIONS,
  BUSINESS_TYPES,
  MARKETING_CHANNEL_OPTIONS,
  createEmptyBusinessProfile,
} from '../data/demoBusiness';
import { BusinessProfile, MarketingChannel } from '../types/business';
import { formatINR, safeNumber } from '../utils/formatters';
import { clearFormDraft, loadFormDraft, saveFormDraft } from '../utils/storage';
import { BrandLogo } from './BrandLogo';

interface BusinessFormPageProps {
  initialProfile?: BusinessProfile | null;
  isEditingExisting?: boolean;
  onSubmitProfile: (profile: BusinessProfile) => void;
  onCancel: () => void;
}

const STEPS = [
  { num: 1, label: 'Business Profile' },
  { num: 2, label: 'Financials (INR)' },
  { num: 3, label: 'Marketing' },
  { num: 4, label: 'Customers' },
  { num: 5, label: 'Challenges' },
  { num: 6, label: 'Objectives' },
  { num: 7, label: 'Review' },
];

export const BusinessFormPage: React.FC<BusinessFormPageProps> = ({
  initialProfile,
  isEditingExisting = false,
  onSubmitProfile,
  onCancel,
}) => {
  const [step, setStep] = useState<number>(() => {
    if (isEditingExisting) return 1;
    const draft = loadFormDraft();
    return draft?.step ?? 1;
  });

  const [formData, setFormData] = useState<BusinessProfile>(() => {
    if (initialProfile && isEditingExisting) return initialProfile;
    const draft = loadFormDraft();
    if (draft?.profile && !isEditingExisting) return draft.profile;
    return createEmptyBusinessProfile();
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    if (!isEditingExisting) {
      saveFormDraft(formData, step);
    }
  }, [formData, step, isEditingExisting]);

  const updateField = <K extends keyof BusinessProfile>(key: K, value: BusinessProfile[K]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const toggleMarketingChannel = (channel: MarketingChannel) => {
    setFormData((prev) => {
      if (channel === 'None') {
        return {
          ...prev,
          marketingChannels: prev.marketingChannels.includes('None') ? [] : ['None'],
        };
      }
      const withoutNone = prev.marketingChannels.filter((c) => c !== 'None');
      const exists = withoutNone.includes(channel);
      return {
        ...prev,
        marketingChannels: exists
          ? withoutNone.filter((c) => c !== channel)
          : [...withoutNone, channel],
      };
    });
    if (errors.marketingChannels) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.marketingChannels;
        return next;
      });
    }
  };

  const toggleStringArray = (
    key: 'customerAcquisitionMethods' | 'challenges' | 'objectives',
    item: string
  ) => {
    setFormData((prev) => {
      const current = prev[key];
      const next = current.includes(item)
        ? current.filter((v) => v !== item)
        : [...current, item];
      return { ...prev, [key]: next };
    });
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const validateStep = (targetStep: number): boolean => {
    const newErrors: Record<string, string> = {};

    if (targetStep === 1) {
      if (!formData.businessName.trim()) {
        newErrors.businessName = 'Please enter your business name.';
      }
      if (!formData.location.trim()) {
        newErrors.location = 'Please enter your city or neighborhood location.';
      }
      if (formData.yearsInOperation !== null && formData.yearsInOperation < 0) {
        newErrors.yearsInOperation = 'Years in operation cannot be negative.';
      }
      if (formData.employees !== null && formData.employees < 0) {
        newErrors.employees = 'Number of employees cannot be negative.';
      }
    }

    if (targetStep === 2) {
      if (formData.monthlyRevenue === null) {
        newErrors.monthlyRevenue = 'Please enter average monthly revenue in INR (enter 0 if pre-revenue).';
      }
      if (formData.monthlyOperatingExpenses === null) {
        newErrors.monthlyOperatingExpenses = 'Please enter total monthly operating expenses in INR.';
      }
    }

    if (targetStep === 3) {
      if (formData.marketingChannels.length === 0) {
        newErrors.marketingChannels = 'Select at least one active channel or choose "None".';
      }
    }

    if (targetStep === 4) {
      if (formData.estimatedMonthlyCustomers !== null && formData.estimatedMonthlyCustomers < 0) {
        newErrors.estimatedMonthlyCustomers = 'Monthly customers cannot be negative.';
      }
      if (formData.averageTransactionValue !== null && formData.averageTransactionValue < 0) {
        newErrors.averageTransactionValue = 'Average transaction value cannot be negative.';
      }
    }

    if (targetStep === 5) {
      if (formData.challenges.length === 0 && !formData.customChallenge.trim()) {
        newErrors.challenges = 'Select at least one business challenge or describe your own below.';
      }
    }

    if (targetStep === 6) {
      if (formData.objectives.length === 0) {
        newErrors.objectives = 'Select at least one primary business objective.';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(7, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    setErrors({});
    setStep((s) => Math.max(1, s - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRunAnalysis = () => {
    setIsAnalyzing(true);
    setTimeout(() => {
      clearFormDraft();
      setIsAnalyzing(false);
      onSubmitProfile({
        ...formData,
        isDemo: false,
        updatedAt: new Date().toISOString(),
      });
    }, 650);
  };

  const inputClass =
    'w-full rounded-[10px] border border-[#E3E8E3] bg-white px-3.5 py-2.5 text-sm text-[#17222D] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#16B8A6]/40 focus:border-[#16B8A6]';

  return (
    <div className="min-h-screen bg-[#F5F6F2] pb-16">
      {/* Header */}
      <header className="bg-white border-b border-[#E3E8E3] sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button type="button" onClick={onCancel} className="cursor-pointer">
            <BrandLogo />
          </button>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="px-3.5 py-2 text-xs font-medium text-[#566374] hover:text-[#0C1420] border border-[#E3E8E3] bg-white hover:bg-slate-50 rounded-[10px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isEditingExisting ? 'Back to Dashboard' : 'Back to Home'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-8">
        <div className="mb-6">
          <p className="text-xs font-medium text-[#0F766E]">
            {isEditingExisting ? 'Update Business Profile' : 'Business Diagnostic Onboarding'}
          </p>
          <h1 className="mt-1 font-display font-semibold text-2xl sm:text-3xl text-[#0C1420]">
            {isEditingExisting
              ? `Editing ${formData.businessName || 'Business Profile'}`
              : 'Tell LocalBiz AI about your business'}
          </h1>
          <p className="mt-1 text-sm text-[#566374]">
            Your inputs remain saved as you move between steps. Financial amounts should be entered in INR (₹).
          </p>
        </div>

        {/* Progress Indicator */}
        <div className="bg-white border border-[#E3E8E3] rounded-[16px] elevation-1 p-4 mb-6">
          <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
            {STEPS.map((s) => {
              const isCurrent = step === s.num;
              const isDone = step > s.num;
              return (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => {
                    if (s.num < step || isEditingExisting) {
                      setErrors({});
                      setStep(s.num);
                    }
                  }}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-[10px] text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    isCurrent
                      ? 'bg-[#0C1420] text-white'
                      : isDone
                        ? 'text-[#0F766E] hover:bg-slate-100 cursor-pointer'
                        : 'text-[#566374]'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono-num ${
                      isCurrent
                        ? 'bg-[#16B8A6] text-[#0C1420] font-semibold'
                        : isDone
                          ? 'bg-[#16B8A6]/20 text-[#0F766E]'
                          : 'bg-slate-100 text-[#566374]'
                    }`}
                  >
                    {isDone ? <Check className="w-3 h-3" /> : s.num}
                  </span>
                  <span>{s.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Form Card */}
        <div className="bg-white border border-[#E3E8E3] rounded-[16px] elevation-1 p-6 sm:p-8">
          {/* STEP 1: BUSINESS PROFILE */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display font-semibold text-xl text-[#0C1420]">
                  Step 1. Business Profile
                </h2>
                <p className="text-sm text-[#566374] mt-1">
                  Core identity, industry classification, and operating scale.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-[#17222D] mb-1.5">
                    Business Name *
                  </label>
                  <input
                    type="text"
                    value={formData.businessName}
                    onChange={(e) => updateField('businessName', e.target.value)}
                    placeholder="e.g., Urban Threads or Spice Route Cafe"
                    className={inputClass}
                  />
                  {errors.businessName && (
                    <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> {errors.businessName}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#17222D] mb-1.5">
                    Business Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => updateField('category', e.target.value as any)}
                    className={inputClass}
                  >
                    {BUSINESS_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#17222D] mb-1.5">
                    Specific Industry / Niche
                  </label>
                  <input
                    type="text"
                    value={formData.industry}
                    onChange={(e) => updateField('industry', e.target.value)}
                    placeholder="e.g., Casual Apparel Boutique, Specialty Bakery"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#17222D] mb-1.5">
                    Business Location *
                  </label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => updateField('location', e.target.value)}
                    placeholder="e.g., Navi Mumbai, Maharashtra"
                    className={inputClass}
                  />
                  {errors.location && (
                    <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> {errors.location}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#17222D] mb-1.5">
                    Business Type
                  </label>
                  <select
                    value={formData.businessType}
                    onChange={(e) => updateField('businessType', e.target.value as any)}
                    className={inputClass}
                  >
                    {BUSINESS_TYPES.map((bt) => (
                      <option key={bt} value={bt}>
                        {bt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#17222D] mb-1.5">
                    Years in Operation
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={formData.yearsInOperation ?? ''}
                    onChange={(e) => updateField('yearsInOperation', safeNumber(e.target.value))}
                    placeholder="e.g., 3"
                    className={`${inputClass} font-mono-num`}
                  />
                  {errors.yearsInOperation && (
                    <p className="mt-1.5 text-xs text-red-600">{errors.yearsInOperation}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#17222D] mb-1.5">
                    Number of Employees
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formData.employees ?? ''}
                    onChange={(e) => updateField('employees', safeNumber(e.target.value))}
                    placeholder="e.g., 3"
                    className={`${inputClass} font-mono-num`}
                  />
                  {errors.employees && (
                    <p className="mt-1.5 text-xs text-red-600">{errors.employees}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: FINANCIAL INFORMATION */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display font-semibold text-xl text-[#0C1420]">
                  Step 2. Financial Information (Monthly INR)
                </h2>
                <p className="text-sm text-[#566374] mt-1">
                  Enter average monthly amounts in Indian Rupees (₹). Leave optional breakdowns blank if
                  unavailable—the engine marks missing fields transparently rather than penalizing them.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-[#17222D] mb-1.5">
                    Average Monthly Revenue (₹) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formData.monthlyRevenue ?? ''}
                    onChange={(e) => updateField('monthlyRevenue', safeNumber(e.target.value))}
                    placeholder="e.g., 200000"
                    className={`${inputClass} font-mono-num`}
                  />
                  {errors.monthlyRevenue && (
                    <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> {errors.monthlyRevenue}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#17222D] mb-1.5">
                    Total Monthly Operating Expenses (₹) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formData.monthlyOperatingExpenses ?? ''}
                    onChange={(e) =>
                      updateField('monthlyOperatingExpenses', safeNumber(e.target.value))
                    }
                    placeholder="e.g., 160000"
                    className={`${inputClass} font-mono-num`}
                  />
                  {errors.monthlyOperatingExpenses && (
                    <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> {errors.monthlyOperatingExpenses}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#17222D] mb-1.5">
                    Monthly Marketing Budget (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formData.monthlyMarketingBudget ?? ''}
                    onChange={(e) =>
                      updateField('monthlyMarketingBudget', safeNumber(e.target.value))
                    }
                    placeholder="e.g., 10000"
                    className={`${inputClass} font-mono-num`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#17222D] mb-1.5">
                    Monthly Shop / Office Rent (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formData.monthlyRent ?? ''}
                    onChange={(e) => updateField('monthlyRent', safeNumber(e.target.value))}
                    placeholder="e.g., 48000"
                    className={`${inputClass} font-mono-num`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#17222D] mb-1.5">
                    Employee / Payroll Expenses (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formData.employeeExpenses ?? ''}
                    onChange={(e) => updateField('employeeExpenses', safeNumber(e.target.value))}
                    placeholder="e.g., 54000"
                    className={`${inputClass} font-mono-num`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#17222D] mb-1.5">
                    Other Operating Costs (Utilities, Inventory Ops, etc.) (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formData.otherOperatingCosts ?? ''}
                    onChange={(e) => updateField('otherOperatingCosts', safeNumber(e.target.value))}
                    placeholder="e.g., 48000"
                    className={`${inputClass} font-mono-num`}
                  />
                </div>
              </div>

              {formData.monthlyRevenue !== null && formData.monthlyOperatingExpenses !== null && (
                <div className="p-4 rounded-[10px] bg-[#F5F6F2] border border-[#E3E8E3] flex flex-wrap items-center justify-between gap-4 text-sm">
                  <div>
                    <span className="text-[#566374]">Estimated Operating Profit: </span>
                    <span
                      className={`font-mono-num font-semibold ${
                        formData.monthlyRevenue - formData.monthlyOperatingExpenses >= 0
                          ? 'text-emerald-700'
                          : 'text-red-700'
                      }`}
                    >
                      {formatINR(formData.monthlyRevenue - formData.monthlyOperatingExpenses)}
                    </span>
                  </div>
                  <span className="text-xs text-[#566374]">
                    Estimate based on entered operating costs (pre-tax)
                  </span>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: MARKETING INFORMATION */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display font-semibold text-xl text-[#0C1420]">
                  Step 3. Marketing Information
                </h2>
                <p className="text-sm text-[#566374] mt-1">
                  Tell us where customers currently find you and how active your digital channels are.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#17222D] mb-2">
                  Current Marketing Channels *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {MARKETING_CHANNEL_OPTIONS.map((ch) => {
                    const checked = formData.marketingChannels.includes(ch);
                    return (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => toggleMarketingChannel(ch)}
                        className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-[10px] border text-sm text-left transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#0C1420] text-white border-[#0C1420]'
                            : 'bg-white text-[#17222D] border-[#E3E8E3] hover:border-[#16B8A6]'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center border ${
                            checked
                              ? 'bg-[#16B8A6] border-[#16B8A6] text-[#0C1420]'
                              : 'border-slate-400'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <span className="truncate">{ch}</span>
                      </button>
                    );
                  })}
                </div>
                {errors.marketingChannels && (
                  <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.marketingChannels}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-[#17222D] mb-1.5">
                    Social Media Presence
                  </label>
                  <select
                    value={formData.socialMediaPresence}
                    onChange={(e) => updateField('socialMediaPresence', e.target.value as any)}
                    className={inputClass}
                  >
                    <option value="Strong & Active">Strong & Active (3+ posts/week)</option>
                    <option value="Moderate / Occasional">Moderate / Occasional</option>
                    <option value="Minimal / Inactive">Minimal / Inactive</option>
                    <option value="None">None</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#17222D] mb-1.5">
                    Monthly Advertising Spend (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formData.advertisingExpenditure ?? ''}
                    onChange={(e) =>
                      updateField('advertisingExpenditure', safeNumber(e.target.value))
                    }
                    placeholder="e.g., 6000"
                    className={`${inputClass} font-mono-num`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#17222D] mb-2">
                  How Do Customers Primarily Find You?
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ACQUISITION_METHOD_OPTIONS.map((method) => {
                    const checked = formData.customerAcquisitionMethods.includes(method);
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => toggleStringArray('customerAcquisitionMethods', method)}
                        className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-[10px] border text-sm text-left transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#16B8A6]/15 border-[#0F766E] text-[#0C1420] font-medium'
                            : 'bg-white border-[#E3E8E3] text-[#17222D] hover:border-slate-400'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                            checked
                              ? 'bg-[#0F766E] border-[#0F766E] text-white'
                              : 'border-slate-400'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <span>{method}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#17222D] mb-1.5">
                  Marketing Challenges (Optional)
                </label>
                <textarea
                  rows={2}
                  value={formData.marketingChallenges}
                  onChange={(e) => updateField('marketingChallenges', e.target.value)}
                  placeholder="e.g., Low engagement on Instagram, unsure what content converts to walk-ins..."
                  className={inputClass}
                />
              </div>
            </div>
          )}

          {/* STEP 4: CUSTOMER INFORMATION */}
          {step === 4 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display font-semibold text-xl text-[#0C1420]">
                  Step 4. Customer Information
                </h2>
                <p className="text-sm text-[#566374] mt-1">
                  Describe your core customer profile, monthly volume, and average order value.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-[#17222D] mb-1.5">
                    Target Customer Age Group
                  </label>
                  <select
                    value={formData.targetAgeGroup}
                    onChange={(e) => updateField('targetAgeGroup', e.target.value as any)}
                    className={inputClass}
                  >
                    <option value="Gen Z (16–24)">Gen Z (16–24)</option>
                    <option value="Young Adults (25–35)">Young Adults (25–35)</option>
                    <option value="Families & Mid-Career (36–50)">Families & Mid-Career (36–50)</option>
                    <option value="Seniors (50+)">Seniors (50+)</option>
                    <option value="All Age Groups">All Age Groups</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#17222D] mb-1.5">
                    Target Customer Category
                  </label>
                  <select
                    value={formData.targetCustomerCategory}
                    onChange={(e) => updateField('targetCustomerCategory', e.target.value as any)}
                    className={inputClass}
                  >
                    <option value="Budget-Conscious Shoppers">Budget-Conscious Shoppers</option>
                    <option value="Middle-Income Everyday Buyers">Middle-Income Everyday Buyers</option>
                    <option value="Premium / Lifestyle Buyers">Premium / Lifestyle Buyers</option>
                    <option value="Students & Youth">Students & Youth</option>
                    <option value="Local Businesses (B2B)">Local Businesses (B2B)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#17222D] mb-1.5">
                    Estimated Monthly Customers
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formData.estimatedMonthlyCustomers ?? ''}
                    onChange={(e) =>
                      updateField('estimatedMonthlyCustomers', safeNumber(e.target.value))
                    }
                    placeholder="e.g., 250"
                    className={`${inputClass} font-mono-num`}
                  />
                  {errors.estimatedMonthlyCustomers && (
                    <p className="mt-1.5 text-xs text-red-600">{errors.estimatedMonthlyCustomers}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#17222D] mb-1.5">
                    Average Transaction Value (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formData.averageTransactionValue ?? ''}
                    onChange={(e) =>
                      updateField('averageTransactionValue', safeNumber(e.target.value))
                    }
                    placeholder="e.g., 800"
                    className={`${inputClass} font-mono-num`}
                  />
                  {errors.averageTransactionValue && (
                    <p className="mt-1.5 text-xs text-red-600">{errors.averageTransactionValue}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-[#17222D] mb-1.5">
                    Customer Retention Challenges (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={formData.customerRetentionChallenges}
                    onChange={(e) => updateField('customerRetentionChallenges', e.target.value)}
                    placeholder="e.g., Customers buy once during festive season and do not return..."
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: BUSINESS CHALLENGES */}
          {step === 5 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display font-semibold text-xl text-[#0C1420]">
                  Step 5. Current Business Challenges
                </h2>
                <p className="text-sm text-[#566374] mt-1">
                  Select all obstacles currently limiting your store or service growth.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {BUSINESS_CHALLENGE_OPTIONS.map((ch) => {
                  const checked = formData.challenges.includes(ch);
                  return (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => toggleStringArray('challenges', ch)}
                      className={`flex items-center gap-2.5 px-4 py-3 rounded-[10px] border text-sm text-left transition-colors cursor-pointer ${
                        checked
                          ? 'bg-[#0C1420] text-white border-[#0C1420]'
                          : 'bg-white text-[#17222D] border-[#E3E8E3] hover:border-[#16B8A6]'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                          checked
                            ? 'bg-[#16B8A6] border-[#16B8A6] text-[#0C1420]'
                            : 'border-slate-400'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                      <span>{ch}</span>
                    </button>
                  );
                })}
              </div>
              {errors.challenges && (
                <p className="text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> {errors.challenges}
                </p>
              )}

              <div>
                <label className="block text-sm font-medium text-[#17222D] mb-1.5">
                  Additional Challenge Notes (Custom Input)
                </label>
                <textarea
                  rows={3}
                  value={formData.customChallenge}
                  onChange={(e) => updateField('customChallenge', e.target.value)}
                  placeholder="Describe any specific local competition, staffing, or seasonal challenges..."
                  className={inputClass}
                />
              </div>
            </div>
          )}

          {/* STEP 6: BUSINESS OBJECTIVES */}
          {step === 6 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display font-semibold text-xl text-[#0C1420]">
                  Step 6. Business Objectives
                </h2>
                <p className="text-sm text-[#566374] mt-1">
                  Choose the outcomes you want your 7, 30, and 90-day roadmap to prioritize.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {BUSINESS_OBJECTIVE_OPTIONS.map((obj) => {
                  const checked = formData.objectives.includes(obj);
                  return (
                    <button
                      key={obj}
                      type="button"
                      onClick={() => toggleStringArray('objectives', obj)}
                      className={`flex items-center gap-2.5 px-4 py-3 rounded-[10px] border text-sm text-left transition-colors cursor-pointer ${
                        checked
                          ? 'bg-[#16B8A6]/15 border-[#0F766E] text-[#0C1420] font-medium'
                          : 'bg-white text-[#17222D] border-[#E3E8E3] hover:border-slate-400'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                          checked
                            ? 'bg-[#0F766E] border-[#0F766E] text-white'
                            : 'border-slate-400'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                      <span>{obj}</span>
                    </button>
                  );
                })}
              </div>
              {errors.objectives && (
                <p className="text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> {errors.objectives}
                </p>
              )}

              <div className="p-4 rounded-[10px] bg-[#F5F6F2] border border-[#E3E8E3]">
                <div className="flex items-center justify-between gap-4 mb-2">
                  <label className="text-sm font-medium text-[#17222D]">
                    Target Monthly Revenue Growth Scenario (%)
                  </label>
                  <span className="font-mono-num text-sm font-semibold text-[#0F766E]">
                    +{formData.targetGrowthPercentage}%
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={50}
                  step={5}
                  value={formData.targetGrowthPercentage}
                  onChange={(e) => updateField('targetGrowthPercentage', Number(e.target.value))}
                  className="w-full accent-[#16B8A6]"
                />
                {formData.monthlyRevenue !== null && (
                  <p className="mt-2 text-xs text-[#566374]">
                    Illustrative Monthly Revenue Target:{' '}
                    <span className="font-mono-num font-semibold text-[#0C1420]">
                      {formatINR(formData.monthlyRevenue * (1 + formData.targetGrowthPercentage / 100))}
                    </span>
                  </p>
                )}
              </div>
            </div>
          )}

          {/* STEP 7: REVIEW INFORMATION */}
          {step === 7 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display font-semibold text-xl text-[#0C1420]">
                  Review Your Business Information
                </h2>
                <p className="text-sm text-[#566374] mt-1">
                  Verify your inputs below or jump back to edit any section before generating your report.
                </p>
              </div>

              <div className="divide-y divide-[#E3E8E3] border border-[#E3E8E3] rounded-[16px] overflow-hidden">
                <div className="p-4 flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-medium text-[#566374]">1. Business Profile</div>
                    <div className="mt-1 font-display font-semibold text-[#0C1420]">
                      {formData.businessName} · {formData.category}
                    </div>
                    <div className="text-sm text-[#566374] mt-0.5">
                      {formData.location} · {formData.businessType} ·{' '}
                      {formData.yearsInOperation ?? 'N/A'} yrs · {formData.employees ?? 'N/A'} staff
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:text-[#0C1420] shrink-0 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                </div>

                <div className="p-4 flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-medium text-[#566374]">2. Financials (Monthly INR)</div>
                    <div className="mt-1 text-sm text-[#17222D] font-mono-num">
                      Revenue: {formatINR(formData.monthlyRevenue)} · Expenses:{' '}
                      {formatINR(formData.monthlyOperatingExpenses)} · Marketing:{' '}
                      {formatINR(formData.monthlyMarketingBudget)}
                    </div>
                    <div className="text-xs text-[#566374] mt-0.5 font-mono-num">
                      Rent: {formatINR(formData.monthlyRent)} · Payroll:{' '}
                      {formatINR(formData.employeeExpenses)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:text-[#0C1420] shrink-0 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                </div>

                <div className="p-4 flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-medium text-[#566374]">3. Marketing</div>
                    <div className="mt-1 text-sm text-[#17222D]">
                      Channels: {formData.marketingChannels.join(', ') || 'None'} · Social:{' '}
                      {formData.socialMediaPresence}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:text-[#0C1420] shrink-0 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                </div>

                <div className="p-4 flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-medium text-[#566374]">4. Customers</div>
                    <div className="mt-1 text-sm text-[#17222D]">
                      {formData.targetAgeGroup} · {formData.targetCustomerCategory}
                    </div>
                    <div className="text-xs text-[#566374] mt-0.5 font-mono-num">
                      Monthly Customers: {formData.estimatedMonthlyCustomers ?? 'Unavailable'} · Avg
                      Ticket: {formatINR(formData.averageTransactionValue)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:text-[#0C1420] shrink-0 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                </div>

                <div className="p-4 flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-medium text-[#566374]">5. Challenges</div>
                    <div className="mt-1 text-sm text-[#17222D]">
                      {formData.challenges.join(', ') || formData.customChallenge}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(5)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:text-[#0C1420] shrink-0 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                </div>

                <div className="p-4 flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-medium text-[#566374]">6. Objectives</div>
                    <div className="mt-1 text-sm text-[#17222D]">
                      {formData.objectives.join(', ')} (Target Growth: +{formData.targetGrowthPercentage}%)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(6)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:text-[#0C1420] shrink-0 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Controls */}
          <div className="mt-8 pt-6 border-t border-[#E3E8E3] flex items-center justify-between gap-4">
            {step > 1 ? (
              <button
                type="button"
                onClick={handleBack}
                disabled={isAnalyzing}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#17222D] bg-white border border-[#E3E8E3] hover:bg-slate-50 rounded-[10px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
            ) : (
              <div />
            )}

            {step < 7 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0C1420] hover:bg-[#172538] rounded-[10px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRunAnalysis}
                disabled={isAnalyzing}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-[#0C1420] bg-[#16B8A6] hover:bg-[#22d3be] rounded-[10px] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Running Business Intelligence Engine...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generate Business Analysis</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
