import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Globe,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { BUSINESS_CATEGORIES } from '../data/demoBusiness';
import { useAuth } from '../contexts/AuthContext';
import {
  buildDeterministicContentDraft,
  evaluateBusinessPresence,
} from '../engine/presenceAndQualityEngine';
import {
  BrandTone,
  BusinessProfile,
  ContentDraftRecord,
  CurrencyCode,
} from '../types/business';

interface PresenceHubPageProps {
  profile: BusinessProfile;
  drafts: ContentDraftRecord[];
  onSaveProfile: (updated: BusinessProfile, msg: string) => void;
  onSaveDraft: (draft: ContentDraftRecord) => void;
  onDeleteDraft: (draftId: string) => void;
}

const DRAFT_TYPES: ContentDraftRecord['draftType'][] = [
  'Business Description',
  'Social Post',
  'Customer Announcement',
  'Promotional Offer',
  'Service Summary',
];

const BRAND_TONES: BrandTone[] = ['Warm & Local', 'Professional', 'Bold Retail', 'Concise'];

const CURRENCIES: Array<{ code: CurrencyCode; label: string }> = [
  { code: 'INR', label: 'INR (₹) — India' },
  { code: 'USD', label: 'USD ($) — United States' },
  { code: 'GBP', label: 'GBP (£) — United Kingdom' },
  { code: 'EUR', label: 'EUR (€) — Eurozone' },
  { code: 'AED', label: 'AED — United Arab Emirates' },
];

