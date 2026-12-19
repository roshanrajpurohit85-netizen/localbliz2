import type { FinancialLedgerEntry, MonthlyKpiRecord } from '../types/business';
import type {
  BalanceSheetLineItem,
  LocalBizCategory,
  SmartEntryBankMeta,
  SmartEntryBalanceSheet,
  SmartEntryCandidate,
  SmartEntryConfidenceBand,
  SmartEntryDocumentType,
  SmartEntryDuplicateMatch,
  SmartEntryEntryFlag,
  SmartEntryExtractionResult,
  SmartEntryImportedDocRecord,
  SmartEntryReportedTotals,
  SmartEntryReviewStatus,
  SmartEntryValidationIssue,
  SmartEntryValidationResult,
} from '../types/smartEntry';

export const ALLOWED_LOCALBIZ_CATEGORIES: readonly LocalBizCategory[] = [
  'Sales',
  'Rent',
  'Payroll',
  'Marketing',
  'Inventory / COGS',
  'Utilities & Other',
];

const DEVANAGARI_DIGIT_MAP: Record<string, string> = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

const WORD_NUMBERS: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
  ek: 1,
  do: 2,
  teen: 3,
  char: 4,
  chaar: 4,
  paanch: 5,
  panch: 5,
  chhe: 6,
  saat: 7,
  aath: 8,
  nau: 9,
  das: 10,
  gyarah: 11,
  barah: 12,
  pandrah: 15,
  bees: 20,
  pachees: 25,
  tees: 30,
  chalis: 40,
  pachas: 50,
  pachaas: 50,
  saath: 60,
  sattar: 70,
  assi: 80,
  nabbe: 90,
  dedh: 1.5,
  dhai: 2.5,
  aadha: 0.5,
  // Devanagari common number words
  'एक': 1,
  'दो': 2,
  'तीन': 3,
  'चार': 4,
  'पाँच': 5,
  'पांच': 5,
  'छह': 6,
  'सात': 7,
  'आठ': 8,
  'नौ': 9,
  'दस': 10,
  'पंद्रह': 15,
  'बीस': 20,
  'पच्चीस': 25,
  'तीस': 30,
  'चालीस': 40,
  'पचास': 50,
  'साठ': 60,
  'सत्तर': 70,
  'अस्सी': 80,
  'नब्बे': 90,
  'डेढ़': 1.5,
  'ढाई': 2.5,
};

const MULTIPLIERS: Record<string, number> = {
  hundred: 100,
  sau: 100,
  'सौ': 100,
  thousand: 1000,
  hazaar: 1000,
  hazar: 1000,
  'हज़ार': 1000,
  'हजार': 1000,
  lakh: 100000,
  lac: 100000,
  lakhs: 100000,
  'लाख': 100000,
  crore: 10000000,
  cr: 10000000,
  crores: 10000000,
  'करोड़': 10000000,
  million: 1000000,
};

/**
 * Normalizes Devanagari digits to ASCII digits.
 */
export function normalizeDevanagariDigits(input: string): string {
  return input.replace(/[०-९]/g, (ch) => DEVANAGARI_DIGIT_MAP[ch] ?? ch);
}

/**
 * Parses numeric & Indian spoken financial amounts deterministically.
 * Examples:
 * - "₹1,20,000" -> 120000
 * - "one lakh twenty thousand" -> 120000
 * - "do lakh bees hazaar" -> 220000
 * - "पाँच हजार" -> 5000
 * - "2.5 lakh" -> 250000
 * - "45k" -> 45000
 * - "(15,000)" -> -15000
 */
