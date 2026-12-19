import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';
import type { FinancialLedgerEntry, MonthlyKpiRecord } from '../types/business.ts';
import {
  SMART_ENTRY_DOCUMENT_LABELS,
  type SmartEntryBankMeta,
  type SmartEntryBalanceSheet,
  type SmartEntryCandidate,
  type SmartEntryClarification,
  type SmartEntryDocumentType,
  type SmartEntryEntryFlag,
  type SmartEntryExtractionResult,
  type SmartEntryImportedDocRecord,
  type SmartEntryInvoiceMeta,
  type SmartEntrySourceKind,
} from '../types/smartEntry.ts';
import {
  detectNonOperatingFlags,
  formatMonthLabel,
  getConfidenceBand,
  mapToLocalBizCategory,
  normalizeBalanceSheet,
  parseIndianAmount,
  validateSmartEntry,
} from '../utils/smartEntryValidation.ts';

export const SMART_ENTRY_LIMITS = {
  maxImageBytes: 10 * 1024 * 1024, // 10 MB per image
  maxPdfBytes: 15 * 1024 * 1024, // 15 MB per PDF
  maxAudioBytes: 20 * 1024 * 1024, // 20 MB per audio note
  maxImageCount: 6,
  maxTranscriptChars: 24000,
};

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
  'audio/wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/x-m4a',
  'audio/m4a',
  'audio/aac',
]);

const DOCUMENT_TYPES: readonly SmartEntryDocumentType[] = [
  'profit_loss',
  'balance_sheet',
  'bank_statement',
  'sales_register',
  'purchase_register',
  'expense_ledger',
  'cashbook',
  'sales_invoice',
  'purchase_invoice',
  'expense_receipt',
  'other_financial_document',
  'unknown',
];

let cachedAi: GoogleGenAI | null = null;
let cachedAiKey: string | null = null;
let cachedAudioAi: GoogleGenAI | null = null;
let cachedAudioAiKey: string | null = null;

function getExtractionAi(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedAi || cachedAiKey !== apiKey) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        timeout: 60000,
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedAiKey = apiKey;
  }
  return cachedAi;
}

// Audio transcription requires v1beta (SDK defaults to v1).
function getAudioAi(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedAudioAi || cachedAudioAiKey !== apiKey) {
    cachedAudioAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedAudioAiKey = apiKey;
  }
  return cachedAudioAi;
}

export function getSmartEntryCapabilities() {
  const configured = Boolean(process.env.GEMINI_API_KEY?.trim());
  return {
    ok: true,
    geminiConfigured: configured,
    transcriptionConfigured: configured,
    maxImageBytes: SMART_ENTRY_LIMITS.maxImageBytes,
    maxPdfBytes: SMART_ENTRY_LIMITS.maxPdfBytes,
    maxAudioBytes: SMART_ENTRY_LIMITS.maxAudioBytes,
    maxImageCount: SMART_ENTRY_LIMITS.maxImageCount,
    supportedLanguages: ['English', 'Hindi', 'Marathi', 'Hinglish'],
  };
}

export function stripDataUrlPrefix(raw: string): { base64: string; detectedMime: string | null } {
  const trimmed = raw.trim();
  const match = trimmed.match(/^data:([^;,]+)(?:;[^,]*)?;base64,(.+)$/s);
  if (match) {
    return { detectedMime: match[1].toLowerCase().trim(), base64: match[2].replace(/\s+/g, '') };
  }
  return { detectedMime: null, base64: trimmed.replace(/\s+/g, '') };
}

