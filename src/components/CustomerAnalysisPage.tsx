import React from 'react';
import { CheckCircle2, HeartHandshake, Sparkles, UserCheck, Users } from 'lucide-react';
import { BusinessProfile, CustomerMarketAnalysis } from '../types/business';

interface CustomerAnalysisPageProps {
  profile: BusinessProfile;
  customerAnalysis: CustomerMarketAnalysis;
}

export const CustomerAnalysisPage: React.FC<CustomerAnalysisPageProps> = ({
  profile,
  customerAnalysis,
}) => {
  const {
    idealCustomerProfile,
    segmentationSummary,
    buyingMotivations,
    retentionOpportunities,
    experienceImprovements,
    acquisitionOpportunities,
    whyCustomersChooseCompetitors,
  } = customerAnalysis;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6">
        <div className="text-xs font-medium text-[#0F766E]">
          Customer & Market Intelligence · {profile.businessName}
        </div>
        <h2 className="mt-1 font-display font-bold text-2xl text-[#10131B]">
          Customer & Market Analysis
        </h2>
        <p className="mt-1 text-sm text-[#727987] max-w-3xl">
          Evaluates your target audience, spending tier, and retention levers. Where direct
          demographic or behavioral records were not provided, points are explicitly marked as
          hypotheses rather than verified customer data.
        </p>
      </div>

      {/* Ideal Customer Profile Card */}
      <section className="bg-[#10131B] text-white rounded-[16px] elevation-2 p-6 sm:p-7">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-[#13B8A6]">
            <UserCheck className="w-4 h-4" />
            <span>
              Ideal Customer Profile (ICP)
              {idealCustomerProfile.isHypothesis ? ' · Preliminary Hypothesis' : ''}
            </span>
          </div>
        </div>
        <h3 className="mt-2 font-display font-bold text-2xl text-white">
          {idealCustomerProfile.title}
        </h3>
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/15 text-sm">
          <div>
            <div className="text-xs text-slate-400">Age & Spending Tier</div>
            <div className="mt-1 font-medium text-white">{idealCustomerProfile.spendingTier}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Visit / Purchase Pattern</div>
            <div className="mt-1 text-slate-200">{idealCustomerProfile.visitFrequencyHypothesis}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Primary Buying Need</div>
            <div className="mt-1 text-slate-200">{idealCustomerProfile.primaryNeed}</div>
          </div>
        </div>
      </section>

      {/* Customer Segmentation */}
      <section className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6">
        <div className="flex items-center gap-2 text-sm font-bold text-[#10131B]">
          <Users className="w-4 h-4 text-[#0F766E]" />
          <span>Customer Segmentation</span>
        </div>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          {segmentationSummary.map((seg) => (
            <div key={seg.segment} className="border border-[#E7E9EE] rounded-[10px] p-4 bg-[#F5F6F8]/60">
              <div className="font-display font-semibold text-sm text-[#10131B]">{seg.segment}</div>
              <div className="mt-1 text-xs font-medium text-[#0F766E]">{seg.shareHypothesis}</div>
              <p className="mt-2 text-xs text-[#727987] leading-relaxed">
                Buying Trigger: {seg.buyingTrigger}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Motivations & Action Opportunities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#10131B]">
            <Sparkles className="w-4 h-4 text-[#0F766E]" />
            <span>Potential Buying Motivations</span>
          </div>
          <ul className="space-y-3 text-sm text-[#171B24]">
            {buyingMotivations.map((m, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#13B8A6] mt-0.5 shrink-0" />
                <div>
                  <span>{m.text}</span>
                  {m.isHypothesis && (
                    <span className="block text-[11px] text-[#727987]">
                      Hypothesis — validate via brief customer feedback at checkout
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {whyCustomersChooseCompetitors && whyCustomersChooseCompetitors.length > 0 && (
            <div className="pt-4 border-t border-[#E7E9EE]">
              <div className="text-xs font-semibold text-amber-800 mb-2">
                Why Buyers May Choose Nearby Competitors Instead
              </div>
              <ul className="space-y-1.5 text-xs text-[#727987]">
                {whyCustomersChooseCompetitors.map((reason, idx) => (
                  <li key={idx}>• {reason}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#10131B]">
            <HeartHandshake className="w-4 h-4 text-[#0F766E]" />
            <span>Retention & Experience Improvements</span>
          </div>
          <div className="space-y-3 text-sm">
            <div>
              <div className="text-xs font-semibold text-[#727987] mb-1.5">
                Retention Opportunities
              </div>
              <ul className="space-y-1.5 text-[#171B24]">
                {retentionOpportunities.map((r, i) => (
                  <li key={i}>• {r}</li>
                ))}
              </ul>
            </div>
            <div className="pt-3 border-t border-[#E7E9EE]">
              <div className="text-xs font-semibold text-[#727987] mb-1.5">
                In-Store / Service Experience Improvements
              </div>
              <ul className="space-y-1.5 text-[#171B24]">
                {experienceImprovements.map((e, i) => (
                  <li key={i}>• {e}</li>
                ))}
              </ul>
            </div>
            <div className="pt-3 border-t border-[#E7E9EE]">
              <div className="text-xs font-semibold text-[#727987] mb-1.5">
                Customer Acquisition Opportunities
              </div>
              <ul className="space-y-1.5 text-[#171B24]">
                {acquisitionOpportunities.map((a, i) => (
                  <li key={i}>• {a}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