export function parseIndianAmount(raw: string | number | null | undefined): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? Math.round(raw * 100) / 100 : null;
  }
  if (!raw || typeof raw !== 'string') return null;

  let text = normalizeDevanagariDigits(raw.trim());
  if (!text) return null;

  const isParenNeg = /^\(.*\)$/.test(text);
  text = text.replace(/^\((.*)\)$/, '$1');
  const hasLeadingMinus = /^[−-]/.test(text);
  text = text
    .toLowerCase()
    .replace(/[₹$,]/g, ' ')
    .replace(/\b(rs\.?|inr|rupees?|rupaye|रुपये|रुपए|only)\b/gi, ' ')
    .replace(/[−–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();

  if (!text) return null;

  // Simple shorthand like "45k", "1.5l", "2.4cr"
  const compactMatch = text.match(/^(-?\d+(?:\.\d+)?)\s*(k|l|lac|lakh|lakhs|cr|crore|crores|m)$/i);
  if (compactMatch) {
    const base = Number(compactMatch[1]);
    const unit = compactMatch[2].toLowerCase();
    const mult =
      unit === 'k'
        ? 1000
        : unit === 'l' || unit === 'lac' || unit === 'lakh' || unit === 'lakhs'
          ? 100000
          : unit === 'cr' || unit === 'crore' || unit === 'crores'
            ? 10000000
            : 1000000;
    const val = base * mult;
    if (!Number.isFinite(val)) return null;
    const signed = isParenNeg || hasLeadingMinus ? -Math.abs(val) : val;
    return Math.round(signed * 100) / 100;
  }

  // Direct numeric literal
  const stripped = text.replace(/\s+/g, '');
  if (/^-?\d+(?:\.\d+)?$/.test(stripped)) {
    const num = Number(stripped);
    if (!Number.isFinite(num)) return null;
    const signed = isParenNeg || hasLeadingMinus ? -Math.abs(num) : num;
    return Math.round(signed * 100) / 100;
  }

  // Word/mixed Indian scale parser: "one lakh twenty thousand", "do lakh bees hazaar", "पाँच हजार"
  const tokens = text.split(/[\s-]+/).filter(Boolean);
  let total = 0;
  let current = 0;
  let matchedAny = false;

  for (const token of tokens) {
    if (token === 'and' || token === 'aur' || token === 'और') continue;
    if (/^\d+(?:\.\d+)?$/.test(token)) {
      current += Number(token);
      matchedAny = true;
      continue;
    }
    if (Object.prototype.hasOwnProperty.call(WORD_NUMBERS, token)) {
      current += WORD_NUMBERS[token];
      matchedAny = true;
      continue;
    }
    if (Object.prototype.hasOwnProperty.call(MULTIPLIERS, token)) {
      const mult = MULTIPLIERS[token];
      matchedAny = true;
      if (mult === 100) {
        current = (current === 0 ? 1 : current) * mult;
      } else {
        total += (current === 0 ? 1 : current) * mult;
        current = 0;
      }
      continue;
    }
    // Ignore trailing punctuation token if we already parsed something
    if (/^[.:;]+$/.test(token)) continue;
    // Unknown token: fail cleanly rather than guessing
    if (!matchedAny) return null;
  }

  if (!matchedAny) return null;
  const result = total + current;
  if (!Number.isFinite(result)) return null;
  const signed = isParenNeg || hasLeadingMinus ? -Math.abs(result) : result;
  return Math.round(signed * 100) / 100;
}

/**
 * Maps raw description/category text to LocalBiz AI's exact 6-category taxonomy.
 */
export function mapToLocalBizCategory(
  rawCategory: string | null | undefined,
  entryType: 'revenue' | 'expense' | 'non_operating',
  description = ''
): { category: LocalBizCategory; costBehavior: 'Fixed' | 'Variable'; matchedClearly: boolean } {
  if (entryType === 'revenue') {
    return { category: 'Sales', costBehavior: 'Variable', matchedClearly: true };
  }
  const haystack = `${rawCategory || ''} ${description || ''}`.toLowerCase();

  if (/\b(rent|lease|kiraya|किराया|भाडे|shop rent|godown|warehouse rent)\b/.test(haystack)) {
    return { category: 'Rent', costBehavior: 'Fixed', matchedClearly: true };
  }
  if (/\b(salary|salaries|payroll|wages|staff|employee|pf|esi|bonus|stipend|पगार|वेतन)\b/.test(haystack)) {
    return { category: 'Payroll', costBehavior: 'Fixed', matchedClearly: true };
  }
  if (/\b(marketing|advertis|ads?|meta ads|google ads|instagram|promotion|campaign|banner|poster|pr|influencer|brochure|pamphlet)\b/.test(haystack)) {
    return { category: 'Marketing', costBehavior: 'Variable', matchedClearly: true };
  }
  if (/\b(inventory|cogs|cost of goods|stock|purchase|purchases|raw material|supplier|wholesale|goods sold|merchandise|packaging|freight|transport|cargo|delivery stock|maal|माल)\b/.test(haystack)) {
    return { category: 'Inventory / COGS', costBehavior: 'Variable', matchedClearly: true };
  }
  if (/\b(utilit|electric|power|water|internet|broadband|wifi|phone|mobile|gas|fuel|diesel|petrol|repairs?|maintenance|insurance|software|subscription|pos fee|bank charge|depreciation|office|cleaning|tea|stationery|gst|tax|interest|finance cost|bijli|बिजली|खर्च)\b/.test(haystack)) {
    return { category: 'Utilities & Other', costBehavior: 'Variable', matchedClearly: true };
  }
  if (rawCategory && (ALLOWED_LOCALBIZ_CATEGORIES as readonly string[]).includes(rawCategory)) {
    const cat = rawCategory as LocalBizCategory;
    return {
      category: cat,
      costBehavior: cat === 'Rent' || cat === 'Payroll' ? 'Fixed' : 'Variable',
      matchedClearly: true,
    };
  }
  return { category: 'Utilities & Other', costBehavior: 'Variable', matchedClearly: false };
}

export function getConfidenceBand(score: number): SmartEntryConfidenceBand {
  if (score >= 95) return 'high';
  if (score >= 80) return 'attention';
  return 'manual_verify';
}

export function formatMonthLabel(dateStr?: string | null, fallbackPeriod?: string | null): string {
  if (dateStr) {
    const parsed = new Date(dateStr);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
    }
  }
  if (fallbackPeriod && fallbackPeriod.trim()) {
    return fallbackPeriod.trim().slice(0, 40);
  }
  return 'Unspecified period';
}

