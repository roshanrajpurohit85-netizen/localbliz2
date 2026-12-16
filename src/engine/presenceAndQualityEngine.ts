import { BrandTone, BusinessProfile, ContentDraftRecord, DataTrustCategory } from '../types/business';

export interface DataQualityFieldAudit {
  key: string;
  label: string;
  valueSummary: string;
  status: 'Verified' | 'User-Provided' | 'Missing' | 'Outdated' | 'Conflicting';
  trustCategory: DataTrustCategory;
  issueNote: string | null;
  usedInModules: string[];
  weight: number;
  earned: number;
}

export interface BusinessPresenceAudit {
  profileQualityScore: number; // 0-100 completeness & consistency ONLY
  scoreDisclaimer: string;
  completenessPct: number;
  consistencyPct: number;
  verifiedCount: number;
  missingCount: number;
  conflictCount: number;
  outdatedCount: number;
  fields: DataQualityFieldAudit[];
}

function isValidUrlFormat(raw?: string): boolean {
  if (!raw || !raw.trim()) return false;
  try {
    const parsed = new URL(raw.trim().startsWith('http') ? raw.trim() : `https://${raw.trim()}`);
    return Boolean(parsed.hostname && parsed.hostname.includes('.'));
  } catch {
    return false;
  }
}

function isValidPhoneFormat(raw?: string): boolean {
  if (!raw || !raw.trim()) return false;
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15;
}

