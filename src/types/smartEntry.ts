import type { FinancialLedgerEntry } from './business';

export type SmartEntrySourceKind = 'voice' | 'image' | 'pdf';

export type SmartEntryDocumentType =
  | 'profit_loss'
  | 'balance_sheet'
  | 'bank_statement'
  | 'sales_register'
  | 'purchase_register'
  | 'expense_ledger'
  | 'cashbook'
  | 'sales_invoice'
  | 'purchase_invoice'
  | 'expense_receipt'
  | 'other_financial_document'
  | 'unknown';

export const SMART_ENTRY_DOCUMENT_LABELS: Record<SmartEntryDocumentType, string> = {
  profit_loss: 'Profit & Loss Statement',
  balance_sheet: 'Balance Sheet',
  bank_statement: 'Bank Statement',
  sales_register: 'Sales Register',
  purchase_register: 'Purchase Register',
  expense_ledger: 'Expense Ledger',
  cashbook: 'Cashbook',
  sales_invoice: 'Sales Invoice',
  purchase_invoice: 'Purchase Invoice',
  expense_receipt: 'Expense Receipt',
  other_financial_document: 'Financial Document',
  unknown: 'Unclassified Document',
};

export type SmartEntryConfidenceBand = 'high' | 'attention' | 'manual_verify';

export type SmartEntryEntryFlag =
  | 'ambiguous_transfer'
  | 'possible_loan'
  | 'possible_owner_capital'
  | 'refund_or_reversal'
  | 'unpaid_invoice'
  | 'missing_category'
  | 'missing_date'
  | 'low_confidence'
  | 'duplicate'
  | 'quality_warning'
  | 'tax_component'
  | 'non_operating_item';

export type SmartEntryReviewStatus =
  | 'ready'
  | 'needs_attention'
  | 'manual_verify'
  | 'duplicate'
  | 'excluded';

export type LocalBizCategory = FinancialLedgerEntry['category'];

export interface SmartEntryCandidate {
  id: string;
  date: string | null;
  monthLabel: string;
  description: string;
  merchantOrParty?: string | null;
  entryType: 'revenue' | 'expense' | 'non_operating';
  category: LocalBizCategory;
  costBehavior?: 'Fixed' | 'Variable';
  incomeAmount: number;
  expenseAmount: number;
  /** Original bank debit/credit or line amount before classification */
  rawAmount?: number;
  taxAmount?: number | null;
  referenceNumber?: string | null;
  invoiceNumber?: string | null;
  paymentStatus?: 'paid' | 'unpaid' | 'partial' | 'unknown';
  balanceAfter?: number | null;
  sourceKind: SmartEntrySourceKind;
  sourceRef: string;
  sourcePage?: number | null;
  confidence: number; // 0 to 100
  confidenceBand: SmartEntryConfidenceBand;
  flags: SmartEntryEntryFlag[];
  reviewStatus: SmartEntryReviewStatus;
  includeInImport: boolean;
  notes?: string;
}

export interface BalanceSheetLineItem {
  id: string;
  group: 'asset' | 'liability' | 'equity';
  subGroup?: 'current' | 'non_current' | 'other';
  label: string;
  amount: number;
  sourceRef?: string;
  sourcePage?: number | null;
  confidence: number;
}

export interface SmartEntryBalanceSheet {
  asOfDate: string | null;
  reportingPeriod: string | null;
  businessName: string | null;
  assets: BalanceSheetLineItem[];
  liabilities: BalanceSheetLineItem[];
  equity: BalanceSheetLineItem[];
  reportedTotalAssets: number | null;
  reportedTotalLiabilitiesAndEquity: number | null;
  computedTotalAssets: number;
  computedTotalLiabilities: number;
  computedTotalEquity: number;
  equationBalanced: boolean;
  equationDifference: number;
}

export interface SmartEntryInvoiceMeta {
  invoiceNumber: string | null;
  invoiceDate: string | null;
  sellerName: string | null;
  buyerName: string | null;
  taxableAmount: number | null;
  gstAmount: number | null;
  totalAmount: number | null;
  paymentStatus: 'paid' | 'unpaid' | 'partial' | 'unknown';
  lineItemCount: number;
}

export interface SmartEntryBankMeta {
  accountName: string | null;
  openingBalance: number | null;
  closingBalance: number | null;
  totalCredits: number | null;
  totalDebits: number | null;
  reconciled: boolean | null;
  reconciliationDifference: number | null;
}

export interface SmartEntryClarification {
  id: string;
  entryId?: string | null;
  question: string;
  field: 'category' | 'period' | 'entry_type' | 'payment_status' | 'document_type' | 'amount';
  options?: string[];
  resolved?: boolean;
}

export interface SmartEntryReportedTotals {
  totalIncome: number | null;
  totalExpenses: number | null;
  netProfitOrLoss: number | null;
}

export interface SmartEntryValidationIssue {
  id: string;
  severity: 'info' | 'warning' | 'error';
  code: string;
  message: string;
  entryId?: string | null;
}

export interface SmartEntryDuplicateMatch {
  candidateId: string;
  reason: string;
  matchedRecordId?: string | null;
}

export interface SmartEntryValidationResult {
  issues: SmartEntryValidationIssue[];
  duplicateDocumentFound: boolean;
  duplicateDocumentMessage: string | null;
  duplicateMatches: SmartEntryDuplicateMatch[];
  computedTotalIncome: number;
  computedTotalExpenses: number;
  computedOperatingResult: number;
  includedCount: number;
  needsAttentionCount: number;
  manualVerifyCount: number;
  duplicateCount: number;
  isProvisionalProfit: boolean;
  missingExpenseWarning: string | null;
}

export interface SmartEntryExtractionResult {
  extractionId: string;
  sourceKind: SmartEntrySourceKind;
  documentType: SmartEntryDocumentType;
  documentLabel: string;
  businessName: string | null;
  reportingPeriod: string | null;
  currencyCode: string;
  documentHash: string | null;
  sourceFileNames: string[];
  pageCount: number | null;
  transcriptText?: string | null;
  languageDetected?: string | null;
  qualityWarning: string | null;
  isFinancialDocument: boolean;
  nonFinancialMessage: string | null;
  missingPeriodWarning: string | null;
  isProvisionalProfit: boolean;
  reportedTotals: SmartEntryReportedTotals;
  entries: SmartEntryCandidate[];
  balanceSheet: SmartEntryBalanceSheet | null;
  invoiceMeta: SmartEntryInvoiceMeta | null;
  bankMeta: SmartEntryBankMeta | null;
  clarifications: SmartEntryClarification[];
  validation: SmartEntryValidationResult;
  extractedAt: string;
}

export interface SmartEntryDraftRecord {
  id: string;
  businessId: string;
  title: string;
  savedAt: string;
  extraction: SmartEntryExtractionResult;
}

export interface SmartEntryImportedDocRecord {
  hash: string;
  fileName: string;
  documentType: SmartEntryDocumentType;
  reportingPeriod: string | null;
  importedAt: string;
  entryCount: number;
}

export interface SmartEntryCapabilities {
  ok: boolean;
  geminiConfigured: boolean;
  transcriptionConfigured: boolean;
  maxImageBytes: number;
  maxPdfBytes: number;
  maxAudioBytes: number;
  maxImageCount: number;
  supportedLanguages: string[];
}

export type SmartEntryPipelineStage =
  | 'idle'
  | 'uploading'
  | 'transcribing'
  | 'reading'
  | 'identifying'
  | 'organizing'
  | 'checking'
  | 'ready'
  | 'error';