/**
 * Checks if a candidate row looks like a non-operating bank movement (transfer, loan, capital, refund).
 */
export function detectNonOperatingFlags(description: string): SmartEntryEntryFlag[] {
  const d = description.toLowerCase();
  const flags: SmartEntryEntryFlag[] = [];
  if (/\b(self[\s-]?transfer|internal transfer|own account|contra|sweep|fd maturity|fixed deposit|neft self|imps self|upi self)\b/.test(d)) {
    flags.push('ambiguous_transfer');
  }
  if (/\b(loan|emi|disbursal|borrowing|term loan|overdraft|od limit|cc limit|principal repayment)\b/.test(d)) {
    flags.push('possible_loan');
  }
  if (/\b(owner capital|capital introduced|drawings|personal|share capital|equity infusion|director loan)\b/.test(d)) {
    flags.push('possible_owner_capital');
  }
  if (/\b(refund|reversal|chargeback|cashback|failed txn|bounce|return)\b/.test(d)) {
    flags.push('refund_or_reversal');
  }
  return flags;
}

export function normalizeBalanceSheet(raw: Partial<SmartEntryBalanceSheet> | null | undefined): SmartEntryBalanceSheet | null {
  if (!raw) return null;
  const cleanItems = (list: BalanceSheetLineItem[] | undefined, group: BalanceSheetLineItem['group']) =>
    (Array.isArray(list) ? list : [])
      .filter((it) => it && typeof it.label === 'string' && it.label.trim().length > 0)
      .map((it, idx) => ({
        id: it.id || `bs-${group}-${idx + 1}`,
        group,
        subGroup: it.subGroup || 'other',
        label: it.label.trim().slice(0, 140),
        amount: Math.round((parseIndianAmount(it.amount) ?? 0) * 100) / 100,
        sourceRef: it.sourceRef || (it.sourcePage ? `Page ${it.sourcePage}` : 'Document'),
        sourcePage: typeof it.sourcePage === 'number' ? it.sourcePage : null,
        confidence: typeof it.confidence === 'number' ? Math.max(0, Math.min(100, Math.round(it.confidence))) : 80,
      }));

  const assets = cleanItems(raw.assets, 'asset');
  const liabilities = cleanItems(raw.liabilities, 'liability');
  const equity = cleanItems(raw.equity, 'equity');

  if (assets.length === 0 && liabilities.length === 0 && equity.length === 0) return null;

  const computedTotalAssets = Math.round(assets.reduce((s, x) => s + x.amount, 0) * 100) / 100;
  const computedTotalLiabilities = Math.round(liabilities.reduce((s, x) => s + x.amount, 0) * 100) / 100;
  const computedTotalEquity = Math.round(equity.reduce((s, x) => s + x.amount, 0) * 100) / 100;

  const effectiveAssets = raw.reportedTotalAssets !== null && raw.reportedTotalAssets !== undefined
    ? raw.reportedTotalAssets
    : computedTotalAssets;
  const effectiveLiabEq =
    raw.reportedTotalLiabilitiesAndEquity !== null && raw.reportedTotalLiabilitiesAndEquity !== undefined
      ? raw.reportedTotalLiabilitiesAndEquity
      : computedTotalLiabilities + computedTotalEquity;

  const equationDifference = Math.round((effectiveAssets - effectiveLiabEq) * 100) / 100;
  const tolerance = Math.max(1, Math.abs(effectiveAssets) * 0.005);
  const equationBalanced = Math.abs(equationDifference) <= tolerance;

  return {
    asOfDate: raw.asOfDate || null,
    reportingPeriod: raw.reportingPeriod || null,
    businessName: raw.businessName || null,
    assets,
    liabilities,
    equity,
    reportedTotalAssets: raw.reportedTotalAssets ?? null,
    reportedTotalLiabilitiesAndEquity: raw.reportedTotalLiabilitiesAndEquity ?? null,
    computedTotalAssets,
    computedTotalLiabilities,
    computedTotalEquity,
    equationBalanced,
    equationDifference,
  };
}

