import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Landmark,
  Loader2,
  Mic,
  Save,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import type {
  BusinessProfile,
  FinancialLedgerEntry,
} from '../../types/business';
import type {
  SmartEntryBalanceSheet,
  SmartEntryCapabilities,
  SmartEntryDraftRecord,
  SmartEntryExtractionResult,
  SmartEntryImportedDocRecord,
  SmartEntryPipelineStage,
  SmartEntrySourceKind,
} from '../../types/smartEntry';
import { formatCurrency } from '../../utils/formatters';
import {
  computeFileSha256Hex,
  formatMonthLabel,
  revalidateExtractionResult,
} from '../../utils/smartEntryValidation';
import { Button, Tabs } from '../ds';
import { DocumentUploadPanel } from './DocumentUploadPanel';
import { SmartEntryReviewScreen } from './SmartEntryReviewScreen';
import { VoiceRecorderPanel } from './VoiceRecorderPanel';

export interface SmartEntryCommitPayload {
  ledgerEntries: FinancialLedgerEntry[];
  importedDoc: SmartEntryImportedDocRecord | null;
  balanceSheet: SmartEntryBalanceSheet | null;
  syncMonthlySummary?: {
    monthLabel: string;
    revenue: number;
    expenses: number;
  } | null;
}

interface SmartEntryPageProps {
  profile: BusinessProfile;
  ledgerEntries: FinancialLedgerEntry[];
  onCommitSmartEntry: (payload: SmartEntryCommitPayload) => void;
  onNavigatePath: (path: string) => void;
}

const DEFAULT_CAPS: SmartEntryCapabilities = {
  ok: true,
  geminiConfigured: true,
  transcriptionConfigured: true,
  maxImageBytes: 10 * 1024 * 1024,
  maxPdfBytes: 15 * 1024 * 1024,
  maxAudioBytes: 20 * 1024 * 1024,
  maxImageCount: 6,
  supportedLanguages: ['English', 'Hindi', 'Marathi', 'Hinglish'],
};

const STAGE_COPY: Record<SmartEntryPipelineStage, string> = {
  idle: '',
  uploading: 'Preparing your input securely…',
  transcribing: 'Transcribing speech with Indian number preservation…',
  reading: 'Reading document pages and figures…',
  identifying: 'Classifying document type and accounting structure…',
  organizing: 'Mapping entries to your LocalBiz categories…',
  checking: 'Checking totals, duplicates, and non-operating items…',
  ready: 'Ready for your review.',
  error: 'Extraction could not be completed.',
};

function readJsonArray<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeJsonArray<T>(key: string, items: T[]) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read file contents.'));
    reader.readAsDataURL(blob);
  });
}

function toIsoDateOrFallback(dateStr: string | null): string {
  if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  if (dateStr) {
    const parsed = new Date(dateStr);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }
  }
  return new Date().toISOString().slice(0, 10);
}

interface SavedBalanceSheetRecord {
  id: string;
  savedAt: string;
  sourceFileNames: string[];
  balanceSheet: SmartEntryBalanceSheet;
}