export function estimateBase64Bytes(base64: string): number {
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

export function computeSha256Hex(buffer: Buffer): string {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function normalizeAudioMime(mime: string): string {
  const base = mime.split(';')[0].trim().toLowerCase();
  if (base === 'audio/mp3') return 'audio/mpeg';
  if (base === 'audio/x-m4a' || base === 'audio/m4a') return 'audio/mp4';
  return base;
}

function normalizeImageMime(mime: string): string {
  const base = mime.split(';')[0].trim().toLowerCase();
  if (base === 'image/jpg') return 'image/jpeg';
  return base;
}

export class SmartEntryServiceError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function extractInteractionText(interaction: unknown): string {
  const obj = interaction as { output_text?: string; outputs?: Array<{ text?: string }> };
  if (typeof obj?.output_text === 'string' && obj.output_text.trim()) {
    return obj.output_text;
  }
  if (Array.isArray(obj?.outputs)) {
    const joined = obj.outputs.map((o) => o?.text || '').join('\n').trim();
    if (joined) return joined;
  }
  return '';
}

function parseJsonSafe(rawText: string): Record<string, unknown> | null {
  try {
    return JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    const fenced = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced?.[1]) {
      try {
        return JSON.parse(fenced[1].trim()) as Record<string, unknown>;
      } catch {
        // continue
      }
    }
    const first = rawText.indexOf('{');
    const last = rawText.lastIndexOf('}');
    if (first >= 0 && last > first) {
      try {
        return JSON.parse(rawText.slice(first, last + 1)) as Record<string, unknown>;
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * Transcribes pre-recorded voice notes (English, Hindi, Marathi, Hinglish)
 * using gemini-3.5-transcribe on v1beta with store: false.
 */
export async function transcribeSmartEntryAudio(params: {
  base64Audio: string;
  mimeType: string;
  languageHint?: string;
}): Promise<{ transcript: string; languageDetected: string | null }> {
  const audioAi = getAudioAi();
  if (!audioAi) {
    throw new SmartEntryServiceError(
      503,
      'AI_NOT_CONFIGURED',
      'Voice transcription service is not configured on the server.'
    );
  }

  const { base64, detectedMime } = stripDataUrlPrefix(params.base64Audio);
  if (!base64 || base64.length < 32) {
    throw new SmartEntryServiceError(400, 'EMPTY_AUDIO', 'The audio recording appears to be empty.');
  }

  const rawMime = normalizeAudioMime(params.mimeType || detectedMime || '');
  if (!ALLOWED_AUDIO_MIME_TYPES.has(rawMime)) {
    throw new SmartEntryServiceError(
      400,
      'UNSUPPORTED_AUDIO_TYPE',
      'Unsupported audio format. Please record in WebM, MP4/M4A, OGG, WAV, or MP3.'
    );
  }

  const byteLen = estimateBase64Bytes(base64);
  if (byteLen > SMART_ENTRY_LIMITS.maxAudioBytes) {
    throw new SmartEntryServiceError(
      413,
      'AUDIO_TOO_LARGE',
      'Recording exceeds the 20 MB limit. Please record a shorter summary.'
    );
  }

  const langNote = params.languageHint?.trim()
    ? `Expected spoken language hint: ${params.languageHint.trim().slice(0, 40)}.`
    : 'The speaker may use English, Hindi, Marathi, or Hinglish.';

  const interaction = await audioAi.interactions.create({
    model: 'gemini-3.5-transcribe',
    input: [
      {
        type: 'audio',
        data: base64,
        mime_type: rawMime,
      } as unknown as Record<string, unknown>,
      {
        type: 'text',
        text: `Transcribe this small business owner's spoken financial update accurately verbatim. ${langNote} Preserve exact Indian financial expressions such as lakh, crore, hazaar, rupees, and Devanagari numbers/words faithfully. Do not add commentary or invent missing words.`,
      },
    ] as unknown as Parameters<GoogleGenAI['interactions']['create']>[0]['input'],
    store: false,
  } as Parameters<GoogleGenAI['interactions']['create']>[0]);

  const transcript = extractInteractionText(interaction).trim();
  if (!transcript) {
    throw new SmartEntryServiceError(
      422,
      'EMPTY_TRANSCRIPT',
      'No clear speech was detected in the recording. Please try speaking closer to the microphone.'
    );
  }

  return {
    transcript: transcript.slice(0, SMART_ENTRY_LIMITS.maxTranscriptChars),
    languageDetected: params.languageHint?.trim() || null,
  };
}

const EXTRACTION_JSON_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    isFinancialDocument: { type: 'boolean' },
    nonFinancialMessage: { type: 'string' },
    documentType: {
      type: 'string',
      enum: [...DOCUMENT_TYPES],
    },
    businessName: { type: 'string' },
    reportingPeriod: { type: 'string' },
    currencyCode: { type: 'string' },
    languageDetected: { type: 'string' },
    qualityWarning: { type: 'string' },
    pageCount: { type: 'integer' },
    reportedTotalIncome: { type: 'number' },
    reportedTotalExpenses: { type: 'number' },
    reportedNetProfitOrLoss: { type: 'number' },
    entries: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          date: { type: 'string' },
          description: { type: 'string' },
          merchantOrParty: { type: 'string' },
          entryType: { type: 'string', enum: ['revenue', 'expense', 'non_operating'] },
          rawCategory: { type: 'string' },
          incomeAmount: { type: 'number' },
          expenseAmount: { type: 'number' },
          taxAmount: { type: 'number' },
          referenceNumber: { type: 'string' },
          invoiceNumber: { type: 'string' },
          paymentStatus: { type: 'string', enum: ['paid', 'unpaid', 'partial', 'unknown'] },
          balanceAfter: { type: 'number' },
          sourceRef: { type: 'string' },
          sourcePage: { type: 'integer' },
          confidence: { type: 'number' },
          flags: {
            type: 'array',
            items: { type: 'string' },
          },
          notes: { type: 'string' },
        },
        required: ['description', 'entryType', 'incomeAmount', 'expenseAmount', 'sourceRef', 'confidence'],
      },
    },
    balanceSheet: {
      type: 'object',
      properties: {
        asOfDate: { type: 'string' },
        reportingPeriod: { type: 'string' },
        businessName: { type: 'string' },
        reportedTotalAssets: { type: 'number' },
        reportedTotalLiabilitiesAndEquity: { type: 'number' },
        assets: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              subGroup: { type: 'string', enum: ['current', 'non_current', 'other'] },
              label: { type: 'string' },
              amount: { type: 'number' },
              sourceRef: { type: 'string' },
              sourcePage: { type: 'integer' },
              confidence: { type: 'number' },
            },
            required: ['label', 'amount', 'confidence'],
          },
        },
        liabilities: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              subGroup: { type: 'string', enum: ['current', 'non_current', 'other'] },
              label: { type: 'string' },
              amount: { type: 'number' },
              sourceRef: { type: 'string' },
              sourcePage: { type: 'integer' },
              confidence: { type: 'number' },
            },
            required: ['label', 'amount', 'confidence'],
          },
        },
        equity: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              subGroup: { type: 'string', enum: ['current', 'non_current', 'other'] },
              label: { type: 'string' },
              amount: { type: 'number' },
              sourceRef: { type: 'string' },
              sourcePage: { type: 'integer' },
              confidence: { type: 'number' },
            },
            required: ['label', 'amount', 'confidence'],
          },
        },
      },
    },
    invoiceMeta: {
      type: 'object',
      properties: {
        invoiceNumber: { type: 'string' },
        invoiceDate: { type: 'string' },
        sellerName: { type: 'string' },
        buyerName: { type: 'string' },
        taxableAmount: { type: 'number' },
        gstAmount: { type: 'number' },
        totalAmount: { type: 'number' },
        paymentStatus: { type: 'string', enum: ['paid', 'unpaid', 'partial', 'unknown'] },
        lineItemCount: { type: 'integer' },
      },
    },
    bankMeta: {
      type: 'object',
      properties: {
        accountName: { type: 'string' },
        openingBalance: { type: 'number' },
        closingBalance: { type: 'number' },
        totalCredits: { type: 'number' },
        totalDebits: { type: 'number' },
      },
    },
    clarifications: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          field: {
            type: 'string',
            enum: ['category', 'period', 'entry_type', 'payment_status', 'document_type', 'amount'],
          },
          options: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: ['question', 'field'],
      },
    },
  },
  required: ['isFinancialDocument', 'documentType', 'entries', 'clarifications'],
};