export function deriveReviewStatus(
  entry: Pick<SmartEntryCandidate, 'confidence' | 'flags' | 'includeInImport'>
): SmartEntryReviewStatus {
  if (entry.flags.includes('duplicate')) return 'duplicate';
  if (!entry.includeInImport) return 'excluded';
  if (
    entry.confidence < 80 ||
    entry.flags.includes('unpaid_invoice') ||
    entry.flags.includes('ambiguous_transfer') ||
    entry.flags.includes('possible_loan') ||
    entry.flags.includes('possible_owner_capital') ||
    entry.flags.includes('quality_warning')
  ) {
    return 'manual_verify';
  }
  if (
    entry.confidence < 95 ||
    entry.flags.includes('missing_category') ||
    entry.flags.includes('missing_date') ||
    entry.flags.includes('refund_or_reversal')
  ) {
    return 'needs_attention';
  }
  return 'ready';
}

function normalizeFingerprintText(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 48);
}

export function detectDuplicates(params: {
  documentHash: string | null;
  entries: SmartEntryCandidate[];
  existingLedger: FinancialLedgerEntry[];
  existingDocs: SmartEntryImportedDocRecord[];
}): {
  duplicateDocumentFound: boolean;
  duplicateDocumentMessage: string | null;
  matches: SmartEntryDuplicateMatch[];
} {
  const matches: SmartEntryDuplicateMatch[] = [];
  let duplicateDocumentFound = false;
  let duplicateDocumentMessage: string | null = null;

  if (params.documentHash) {
    const matchedDoc = params.existingDocs.find((d) => d.hash === params.documentHash);
    if (matchedDoc) {
      duplicateDocumentFound = true;
      duplicateDocumentMessage = 'This document may already exist in your records.';
    }
  }

  for (const entry of params.entries) {
    const amt = entry.incomeAmount > 0 ? entry.incomeAmount : entry.expenseAmount;
    if (amt <= 0) continue;

    // 1. Invoice number or bank reference check inside existing ledger notes
    if (entry.invoiceNumber && entry.invoiceNumber.trim().length >= 3) {
      const invNorm = entry.invoiceNumber.trim().toLowerCase();
      const hit = params.existingLedger.find((l) => l.notes.toLowerCase().includes(invNorm));
      if (hit) {
        matches.push({
          candidateId: entry.id,
          reason: `Invoice ${entry.invoiceNumber} appears in an existing record`,
          matchedRecordId: hit.id,
        });
        continue;
      }
    }
    if (entry.referenceNumber && entry.referenceNumber.trim().length >= 5) {
      const refNorm = entry.referenceNumber.trim().toLowerCase();
      const hit = params.existingLedger.find((l) => l.notes.toLowerCase().includes(refNorm));
      if (hit) {
        matches.push({
          candidateId: entry.id,
          reason: `Bank ref ${entry.referenceNumber} matches an existing record`,
          matchedRecordId: hit.id,
        });
        continue;
      }
    }

    // 2. Date + amount + description/merchant similarity
    if (entry.date) {
      const descNorm = normalizeFingerprintText(entry.merchantOrParty || entry.description);
      const hit = params.existingLedger.find((l) => {
        if (l.date !== entry.date) return false;
        if (Math.abs(l.amount - amt) > 0.5) return false;
        const ledgerNorm = normalizeFingerprintText(l.notes);
        if (!descNorm || !ledgerNorm) return true;
        return ledgerNorm.includes(descNorm.slice(0, 12)) || descNorm.includes(ledgerNorm.slice(0, 12));
      });
      if (hit) {
        matches.push({
          candidateId: entry.id,
          reason: 'Matches an existing entry on the same date and amount',
          matchedRecordId: hit.id,
        });
      }
    }
  }

  return { duplicateDocumentFound, duplicateDocumentMessage, matches };
}