export function evaluateBusinessPresence(profile: BusinessProfile): BusinessPresenceAudit {
  const fields: DataQualityFieldAudit[] = [];

  // 1. Business Name
  const hasName = Boolean(profile.businessName && profile.businessName.trim().length >= 2);
  fields.push({
    key: 'businessName',
    label: 'Official Business Name',
    valueSummary: hasName ? profile.businessName.trim() : 'Missing',
    status: hasName ? 'User-Provided' : 'Missing',
    trustCategory: hasName ? 'User-Provided' : 'Unavailable',
    issueNote: hasName ? null : 'Add your exact customer-facing business name.',
    usedInModules: ['Executive Report', 'Content Studio', 'Local Market Search'],
    weight: 10,
    earned: hasName ? 10 : 0,
  });

  // 2. Category & Main Offerings
  const hasOfferings = Boolean(profile.industry && profile.industry.trim().length >= 4);
  fields.push({
    key: 'categoryOfferings',
    label: 'Category & Core Offerings',
    valueSummary: `${profile.category}${hasOfferings ? ` · ${profile.industry.trim()}` : ' · Core products/services missing'}`,
    status: hasOfferings ? 'User-Provided' : 'Missing',
    trustCategory: hasOfferings ? 'User-Provided' : 'Unavailable',
    issueNote: hasOfferings ? null : 'Specify exact products or services so competitor searches match relevant peers.',
    usedInModules: ['Local Competitor Discovery', 'Marketing Strategy', 'AI Consultant'],
    weight: 12,
    earned: hasOfferings ? 12 : 4,
  });

  // 3. Exact Location & Map Coordinates
  const hasLocation = Boolean(profile.location && profile.location.trim().length >= 3);
  const hasCoords = Boolean(profile.locationCoords && Number.isFinite(profile.locationCoords.lat));
  fields.push({
    key: 'location',
    label: 'Locality & Geocoded Coordinates',
    valueSummary: hasLocation
      ? `${profile.location.trim()}${hasCoords ? ' (Map Pin Verified)' : ' (Unverified Text Only)'}`
      : 'Missing',
    status: hasLocation && hasCoords ? 'Verified' : hasLocation ? 'User-Provided' : 'Missing',
    trustCategory: hasLocation && hasCoords ? 'Verified Information' : hasLocation ? 'User-Provided' : 'Unavailable',
    issueNote:
      hasLocation && !hasCoords
        ? 'Resolve this locality on the Local Market map to unlock geographical grid density scans.'
        : !hasLocation
          ? 'Enter city/area/landmark so local competitor boundaries can be defined.'
          : null,
    usedInModules: ['Local Visibility Grid', 'Competitor Discovery', 'SWOT & TOWS'],
    weight: 14,
    earned: hasLocation && hasCoords ? 14 : hasLocation ? 8 : 0,
  });

  // 4. Phone Number
  const rawPhone = profile.phone?.trim() || '';
  const validPhone = isValidPhoneFormat(rawPhone);
  fields.push({
    key: 'phone',
    label: 'Business Contact Phone / WhatsApp',
    valueSummary: rawPhone || 'Missing',
    status: !rawPhone ? 'Missing' : validPhone ? 'User-Provided' : 'Conflicting',
    trustCategory: !rawPhone ? 'Unavailable' : 'User-Provided',
    issueNote: !rawPhone
      ? 'Customers verifying hours or stock via Google Maps/WhatsApp need an active business number.'
      : !validPhone
        ? 'Phone format looks incomplete (expected 8–15 digits including area/country code).'
        : null,
    usedInModules: ['Presence Hub', 'Content Studio', 'WhatsApp Retention Playbook'],
    weight: 10,
    earned: validPhone ? 10 : rawPhone ? 3 : 0,
  });

  // 5. Website / Storefront Link
  const rawWebsite = profile.website?.trim() || '';
  const validWebsite = isValidUrlFormat(rawWebsite);
  const channels = profile.marketingChannels || [];
  fields.push({
    key: 'website',
    label: 'Website or Digital Catalog URL',
    valueSummary: rawWebsite || 'Not listed',
    status: !rawWebsite ? 'Missing' : validWebsite ? 'User-Provided' : 'Conflicting',
    trustCategory: !rawWebsite ? 'Unavailable' : 'User-Provided',
    issueNote: !rawWebsite
      ? 'Add a website, Instagram storefront, or Google Maps short link for consistent customer navigation.'
      : !validWebsite
        ? 'URL appears malformed—include full domain such as https://yourstore.in.'
        : null,
    usedInModules: ['Presence Hub', 'Digital Visibility Score', 'Content Studio'],
    weight: 10,
    earned: validWebsite ? 10 : rawWebsite ? 3 : 0,
  });

  // 6. Opening Hours
  const rawHours = profile.openingHours?.trim() || '';
  fields.push({
    key: 'openingHours',
    label: 'Published Operating Hours',
    valueSummary: rawHours || 'Missing',
    status: rawHours.length >= 6 ? 'User-Provided' : 'Missing',
    trustCategory: rawHours.length >= 6 ? 'User-Provided' : 'Unavailable',
    issueNote:
      rawHours.length >= 6
        ? null
        : 'Add daily open/close times (and weekly off-days) so announcements and off-peak tips reflect real hours.',
    usedInModules: ['Presence Hub', 'Off-Peak Utilization Advice', 'Customer Announcements'],
    weight: 10,
    earned: rawHours.length >= 6 ? 10 : 0,
  });

  // 7. Business Description & Services
  const hasDesc = Boolean(profile.businessDescription && profile.businessDescription.trim().length >= 30);
  const serviceCount = (profile.servicesOffered || []).filter((s) => s.trim().length > 1).length;
  fields.push({
    key: 'description',
    label: 'Business Description & Key Services',
    valueSummary: hasDesc
      ? `${profile.businessDescription!.trim().slice(0, 75)}${profile.businessDescription!.length > 75 ? '...' : ''} (${serviceCount} listed services)`
      : serviceCount > 0
        ? `Description missing · ${serviceCount} service tag(s)`
        : 'Missing',
    status: hasDesc && serviceCount >= 2 ? 'User-Provided' : 'Missing',
    trustCategory: hasDesc ? 'User-Provided' : 'Unavailable',
    issueNote:
      hasDesc && serviceCount >= 2
        ? null
        : 'Add a 2-sentence public summary and at least 2 signature products/services to ground AI-generated drafts.',
    usedInModules: ['AI Content Studio', 'Market Positioning', 'Review Reply Context'],
    weight: 12,
    earned: hasDesc && serviceCount >= 2 ? 12 : hasDesc || serviceCount > 0 ? 6 : 0,
  });

  // 8. Financial Consistency Check
  const rev = profile.monthlyRevenue;
  const exp = profile.monthlyOperatingExpenses;
  const breakdownSum =
    (profile.monthlyRent ?? 0) +
    (profile.employeeExpenses ?? 0) +
    (profile.monthlyMarketingBudget ?? 0) +
    (profile.otherOperatingCosts ?? 0);
  const hasFinConflict = exp !== null && breakdownSum > exp + 1;
  const hasCoreFin = rev !== null && exp !== null;
  fields.push({
    key: 'financialConsistency',
    label: 'Financial Inputs Consistency',
    valueSummary: !hasCoreFin
      ? 'Incomplete (Revenue or Expenses missing)'
      : hasFinConflict
        ? `Breakdown (${breakdownSum.toLocaleString('en-IN')}) exceeds Total Expenses (${exp!.toLocaleString('en-IN')})`
        : 'Consistent across Revenue & Cost buckets',
    status: !hasCoreFin ? 'Missing' : hasFinConflict ? 'Conflicting' : 'User-Provided',
    trustCategory: !hasCoreFin ? 'Unavailable' : 'Calculated',
    issueNote: hasFinConflict
      ? 'Your itemized costs (Rent + Payroll + Marketing + Other) exceed Total Operating Expenses. Update either bucket in Financial Insights.'
      : !hasCoreFin
        ? 'Supply both monthly revenue and operating expenses to unlock accurate margin & simulator checks.'
        : null,
    usedInModules: ['Financial Insights', 'Growth Simulator', 'Strategic Recommendations'],
    weight: 12,
    earned: hasCoreFin && !hasFinConflict ? 12 : hasCoreFin ? 5 : 0,
  });

  // 9. Freshness / Staleness Check (Market Scan & KPI History)
  const lastScanDate = profile.discoveredResearch?.researchedAt
    ? new Date(profile.discoveredResearch.researchedAt).getTime()
    : null;
  const daysSinceScan =
    lastScanDate && Number.isFinite(lastScanDate)
      ? Math.floor((Date.now() - lastScanDate) / (1000 * 60 * 60 * 24))
      : null;
  const scanOutdated = daysSinceScan !== null && daysSinceScan > 30;
  const channelMentionedGbp = channels.includes('Google Business Profile');
  const gbpMissingKeywords = channelMentionedGbp && !profile.searchKeywords?.trim();
  fields.push({
    key: 'marketFreshness',
    label: 'Market Intelligence & Profile Freshness',
    valueSummary:
      daysSinceScan === null
        ? 'No area market scan recorded yet'
        : scanOutdated
          ? `Last area scan ${daysSinceScan} days ago (Outdated)`
          : `Area scan refreshed ${daysSinceScan} day(s) ago`,
    status:
      daysSinceScan === null
        ? 'Missing'
        : scanOutdated || gbpMissingKeywords
          ? 'Outdated'
          : 'Verified',
    trustCategory: daysSinceScan !== null ? 'Verified Information' : 'Unavailable',
    issueNote:
      daysSinceScan === null
        ? 'Run a Local Market Intelligence scan to verify active competitors around your business.'
        : scanOutdated
          ? 'Area scan is over 30 days old—refresh discovery to check newly opened competitors.'
          : gbpMissingKeywords
            ? 'You list Google Business Profile as active, but search keywords are empty.'
            : null,
    usedInModules: ['Local Market & Grid', 'Business Reviews', 'Competitor Analysis'],
    weight: 10,
    earned: daysSinceScan !== null && !scanOutdated ? 10 : daysSinceScan !== null ? 5 : 0,
  });

  const totalWeight = fields.reduce((acc, f) => acc + f.weight, 0);
  const totalEarned = fields.reduce((acc, f) => acc + f.earned, 0);
  const profileQualityScore = Math.round((totalEarned / totalWeight) * 100);

  const missingCount = fields.filter((f) => f.status === 'Missing').length;
  const conflictCount = fields.filter((f) => f.status === 'Conflicting').length;
  const outdatedCount = fields.filter((f) => f.status === 'Outdated').length;
  const verifiedCount = fields.filter((f) => f.status === 'Verified' || f.status === 'User-Provided').length;

  const completenessPct = Math.round(((fields.length - missingCount) / fields.length) * 100);
  const consistencyPct = Math.round(((fields.length - conflictCount) / fields.length) * 100);

  return {
    profileQualityScore,
    scoreDisclaimer:
      'Profile Quality Score measures internal data completeness and cross-field consistency only. It does NOT represent Google Search ranking, footfall, or revenue.',
    completenessPct,
    consistencyPct,
    verifiedCount,
    missingCount,
    conflictCount,
    outdatedCount,
    fields,
  };
}