const EXTRACTION_SYSTEM_INSTRUCTION = `You are a strict financial data extraction engine for LocalBiz AI, serving independent businesses in India.

Your ONLY job is to read the user's voice transcript, photograph(s), or PDF document and extract ONLY explicitly stated financial facts into valid JSON matching the schema.

NON-NEGOTIABLE ACCOUNTING & ACCURACY RULES:
1. NEVER invent, estimate, or fill in numbers, dates, business names, or categories that are not visibly present or explicitly spoken.
2. If an image is blurry, tilted, dark, cut off, or numbers are hard to read, set "qualityWarning" explaining what is unclear and lower "confidence" below 75 for affected rows. Never guess blurry digits.
3. If the input is NOT a financial document or contains no financial information, set "isFinancialDocument": false, "documentType": "unknown", "entries": [], and write a concise plain-language "nonFinancialMessage".
4. Classify strictly into one of: profit_loss, balance_sheet, bank_statement, sales_register, purchase_register, expense_ledger, cashbook, sales_invoice, purchase_invoice, expense_receipt, other_financial_document, unknown.
5. BALANCE SHEET RULE: If the document is a Balance Sheet, populate "balanceSheet" (assets, liabilities, equity, reportedTotalAssets, reportedTotalLiabilitiesAndEquity) and return "entries": []. NEVER treat assets, loans, cash balances, receivables, payables, or owner equity as revenue or expenses.
6. PROFIT & LOSS RULE: Extract operating revenue, other income, COGS/stock, employee/payroll expenses, rent, utilities, transport, marketing, finance costs, depreciation, other expenses separately. Put the document's printed totals in reportedTotalIncome, reportedTotalExpenses, reportedNetProfitOrLoss.
7. BANK STATEMENT RULE: Extract each transaction with date (YYYY-MM-DD if visible), description, incomeAmount (for credit), expenseAmount (for debit), balanceAfter, referenceNumber. Mark self-transfers, internal sweeps, loan disbursals/EMIs, owner capital/drawings, and refunds with entryType="non_operating" and appropriate flag ("ambiguous_transfer", "possible_loan", "possible_owner_capital", "refund_or_reversal").
8. INVOICE RULE: Populate "invoiceMeta" (invoiceNumber, invoiceDate, sellerName, buyerName, taxableAmount, gstAmount, totalAmount, paymentStatus, lineItemCount). If an invoice is marked unpaid/due/pending, set paymentStatus="unpaid" and add flag "unpaid_invoice". Do NOT treat unpaid invoices as cash received.
9. RECEIPT RULE: Extract merchantOrParty, date, description, amount, taxAmount (GST/CGST/SGST/IGST), rawCategory, and sourceRef.
10. VOICE RULE: Convert Indian spoken numbers faithfully ("one lakh twenty thousand" -> 120000, "do lakh bees hazaar" -> 220000, "पाँच हजार" -> 5000, "1.5 lakh" -> 150000). If an amount has no stated category (e.g. "spent 50,000"), add flag "missing_category" and add a short plain clarification question (e.g. "What was the ₹50,000 spent on?"). If no month/period is stated, leave reportingPeriod empty and add a clarification asking which month it belongs to.
11. For rawCategory, prefer LocalBiz AI categories: Sales, Rent, Payroll, Marketing, Inventory / COGS, Utilities & Other. Use non-negative numbers for incomeAmount and expenseAmount.
12. Confidence score 0-100: 95-100 only when digits and labels are crystal clear/explicit; 80-94 when slightly ambiguous; below 80 when blurry, inferred, or needing manual check.
13. Every entry must include "sourceRef" (e.g., "Page 1, Row 3", "Line: Rent", or short transcript quote) and "sourcePage" (integer 1-based when applicable).
14. Return ONLY valid JSON.`;

