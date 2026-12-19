import React, { useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  Info,
  Plus,
  RefreshCw,
  Save,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type { CurrencyCode } from '../../types/business';
import type {
  LocalBizCategory,
  SmartEntryCandidate,
  SmartEntryDocumentType,
  SmartEntryExtractionResult,
} from '../../types/smartEntry';
import { formatCurrency } from '../../utils/formatters';
import {
  ALLOWED_LOCALBIZ_CATEGORIES,
  deriveReviewStatus,
  formatMonthLabel,
  getConfidenceBand,
} from '../../utils/smartEntryValidation';
import { Button } from '../ds';

interface SmartEntryReviewScreenProps {
  extraction: SmartEntryExtractionResult;
  currency: CurrencyCode;
  isSaving: boolean;
  onUpdateExtraction: (next: SmartEntryExtractionResult) => void;
  onRerunExtraction: () => void;
  onSaveDraft: () => void;
  onConfirmImport: () => void;
  onStartOver: () => void;
  canRerun: boolean;
}

const FLAG_LABELS: Record<string, string> = {
  ambiguous_transfer: 'Transfer',
  possible_loan: 'Loan / EMI',
  possible_owner_capital: 'Owner capital',
  refund_or_reversal: 'Refund',
  unpaid_invoice: 'Unpaid invoice',
  missing_category: 'Pick category',
  missing_date: 'Missing date',
  low_confidence: 'Low confidence',
  duplicate: 'Duplicate',
  quality_warning: 'Blurry/unclear',
  tax_component: 'GST',
  non_operating_item: 'Non-operating',
};

const DOC_TYPE_OPTIONS: Array<{ value: SmartEntryDocumentType; label: string }> = [
  { value: 'profit_loss', label: 'Profit & Loss Statement' },
  { value: 'balance_sheet', label: 'Balance Sheet' },
  { value: 'bank_statement', label: 'Bank Statement' },
  { value: 'sales_register', label: 'Sales Register' },
  { value: 'purchase_register', label: 'Purchase Register' },
  { value: 'expense_ledger', label: 'Expense Ledger' },
  { value: 'cashbook', label: 'Cashbook' },
  { value: 'sales_invoice', label: 'Sales Invoice' },
  { value: 'purchase_invoice', label: 'Purchase Invoice' },
  { value: 'expense_receipt', label: 'Expense Receipt' },
  { value: 'other_financial_document', label: 'Other Financial Document' },
  { value: 'unknown', label: 'Unclassified' },
];

export const SmartEntryReviewScreen: React.FC<SmartEntryReviewScreenProps> = ({
  extraction,
  currency,
  isSaving,
  onUpdateExtraction,
  onRerunExtraction,
  onSaveDraft,
  onConfirmImport,
  onStartOver,
  canRerun,
}) => {
  const isBalanceSheet = extraction.documentType === 'balance_sheet';
  const validation = extraction.validation;

  const updateEntry = (id: string, patch: Partial<SmartEntryCandidate>) => {
    const nextEntries = extraction.entries.map((row) => {
      if (row.id !== id) return row;
      const merged: SmartEntryCandidate = { ...row, ...patch };
      if (patch.category && patch.category !== row.category) {
        merged.flags = merged.flags.filter((f) => f !== 'missing_category');
        merged.costBehavior =
          patch.category === 'Rent' || patch.category === 'Payroll' ? 'Fixed' : 'Variable';
      }
      if (patch.date) {
        merged.flags = merged.flags.filter((f) => f !== 'missing_date');
        merged.monthLabel = formatMonthLabel(patch.date, extraction.reportingPeriod);
      }
      if (patch.incomeAmount !== undefined && patch.incomeAmount > 0) {
        merged.entryType = 'revenue';
        merged.category = 'Sales';
        merged.expenseAmount = 0;
      } else if (patch.expenseAmount !== undefined && patch.expenseAmount > 0 && row.entryType === 'revenue') {
        merged.entryType = 'expense';
        merged.incomeAmount = 0;
      }
      if (patch.includeInImport === true && merged.entryType === 'non_operating') {
        merged.entryType = merged.incomeAmount > 0 ? 'revenue' : 'expense';
        merged.flags = merged.flags.filter(
          (f) => f !== 'ambiguous_transfer' && f !== 'possible_loan' && f !== 'possible_owner_capital'
        );
      }
      merged.confidenceBand = getConfidenceBand(merged.confidence);
      merged.reviewStatus = deriveReviewStatus(merged);
      return merged;
    });
    onUpdateExtraction({ ...extraction, entries: nextEntries });
  };

  const deleteEntry = (id: string) => {
    onUpdateExtraction({
      ...extraction,
      entries: extraction.entries.filter((e) => e.id !== id),
    });
  };

  const addEmptyRow = () => {
    const defaultDate = new Date().toISOString().slice(0, 10);
    const newRow: SmartEntryCandidate = {
      id: `se-manual-${Date.now()}`,
      date: defaultDate,
      monthLabel: extraction.reportingPeriod || formatMonthLabel(defaultDate),
      description: 'New entry',
      entryType: 'expense',
      category: 'Utilities & Other',
      costBehavior: 'Variable',
      incomeAmount: 0,
      expenseAmount: 0,
      sourceKind: extraction.sourceKind,
      sourceRef: 'Added during review',
      sourcePage: null,
      confidence: 100,
      confidenceBand: 'high',
      flags: [],
      reviewStatus: 'ready',
      includeInImport: true,
    };
    onUpdateExtraction({ ...extraction, entries: [...extraction.entries, newRow] });
  };

  const applyClarificationOption = (clrId: string, option: string, field: string) => {
    const nextClarifications = extraction.clarifications.map((c) =>
      c.id === clrId ? { ...c, resolved: true } : c
    );
    if (field === 'period') {
      onUpdateExtraction({
        ...extraction,
        reportingPeriod: option,
        missingPeriodWarning: null,
        clarifications: nextClarifications,
        entries: extraction.entries.map((e) => ({
          ...e,
          monthLabel: e.date ? e.monthLabel : option,
        })),
      });
      return;
    }
    if (field === 'category' && (ALLOWED_LOCALBIZ_CATEGORIES as readonly string[]).includes(option)) {
      const cat = option as LocalBizCategory;
      const target = extraction.entries.find((e) => e.flags.includes('missing_category'));
      if (target) {
        onUpdateExtraction({
          ...extraction,
          clarifications: nextClarifications,
          entries: extraction.entries.map((e) => {
            if (e.id !== target.id) return e;
            const flags = e.flags.filter((f) => f !== 'missing_category');
            const updated: SmartEntryCandidate = {
              ...e,
              category: cat,
              costBehavior: cat === 'Rent' || cat === 'Payroll' ? 'Fixed' : 'Variable',
              flags,
              confidence: Math.max(e.confidence, 92),
            };
            updated.confidenceBand = getConfidenceBand(updated.confidence);
            updated.reviewStatus = deriveReviewStatus(updated);
            return updated;
          }),
        });
        return;
      }
    }
    onUpdateExtraction({ ...extraction, clarifications: nextClarifications });
  };

  const includedOperatingCount = useMemo(() => {
    if (isBalanceSheet) {
      return extraction.balanceSheet
        ? extraction.balanceSheet.assets.length +
            extraction.balanceSheet.liabilities.length +
            extraction.balanceSheet.equity.length
        : 0;
    }
    return extraction.entries.filter(
      (e) =>
        e.includeInImport &&
        e.entryType !== 'non_operating' &&
        (e.incomeAmount > 0 || e.expenseAmount > 0)
    ).length;
  }, [isBalanceSheet, extraction]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-[16px] border border-[#E2E6EC] bg-white p-6 ds-elevation-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.07em] text-[#5E43A6]">
              <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
              <span>REVIEW BEFORE SAVING</span>
            </div>
            <h2 className="font-serif text-[28px] sm:text-[34px] leading-[1.1] text-[#10131B] font-normal">
              Your business data is ready for review.
            </h2>
            <p className="text-[14px] text-[#4E5A6B]">
              Nothing has been added to your business yet. Check each figure, fix anything unclear, then confirm.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {canRerun && (
              <Button variant="secondary" size="sm" onClick={onRerunExtraction}>
                <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Re-run extraction</span>
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={onStartOver}>
              Start over
            </Button>
          </div>
        </div>

        {/* Metadata bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-[#E2E6EC]">
          <label className="flex flex-col gap-1">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5D697A]">
              Document type
            </span>
            <select
              value={extraction.documentType}
              onChange={(e) =>
                onUpdateExtraction({
                  ...extraction,
                  documentType: e.target.value as SmartEntryDocumentType,
                  documentLabel:
                    DOC_TYPE_OPTIONS.find((o) => o.value === e.target.value)?.label || 'Financial Document',
                })
              }
              className="h-9 px-2.5 rounded-[8px] border border-[#CFD6E0] bg-[#F5F6F8] text-[13px] font-medium text-[#10131B]"
            >
              {DOC_TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5D697A]">
              Reporting period
            </span>
            <input
              type="text"
              placeholder="e.g. Nov 2026"
              value={extraction.reportingPeriod || ''}
              onChange={(e) =>
                onUpdateExtraction({
                  ...extraction,
                  reportingPeriod: e.target.value || null,
                  missingPeriodWarning: e.target.value.trim() ? null : extraction.missingPeriodWarning,
                })
              }
              className="h-9 px-2.5 rounded-[8px] border border-[#CFD6E0] bg-[#F5F6F8] text-[13px] font-medium text-[#10131B]"
            />
          </label>

          <div className="flex flex-col gap-1">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5D697A]">
              Business / Source
            </span>
            <div className="h-9 flex items-center text-[13px] font-medium text-[#10131B] truncate">
              {extraction.businessName || 'Active business'}
              {extraction.pageCount ? ` · ${extraction.pageCount}p` : ''}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5D697A]">
              Status &amp; Count
            </span>
            <div className="h-9 flex items-center gap-2 text-[13px] font-medium">
              <span className="tabular-nums text-[#10131B]">
                {includedOperatingCount} {isBalanceSheet ? 'line items' : 'to save'}
              </span>
              {validation.needsAttentionCount + validation.manualVerifyCount > 0 ? (
                <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold bg-[#FDF3E6] text-[#855210]">
                  {validation.needsAttentionCount + validation.manualVerifyCount} check
                </span>
              ) : (
                <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold bg-[#E4F6F4] text-[#0B7A6E]">
                  Ready
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Non-financial rejection guard */}
      {!extraction.isFinancialDocument && (
        <div
          role="alert"
          className="rounded-[14px] border border-[#F2C3C1] bg-[#FDECEC] p-5 flex items-start gap-3 text-[#B03632]"
        >
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <div className="font-semibold text-[15px]">No financial records detected</div>
            <p className="text-[13.5px] leading-[1.5]">
              {extraction.nonFinancialMessage ||
                'This input does not appear to contain sales, expenses, or financial statement figures.'}
            </p>
          </div>
        </div>
      )}

      {/* Quality Warning */}
      {extraction.qualityWarning && (
        <div
          role="alert"
          className="rounded-[14px] border border-[#F2D6B0] bg-[#FDF3E6] p-4 flex items-start gap-3 text-[#855210]"
        >
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5 text-[13.5px]">
            <div className="font-semibold text-[#5C370A]">Document quality warning</div>
            <p>{extraction.qualityWarning}</p>
          </div>
        </div>
      )}

      {/* Validation & Duplicate Issues */}
      {validation.issues.length > 0 && (
        <div className="space-y-2">
          {validation.issues.map((issue) => {
            const isWarn = issue.severity === 'warning';
            const isErr = issue.severity === 'error';
            return (
              <div
                key={issue.id}
                role={isWarn || isErr ? 'alert' : undefined}
                className={`rounded-[12px] border px-4 py-3 flex items-start gap-2.5 text-[13.5px] ${
                  isErr
                    ? 'border-[#F2C3C1] bg-[#FDECEC] text-[#B03632]'
                    : isWarn
                      ? 'border-[#F2D6B0] bg-[#FDF3E6] text-[#855210]'
                      : 'border-[#B2E7DF] bg-[#E4F6F4] text-[#0B7A6E]'
                }`}
              >
                {isWarn || isErr ? (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span>{issue.message}</span>
              </div>
            );
          })}
        </div>
      )}

      {/* Clarifications */}
      {extraction.clarifications.some((c) => !c.resolved) && (
        <div className="rounded-[14px] border border-[#DDD3FB] bg-[#F2EEFD] p-5 space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-[0.07em] text-[#5E43A6]">
            Quick clarification needed
          </div>
          <div className="space-y-3">
            {extraction.clarifications
              .filter((c) => !c.resolved)
              .map((clr) => (
                <div key={clr.id} className="space-y-2">
                  <p className="text-[14px] font-medium text-[#10131B]">{clr.question}</p>
                  {clr.options && clr.options.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {clr.options.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => applyClarificationOption(clr.id, opt, clr.field)}
                          className="px-3 py-1 rounded-full border border-[#B9A0F5] bg-white text-[12.5px] font-medium text-[#5E43A6] hover:bg-[#5E43A6] hover:text-white transition-colors cursor-pointer"
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Invoice Metadata Banner */}
      {extraction.invoiceMeta && (
        <div className="rounded-[14px] border border-[#E2E6EC] bg-white p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-[13px]">
          <div>
            <div className="text-[11px] uppercase tracking-[0.06em] text-[#5D697A]">Invoice #</div>
            <div className="font-semibold text-[#10131B] tabular-nums">
              {extraction.invoiceMeta.invoiceNumber || 'Not listed'}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[0.06em] text-[#5D697A]">Party</div>
            <div className="font-semibold text-[#10131B] truncate">
              {extraction.invoiceMeta.sellerName || extraction.invoiceMeta.buyerName || 'Not listed'}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[0.06em] text-[#5D697A]">Taxable / GST</div>
            <div className="font-semibold text-[#10131B] tabular-nums">
              {formatCurrency(extraction.invoiceMeta.taxableAmount, currency, '—')} /{' '}
              {formatCurrency(extraction.invoiceMeta.gstAmount, currency, '—')}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[0.06em] text-[#5D697A]">Payment status</div>
            <div className="font-semibold capitalize text-[#10131B]">
              {extraction.invoiceMeta.paymentStatus}
            </div>
          </div>
        </div>
      )}

      {/* Bank Statement Reconciliation Summary */}
      {extraction.documentType === 'bank_statement' && extraction.bankMeta && (
        <div className="rounded-[14px] border border-[#E2E6EC] bg-white p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-[13px]">
          <div>
            <div className="text-[11px] uppercase tracking-[0.06em] text-[#5D697A]">Opening Balance</div>
            <div className="font-semibold text-[#10131B] tabular-nums">
              {formatCurrency(extraction.bankMeta.openingBalance, currency, '—')}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[0.06em] text-[#5D697A]">Closing Balance</div>
            <div className="font-semibold text-[#10131B] tabular-nums">
              {formatCurrency(extraction.bankMeta.closingBalance, currency, '—')}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[0.06em] text-[#5D697A]">Credits / Debits</div>
            <div className="font-semibold text-[#10131B] tabular-nums">
              {formatCurrency(extraction.bankMeta.totalCredits ?? validation.computedTotalIncome, currency)} /{' '}
              {formatCurrency(extraction.bankMeta.totalDebits ?? validation.computedTotalExpenses, currency)}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[0.06em] text-[#5D697A]">Reconciliation</div>
            <div
              className={`font-semibold ${
                extraction.bankMeta.reconciled === false
                  ? 'text-[#B03632]'
                  : extraction.bankMeta.reconciled === true
                    ? 'text-[#0B7A6E]'
                    : 'text-[#5D697A]'
              }`}
            >
              {extraction.bankMeta.reconciled === true
                ? 'Balanced'
                : extraction.bankMeta.reconciled === false
                  ? `Off by ${formatCurrency(Math.abs(extraction.bankMeta.reconciliationDifference ?? 0), currency)}`
                  : 'Needs opening/closing'}
            </div>
          </div>
        </div>
      )}

      {/* BALANCE SHEET DEDICATED VIEW */}
      {isBalanceSheet && extraction.balanceSheet && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <section className="rounded-[16px] border border-[#E2E6EC] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-semibold text-[#10131B]">Assets</h3>
              <span className="font-mono text-[14px] font-semibold text-[#10131B] tabular-nums">
                {formatCurrency(extraction.balanceSheet.computedTotalAssets, currency)}
              </span>
            </div>
            <div className="divide-y divide-[#E2E6EC]">
              {extraction.balanceSheet.assets.map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between gap-3 text-[13.5px]">
                  <div>
                    <div className="text-[#10131B] font-medium">{item.label}</div>
                    <div className="text-[11.5px] text-[#5D697A]">
                      {item.sourceRef} · {item.confidence}% confidence
                    </div>
                  </div>
                  <span className="font-mono tabular-nums font-medium text-[#10131B]">
                    {formatCurrency(item.amount, currency)}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-[16px] border border-[#E2E6EC] bg-white p-5 space-y-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-semibold text-[#10131B]">Liabilities</h3>
                <span className="font-mono text-[14px] font-semibold text-[#10131B] tabular-nums">
                  {formatCurrency(extraction.balanceSheet.computedTotalLiabilities, currency)}
                </span>
              </div>
              <div className="divide-y divide-[#E2E6EC]">
                {extraction.balanceSheet.liabilities.length === 0 ? (
                  <p className="text-[13px] text-[#5D697A] py-2">No liabilities listed.</p>
                ) : (
                  extraction.balanceSheet.liabilities.map((item) => (
                    <div key={item.id} className="py-2.5 flex items-center justify-between gap-3 text-[13.5px]">
                      <div>
                        <div className="text-[#10131B] font-medium">{item.label}</div>
                        <div className="text-[11.5px] text-[#5D697A]">
                          {item.sourceRef} · {item.confidence}% confidence
                        </div>
                      </div>
                      <span className="font-mono tabular-nums font-medium text-[#10131B]">
                        {formatCurrency(item.amount, currency)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-[#E2E6EC]">
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-semibold text-[#10131B]">Equity</h3>
                <span className="font-mono text-[14px] font-semibold text-[#10131B] tabular-nums">
                  {formatCurrency(extraction.balanceSheet.computedTotalEquity, currency)}
                </span>
              </div>
              <div className="divide-y divide-[#E2E6EC]">
                {extraction.balanceSheet.equity.length === 0 ? (
                  <p className="text-[13px] text-[#5D697A] py-2">No equity items listed.</p>
                ) : (
                  extraction.balanceSheet.equity.map((item) => (
                    <div key={item.id} className="py-2.5 flex items-center justify-between gap-3 text-[13.5px]">
                      <div>
                        <div className="text-[#10131B] font-medium">{item.label}</div>
                        <div className="text-[11.5px] text-[#5D697A]">
                          {item.sourceRef} · {item.confidence}% confidence
                        </div>
                      </div>
                      <span className="font-mono tabular-nums font-medium text-[#10131B]">
                        {formatCurrency(item.amount, currency)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-[#E2E6EC] flex items-center justify-between text-[13.5px]">
              <span className="font-semibold text-[#10131B]">Equation check (A = L + E)</span>
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  extraction.balanceSheet.equationBalanced ? 'text-[#0B7A6E]' : 'text-[#855210]'
                }`}
              >
                {extraction.balanceSheet.equationBalanced ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>Balanced</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                    <span>
                      Difference {formatCurrency(Math.abs(extraction.balanceSheet.equationDifference), currency)}
                    </span>
                  </>
                )}
              </span>
            </div>
          </section>
        </div>
      )}

      {/* OPERATING ENTRIES EDITABLE TABLE */}
      {!isBalanceSheet && (
        <section className="rounded-[16px] border border-[#E2E6EC] bg-white ds-elevation-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E2E6EC] flex items-center justify-between gap-3">
            <h3 className="text-[15.5px] font-semibold text-[#10131B]">
              Extracted entries ({extraction.entries.length})
            </h3>
            <Button variant="secondary" size="sm" onClick={addEmptyRow}>
              <Plus className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
              <span>Add missing entry</span>
            </Button>
          </div>

          {extraction.entries.length === 0 ? (
            <div className="px-6 py-10 text-center text-[14px] text-[#4E5A6B]">
              No operating entries were extracted. You can add a row manually or re-run extraction.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] border-collapse text-left text-[13px]">
                <thead className="bg-[#F5F6F8] border-b border-[#E2E6EC] text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#4E5A6B]">
                  <tr>
                    <th className="px-3 py-3 w-10">Use</th>
                    <th className="px-3 py-3 w-32">Date / Period</th>
                    <th className="px-3 py-3">Description</th>
                    <th className="px-3 py-3 w-44">Category</th>
                    <th className="px-3 py-3 w-28 text-right">Income</th>
                    <th className="px-3 py-3 w-28 text-right">Expense</th>
                    <th className="px-3 py-3 w-36">Source</th>
                    <th className="px-3 py-3 w-36">Status</th>
                    <th className="px-3 py-3 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  {extraction.entries.map((row) => {
                    const statusBadge =
                      row.reviewStatus === 'duplicate'
                        ? 'bg-[#FDF3E6] text-[#855210]'
                        : row.reviewStatus === 'manual_verify'
                          ? 'bg-[#FDECEC] text-[#B03632]'
                          : row.reviewStatus === 'needs_attention'
                            ? 'bg-[#FDF3E6] text-[#855210]'
                            : row.reviewStatus === 'excluded'
                              ? 'bg-[#ECEFF3] text-[#5D697A]'
                              : 'bg-[#E4F6F4] text-[#0B7A6E]';
                    const statusLabel =
                      row.reviewStatus === 'duplicate'
                        ? 'Duplicate'
                        : row.reviewStatus === 'manual_verify'
                          ? 'Verify manually'
                          : row.reviewStatus === 'needs_attention'
                            ? 'Needs attention'
                            : row.reviewStatus === 'excluded'
                              ? 'Excluded'
                              : 'High confidence';

                    return (
                      <tr
                        key={row.id}
                        className={row.includeInImport ? 'bg-white' : 'bg-[#F5F6F8]/70 opacity-75'}
                      >
                        <td className="px-3 py-2.5 align-top">
                          <input
                            type="checkbox"
                            checked={row.includeInImport}
                            aria-label={`Include ${row.description}`}
                            onChange={(e) =>
                              updateEntry(row.id, { includeInImport: e.target.checked })
                            }
                            className="mt-2 accent-[#0B7A6E]"
                          />
                        </td>
                        <td className="px-3 py-2.5 align-top">
                          <input
                            type="date"
                            value={row.date || ''}
                            onChange={(e) =>
                              updateEntry(row.id, { date: e.target.value || null })
                            }
                            className="w-full h-8 px-2 rounded-[6px] border border-[#CFD6E0] text-[12px] text-[#10131B]"
                          />
                          {!row.date && (
                            <div className="text-[11px] text-[#855210] mt-0.5 truncate">
                              {row.monthLabel}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 align-top space-y-1">
                          <input
                            type="text"
                            value={row.description}
                            onChange={(e) => updateEntry(row.id, { description: e.target.value })}
                            className="w-full h-8 px-2 rounded-[6px] border border-[#CFD6E0] text-[13px] text-[#10131B]"
                          />
                          {row.flags.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {row.flags.slice(0, 3).map((flag) => (
                                <span
                                  key={flag}
                                  className="rounded px-1.5 py-0.5 bg-[#ECEFF3] text-[#4E5A6B] text-[10.5px] font-medium"
                                >
                                  {FLAG_LABELS[flag] || flag}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 align-top">
                          <select
                            value={row.category}
                            onChange={(e) =>
                              updateEntry(row.id, {
                                category: e.target.value as LocalBizCategory,
                              })
                            }
                            className="w-full h-8 px-2 rounded-[6px] border border-[#CFD6E0] text-[12.5px] text-[#10131B] bg-white"
                          >
                            {ALLOWED_LOCALBIZ_CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-2.5 align-top text-right">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={row.incomeAmount || ''}
                            placeholder="0"
                            onChange={(e) =>
                              updateEntry(row.id, {
                                incomeAmount: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full h-8 px-2 rounded-[6px] border border-[#CFD6E0] text-right font-mono tabular-nums text-[12.5px] text-[#0B7A6E]"
                          />
                        </td>
                        <td className="px-3 py-2.5 align-top text-right">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={row.expenseAmount || ''}
                            placeholder="0"
                            onChange={(e) =>
                              updateEntry(row.id, {
                                expenseAmount: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full h-8 px-2 rounded-[6px] border border-[#CFD6E0] text-right font-mono tabular-nums text-[12.5px] text-[#855210]"
                          />
                        </td>
                        <td className="px-3 py-2.5 align-top text-[12px] text-[#4E5A6B]">
                          <div className="truncate max-w-[136px]" title={row.sourceRef}>
                            {row.sourceRef}
                          </div>
                          <div className="text-[11px] text-[#5D697A] tabular-nums">
                            {row.confidence}% confident
                          </div>
                        </td>
                        <td className="px-3 py-2.5 align-top">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${statusBadge}`}
                          >
                            {statusLabel}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 align-top text-right">
                          <button
                            type="button"
                            aria-label={`Delete ${row.description}`}
                            onClick={() => deleteEntry(row.id)}
                            className="p-1.5 text-[#5D697A] hover:text-[#B03632] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Summary Bar + Confirm / Save Draft Actions */}
      <div className="rounded-[16px] border border-[#25334D] bg-[#10131B] text-[#F5F6F8] p-6 space-y-5">
        {!isBalanceSheet ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <div className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#A7B3C4]">
                Total income
              </div>
              <div className="font-mono text-[22px] font-semibold text-[#13B8A6] tabular-nums mt-0.5">
                {formatCurrency(validation.computedTotalIncome, currency)}
              </div>
            </div>
            <div>
              <div className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#A7B3C4]">
                Total expenses
              </div>
              <div className="font-mono text-[22px] font-semibold text-[#E7A85C] tabular-nums mt-0.5">
                {formatCurrency(validation.computedTotalExpenses, currency)}
              </div>
            </div>
            <div>
              <div className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#A7B3C4]">
                {validation.isProvisionalProfit ? 'Provisional result' : 'Operating result'}
              </div>
              <div
                className={`font-mono text-[22px] font-semibold tabular-nums mt-0.5 ${
                  validation.computedOperatingResult < 0 ? 'text-[#F29B98]' : 'text-white'
                }`}
              >
                {formatCurrency(validation.computedOperatingResult, currency)}
              </div>
            </div>
            <div>
              <div className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#A7B3C4]">
                To review
              </div>
              <div className="font-mono text-[22px] font-semibold text-white tabular-nums mt-0.5">
                {validation.needsAttentionCount + validation.manualVerifyCount}
                <span className="text-[13px] font-normal text-[#A7B3C4] ml-1.5">
                  of {extraction.entries.length}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <div className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#A7B3C4]">
                Total assets
              </div>
              <div className="font-mono text-[22px] font-semibold text-[#13B8A6] tabular-nums mt-0.5">
                {formatCurrency(extraction.balanceSheet?.computedTotalAssets ?? 0, currency)}
              </div>
            </div>
            <div>
              <div className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#A7B3C4]">
                Total liabilities
              </div>
              <div className="font-mono text-[22px] font-semibold text-[#E7A85C] tabular-nums mt-0.5">
                {formatCurrency(extraction.balanceSheet?.computedTotalLiabilities ?? 0, currency)}
              </div>
            </div>
            <div>
              <div className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#A7B3C4]">
                Total equity
              </div>
              <div className="font-mono text-[22px] font-semibold text-white tabular-nums mt-0.5">
                {formatCurrency(extraction.balanceSheet?.computedTotalEquity ?? 0, currency)}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#25334D]">
          <Button variant="outline-light" size="md" disabled={isSaving} onClick={onSaveDraft}>
            <Save className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Save as draft</span>
          </Button>
          <Button
            variant="primary-bright"
            size="lg"
            disabled={isSaving || !extraction.isFinancialDocument || includedOperatingCount === 0}
            onClick={onConfirmImport}
          >
            <CheckCircle2 className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            <span>
              {isSaving
                ? 'Saving…'
                : isBalanceSheet
                  ? 'Save balance sheet separately'
                  : 'Confirm and add to my business'}
            </span>
          </Button>
        </div>
      </div>
    </div>
  );
};