export function buildDeterministicContentDraft(params: {
  profile: BusinessProfile;
  draftType: ContentDraftRecord['draftType'];
  tone: BrandTone;
  topicNote?: string;
}): { title: string; content: string } {
  const name = params.profile.businessName.trim() || 'Our Business';
  const loc = params.profile.location.trim() || 'your neighborhood';
  const offerings =
    (params.profile.servicesOffered && params.profile.servicesOffered.length > 0
      ? params.profile.servicesOffered.slice(0, 4).join(', ')
      : params.profile.industry) || params.profile.category;
  const hours = params.profile.openingHours?.trim()
    ? `Open ${params.profile.openingHours.trim()}.`
    : 'Contact us for daily opening hours.';
  const phone = params.profile.phone?.trim() ? `Reach us at ${params.profile.phone.trim()}.` : '';
  const extra = params.topicNote?.trim() ? ` ${params.topicNote.trim()}` : '';

  const isWarm = params.tone === 'Warm & Local';
  const isBold = params.tone === 'Bold Retail';
  const isConcise = params.tone === 'Concise';

  switch (params.draftType) {
    case 'Business Description':
      return {
        title: `${name} — Google & Directory Profile Description (${params.tone})`,
        content: isConcise
          ? `${name} in ${loc} offers ${offerings}. Serving ${params.profile.targetCustomerCategory.toLowerCase()} with transparent local pricing. ${hours} ${phone}`.trim()
          : isBold
            ? `Discover standout ${offerings} right in ${loc} at ${name}. Designed for ${params.profile.targetAgeGroup} shoppers who want reliable quality without traveling across town.${extra} ${hours} ${phone}`.trim()
            : `${name} is a neighborhood ${params.profile.category.toLowerCase()} store in ${loc}, known for ${offerings}.${extra} ${isWarm ? 'We focus on personal attention, honest guidance, and everyday convenience for local families.' : 'We prioritize consistent quality, transparent pricing, and reliable turnaround.'} ${hours} ${phone}`.trim(),
      };
    case 'Social Post':
      return {
        title: `${name} — Local Instagram / WhatsApp Update`,
        content: isConcise
          ? `Fresh in at ${name} (${loc}): ${offerings}.${extra} Drop by today or message us to check availability. ${phone}`.trim()
          : `${isBold ? 'Now at ' + name + ':' : 'Visiting ' + loc + ' this week?'} Stop by ${name} to explore our latest ${offerings}.${extra} ${isWarm ? 'Thank you to all our regular neighborhood customers for your continued support!' : 'Quality curated for everyday value.'} ${hours} ${phone}`.trim(),
      };
    case 'Customer Announcement':
      return {
        title: `${name} — Customer Update & Schedule Notice`,
        content: `Dear ${loc} customers, quick update from ${name}:${extra || ` Our latest ${offerings} selections are available in store.`} ${hours} ${phone} Message us ahead to reserve an item or ask about availability.`.trim(),
      };
    case 'Promotional Offer':
      return {
        title: `${name} — Curated Value Bundle Offer`,
        content: `${isBold ? 'Value Bundle Week at ' : 'Customer Appreciation at '}${name} (${loc}): ${extra || `Ask at checkout about our bundled ${offerings} options—crafted to give regulars better everyday value without compromising quality.`} Valid in-store.${phone ? ' ' + phone : ''}`.trim(),
      };
    case 'Service Summary':
      return {
        title: `${name} — Offerings & Service Overview`,
        content: `What we offer at ${name} (${loc}):\n• Core Focus: ${offerings}\n• Customer Group: ${params.profile.targetCustomerCategory} (${params.profile.targetAgeGroup})\n• Operating Hours: ${hours}${phone ? `\n• Direct Contact: ${phone}` : ''}`,
      };
  }
}