export function validateSmartEntry(params: {
  documentType: SmartEntryDocumentType;
  entries: SmartEntryCandidate[];
  balanceSheet: SmartEntryBalanceSheet | null;
  reportedTotals: SmartEntryReportedTotals;
  bankMeta: SmartEntryBankMeta | null;
  documentHash: string | null;
  reportingPeriod: string | null;
  existingLedger: FinancialLedgerEntry[];
  existingKpis: MonthlyKpiRecord[];
  existingDocs: SmartEntryImportedDocRecord[];
  isVoice?: boolean;
}): {
  entries: SmartEntryCandidate[];
  validation: SmartEntryValidationResult;
  bankMeta: SmartEntryBankMeta | null;
} {
  const issues: SmartEntryValidationIssue[] = [];
  const dupResult = detectDuplicates({
    documentHash: params.documentHash,
    entries: params.entries,
    existingLedger: params.existingLedger,
    existingDocs: params.existingDocs,
  });

  const dupById = new Map(dupResult.matches.map((m) => [m.candidateId, m]));

  // Update each entry's derived flags/status safely without mutating caller array
  const normalizedEntries: SmartEntryCandidate[] = params.entries.map((entry) => {
    const flags = new Set<SmartEntryEntryFlag>(entry.flags.filter((f) => f !== 'duplicate'));
    const income = Number.isFinite(entry.incomeAmount) ? Math.max(0, entry.incomeAmount) : 0;
    const expense = Number.isFinite(entry.expenseAmount) ? Math.max(0, entry.expenseAmount) : 0;

    if (entry.confidence < 80) flags.add('low_confidence');
    if (!entry.date) flags.add('missing_date');
    if (dupById.has(entry.id)) flags.add('duplicate');

    const flagArr = Array.from(flags);
    const updated: SmartEntryCandidate = {
      ...entry,
      incomeAmount: Math.round(income * 100) / 100,
      expenseAmount: Math.round(expense * 100) / 100,
      confidenceBand: getConfidenceBand(entry.confidence),
      flags: flagArr,
      reviewStatus: 'ready',
    };
    updated.reviewStatus = deriveReviewStatus(updated);
    return updated;
  });

  // Duplicate warnings
  if (dupResult.duplicateDocumentFound && dupResult.duplicateDocumentMessage) {
    issues.push({
      id: 'dup-doc',
      severity: 'warning',
      code: 'DUPLICATE_DOCUMENT',
      message: dupResult.duplicateDocumentMessage,
    });
  }
  if (dupResult.matches.length > 0) {
    issues.push({
      id: 'dup-entries',
      severity: 'warning',
      code: 'DUPLICATE_ENTRIES',
      message: `${dupResult.matches.length} extracted ${dupResult.matches.length === 1 ? 'entry matches' : 'entries match'} an existing record in your business ledger.`,
    });
  }

  // Balance Sheet accounting equation validation
  if (params.documentType === 'balance_sheet') {
    issues.push({
      id: 'bs-not-pnl',
      severity: 'info',
      code: 'BALANCE_SHEET_NOTICE',
      message:
        'This document is a balance sheet. Assets, liabilities, and equity are kept separate and are never recorded as sales, expenses, or operating profit.',
    });
    if (params.balanceSheet && !params.balanceSheet.equationBalanced) {
      issues.push({
        id: 'bs-unbalanced',
        severity: 'warning',
        code: 'BALANCE_SHEET_IMBALANCE',
        message: `Assets do not equal Liabilities + Equity (difference: ₹${Math.abs(params.balanceSheet.equationDifference).toLocaleString('en-IN')}). Check if a page or line item is missing.`,
      });
    }
  }

  // Missing reporting period
  if (!params.reportingPeriod || params.reportingPeriod.trim().toLowerCase() === 'unspecified period') {
    issues.push({
      id: 'missing-period',
      severity: 'warning',
      code: 'MISSING_PERIOD',
      message: 'Reporting period could not be confirmed automatically. Confirm which month these numbers belong to before saving.',
    });
  }

  // Check if month already exists in kpiHistory
  if (params.reportingPeriod) {
    const pNorm = params.reportingPeriod.trim().toLowerCase();
    if (params.existingKpis.some((k) => k.monthLabel.trim().toLowerCase() === pNorm)) {
      issues.push({
        id: 'period-exists',
        severity: 'info',
        code: 'EXISTING_PERIOD',
        message: `${params.reportingPeriod} already has a monthly summary in your records. Confirming will add itemized ledger rows without overwriting unrelated months.`,
      });
    }
  }

  // Compute totals strictly over included operating entries
  const includedEntries = normalizedEntries.filter(
    (e) => e.includeInImport && e.entryType !== 'non_operating' && !e.flags.includes('unpaid_invoice')
  );
  const computedTotalIncome = Math.round(
    includedEntries.reduce((s, e) => s + e.incomeAmount, 0) * 100
  ) / 100;
  const computedTotalExpenses = Math.round(
    includedEntries.reduce((s, e) => s + e.expenseAmount, 0) * 100
  ) / 100;
  const computedOperatingResult = Math.round((computedTotalIncome - computedTotalExpenses) * 100) / 100;

  // P&L totals reconciliation check
  if (params.reportedTotals.totalIncome !== null) {
    const diff = Math.abs(computedTotalIncome - params.reportedTotals.totalIncome);
    if (diff > Math.max(1, params.reportedTotals.totalIncome * 0.01)) {
      issues.push({
        id: 'income-mismatch',
        severity: 'warning',
        code: 'INCOME_TOTAL_MISMATCH',
        message: `Extracted income total (₹${computedTotalIncome.toLocaleString('en-IN')}) differs from the document total (₹${params.reportedTotals.totalIncome.toLocaleString('en-IN')}).`,
      });
    }
  }
  if (params.reportedTotals.totalExpenses !== null) {
    const diff = Math.abs(computedTotalExpenses - params.reportedTotals.totalExpenses);
    if (diff > Math.max(1, params.reportedTotals.totalExpenses * 0.01)) {
      issues.push({
        id: 'expense-mismatch',
        severity: 'warning',
        code: 'EXPENSE_TOTAL_MISMATCH',
        message: `Extracted expense total (₹${computedTotalExpenses.toLocaleString('en-IN')}) differs from the document total (₹${params.reportedTotals.totalExpenses.toLocaleString('en-IN')}).`,
      });
    }
  }
  if (
    params.reportedTotals.totalIncome !== null &&
    params.reportedTotals.totalExpenses !== null &&
    params.reportedTotals.netProfitOrLoss !== null
  ) {
    const expectedProfit = params.reportedTotals.totalIncome - params.reportedTotals.totalExpenses;
    if (Math.abs(expectedProfit - params.reportedTotals.netProfitOrLoss) > 2) {
      issues.push({
        id: 'profit-mismatch',
        severity: 'warning',
        code: 'PROFIT_RECONCILIATION_MISMATCH',
        message: `Document profit (₹${params.reportedTotals.netProfitOrLoss.toLocaleString('en-IN')}) does not match reported income minus expenses (₹${expectedProfit.toLocaleString('en-IN')}).`,
      });
    }
  }

  // Bank statement balance reconciliation check
  let bankMeta = params.bankMeta ? { ...params.bankMeta } : null;
  if (params.documentType === 'bank_statement' && bankMeta) {
    const allCredits =
      bankMeta.totalCredits ??
      normalizedEntries.reduce((s, e) => s + e.incomeAmount, 0);
    const allDebits =
      bankMeta.totalDebits ??
      normalizedEntries.reduce((s, e) => s + e.expenseAmount, 0);

    if (bankMeta.openingBalance !== null && bankMeta.closingBalance !== null) {
      const expectedClose = Math.round((bankMeta.openingBalance + allCredits - allDebits) * 100) / 100;
      const diff = Math.round((expectedClose - bankMeta.closingBalance) * 100) / 100;
      bankMeta.reconciled = Math.abs(diff) <= 2;
      bankMeta.reconciliationDifference = diff;
      if (!bankMeta.reconciled) {
        issues.push({
          id: 'bank-mismatch',
          severity: 'warning',
          code: 'BANK_RECONCILIATION_MISMATCH',
          message: `Bank statement closing balance differs by ₹${Math.abs(diff).toLocaleString('en-IN')} from opening + credits − debits. Review for missing pages or hidden fees.`,
        });
      }
    }

    const ambiguousCount = normalizedEntries.filter(
      (e) =>
        e.flags.includes('ambiguous_transfer') ||
        e.flags.includes('possible_loan') ||
        e.flags.includes('possible_owner_capital')
    ).length;
    if (ambiguousCount > 0) {
      issues.push({
        id: 'bank-ambiguous',
        severity: 'warning',
        code: 'BANK_NON_OPERATING_ITEMS',
        message: `${ambiguousCount} bank ${ambiguousCount === 1 ? 'transaction looks' : 'transactions look'} like a transfer, loan, or owner contribution and ${ambiguousCount === 1 ? 'is' : 'are'} excluded from revenue/expenses until reviewed.`,
      });
    }
  }

  // Unpaid invoice check
  const unpaidCount = normalizedEntries.filter((e) => e.flags.includes('unpaid_invoice')).length;
  if (unpaidCount > 0) {
    issues.push({
      id: 'unpaid-invoice',
      severity: 'warning',
      code: 'UNPAID_INVOICE',
      message: `${unpaidCount} unpaid invoice ${unpaidCount === 1 ? 'item was' : 'items were'} kept out of collected cash totals. Only confirm once paid or when tracking accruals.`,
    });
  }

  // Voice/partial entry provisional profit flag
  const uniqueExpenseCats = new Set(
    includedEntries.filter((e) => e.expenseAmount > 0).map((e) => e.category)
  );
  const isProvisionalProfit = Boolean(
    params.isVoice &&
      computedTotalIncome > 0 &&
      uniqueExpenseCats.size < 2 &&
      params.documentType !== 'profit_loss'
  );
  const missingExpenseWarning = isProvisionalProfit
    ? 'Operating result is provisional — other regular costs (like stock, utilities, or staff pay) may not have been mentioned yet.'
    : null;

  if (missingExpenseWarning) {
    issues.push({
      id: 'provisional-profit',
      severity: 'info',
      code: 'PROVISIONAL_PROFIT',
      message: missingExpenseWarning,
    });
  }

  // Negative/zero guard check
  const invalidAmountEntries = normalizedEntries.filter(
    (e) => e.incomeAmount < 0 || e.expenseAmount < 0 || (e.incomeAmount === 0 && e.expenseAmount === 0)
  );
  if (invalidAmountEntries.length > 0) {
    issues.push({
      id: 'zero-amount',
      severity: 'warning',
      code: 'ZERO_OR_NEGATIVE_AMOUNT',
      message: `${invalidAmountEntries.length} ${invalidAmountEntries.length === 1 ? 'entry has' : 'entries have'} a zero or invalid amount. Edit or remove before confirming.`,
    });
  }

  const needsAttentionCount = normalizedEntries.filter((e) => e.reviewStatus === 'needs_attention').length;
  const manualVerifyCount = normalizedEntries.filter((e) => e.reviewStatus === 'manual_verify').length;
  const duplicateCount = normalizedEntries.filter((e) => e.reviewStatus === 'duplicate').length;

  return {
    entries: normalizedEntries,
    bankMeta,
    validation: {
      issues,
      duplicateDocumentFound: dupResult.duplicateDocumentFound,
      duplicateDocumentMessage: dupResult.duplicateDocumentMessage,
      duplicateMatches: dupResult.matches,
      computedTotalIncome,
      computedTotalExpenses,
      computedOperatingResult,
      includedCount: includedEntries.length,
      needsAttentionCount,
      manualVerifyCount,
      duplicateCount,
      isProvisionalProfit,
      missingExpenseWarning,
    },
  };
}

/**
 * Computes a SHA-256 hex digest in the browser using Web Crypto API.
 */
export async function computeFileSha256Hex(buffer: ArrayBuffer): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    return `len-${buffer.byteLength}`;
  }
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function revalidateExtractionResult(
  extraction: SmartEntryExtractionResult,
  existingLedger: FinancialLedgerEntry[],
  existingKpis: MonthlyKpiRecord[],
  existingDocs: SmartEntryImportedDocRecord[]
): SmartEntryExtractionResult {
  const checked = validateSmartEntry({
    documentType: extraction.documentType,
    entries: extraction.entries,
    balanceSheet: extraction.balanceSheet,
    reportedTotals: extraction.reportedTotals,
    bankMeta: extraction.bankMeta,
    documentHash: extraction.documentHash,
    reportingPeriod: extraction.reportingPeriod,
    existingLedger,
    existingKpis,
    existingDocs,
    isVoice: extraction.sourceKind === 'voice',
  });
  return {
    ...extraction,
    entries: checked.entries,
    bankMeta: checked.bankMeta,
    isProvisionalProfit: checked.validation.isProvisionalProfit,
    validation: checked.validation,
  };
}