function coerceDocumentType(raw: unknown): SmartEntryDocumentType {
  if (typeof raw === 'string' && (DOCUMENT_TYPES as readonly string[]).includes(raw)) {
    return raw as SmartEntryDocumentType;
  }
  return 'unknown';
}

function coerceString(val: unknown, maxLen = 200): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : null;
}

function coerceNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  return parseIndianAmount(val as string | number);
}

const KNOWN_FLAGS: ReadonlySet<string> = new Set([
  'ambiguous_transfer',
  'possible_loan',
  'possible_owner_capital',
  'refund_or_reversal',
  'unpaid_invoice',
  'missing_category',
  'missing_date',
  'low_confidence',
  'duplicate',
  'quality_warning',
  'tax_component',
  'non_operating_item',
]);

export async function runSmartEntryExtraction(params: {
  sourceKind: SmartEntrySourceKind;
  transcriptText?: string;
  images?: Array<{ base64: string; mimeType: string; fileName: string }>;
  pdf?: { base64: string; fileName: string };
  businessName?: string;
  currencyCode?: string;
  existingLedger?: FinancialLedgerEntry[];
  existingKpis?: MonthlyKpiRecord[];
  existingDocs?: SmartEntryImportedDocRecord[];
}): Promise<SmartEntryExtractionResult> {
  const ai = getExtractionAi();
  if (!ai) {
    throw new SmartEntryServiceError(
      503,
      'AI_NOT_CONFIGURED',
      'Smart Entry extraction service is not configured on the server.'
    );
  }

  const inputBlocks: Array<Record<string, unknown>> = [];
  const sourceFileNames: string[] = [];
  let documentHash: string | null = null;
  let declaredPageCount: number | null = null;

  const businessCtx = params.businessName
    ? `Business context: "${params.businessName.slice(0, 120)}" (currency: ${params.currencyCode || 'INR'}).`
    : `Currency context: ${params.currencyCode || 'INR'}.`;

  if (params.sourceKind === 'voice') {
    const transcript = (params.transcriptText || '').trim();
    if (!transcript) {
      throw new SmartEntryServiceError(400, 'EMPTY_TRANSCRIPT', 'Transcript text is required for voice extraction.');
    }
    if (transcript.length > SMART_ENTRY_LIMITS.maxTranscriptChars) {
      throw new SmartEntryServiceError(400, 'TRANSCRIPT_TOO_LONG', 'Transcript exceeds the maximum allowed length.');
    }
    documentHash = computeSha256Hex(Buffer.from(transcript, 'utf-8'));
    inputBlocks.push({
      type: 'text',
      text: `${businessCtx}\nSource type: Voice transcript spoken by the business owner.\n\nTranscript:\n"""${transcript}"""\n\nExtract all explicitly stated sales, expenses, period, and clarifications into JSON.`,
    });
  } else if (params.sourceKind === 'image') {
    const images = Array.isArray(params.images) ? params.images : [];
    if (images.length === 0) {
      throw new SmartEntryServiceError(400, 'NO_IMAGES', 'Please attach at least one image.');
    }
    if (images.length > SMART_ENTRY_LIMITS.maxImageCount) {
      throw new SmartEntryServiceError(
        400,
        'TOO_MANY_IMAGES',
        `You can upload up to ${SMART_ENTRY_LIMITS.maxImageCount} pages at a time.`
      );
    }

    const hashBuffers: Buffer[] = [];
    for (let i = 0; i < images.length; i++) {
      const img = images[i];
      const { base64, detectedMime } = stripDataUrlPrefix(img.base64 || '');
      const mime = normalizeImageMime(img.mimeType || detectedMime || '');
      if (!ALLOWED_IMAGE_MIME_TYPES.has(mime)) {
        throw new SmartEntryServiceError(
          400,
          'UNSUPPORTED_IMAGE_TYPE',
          'Only JPG, PNG, and WEBP images are supported.'
        );
      }
      if (!base64 || estimateBase64Bytes(base64) > SMART_ENTRY_LIMITS.maxImageBytes) {
        throw new SmartEntryServiceError(
          413,
          'IMAGE_TOO_LARGE',
          `Image "${(img.fileName || `Page ${i + 1}`).slice(0, 60)}" exceeds the 10 MB limit.`
        );
      }
      hashBuffers.push(Buffer.from(base64, 'base64'));
      sourceFileNames.push((img.fileName || `photo-${i + 1}.jpg`).slice(0, 120));
      inputBlocks.push({
        type: 'image',
        data: base64,
        mime_type: mime,
      });
    }
    documentHash = computeSha256Hex(Buffer.concat(hashBuffers));
    declaredPageCount = images.length;
    inputBlocks.push({
      type: 'text',
      text: `${businessCtx}\nSource type: ${images.length} photographed financial document page(s), ordered Page 1 to Page ${images.length}. Preserve page numbers in sourcePage and sourceRef. Warn clearly in qualityWarning if any page is blurry, cropped, tilted, or illegible.`,
    });
  } else if (params.sourceKind === 'pdf') {
    const pdf = params.pdf;
    if (!pdf?.base64) {
      throw new SmartEntryServiceError(400, 'NO_PDF', 'Please attach a PDF file.');
    }
    const { base64, detectedMime } = stripDataUrlPrefix(pdf.base64);
    if (detectedMime && detectedMime !== 'application/pdf') {
      throw new SmartEntryServiceError(400, 'UNSUPPORTED_PDF_TYPE', 'Uploaded file must be a valid PDF document.');
    }
    const byteLen = estimateBase64Bytes(base64);
    if (!base64 || byteLen > SMART_ENTRY_LIMITS.maxPdfBytes) {
      throw new SmartEntryServiceError(413, 'PDF_TOO_LARGE', 'PDF exceeds the 15 MB limit.');
    }
    const buf = Buffer.from(base64, 'base64');
    // Basic PDF magic bytes check (%PDF-)
    if (buf.length < 5 || buf.subarray(0, 5).toString('ascii') !== '%PDF-') {
      throw new SmartEntryServiceError(400, 'INVALID_PDF', 'The uploaded file is not a valid PDF document.');
    }
    documentHash = computeSha256Hex(buf);
    sourceFileNames.push((pdf.fileName || 'statement.pdf').slice(0, 120));
    inputBlocks.push({
      type: 'document',
      data: base64,
      mime_type: 'application/pdf',
    });
    inputBlocks.push({
      type: 'text',
      text: `${businessCtx}\nSource type: Uploaded PDF financial document ("${sourceFileNames[0]}"). Read every page carefully in order. Classify the document accurately, extract tables/headings/totals/dates/debit/credit/balances, and set sourcePage for every row.`,
    });
  } else {
    throw new SmartEntryServiceError(400, 'INVALID_SOURCE_KIND', 'Invalid Smart Entry source type.');
  }

  let parsed: Record<string, unknown> | null = null;
  let lastError: unknown = null;

  const modelsToTry: Array<{ model: string; thinkingLevel: 'low' | 'minimal' }> = [
    { model: 'gemini-helium', thinkingLevel: 'low' },
    { model: 'gemini-3.5-flash-lite', thinkingLevel: 'minimal' },
  ];

  for (let attempt = 0; attempt < modelsToTry.length; attempt++) {
    const choice = modelsToTry[attempt];
    try {
      const promptSuffix =
        attempt === 1
          ? [{ type: 'text', text: 'IMPORTANT: Output strictly valid JSON matching the schema with no markdown fences or commentary.' }]
          : [];
      const interaction = await ai.interactions.create({
        model: choice.model,
        input: [...inputBlocks, ...promptSuffix] as unknown as Parameters<GoogleGenAI['interactions']['create']>[0]['input'],
        system_instruction: EXTRACTION_SYSTEM_INSTRUCTION,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: EXTRACTION_JSON_SCHEMA,
        },
        generation_config: {
          thinking_level: choice.thinkingLevel,
        },
        store: false,
      } as Parameters<GoogleGenAI['interactions']['create']>[0]);

      const rawText = extractInteractionText(interaction);
      const candidate = parseJsonSafe(rawText);
      if (candidate) {
        parsed = candidate;
        break;
      }
      lastError = new Error('Model did not return valid JSON.');
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('429') ||
        msg.toLowerCase().includes('timeout') ||
        msg.toLowerCase().includes('abort');
      if (!isTransient || attempt === modelsToTry.length - 1) break;
      await new Promise((r) => setTimeout(r, 600));
    }
  }

  if (!parsed) {
    const msg = lastError instanceof Error ? lastError.message : '';
    throw new SmartEntryServiceError(
      msg.includes('429') ? 429 : 502,
      'EXTRACTION_FAILED',
      msg.includes('429')
        ? 'Extraction service is temporarily rate-limited. Please try again in a moment.'
        : msg.includes('503') || msg.includes('UNAVAILABLE')
          ? 'The extraction model is temporarily busy. Please retry in a few seconds.'
          : 'Could not read structured financial data from this input. Try a clearer photo, smaller PDF, or re-run extraction.'
    );
  }

  const isFinancialDocument = parsed.isFinancialDocument !== false;
  const documentType = coerceDocumentType(parsed.documentType);
  const reportingPeriod = coerceString(parsed.reportingPeriod, 60);
  const qualityWarning = coerceString(parsed.qualityWarning, 400);

  // Normalize Balance Sheet if present
  const balanceSheet: SmartEntryBalanceSheet | null = parsed.balanceSheet && typeof parsed.balanceSheet === 'object'
    ? normalizeBalanceSheet(parsed.balanceSheet as Partial<SmartEntryBalanceSheet>)
    : null;

  // Normalize entries
  const rawEntries = Array.isArray(parsed.entries) ? parsed.entries : [];
  const entries: SmartEntryCandidate[] = [];

  if (documentType !== 'balance_sheet' && isFinancialDocument) {
    rawEntries.forEach((rawItem, idx) => {
      if (!rawItem || typeof rawItem !== 'object') return;
      const r = rawItem as Record<string, unknown>;
      const description = coerceString(r.description, 220);
      if (!description) return;

      const incomeAmount = Math.max(0, coerceNumber(r.incomeAmount) ?? 0);
      const expenseAmount = Math.max(0, coerceNumber(r.expenseAmount) ?? 0);

      let entryType: SmartEntryCandidate['entryType'] =
        r.entryType === 'revenue' || r.entryType === 'expense' || r.entryType === 'non_operating'
          ? r.entryType
          : incomeAmount > expenseAmount
            ? 'revenue'
            : 'expense';

      const flagSet = new Set<SmartEntryEntryFlag>();
      if (Array.isArray(r.flags)) {
        for (const f of r.flags) {
          if (typeof f === 'string' && KNOWN_FLAGS.has(f)) {
            flagSet.add(f as SmartEntryEntryFlag);
          }
        }
      }
      for (const autoFlag of detectNonOperatingFlags(description)) {
        flagSet.add(autoFlag);
      }

      if (
        flagSet.has('ambiguous_transfer') ||
        flagSet.has('possible_loan') ||
        flagSet.has('possible_owner_capital')
      ) {
        entryType = 'non_operating';
      }

      const paymentStatus: SmartEntryCandidate['paymentStatus'] =
        r.paymentStatus === 'paid' ||
        r.paymentStatus === 'unpaid' ||
        r.paymentStatus === 'partial'
          ? r.paymentStatus
          : 'unknown';
      if (paymentStatus === 'unpaid') {
        flagSet.add('unpaid_invoice');
      }

      const rawCategory = coerceString(r.rawCategory, 80);
      const mapped = mapToLocalBizCategory(rawCategory, entryType, description);
      if (entryType === 'expense' && !mapped.matchedClearly) {
        flagSet.add('missing_category');
      }
      if (qualityWarning) {
        flagSet.add('quality_warning');
      }

      const date = coerceString(r.date, 20);
      const confidenceRaw = typeof r.confidence === 'number' && Number.isFinite(r.confidence)
        ? r.confidence
        : 80;
      const confidence = Math.max(0, Math.min(100, Math.round(confidenceRaw <= 1 ? confidenceRaw * 100 : confidenceRaw)));

      const includeInImport =
        entryType !== 'non_operating' &&
        !flagSet.has('unpaid_invoice') &&
        (incomeAmount > 0 || expenseAmount > 0);

      entries.push({
        id: `se-${Date.now()}-${idx + 1}`,
        date,
        monthLabel: formatMonthLabel(date, reportingPeriod),
        description,
        merchantOrParty: coerceString(r.merchantOrParty, 120),
        entryType,
        category: mapped.category,
        costBehavior: mapped.costBehavior,
        incomeAmount: entryType === 'revenue' ? incomeAmount || expenseAmount : incomeAmount,
        expenseAmount: entryType === 'expense' ? expenseAmount || incomeAmount : expenseAmount,
        rawAmount: Math.max(incomeAmount, expenseAmount),
        taxAmount: coerceNumber(r.taxAmount),
        referenceNumber: coerceString(r.referenceNumber, 80),
        invoiceNumber: coerceString(r.invoiceNumber, 80),
        paymentStatus,
        balanceAfter: coerceNumber(r.balanceAfter),
        sourceKind: params.sourceKind,
        sourceRef: coerceString(r.sourceRef, 120) || (params.sourceKind === 'voice' ? 'Voice transcript' : 'Document'),
        sourcePage: typeof r.sourcePage === 'number' && r.sourcePage >= 1 ? Math.round(r.sourcePage) : null,
        confidence,
        confidenceBand: getConfidenceBand(confidence),
        flags: Array.from(flagSet),
        reviewStatus: 'ready',
        includeInImport,
        notes: coerceString(r.notes, 300) || undefined,
      });
    });
  }

  // Invoice meta
  let invoiceMeta: SmartEntryInvoiceMeta | null = null;
  if (parsed.invoiceMeta && typeof parsed.invoiceMeta === 'object') {
    const im = parsed.invoiceMeta as Record<string, unknown>;
    if (
      im.invoiceNumber ||
      im.sellerName ||
      im.buyerName ||
      im.totalAmount !== undefined
    ) {
      invoiceMeta = {
        invoiceNumber: coerceString(im.invoiceNumber, 80),
        invoiceDate: coerceString(im.invoiceDate, 30),
        sellerName: coerceString(im.sellerName, 140),
        buyerName: coerceString(im.buyerName, 140),
        taxableAmount: coerceNumber(im.taxableAmount),
        gstAmount: coerceNumber(im.gstAmount),
        totalAmount: coerceNumber(im.totalAmount),
        paymentStatus:
          im.paymentStatus === 'paid' ||
          im.paymentStatus === 'unpaid' ||
          im.paymentStatus === 'partial'
            ? im.paymentStatus
            : 'unknown',
        lineItemCount: typeof im.lineItemCount === 'number' ? Math.max(0, Math.round(im.lineItemCount)) : entries.length,
      };
    }
  }

  // Bank meta
  let bankMeta: SmartEntryBankMeta | null = null;
  if (parsed.bankMeta && typeof parsed.bankMeta === 'object') {
    const bm = parsed.bankMeta as Record<string, unknown>;
    if (
      bm.openingBalance !== undefined ||
      bm.closingBalance !== undefined ||
      bm.accountName
    ) {
      bankMeta = {
        accountName: coerceString(bm.accountName, 120),
        openingBalance: coerceNumber(bm.openingBalance),
        closingBalance: coerceNumber(bm.closingBalance),
        totalCredits: coerceNumber(bm.totalCredits),
        totalDebits: coerceNumber(bm.totalDebits),
        reconciled: null,
        reconciliationDifference: null,
      };
    }
  }

  // Clarifications
  const clarifications: SmartEntryClarification[] = (Array.isArray(parsed.clarifications) ? parsed.clarifications : [])
    .slice(0, 6)
    .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object' && typeof (c as Record<string, unknown>).question === 'string'))
    .map((c, idx) => ({
      id: `clr-${idx + 1}`,
      question: String(c.question).trim().slice(0, 220),
      field:
        c.field === 'category' ||
        c.field === 'period' ||
        c.field === 'entry_type' ||
        c.field === 'payment_status' ||
        c.field === 'document_type' ||
        c.field === 'amount'
          ? c.field
          : 'category',
      options: Array.isArray(c.options) ? c.options.slice(0, 6).map((o) => String(o).slice(0, 60)) : undefined,
      resolved: false,
    }));

  const reportedTotals = {
    totalIncome: coerceNumber(parsed.reportedTotalIncome),
    totalExpenses: coerceNumber(parsed.reportedTotalExpenses),
    netProfitOrLoss: coerceNumber(parsed.reportedNetProfitOrLoss),
  };

  const validated = validateSmartEntry({
    documentType,
    entries,
    balanceSheet,
    reportedTotals,
    bankMeta,
    documentHash,
    reportingPeriod,
    existingLedger: Array.isArray(params.existingLedger) ? params.existingLedger : [],
    existingKpis: Array.isArray(params.existingKpis) ? params.existingKpis : [],
    existingDocs: Array.isArray(params.existingDocs) ? params.existingDocs : [],
    isVoice: params.sourceKind === 'voice',
  });

  return {
    extractionId: `ext-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    sourceKind: params.sourceKind,
    documentType,
    documentLabel: SMART_ENTRY_DOCUMENT_LABELS[documentType],
    businessName: coerceString(parsed.businessName, 140) || params.businessName || null,
    reportingPeriod,
    currencyCode: coerceString(parsed.currencyCode, 8) || params.currencyCode || 'INR',
    documentHash,
    sourceFileNames,
    pageCount:
      typeof parsed.pageCount === 'number' && parsed.pageCount >= 1
        ? Math.round(parsed.pageCount)
        : declaredPageCount,
    transcriptText: params.sourceKind === 'voice' ? params.transcriptText?.trim() || null : null,
    languageDetected: coerceString(parsed.languageDetected, 40),
    qualityWarning,
    isFinancialDocument,
    nonFinancialMessage: !isFinancialDocument
      ? coerceString(parsed.nonFinancialMessage, 320) ||
        'This file does not appear to contain financial data. Please upload a P&L statement, balance sheet, bank statement, invoice, receipt, or describe your sales and expenses.'
      : null,
    missingPeriodWarning: !reportingPeriod
      ? 'Please confirm which month or period these numbers belong to before saving.'
      : null,
    isProvisionalProfit: validated.validation.isProvisionalProfit,
    reportedTotals,
    entries: validated.entries,
    balanceSheet,
    invoiceMeta,
    bankMeta: validated.bankMeta,
    clarifications,
    validation: validated.validation,
    extractedAt: new Date().toISOString(),
  };
}