export const SmartEntryPage: React.FC<SmartEntryPageProps> = ({
  profile,
  ledgerEntries,
  onCommitSmartEntry,
  onNavigatePath,
}) => {
  const { user } = useAuth();
  const currency = profile.currencyCode || 'INR';
  const bizId = profile.id;

  const draftsStorageKey = `localbiz_ai_smart_drafts_${bizId}`;
  const balanceSheetsStorageKey = `localbiz_ai_balance_sheets_${bizId}`;
  const docHashesStorageKey = `localbiz_ai_doc_hashes_${bizId}`;

  const [capabilities, setCapabilities] = useState<SmartEntryCapabilities>(DEFAULT_CAPS);
  const [capsLoaded, setCapsLoaded] = useState(false);

  const [activeTab, setActiveTab] = useState<SmartEntrySourceKind>('voice');
  const [transcript, setTranscript] = useState('');
  const [languageHint, setLanguageHint] = useState('');
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [pdfFiles, setPdfFiles] = useState<File[]>([]);
  const [clearAfterExtract, setClearAfterExtract] = useState(true);

  const [stage, setStage] = useState<SmartEntryPipelineStage>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [extraction, setExtraction] = useState<SmartEntryExtractionResult | null>(null);
  const [syncMonthlyTotal, setSyncMonthlyTotal] = useState(false);
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [commitSummary, setCommitSummary] = useState<{
    kind: 'ledger' | 'balance_sheet';
    count: number;
    period: string | null;
    totalIncome: number;
    totalExpenses: number;
  } | null>(null);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);

  const [savedDrafts, setSavedDrafts] = useState<SmartEntryDraftRecord[]>(() =>
    readJsonArray<SmartEntryDraftRecord>(draftsStorageKey)
  );
  const [savedBalanceSheets, setSavedBalanceSheets] = useState<SavedBalanceSheetRecord[]>(() =>
    readJsonArray<SavedBalanceSheetRecord>(balanceSheetsStorageKey)
  );
  const [importedDocs, setImportedDocs] = useState<SmartEntryImportedDocRecord[]>(() =>
    readJsonArray<SmartEntryImportedDocRecord>(docHashesStorageKey)
  );

  // Keep last payload strictly in memory for "Re-run extraction" unless user opts to clear immediately
  const lastExtractPayloadRef = useRef<{
    sourceKind: SmartEntrySourceKind;
    transcriptText?: string;
    images?: Array<{ base64: string; mimeType: string; fileName: string }>;
    pdf?: { base64: string; fileName: string };
  } | null>(null);

  const stageTimerRef = useRef<number[]>([]);

  const clearStageTimers = () => {
    stageTimerRef.current.forEach((id) => window.clearTimeout(id));
    stageTimerRef.current = [];
  };

  useEffect(() => {
    return () => clearStageTimers();
  }, []);

  // Reload per-business storage when active business changes
  useEffect(() => {
    setSavedDrafts(readJsonArray<SmartEntryDraftRecord>(draftsStorageKey));
    setSavedBalanceSheets(readJsonArray<SavedBalanceSheetRecord>(balanceSheetsStorageKey));
    setImportedDocs(readJsonArray<SmartEntryImportedDocRecord>(docHashesStorageKey));
    setExtraction(null);
    setCommitSummary(null);
    setErrorMessage(null);
    setActiveDraftId(null);
    lastExtractPayloadRef.current = null;
  }, [draftsStorageKey, balanceSheetsStorageKey, docHashesStorageKey]);

  // Fetch server capabilities (never asks user for API key)
  useEffect(() => {
    let active = true;
    const loadCaps = async () => {
      try {
        const res = await fetch('/api/smart-entry/capabilities');
        if (!res.ok) return;
        const data = (await res.json()) as SmartEntryCapabilities;
        if (active && data && typeof data.geminiConfigured === 'boolean') {
          setCapabilities(data);
        }
      } catch {
        // leave defaults; API call will surface any connectivity issue honestly
      } finally {
        if (active) setCapsLoaded(true);
      }
    };
    void loadCaps();
    return () => {
      active = false;
    };
  }, []);

  const buildAuthHeaders = useCallback(async (): Promise<Record<string, string>> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (user && typeof user.getIdToken === 'function') {
      try {
        const token = await user.getIdToken();
        if (token) headers.Authorization = `Bearer ${token}`;
      } catch {
        // Proceed without token only if Firebase failed to return one; server rejects invalid tokens
      }
    }
    return headers;
  }, [user]);

  const scheduleHonestStages = (kind: SmartEntrySourceKind) => {
    clearStageTimers();
    setStage('uploading');
    stageTimerRef.current.push(
      window.setTimeout(() => {
        setStage(kind === 'voice' ? 'identifying' : 'reading');
      }, 350)
    );
    stageTimerRef.current.push(
      window.setTimeout(() => {
        setStage('organizing');
      }, 1600)
    );
    stageTimerRef.current.push(
      window.setTimeout(() => {
        setStage('checking');
      }, 3400)
    );
  };

  const handleTranscribeAudio = async (blob: Blob) => {
    setErrorMessage(null);
    setDraftNotice(null);
    setIsTranscribing(true);
    setStage('transcribing');
    try {
      const base64 = await blobToBase64(blob);
      const headers = await buildAuthHeaders();
      const res = await fetch('/api/smart-entry/transcribe', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          audioBase64: base64,
          mimeType: blob.type || 'audio/webm',
          languageHint: languageHint || undefined,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        transcript?: string;
        error?: string;
      };
      if (!res.ok || !json.ok || typeof json.transcript !== 'string') {
        throw new Error(json.error || 'Could not transcribe the recording. Please retry or type below.');
      }
      setTranscript(json.transcript);
      setStage('idle');
    } catch (err) {
      setStage('error');
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not transcribe the recording.'
      );
    } finally {
      setIsTranscribing(false);
    }
  };

  const executeExtraction = async (payload: {
    sourceKind: SmartEntrySourceKind;
    transcriptText?: string;
    images?: Array<{ base64: string; mimeType: string; fileName: string }>;
    pdf?: { base64: string; fileName: string };
    clientHash?: string | null;
  }) => {
    setErrorMessage(null);
    setDraftNotice(null);
    setCommitSummary(null);
    setIsExtracting(true);
    scheduleHonestStages(payload.sourceKind);

    try {
      const headers = await buildAuthHeaders();
      const res = await fetch('/api/smart-entry/extract', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          sourceKind: payload.sourceKind,
          transcriptText: payload.transcriptText,
          images: payload.images,
          pdf: payload.pdf,
          businessName: profile.businessName,
          currencyCode: currency,
          existingLedger: ledgerEntries.slice(0, 300),
          existingKpis: (profile.kpiHistory || []).slice(0, 120),
          existingDocs: importedDocs.slice(0, 120),
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        extraction?: SmartEntryExtractionResult;
        error?: string;
      };
      clearStageTimers();

      if (!res.ok || !json.ok || !json.extraction) {
        throw new Error(json.error || 'Could not read this input. Please try again with a clearer file or note.');
      }

      const mergedHash = json.extraction.documentHash || payload.clientHash || null;
      const checked = revalidateExtractionResult(
        { ...json.extraction, documentHash: mergedHash },
        ledgerEntries,
        profile.kpiHistory || [],
        importedDocs
      );

      setExtraction(checked);
      setSyncMonthlyTotal(checked.documentType === 'profit_loss');
      setActiveDraftId(null);
      setStage('ready');

      if (payload.sourceKind === 'voice') {
        lastExtractPayloadRef.current = {
          sourceKind: 'voice',
          transcriptText: payload.transcriptText,
        };
      } else if (clearAfterExtract) {
        // Privacy rule: drop raw base64 payloads & file previews immediately after extraction
        lastExtractPayloadRef.current = null;
        if (payload.sourceKind === 'image') setImageFiles([]);
        if (payload.sourceKind === 'pdf') setPdfFiles([]);
      } else {
        lastExtractPayloadRef.current = {
          sourceKind: payload.sourceKind,
          images: payload.images,
          pdf: payload.pdf,
        };
      }
    } catch (err) {
      clearStageTimers();
      setStage('error');
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not extract financial details right now.'
      );
    } finally {
      setIsExtracting(false);
    }
  };

  const handleExtractVoice = async () => {
    const trimmed = transcript.trim();
    if (!trimmed) return;
    await executeExtraction({ sourceKind: 'voice', transcriptText: trimmed });
  };

  const handleExtractImages = async () => {
    if (imageFiles.length === 0) return;
    try {
      const encoded = await Promise.all(
        imageFiles.map(async (file) => ({
          base64: await blobToBase64(file),
          mimeType: file.type || 'image/jpeg',
          fileName: file.name,
        }))
      );
      const firstBuf = await imageFiles[0].arrayBuffer();
      const clientHash = await computeFileSha256Hex(firstBuf);
      await executeExtraction({ sourceKind: 'image', images: encoded, clientHash });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not read the selected photos.');
    }
  };

  const handleExtractPdf = async () => {
    if (pdfFiles.length === 0) return;
    const file = pdfFiles[0];
    try {
      const [base64, buf] = await Promise.all([blobToBase64(file), file.arrayBuffer()]);
      const clientHash = await computeFileSha256Hex(buf);
      await executeExtraction({
        sourceKind: 'pdf',
        pdf: { base64, fileName: file.name },
        clientHash,
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not read the selected PDF.');
    }
  };

  const handleUpdateExtraction = useCallback(
    (next: SmartEntryExtractionResult) => {
      const revalidated = revalidateExtractionResult(
        next,
        ledgerEntries,
        profile.kpiHistory || [],
        importedDocs
      );
      setExtraction(revalidated);
    },
    [ledgerEntries, profile.kpiHistory, importedDocs]
  );

  const handleRerunExtraction = () => {
    const cached = lastExtractPayloadRef.current;
    if (!cached) return;
    void executeExtraction(cached);
  };

  const handleSaveDraft = () => {
    if (!extraction) return;
    const id = activeDraftId || `se-draft-${Date.now()}`;
    const title = `${extraction.documentLabel}${extraction.reportingPeriod ? ` · ${extraction.reportingPeriod}` : ''}`;
    const nextDraft: SmartEntryDraftRecord = {
      id,
      businessId: bizId,
      title,
      savedAt: new Date().toISOString(),
      extraction,
    };
    const nextList = [nextDraft, ...savedDrafts.filter((d) => d.id !== id)].slice(0, 20);
    setSavedDrafts(nextList);
    writeJsonArray(draftsStorageKey, nextList);
    setActiveDraftId(id);
    setDraftNotice('Draft saved on this device. Nothing has been added to your business ledger yet.');
  };

  const handleLoadDraft = (draft: SmartEntryDraftRecord) => {
    const revalidated = revalidateExtractionResult(
      draft.extraction,
      ledgerEntries,
      profile.kpiHistory || [],
      importedDocs
    );
    setExtraction(revalidated);
    setActiveDraftId(draft.id);
    setSyncMonthlyTotal(revalidated.documentType === 'profit_loss');
    setDraftNotice(null);
    setErrorMessage(null);
    setCommitSummary(null);
    setStage('ready');
  };

  const handleDeleteDraft = (draftId: string) => {
    const next = savedDrafts.filter((d) => d.id !== draftId);
    setSavedDrafts(next);
    writeJsonArray(draftsStorageKey, next);
    if (activeDraftId === draftId) setActiveDraftId(null);
  };

  const handleConfirmImport = () => {
    if (!extraction || isSaving || !extraction.isFinancialDocument) return;
    setIsSaving(true);
    setErrorMessage(null);

    try {
      const nowIso = new Date().toISOString();

      // Balance Sheet path: strictly separate from P&L, revenue, and operating ledger
      if (extraction.documentType === 'balance_sheet' && extraction.balanceSheet) {
        const bsRecord: SavedBalanceSheetRecord = {
          id: `bs-${Date.now()}`,
          savedAt: nowIso,
          sourceFileNames: extraction.sourceFileNames,
          balanceSheet: extraction.balanceSheet,
        };
        const nextBsList = [bsRecord, ...savedBalanceSheets].slice(0, 20);
        setSavedBalanceSheets(nextBsList);
        writeJsonArray(balanceSheetsStorageKey, nextBsList);

        const docRecord: SmartEntryImportedDocRecord | null = extraction.documentHash
          ? {
              hash: extraction.documentHash,
              fileName: extraction.sourceFileNames[0] || 'Balance Sheet',
              documentType: 'balance_sheet',
              reportingPeriod: extraction.reportingPeriod,
              importedAt: nowIso,
              entryCount:
                extraction.balanceSheet.assets.length +
                extraction.balanceSheet.liabilities.length +
                extraction.balanceSheet.equity.length,
            }
          : null;

        if (docRecord) {
          const nextDocs = [docRecord, ...importedDocs.filter((d) => d.hash !== docRecord.hash)].slice(0, 120);
          setImportedDocs(nextDocs);
          writeJsonArray(docHashesStorageKey, nextDocs);
        }

        onCommitSmartEntry({
          ledgerEntries: [],
          importedDoc: docRecord,
          balanceSheet: extraction.balanceSheet,
          syncMonthlySummary: null,
        });

        if (activeDraftId) handleDeleteDraft(activeDraftId);

        setCommitSummary({
          kind: 'balance_sheet',
          count:
            extraction.balanceSheet.assets.length +
            extraction.balanceSheet.liabilities.length +
            extraction.balanceSheet.equity.length,
          period: extraction.reportingPeriod || extraction.balanceSheet.asOfDate,
          totalIncome: 0,
          totalExpenses: 0,
        });
        setExtraction(null);
        setStage('idle');
        return;
      }

      // Operating entries path: only include explicitly checked, operating, paid, positive-amount rows
      const eligible = extraction.entries.filter(
        (row) =>
          row.includeInImport &&
          row.entryType !== 'non_operating' &&
          !row.flags.includes('unpaid_invoice') &&
          (row.incomeAmount > 0 || row.expenseAmount > 0)
      );

      if (eligible.length === 0) {
        setErrorMessage('Select at least one valid operating entry before confirming.');
        return;
      }

      const ledgerToSave: FinancialLedgerEntry[] = eligible.map((row, idx) => {
        const isRevenue = row.incomeAmount > 0 && row.entryType === 'revenue';
        const amount = isRevenue ? row.incomeAmount : row.expenseAmount;
        const isoDate = toIsoDateOrFallback(row.date);
        const noteParts = [row.description.trim()];
        if (row.invoiceNumber) noteParts.push(`Inv ${row.invoiceNumber}`);
        if (row.referenceNumber) noteParts.push(`Ref ${row.referenceNumber}`);
        if (row.merchantOrParty && !row.description.toLowerCase().includes(row.merchantOrParty.toLowerCase())) {
          noteParts.push(row.merchantOrParty);
        }
        return {
          id: `se-${Date.now()}-${idx}`,
          businessId: bizId,
          date: isoDate,
          monthLabel: row.monthLabel || formatMonthLabel(isoDate, extraction.reportingPeriod),
          entryType: isRevenue ? 'revenue' : 'expense',
          category: isRevenue ? 'Sales' : row.category,
          costBehavior: row.costBehavior || (row.category === 'Rent' || row.category === 'Payroll' ? 'Fixed' : 'Variable'),
          amount: Math.round(amount * 100) / 100,
          notes: noteParts.filter(Boolean).join(' · ').slice(0, 260),
          source: 'smart-entry',
        };
      });

      const docRecord: SmartEntryImportedDocRecord | null = extraction.documentHash
        ? {
            hash: extraction.documentHash,
            fileName: extraction.sourceFileNames[0] || extraction.documentLabel,
            documentType: extraction.documentType,
            reportingPeriod: extraction.reportingPeriod,
            importedAt: nowIso,
            entryCount: ledgerToSave.length,
          }
        : null;

      if (docRecord) {
        const nextDocs = [docRecord, ...importedDocs.filter((d) => d.hash !== docRecord.hash)].slice(0, 120);
        setImportedDocs(nextDocs);
        writeJsonArray(docHashesStorageKey, nextDocs);
      }

      const periodLabel = extraction.reportingPeriod?.trim() || null;
      const shouldSyncSummary =
        syncMonthlyTotal &&
        periodLabel &&
        periodLabel.toLowerCase() !== 'unspecified period' &&
        (extraction.validation.computedTotalIncome > 0 ||
          extraction.validation.computedTotalExpenses > 0);

      onCommitSmartEntry({
        ledgerEntries: ledgerToSave,
        importedDoc: docRecord,
        balanceSheet: null,
        syncMonthlySummary: shouldSyncSummary
          ? {
              monthLabel: periodLabel,
              revenue: extraction.validation.computedTotalIncome,
              expenses: extraction.validation.computedTotalExpenses,
            }
          : null,
      });

      if (activeDraftId) handleDeleteDraft(activeDraftId);

      setCommitSummary({
        kind: 'ledger',
        count: ledgerToSave.length,
        period: periodLabel,
        totalIncome: extraction.validation.computedTotalIncome,
        totalExpenses: extraction.validation.computedTotalExpenses,
      });
      setExtraction(null);
      setStage('idle');
    } finally {
      setIsSaving(false);
    }
  };

  const handleStartOver = () => {
    setExtraction(null);
    setErrorMessage(null);
    setDraftNotice(null);
    setActiveDraftId(null);
    setStage('idle');
    lastExtractPayloadRef.current = null;
  };

  const tabItems = useMemo(
    () => [
      { id: 'voice' as SmartEntrySourceKind, label: 'Voice note' },
      { id: 'image' as SmartEntrySourceKind, label: 'Photo / scan' },
      { id: 'pdf' as SmartEntrySourceKind, label: 'PDF report' },
    ],
    []
  );

  const stageProgressPct = useMemo(() => {
    switch (stage) {
      case 'uploading':
        return 18;
      case 'transcribing':
      case 'reading':
        return 42;
      case 'identifying':
        return 60;
      case 'organizing':
        return 78;
      case 'checking':
        return 92;
      case 'ready':
        return 100;
      default:
        return 0;
    }
  }, [stage]);

  const serviceUnavailable = capsLoaded && !capabilities.geminiConfigured;

  return (
    <div className="space-y-6 ds-enter text-left max-w-[1120px] mx-auto pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => onNavigatePath('/home')}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#4E5A6B] hover:text-[#10131B] cursor-pointer mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Home</span>
          </button>
          <div className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#0B7A6E]">
            SMART ENTRY · {profile.businessName.toUpperCase()}
          </div>
          <h1 className="font-serif text-[34px] sm:text-[42px] leading-[1.06] tracking-[-0.015em] text-[#10131B] font-normal">
            Speak. Scan. Done.
          </h1>
          <p className="text-[14.5px] text-[#4E5A6B] max-w-2xl">
            Record a quick voice update, snap a bill, or upload a PDF statement. We organize every figure for your review before saving anything.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-[10px] border border-[#E2E6EC] bg-white px-3.5 py-2 text-[12px] text-[#4E5A6B] shrink-0">
          <ShieldCheck className="w-4 h-4 text-[#0B7A6E] shrink-0" aria-hidden="true" />
          <span>Review required before saving</span>
        </div>
      </div>

      {/* Capability notice if server key missing (no API key input UI) */}
      {serviceUnavailable && (
        <div
          role="alert"
          className="rounded-[12px] border border-[#F2D6B0] bg-[#FDF3E6] px-4 py-3 flex items-start gap-2.5 text-[13.5px] text-[#855210]"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Smart Entry extraction is temporarily unavailable on this server. You can still enter monthly figures manually in My Business.
          </span>
        </div>
      )}

      {/* Confirmation Success Card */}
      {commitSummary && !extraction && (
        <div className="rounded-[16px] border border-[#B2E7DF] bg-white p-8 ds-elevation-sm text-center space-y-5">
          <span className="w-14 h-14 rounded-full bg-[#E4F6F4] text-[#0B7A6E] inline-flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="space-y-1.5 max-w-lg mx-auto">
            <h2 className="font-serif text-[28px] sm:text-[32px] leading-[1.12] text-[#10131B] font-normal">
              Your business records have been updated successfully.
            </h2>
            <p className="text-[14.5px] text-[#4E5A6B]">
              {commitSummary.kind === 'balance_sheet'
                ? `Saved ${commitSummary.count} balance sheet line items separately from your sales and operating profit${commitSummary.period ? ` (${commitSummary.period})` : ''}.`
                : `Added ${commitSummary.count} verified ${commitSummary.count === 1 ? 'entry' : 'entries'}${commitSummary.period ? ` for ${commitSummary.period}` : ''} — Income ${formatCurrency(commitSummary.totalIncome, currency)}, Expenses ${formatCurrency(commitSummary.totalExpenses, currency)}.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Button variant="primary" size="lg" onClick={() => onNavigatePath('/home')}>
              Back to dashboard
            </Button>
            <Button variant="secondary" size="lg" onClick={() => onNavigatePath('/my-business/overview')}>
              Open My Business
            </Button>
            <Button
              variant="ghost"
              size="lg"
              onClick={() => {
                setCommitSummary(null);
                setTranscript('');
                setImageFiles([]);
                setPdfFiles([]);
              }}
            >
              Add more data
            </Button>
          </div>
        </div>
      )}

      {/* Staged Progress Bar (real lifecycle only) */}
      {(isExtracting || isTranscribing) && stage !== 'idle' && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[14px] border border-[#DDD3FB] bg-[#F2EEFD] p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-3 text-[13.5px]">
            <span className="inline-flex items-center gap-2 font-medium text-[#5E43A6]">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              <span>{STAGE_COPY[stage]}</span>
            </span>
            <span className="font-mono text-[12px] text-[#5E43A6] tabular-nums">
              {stageProgressPct}%
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-white/80 overflow-hidden">
            <div
              className="h-full bg-[#5E43A6] transition-[width] duration-500 ease-out"
              style={{ width: `${stageProgressPct}%` }}
            />
          </div>
        </div>
      )}

      {draftNotice && (
        <div className="rounded-[12px] border border-[#B2E7DF] bg-[#E4F6F4] px-4 py-3 text-[13.5px] text-[#0B7A6E] flex items-center gap-2">
          <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{draftNotice}</span>
        </div>
      )}

      {/* REVIEW SCREEN */}
      {extraction ? (
        <div className="space-y-4">
          {extraction.documentType !== 'balance_sheet' &&
            extraction.reportingPeriod &&
            extraction.reportingPeriod.toLowerCase() !== 'unspecified period' && (
              <label className="rounded-[12px] border border-[#E2E6EC] bg-white px-4 py-3 flex items-start gap-2.5 text-[13.5px] text-[#10131B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncMonthlyTotal}
                  onChange={(e) => setSyncMonthlyTotal(e.target.checked)}
                  className="mt-1 accent-[#0B7A6E]"
                />
                <span>
                  Also update the monthly summary total for{' '}
                  <strong>{extraction.reportingPeriod}</strong> (Income{' '}
                  <span className="tabular-nums font-medium">
                    {formatCurrency(extraction.validation.computedTotalIncome, currency)}
                  </span>{' '}
                  · Expenses{' '}
                  <span className="tabular-nums font-medium">
                    {formatCurrency(extraction.validation.computedTotalExpenses, currency)}
                  </span>
                  ). Leave unchecked if these are partial entries inside an existing month.
                </span>
              </label>
            )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-[12px] border border-[#F2C3C1] bg-[#FDECEC] px-4 py-3 flex items-start gap-2.5 text-[13.5px] text-[#B03632]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          <SmartEntryReviewScreen
            extraction={extraction}
            currency={currency}
            isSaving={isSaving}
            onUpdateExtraction={handleUpdateExtraction}
            onRerunExtraction={handleRerunExtraction}
            onSaveDraft={handleSaveDraft}
            onConfirmImport={handleConfirmImport}
            onStartOver={handleStartOver}
            canRerun={Boolean(lastExtractPayloadRef.current)}
          />
        </div>
      ) : (
        /* INPUT STAGE */
        !commitSummary && (
          <>
            <section className="rounded-[16px] border border-[#E2E6EC] bg-white p-6 sm:p-8 ds-elevation-sm space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E6EC] pb-4">
                <Tabs
                  idPrefix="smart-entry"
                  ariaLabel="Choose Smart Entry method"
                  items={tabItems}
                  activeId={activeTab}
                  onChange={(next) => {
                    setActiveTab(next);
                    setErrorMessage(null);
                  }}
                />
                <div className="hidden sm:flex items-center gap-4 text-[12px] text-[#5D697A]">
                  <span className="inline-flex items-center gap-1.5">
                    <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                    EN / हिं / मराठी
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    Up to {capabilities.maxImageCount} pages
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    PDF up to {Math.round(capabilities.maxPdfBytes / (1024 * 1024))} MB
                  </span>
                </div>
              </div>

              {activeTab === 'voice' && (
                <VoiceRecorderPanel
                  disabled={serviceUnavailable}
                  isTranscribing={isTranscribing}
                  isExtracting={isExtracting}
                  transcript={transcript}
                  onTranscriptChange={setTranscript}
                  languageHint={languageHint}
                  onLanguageHintChange={setLanguageHint}
                  onTranscribeAudio={handleTranscribeAudio}
                  onExtractTranscript={handleExtractVoice}
                  maxAudioBytes={capabilities.maxAudioBytes}
                  errorMessage={errorMessage}
                />
              )}

              {activeTab === 'image' && (
                <DocumentUploadPanel
                  mode="image"
                  disabled={serviceUnavailable}
                  isExtracting={isExtracting}
                  maxImageBytes={capabilities.maxImageBytes}
                  maxPdfBytes={capabilities.maxPdfBytes}
                  maxImageCount={capabilities.maxImageCount}
                  clearAfterExtract={clearAfterExtract}
                  onClearAfterExtractChange={setClearAfterExtract}
                  selectedFiles={imageFiles}
                  onFilesChange={setImageFiles}
                  onExtract={handleExtractImages}
                  errorMessage={errorMessage}
                />
              )}

              {activeTab === 'pdf' && (
                <DocumentUploadPanel
                  mode="pdf"
                  disabled={serviceUnavailable}
                  isExtracting={isExtracting}
                  maxImageBytes={capabilities.maxImageBytes}
                  maxPdfBytes={capabilities.maxPdfBytes}
                  maxImageCount={capabilities.maxImageCount}
                  clearAfterExtract={clearAfterExtract}
                  onClearAfterExtractChange={setClearAfterExtract}
                  selectedFiles={pdfFiles}
                  onFilesChange={setPdfFiles}
                  onExtract={handleExtractPdf}
                  errorMessage={errorMessage}
                />
              )}
            </section>

            {/* Saved Drafts */}
            {savedDrafts.length > 0 && (
              <section className="rounded-[16px] border border-[#E2E6EC] bg-white p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[15px] font-semibold text-[#10131B] inline-flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-[#0B7A6E]" aria-hidden="true" />
                    <span>Saved drafts ({savedDrafts.length})</span>
                  </h2>
                  <span className="text-[12px] text-[#5D697A]">
                    Not added to your ledger until confirmed
                  </span>
                </div>
                <div className="divide-y divide-[#E2E6EC]">
                  {savedDrafts.map((draft) => (
                    <div
                      key={draft.id}
                      className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-[13.5px]"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-[#10131B] truncate">{draft.title}</div>
                        <div className="text-[12px] text-[#5D697A]">
                          Saved {new Date(draft.savedAt).toLocaleDateString('en-IN')} ·{' '}
                          {draft.extraction.entries.length} entries
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleLoadDraft(draft)}
                        >
                          Resume review
                        </Button>
                        <button
                          type="button"
                          aria-label={`Delete draft ${draft.title}`}
                          onClick={() => handleDeleteDraft(draft.id)}
                          className="p-1.5 text-[#5D697A] hover:text-[#B03632] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Saved Balance Sheets (kept separate from operating profit) */}
            {savedBalanceSheets.length > 0 && (
              <section className="rounded-[16px] border border-[#E2E6EC] bg-white p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[15px] font-semibold text-[#10131B] inline-flex items-center gap-2">
                    <Landmark className="w-4 h-4 text-[#18243A]" aria-hidden="true" />
                    <span>Saved balance sheets ({savedBalanceSheets.length})</span>
                  </h2>
                  <span className="text-[12px] text-[#5D697A]">
                    Stored separately from sales &amp; operating profit
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {savedBalanceSheets.slice(0, 4).map((bs) => (
                    <div
                      key={bs.id}
                      className="rounded-[12px] border border-[#E2E6EC] bg-[#F5F6F8] p-4 space-y-2 text-[13px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#10131B]">
                          {bs.balanceSheet.reportingPeriod || bs.balanceSheet.asOfDate || 'Balance Sheet'}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                            bs.balanceSheet.equationBalanced
                              ? 'bg-[#E4F6F4] text-[#0B7A6E]'
                              : 'bg-[#FDF3E6] text-[#855210]'
                          }`}
                        >
                          {bs.balanceSheet.equationBalanced ? 'Balanced' : 'Check equation'}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-[12px]">
                        <div>
                          <div className="text-[#5D697A]">Assets</div>
                          <div className="font-mono font-semibold tabular-nums text-[#10131B]">
                            {formatCurrency(bs.balanceSheet.computedTotalAssets, currency)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[#5D697A]">Liabilities</div>
                          <div className="font-mono font-semibold tabular-nums text-[#10131B]">
                            {formatCurrency(bs.balanceSheet.computedTotalLiabilities, currency)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[#5D697A]">Equity</div>
                          <div className="font-mono font-semibold tabular-nums text-[#10131B]">
                            {formatCurrency(bs.balanceSheet.computedTotalEquity, currency)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Quiet privacy footer */}
            <p className="text-[12px] text-[#5D697A] text-center">
              Files and audio are processed only to extract figures for your review and are not retained by the AI model. Prefer manual entry?{' '}
              <button
                type="button"
                onClick={() => onNavigatePath('/my-business/overview')}
                className="underline underline-offset-2 text-[#0B7A6E] font-medium cursor-pointer"
              >
                Open My Business
              </button>
            </p>
          </>
        )
      )}
    </div>
  );
};