export const PresenceHubPage: React.FC<PresenceHubPageProps> = ({
  profile,
  drafts,
  onSaveProfile,
  onSaveDraft,
  onDeleteDraft,
}) => {
  const { user } = useAuth();

  // Central Info Hub editable state
  const [businessName, setBusinessName] = useState(profile.businessName || '');
  const [category, setCategory] = useState(profile.category);
  const [industry, setIndustry] = useState(profile.industry || '');
  const [location, setLocation] = useState(profile.location || '');
  const [country, setCountry] = useState(profile.country || 'India');
  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>(profile.currencyCode || 'INR');
  const [phone, setPhone] = useState(profile.phone || '');
  const [website, setWebsite] = useState(profile.website || '');
  const [openingHours, setOpeningHours] = useState(profile.openingHours || '');
  const [businessDescription, setBusinessDescription] = useState(profile.businessDescription || '');
  const [servicesText, setServicesText] = useState(
    (profile.servicesOffered || []).join(', ')
  );
  const [brandTone, setBrandTone] = useState<BrandTone>(profile.brandTone || 'Warm & Local');
  const [searchKeywords, setSearchKeywords] = useState(profile.searchKeywords || '');

  // Data Quality Filter
  const [qualityFilter, setQualityFilter] = useState<'all' | 'issues' | 'verified'>('all');

  // Content Draft Studio
  const [draftType, setDraftType] = useState<ContentDraftRecord['draftType']>('Business Description');
  const [draftTone, setDraftTone] = useState<BrandTone>(profile.brandTone || 'Warm & Local');
  const [topicNote, setTopicNote] = useState('');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [generating, setGenerating] = useState(false);
  const [draftMode, setDraftMode] = useState<'ai' | 'rule-engine' | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const liveDraftProfile: BusinessProfile = useMemo(
    () => ({
      ...profile,
      businessName,
      category,
      industry,
      location,
      country,
      currencyCode,
      phone,
      website,
      openingHours,
      businessDescription,
      servicesOffered: servicesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      brandTone,
      searchKeywords,
    }),
    [
      profile,
      businessName,
      category,
      industry,
      location,
      country,
      currencyCode,
      phone,
      website,
      openingHours,
      businessDescription,
      servicesText,
      brandTone,
      searchKeywords,
    ]
  );

  const audit = useMemo(() => evaluateBusinessPresence(liveDraftProfile), [liveDraftProfile]);

  const filteredFields = useMemo(() => {
    if (qualityFilter === 'issues') {
      return audit.fields.filter((f) => f.status !== 'Verified' && f.status !== 'User-Provided');
    }
    if (qualityFilter === 'verified') {
      return audit.fields.filter((f) => f.status === 'Verified' || f.status === 'User-Provided');
    }
    return audit.fields;
  }, [audit.fields, qualityFilter]);

  const handleSaveHub = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile(
      {
        ...liveDraftProfile,
        presenceLastVerifiedAt: new Date().toISOString(),
      },
      'Business Information Hub saved across workspace'
    );
  };

  const handleGenerateDraft = async () => {
    setGenerating(true);
    try {
      const token = user ? await user.getIdToken().catch(() => null) : null;
      if (token) {
        const res = await fetch('/api/presence/draft', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            businessName,
            category,
            location,
            offerings: servicesText || industry || category,
            openingHours,
            phone,
            draftType,
            tone: draftTone,
            topicNote,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            ok?: boolean;
            title?: string;
            content?: string;
            mode?: 'ai' | 'rule-engine';
          };
          if (data.content) {
            setDraftTitle(data.title || `${businessName || 'Business'} — ${draftType}`);
            setDraftContent(data.content);
            setDraftMode(data.mode || 'ai');
            return;
          }
        }
      }

      const local = buildDeterministicContentDraft({
        profile: liveDraftProfile,
        draftType,
        tone: draftTone,
        topicNote,
      });
      setDraftTitle(local.title);
      setDraftContent(local.content);
      setDraftMode('rule-engine');
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveCurrentDraft = () => {
    if (!draftContent.trim()) return;
    const record: ContentDraftRecord = {
      id: `draft-${Date.now()}`,
      businessId: profile.id,
      draftType,
      tone: draftTone,
      title: draftTitle.trim() || `${businessName || 'Business'} — ${draftType}`,
      content: draftContent.trim(),
      createdAt: new Date().toISOString(),
    };
    onSaveDraft(record);
  };

  const handleCopyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Profile Quality Score */}
      <section className="bg-white border border-[#E3E8E3] rounded-[16px] elevation-1 p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-[#0F766E]">
              Business Presence &amp; Data Quality Hub · Single Source of Truth
            </div>
            <h2 className="mt-1 font-display font-semibold text-2xl text-[#0C1420]">
              Central Business Profile, Consistency &amp; Content Studio
            </h2>
            <p className="mt-1 text-sm text-[#566374] max-w-2xl">
              Maintain one clean record of contact details, hours, offerings, market keywords, and
              currency across all LocalBiz AI diagnostics and drafts.
            </p>
          </div>

          <div className="border border-[#E3E8E3] rounded-[16px] px-5 py-4 bg-[#F5F6F2] min-w-[260px]">
            <div className="text-xs text-[#566374]">Profile Quality Score</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono-num text-3xl font-semibold text-[#0C1420]">
                {audit.profileQualityScore}
              </span>
              <span className="text-xs text-[#566374] font-mono-num">/ 100</span>
            </div>
            <div className="mt-1 text-xs text-[#0F766E] font-medium">
              {audit.completenessPct}% Complete · {audit.consistencyPct}% Consistent
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-[10px] bg-[#F5F6F2] border border-[#E3E8E3] text-xs text-[#566374] flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
          <span>{audit.scoreDisclaimer}</span>
        </div>
      </section>

      {/* Central Profile Editor */}
      <form
        onSubmit={handleSaveHub}
        className="bg-white border border-[#E3E8E3] rounded-[16px] elevation-1 p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-semibold text-lg text-[#0C1420]">
              Business Information Hub
            </h3>
            <p className="text-xs text-[#566374]">
              {profile.presenceLastVerifiedAt
                ? `Last reviewed ${new Date(profile.presenceLastVerifiedAt).toLocaleDateString('en-IN')}`
                : 'Updates flow directly into Market Intelligence, Presence Audit, and Copy Drafts'}
            </p>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0C1420] hover:bg-[#172538] rounded-[10px] cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Information Hub</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div>
            <label className="block text-xs font-semibold text-[#566374] mb-1">
              Business Name
            </label>
            <input
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="w-full px-3 py-2 border border-[#E3E8E3] rounded-[10px] text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#566374] mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as BusinessProfile['category'])}
              className="w-full px-3 py-2 border border-[#E3E8E3] rounded-[10px] text-sm bg-white"
            >
              {BUSINESS_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#566374] mb-1">
              Niche / Specialization
            </label>
            <input
              type="text"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="e.g., Men's casual & festive ethnic wear"
              className="w-full px-3 py-2 border border-[#E3E8E3] rounded-[10px] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#566374] mb-1">
              Primary Area / Address
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Sector 17, Vashi, Navi Mumbai"
              className="w-full px-3 py-2 border border-[#E3E8E3] rounded-[10px] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#566374] mb-1">
              Phone / WhatsApp Number
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98XXXXXXXX"
              className="w-full px-3 py-2 border border-[#E3E8E3] rounded-[10px] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#566374] mb-1">
              Website or Storefront URL
            </label>
            <input
              type="text"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://yourstore.in"
              className="w-full px-3 py-2 border border-[#E3E8E3] rounded-[10px] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#566374] mb-1">
              Opening Hours
            </label>
            <input
              type="text"
              value={openingHours}
              onChange={(e) => setOpeningHours(e.target.value)}
              placeholder="Mon–Sun 10:30 AM – 9:30 PM"
              className="w-full px-3 py-2 border border-[#E3E8E3] rounded-[10px] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#566374] mb-1">
              Market &amp; Currency
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="India"
                className="px-3 py-2 border border-[#E3E8E3] rounded-[10px] text-sm"
              />
              <select
                value={currencyCode}
                onChange={(e) => setCurrencyCode(e.target.value as CurrencyCode)}
                className="px-2 py-2 border border-[#E3E8E3] rounded-[10px] text-sm bg-white"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#566374] mb-1">
              Local Search Keywords
            </label>
            <input
              type="text"
              value={searchKeywords}
              onChange={(e) => setSearchKeywords(e.target.value)}
              placeholder="casual menswear, linen shirts Vashi"
              className="w-full px-3 py-2 border border-[#E3E8E3] rounded-[10px] text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#566374] mb-1">
              Public Business Description
            </label>
            <textarea
              rows={2}
              value={businessDescription}
              onChange={(e) => setBusinessDescription(e.target.value)}
              placeholder="2 concise sentences explaining who you serve, key products, and what makes the store easy to choose..."
              className="w-full px-3 py-2 border border-[#E3E8E3] rounded-[10px] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#566374] mb-1">
              Preferred Brand Tone
            </label>
            <select
              value={brandTone}
              onChange={(e) => setBrandTone(e.target.value as BrandTone)}
              className="w-full px-3 py-2 border border-[#E3E8E3] rounded-[10px] text-sm bg-white"
            >
              {BRAND_TONES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#566374] mb-1">
            Key Products / Services (comma-separated)
          </label>
          <input
            type="text"
            value={servicesText}
            onChange={(e) => setServicesText(e.target.value)}
            placeholder="Cotton Shirts, Kurta Sets, Custom Alterations, Express Neighborhood Delivery"
            className="w-full px-3 py-2 border border-[#E3E8E3] rounded-[10px] text-sm"
          />
        </div>
      </form>

      {/* Data Quality Centre */}
      <section className="bg-white border border-[#E3E8E3] rounded-[16px] elevation-1 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-semibold text-lg text-[#0C1420]">
              Data Quality &amp; Provenance Centre
            </h3>
            <p className="text-xs text-[#566374]">
              {audit.verifiedCount} verified/entered · {audit.missingCount} missing ·{' '}
              {audit.conflictCount} conflicting · {audit.outdatedCount} outdated
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            {(['all', 'issues', 'verified'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setQualityFilter(tab)}
                className={`px-3 py-1.5 rounded-[10px] font-medium border cursor-pointer ${
                  qualityFilter === tab
                    ? 'bg-[#0C1420] text-white border-[#0C1420]'
                    : 'bg-white text-[#566374] border-[#E3E8E3] hover:bg-slate-50'
                }`}
              >
                {tab === 'all' ? 'All Checks' : tab === 'issues' ? 'Needs Attention' : 'Verified'}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E3E8E3] text-[#566374]">
                <th className="py-2 pr-4 font-semibold">Field / Check</th>
                <th className="py-2 pr-4 font-semibold">Current Value</th>
                <th className="py-2 pr-4 font-semibold">Status &amp; Source</th>
                <th className="py-2 pr-4 font-semibold">Used In</th>
                <th className="py-2 font-semibold">Action Needed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E8E3]">
              {filteredFields.map((f) => (
                <tr key={f.key}>
                  <td className="py-3 pr-4 font-semibold text-[#0C1420]">{f.label}</td>
                  <td className="py-3 pr-4 text-[#17222D] max-w-[220px]">{f.valueSummary}</td>
                  <td className="py-3 pr-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        f.status === 'Verified' || f.status === 'User-Provided'
                          ? 'text-emerald-700'
                          : f.status === 'Conflicting'
                            ? 'text-red-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {f.status === 'Verified' || f.status === 'User-Provided' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      )}
                      {f.status}
                    </span>
                    <div className="text-[11px] text-[#566374]">{f.trustCategory}</div>
                  </td>
                  <td className="py-3 pr-4 text-[#566374]">{f.usedInModules.join(' · ')}</td>
                  <td className="py-3 text-[#566374]">
                    {f.issueNote || <span className="text-emerald-700">Ready</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* AI-Assisted Business Content Studio */}
      <section className="bg-white border border-[#16B8A6]/45 rounded-[16px] elevation-1 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#6D28D9] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#7C3AED]" />
              <span>AI-Assisted Business Content Studio · Drafts Only (Never Auto-Published)</span>
            </div>
            <h3 className="mt-1 font-display font-semibold text-lg text-[#0C1420]">
              Generate Grounded Store Descriptions, Updates &amp; Service Summaries
            </h3>
          </div>
          {draftMode && (
            <span className="text-xs text-[#566374]">
              Source: {draftMode === 'ai' ? 'Gemini Draft Assistant' : 'Template Rule Engine'}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-[#566374] mb-1">Draft Type</label>
            <select
              value={draftType}
              onChange={(e) => setDraftType(e.target.value as ContentDraftRecord['draftType'])}
              className="w-full px-3 py-2 border border-[#E3E8E3] rounded-[10px] text-sm bg-white"
            >
              {DRAFT_TYPES.map((dt) => (
                <option key={dt} value={dt}>
                  {dt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#566374] mb-1">Tone</label>
            <select
              value={draftTone}
              onChange={(e) => setDraftTone(e.target.value as BrandTone)}
              className="w-full px-3 py-2 border border-[#E3E8E3] rounded-[10px] text-sm bg-white"
            >
              {BRAND_TONES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#566374] mb-1">
              Optional Topic / Specific Announcement
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={topicNote}
                onChange={(e) => setTopicNote(e.target.value)}
                placeholder="e.g., Weekend linen arrivals + complimentary minor alterations"
                className="flex-1 px-3 py-2 border border-[#E3E8E3] rounded-[10px] text-sm"
              />
              <button
                type="button"
                disabled={generating}
                onClick={() => void handleGenerateDraft()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0F766E] rounded-[10px] cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
                <span>{generating ? 'Drafting...' : draftContent ? 'Regenerate' : 'Generate Draft'}</span>
              </button>
            </div>
          </div>
        </div>

        {draftContent && (
          <div className="border border-[#E3E8E3] rounded-[16px] p-4 bg-[#F5F6F2] space-y-3">
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              className="w-full px-3 py-2 border border-[#E3E8E3] rounded-[10px] text-sm font-semibold bg-white"
              placeholder="Draft title"
            />
            <textarea
              rows={4}
              value={draftContent}
              onChange={(e) => setDraftContent(e.target.value)}
              className="w-full px-3 py-2 border border-[#E3E8E3] rounded-[10px] text-sm bg-white leading-relaxed"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[#566374]">
                Edit freely before copying to Google Business Profile, WhatsApp, or Instagram.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyText(draftContent, 'editor')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0C1420] bg-white border border-[#E3E8E3] hover:bg-slate-50 rounded-[10px] cursor-pointer"
                >
                  {copiedId === 'editor' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedId === 'editor' ? 'Copied' : 'Copy Text'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveCurrentDraft}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0C1420] hover:bg-[#172538] rounded-[10px] cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Save Draft</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Saved Drafts List */}
        {drafts.length > 0 && (
          <div className="pt-4 border-t border-[#E3E8E3] space-y-3">
            <div className="text-xs font-semibold text-[#566374]">
              Saved Content Drafts ({drafts.length})
            </div>
            <div className="divide-y divide-[#E3E8E3] border border-[#E3E8E3] rounded-[10px]">
              {drafts.map((d) => (
                <div
                  key={d.id}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 bg-white"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="text-xs font-semibold text-[#0C1420]">
                      {d.title} · <span className="text-[#0F766E]">{d.draftType}</span> · {d.tone}
                    </div>
                    <p className="text-xs text-[#566374] whitespace-pre-line">{d.content}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleCopyText(d.content, d.id)}
                      className="px-2.5 py-1 text-xs border border-[#E3E8E3] rounded hover:bg-slate-50 cursor-pointer"
                    >
                      {copiedId === d.id ? 'Copied' : 'Copy'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDraft(d.id)}
                      className="p-1.5 text-slate-500 hover:text-red-700 cursor-pointer"
                      aria-label="Delete draft"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
