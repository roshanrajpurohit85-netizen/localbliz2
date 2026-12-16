import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  MessageSquare,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { analyzeCustomerVoice } from '../engine/customerVoiceEngine';
import {
  BusinessProfile,
  CustomerFeedbackRecord,
  CustomerVoiceAnalysis,
} from '../types/business';
import { EmptyStateArtwork, SentimentNetworkGraphic } from './graphics/LocalBizVisuals';

interface CustomerVoicePageProps {
  profile: BusinessProfile;
  feedbackRecords: CustomerFeedbackRecord[];
  onAddFeedbackBatch: (records: CustomerFeedbackRecord[]) => void;
  onUpdateFeedback: (record: CustomerFeedbackRecord) => void;
  onDeleteFeedback: (id: string) => void;
}

interface ParsedCsvPreview {
  headers: string[];
  rows: string[][];
  textCol: number;
  dateCol: number;
  ratingCol: number;
  sentimentCol: number;
}

function parseCsvLines(raw: string): string[][] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const cells: string[] = [];
      let cur = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          inQuotes = !inQuotes;
        } else if (ch === ',' && !inQuotes) {
          cells.push(cur.trim());
          cur = '';
        } else {
          cur += ch;
        }
      }
      cells.push(cur.trim());
      return cells;
    });
}

function inferSentiment(text: string, rating: number | null): CustomerFeedbackRecord['sentiment'] {
  if (rating !== null) {
    if (rating >= 4) return 'Positive';
    if (rating <= 2) return 'Negative';
    return 'Neutral';
  }
  const lower = text.toLowerCase();
  if (/great|love|excellent|helpful|fresh|polite|fast|best|happy/.test(lower)) return 'Positive';
  if (/slow|late|rude|bad|expensive|unavailable|missing|issue|delay|wait/.test(lower)) {
    return 'Negative';
  }
  return 'Neutral';
}

export const CustomerVoicePage: React.FC<CustomerVoicePageProps> = ({
  profile,
  feedbackRecords,
  onAddFeedbackBatch,
  onUpdateFeedback,
  onDeleteFeedback,
}) => {
  const { user } = useAuth();

  // Manual entry
  const [manualText, setManualText] = useState('');
  const [manualSource, setManualSource] = useState<CustomerFeedbackRecord['sourceType']>('manual');
  const [manualDate, setManualDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [manualRating, setManualRating] = useState<string>('5');
  const [manualSentiment, setManualSentiment] =
    useState<CustomerFeedbackRecord['sentiment']>('Positive');

  // CSV preview
  const [csvPreview, setCsvPreview] = useState<ParsedCsvPreview | null>(null);
  const [csvError, setCsvError] = useState<string | null>(null);

  // Voice Analysis
  const [voiceAnalysis, setVoiceAnalysis] = useState<CustomerVoiceAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  // Reply Assistant
  const [selectedFeedbackId, setSelectedFeedbackId] = useState<string>('');
  const [sessionExternalText, setSessionExternalText] = useState('');
  const [replyTone, setReplyTone] = useState<'Empathetic' | 'Appreciative' | 'Solution-Focused'>(
    'Empathetic'
  );
  const [replyDraft, setReplyDraft] = useState('');
  const [draftingReply, setDraftingReply] = useState(false);
  const [copiedReply, setCopiedReply] = useState(false);
  const [sentimentFilter, setSentimentFilter] = useState<'all' | CustomerFeedbackRecord['sentiment']>('all');

  const selectedRecord = useMemo(
    () => feedbackRecords.find((f) => f.id === selectedFeedbackId) || null,
    [feedbackRecords, selectedFeedbackId]
  );

  const sentimentStats = useMemo(() => {
    const pos = feedbackRecords.filter((f) => f.sentiment === 'Positive').length;
    const neg = feedbackRecords.filter((f) => f.sentiment === 'Negative').length;
    const neu = feedbackRecords.length - pos - neg;
    return { total: feedbackRecords.length, pos, neu, neg };
  }, [feedbackRecords]);

  const localDeterministicVoice = useMemo(
    () =>
      feedbackRecords.length > 0
        ? analyzeCustomerVoice(feedbackRecords, profile.businessName, profile.category)
        : null,
    [feedbackRecords, profile.businessName, profile.category]
  );

  const displayedVoice = voiceAnalysis ?? localDeterministicVoice;

  const filteredFeedbackRecords = useMemo(() => {
    if (sentimentFilter === 'all') return feedbackRecords;
    return feedbackRecords.filter((f) => f.sentiment === sentimentFilter);
  }, [feedbackRecords, sentimentFilter]);

  // Historical sentiment chart only when records span 2+ distinct month keys
  const monthlySentimentSeries = useMemo(() => {
    const byMonth = new Map<
      string,
      { month: string; Positive: number; Neutral: number; Negative: number }
    >();
    for (const r of feedbackRecords) {
      const m = (r.feedbackDate || '').slice(0, 7) || 'Undated';
      const cur = byMonth.get(m) || { month: m, Positive: 0, Neutral: 0, Negative: 0 };
      cur[r.sentiment] += 1;
      byMonth.set(m, cur);
    }
    return Array.from(byMonth.values()).sort((a, b) => a.month.localeCompare(b.month));
  }, [feedbackRecords]);

  const handleAddManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualText.trim().length < 4) return;
    const ratingNum = manualRating ? Number(manualRating) : null;
    const rec: CustomerFeedbackRecord = {
      id: `fb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      businessId: profile.id,
      sourceType: manualSource,
      sourceLabel:
        manualSource === 'survey'
          ? 'Owner Checkout Survey'
          : manualSource === 'notes'
            ? 'In-Store Feedback Note'
            : 'Manual Entry',
      feedbackDate: manualDate,
      rating: ratingNum && Number.isFinite(ratingNum) ? ratingNum : null,
      customerText: manualText.trim().slice(0, 1400),
      sentiment: manualSentiment,
      createdAt: new Date().toISOString(),
    };
    onAddFeedbackBatch([rec]);
    setManualText('');
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCsvError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseCsvLines(content);
      if (parsed.length < 2) {
        setCsvError('CSV must contain a header row plus at least 1 feedback row.');
        return;
      }
      const headers = parsed[0];
      const rows = parsed.slice(1, 101);
      const findIdx = (patterns: RegExp, fallback: number) => {
        const idx = headers.findIndex((h) => patterns.test(h.toLowerCase()));
        return idx >= 0 ? idx : fallback;
      };
      setCsvPreview({
        headers,
        rows,
        textCol: findIdx(/comment|feedback|review|text|note|message/, 0),
        dateCol: findIdx(/date|month|time/, -1),
        ratingCol: findIdx(/rating|score|star/, -1),
        sentimentCol: findIdx(/sentiment|tone/, -1),
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleImportCsvPreview = () => {
    if (!csvPreview) return;
    const imported: CustomerFeedbackRecord[] = [];
    const today = new Date().toISOString().slice(0, 10);
    csvPreview.rows.forEach((row, idx) => {
      const txt = (row[csvPreview.textCol] || '').trim();
      if (txt.length < 4) return;
      const rawDate = csvPreview.dateCol >= 0 ? (row[csvPreview.dateCol] || '').trim() : today;
      const rawRating = csvPreview.ratingCol >= 0 ? Number(row[csvPreview.ratingCol]) : NaN;
      const rating =
        Number.isFinite(rawRating) && rawRating >= 1 && rawRating <= 5 ? rawRating : null;
      const rawSent =
        csvPreview.sentimentCol >= 0 ? (row[csvPreview.sentimentCol] || '').toLowerCase() : '';
      const sentiment: CustomerFeedbackRecord['sentiment'] = rawSent.includes('pos')
        ? 'Positive'
        : rawSent.includes('neg')
          ? 'Negative'
          : rawSent.includes('neu')
            ? 'Neutral'
            : inferSentiment(txt, rating);

      imported.push({
        id: `fb-csv-${Date.now()}-${idx}`,
        businessId: profile.id,
        sourceType: 'csv',
        sourceLabel: 'CSV Upload',
        feedbackDate: rawDate || today,
        rating,
        customerText: txt.slice(0, 1400),
        sentiment,
        createdAt: new Date().toISOString(),
      });
    });

    if (imported.length === 0) {
      setCsvError('No valid rows with feedback text found in selected column.');
      return;
    }
    onAddFeedbackBatch(imported);
    setCsvPreview(null);
  };

  const handleAnalyzeThemes = async () => {
    if (feedbackRecords.length === 0) return;
    setAnalyzing(true);
    try {
      const token = user ? await user.getIdToken().catch(() => null) : null;
      if (token) {
        const res = await fetch('/api/customer-voice/analyze', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            businessName: profile.businessName,
            category: profile.category,
            entries: feedbackRecords.slice(0, 100),
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as CustomerVoiceAnalysis & { ok?: boolean };
          if (Array.isArray(data.themes)) {
            setVoiceAnalysis(data);
            return;
          }
        }
      }

      // Deterministic Customer Voice 2.0 fallback (dedupe + 9 topics + worsening trends + 6-question summary)
      setVoiceAnalysis(analyzeCustomerVoice(feedbackRecords, profile.businessName, profile.category));
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDraftReply = async () => {
    const sourceText = selectedRecord?.customerText || sessionExternalText.trim();
    if (!sourceText) return;
    setDraftingReply(true);
    try {
      const token = user ? await user.getIdToken().catch(() => null) : null;
      const sentiment = selectedRecord?.sentiment || inferSentiment(sourceText, null);
      if (token) {
        const res = await fetch('/api/reviews/reply-draft', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            businessName: profile.businessName,
            customerText: sourceText,
            tone: replyTone,
            sentiment,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { replyDraft?: string };
          if (data.replyDraft) {
            setReplyDraft(data.replyDraft);
            return;
          }
        }
      }

      setReplyDraft(
        sentiment === 'Negative'
          ? `Thank you for letting ${profile.businessName || 'us'} know about your experience. We take this seriously and are reviewing it with our store team immediately so your next visit is smoother. Please message us directly if we can assist further.`
          : `Thank you for visiting ${profile.businessName || 'our store'} and sharing your feedback! We genuinely appreciate your support and look forward to welcoming you again soon.`
      );
    } finally {
      setDraftingReply(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Strict Data Boundaries */}
      <section className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-semibold text-[#0F766E]">
              Understand My Customers · Customer Feedback &amp; Replies
            </div>
            <h2 className="type-page-heading text-[#10131B]">
              See What Customers Love, Fix Repeat Complaints &amp; Draft Replies
            </h2>
            <p className="text-xs sm:text-sm text-[#727987]">
              Add checkout remarks, WhatsApp messages, or a feedback CSV file to group recurring
              themes and prepare polite customer replies quickly.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1 text-xs font-mono-num">
              <div className="px-3 py-1.5 rounded-[10px] border border-[#E7E9EE] bg-[#F5F6F8]">
                Total: <strong>{sentimentStats.total}</strong>
              </div>
              <div className="px-3 py-1.5 rounded-[10px] border border-emerald-200 bg-emerald-50 text-emerald-800">
                Positive: <strong>{sentimentStats.pos}</strong>
              </div>
              <div className="px-3 py-1.5 rounded-[10px] border border-[#E7E9EE] bg-slate-50 text-slate-700">
                Neutral: <strong>{sentimentStats.neu}</strong>
              </div>
              <div className="px-3 py-1.5 rounded-[10px] border border-red-200 bg-red-50 text-red-800">
                Negative: <strong>{sentimentStats.neg}</strong>
              </div>
            </div>
          </div>

          <SentimentNetworkGraphic
            positive={sentimentStats.pos}
            neutral={sentimentStats.neu}
            negative={sentimentStats.neg}
            className="w-60 shrink-0"
          />
        </div>

        <div className="p-3.5 rounded-[10px] bg-[#F5F6F8] border border-[#E7E9EE] text-xs text-[#727987] flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
          <span>
            This workspace stores and analyzes <strong>only feedback you enter or upload</strong>{' '}
            (checkout surveys, WhatsApp comments, or CSV exports). Third-party Google Maps review
            text is never saved or transmitted to LLMs.
          </span>
        </div>
      </section>

      {/* Manual Feedback + CSV Upload */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleAddManual}
          className="lg:col-span-7 bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-4"
        >
          <h3 className="font-display font-bold text-base text-[#10131B]">
            Log Customer Feedback or Survey Entry
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-[#727987] mb-1">Source</label>
              <select
                value={manualSource}
                onChange={(e) =>
                  setManualSource(e.target.value as CustomerFeedbackRecord['sourceType'])
                }
                className="w-full px-2.5 py-2 border border-[#E7E9EE] rounded-[10px] bg-white"
              >
                <option value="manual">Manual Entry</option>
                <option value="survey">Checkout Survey</option>
                <option value="notes">WhatsApp / Note</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[#727987] mb-1">Date</label>
              <input
                type="date"
                value={manualDate}
                onChange={(e) => setManualDate(e.target.value)}
                className="w-full px-2.5 py-2 border border-[#E7E9EE] rounded-[10px]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#727987] mb-1">Rating (1–5)</label>
              <select
                value={manualRating}
                onChange={(e) => setManualRating(e.target.value)}
                className="w-full px-2.5 py-2 border border-[#E7E9EE] rounded-[10px] bg-white"
              >
                <option value="5">5 ★</option>
                <option value="4">4 ★</option>
                <option value="3">3 ★</option>
                <option value="2">2 ★</option>
                <option value="1">1 ★</option>
                <option value="">No Rating</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[#727987] mb-1">Sentiment</label>
              <select
                value={manualSentiment}
                onChange={(e) =>
                  setManualSentiment(e.target.value as CustomerFeedbackRecord['sentiment'])
                }
                className="w-full px-2.5 py-2 border border-[#E7E9EE] rounded-[10px] bg-white"
              >
                <option value="Positive">Positive</option>
                <option value="Neutral">Neutral</option>
                <option value="Negative">Negative</option>
              </select>
            </div>
          </div>

          <textarea
            rows={3}
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            placeholder="Enter exact customer remark, e.g.: 'Love the cotton kurtas and polite staff, but weekend trial room queue took 15 minutes.'"
            className="w-full px-3 py-2 border border-[#E7E9EE] rounded-[10px] text-sm"
            required
          />

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#10131B] hover:bg-[#18243A] rounded-[10px] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Feedback Record</span>
          </button>
        </form>

        {/* CSV Upload with Interactive Preview */}
        <section className="lg:col-span-5 bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-4">
          <h3 className="font-display font-bold text-base text-[#10131B]">
            Upload Customer Survey CSV
          </h3>
          <p className="text-xs text-[#727987]">
            Upload any CSV containing customer comments, dates, or ratings. Preview and map columns
            before importing.
          </p>

          <label className="flex flex-col items-center justify-center border border-dashed border-[#E7E9EE] rounded-[16px] p-5 bg-[#F5F6F8] hover:border-[#0F766E] cursor-pointer text-center">
            <Upload className="w-5 h-5 text-[#0F766E] mb-1.5" />
            <span className="text-xs font-semibold text-[#10131B]">Select CSV File</span>
            <span className="text-[11px] text-[#727987] mt-0.5">
              Max 100 rows per import · Instant browser parsing
            </span>
            <input type="file" accept=".csv,text/csv" onChange={handleCsvFileUpload} className="hidden" />
          </label>

          {csvError && (
            <div className="p-2.5 rounded-[10px] bg-red-50 border border-red-200 text-xs text-red-800">
              {csvError}
            </div>
          )}

          {csvPreview && (
            <div className="space-y-3 border border-[#E7E9EE] rounded-[10px] p-3 bg-[#F5F6F8] text-xs">
              <div className="font-semibold text-[#10131B]">
                Preview ({csvPreview.rows.length} rows detected)
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-[#727987]">Comment Column</label>
                  <select
                    value={csvPreview.textCol}
                    onChange={(e) =>
                      setCsvPreview({ ...csvPreview, textCol: Number(e.target.value) })
                    }
                    className="w-full px-2 py-1 border border-[#E7E9EE] rounded bg-white"
                  >
                    {csvPreview.headers.map((h, i) => (
                      <option key={i} value={i}>
                        {h || `Column ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-[#727987]">Date Column (Optional)</label>
                  <select
                    value={csvPreview.dateCol}
                    onChange={(e) =>
                      setCsvPreview({ ...csvPreview, dateCol: Number(e.target.value) })
                    }
                    className="w-full px-2 py-1 border border-[#E7E9EE] rounded bg-white"
                  >
                    <option value={-1}>Use Today</option>
                    {csvPreview.headers.map((h, i) => (
                      <option key={i} value={i}>
                        {h || `Column ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="text-[11px] text-[#727987] space-y-1 max-h-24 overflow-y-auto bg-white p-2 rounded border border-[#E7E9EE]">
                {csvPreview.rows.slice(0, 3).map((r, idx) => (
                  <div key={idx} className="truncate">
                    • {r[csvPreview.textCol] || '(empty)'}
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleImportCsvPreview}
                  className="px-3 py-1.5 font-semibold text-white bg-[#0F766E] rounded-[10px] cursor-pointer"
                >
                  Confirm &amp; Import
                </button>
                <button
                  type="button"
                  onClick={() => setCsvPreview(null)}
                  className="px-3 py-1.5 font-semibold text-[#727987] bg-white border border-[#E7E9EE] rounded-[10px] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Theme Intelligence Runner + Results */}
      <section className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-lg text-[#10131B]">
              Theme &amp; Root-Cause Analysis
            </h3>
            <p className="text-xs text-[#727987]">
              Groups logged customer voice entries into themes with verbatim quotes, impact, and
              sample-size confidence.
            </p>
          </div>
          <button
            type="button"
            disabled={feedbackRecords.length === 0 || analyzing}
            onClick={() => void handleAnalyzeThemes()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0F766E] rounded-[10px] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${analyzing ? 'animate-spin' : ''}`} />
            <span>{analyzing ? 'Analyzing...' : 'Analyze Customer Voice'}</span>
          </button>
        </div>

        {feedbackRecords.length === 0 ? (
          <div className="p-6 rounded-[10px] border border-dashed border-[#E7E9EE] text-center text-xs text-[#727987]">
            No customer feedback logged yet. Add at least 3–5 manual entries or upload a survey CSV
            above to extract themes.
          </div>
        ) : displayedVoice ? (
          <div className="space-y-5">
            <div className="p-4 rounded-[10px] bg-[#F5F6F8] border border-[#E7E9EE] text-sm text-[#10131B] space-y-1.5">
              <p>{displayedVoice.summary}</p>
              {typeof displayedVoice.duplicateCount === 'number' && displayedVoice.duplicateCount > 0 && (
                <p className="text-xs text-[#0F766E] font-medium">
                  Quality check: Removed {displayedVoice.duplicateCount} duplicate entry(s) · Analyzed{' '}
                  {displayedVoice.uniqueSamples ?? displayedVoice.totalSamples} unique remarks.
                </p>
              )}
            </div>

            <div className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-[10px] p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{displayedVoice.sampleSizeWarning}</span>
            </div>

            {displayedVoice.ratingVsTextDivergence && (
              <div className="p-3 rounded-[10px] bg-amber-50/70 border border-amber-200 text-xs text-amber-900">
                <strong>Rating vs. Text Divergence:</strong> {displayedVoice.ratingVsTextDivergence}
              </div>
            )}

            {displayedVoice.worseningIssues && displayedVoice.worseningIssues.length > 0 && (
              <div className="p-3.5 rounded-[10px] bg-red-50/70 border border-red-200 text-xs text-red-900 space-y-1">
                <div className="font-bold">Worsening Over Time</div>
                {displayedVoice.worseningIssues.map((w, i) => (
                  <p key={i}>• {w}</p>
                ))}
              </div>
            )}

            {displayedVoice.sixQuestionSummary && (
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-[#10131B]">
                  6-Question Review Intelligence Summary
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-[12px] bg-[#F5F6F8] border border-[#E7E9EE]">
                    <div className="font-semibold text-[#0F766E]">1. What Customers Appreciate</div>
                    <p className="mt-1 text-[#171B24] leading-relaxed">
                      {displayedVoice.sixQuestionSummary.whatCustomersAppreciate}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-[12px] bg-[#F5F6F8] border border-[#E7E9EE]">
                    <div className="font-semibold text-red-700">2. Main Complaints</div>
                    <p className="mt-1 text-[#171B24] leading-relaxed">
                      {displayedVoice.sixQuestionSummary.mainComplaints}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-[12px] bg-[#F5F6F8] border border-[#E7E9EE]">
                    <div className="font-semibold text-[#10131B]">3. Recurring Issues</div>
                    <p className="mt-1 text-[#171B24] leading-relaxed">
                      {displayedVoice.sixQuestionSummary.recurringIssues}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-[12px] bg-[#F5F6F8] border border-[#E7E9EE]">
                    <div className="font-semibold text-amber-700">4. Worsening Problems</div>
                    <p className="mt-1 text-[#171B24] leading-relaxed">
                      {displayedVoice.sixQuestionSummary.worseningProblems}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-[12px] bg-[#F5F6F8] border border-[#E7E9EE]">
                    <div className="font-semibold text-[#10131B]">5. Competitor Contrast</div>
                    <p className="mt-1 text-[#171B24] leading-relaxed">
                      {displayedVoice.sixQuestionSummary.competitorContrastNotes}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-[12px] bg-[#10131B] text-white">
                    <div className="font-semibold text-[#5EEAD4]">6. Priority Evidence Action</div>
                    <p className="mt-1 text-slate-200 leading-relaxed">
                      {displayedVoice.sixQuestionSummary.priorityActionWithEvidence}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {displayedVoice.topicBreakdown && displayedVoice.topicBreakdown.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#10131B]">
                  9-Topic Classification Breakdown ({displayedVoice.topicBreakdown.length} detected)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                  {displayedVoice.topicBreakdown.map((tb) => (
                    <div
                      key={tb.topic}
                      className="p-3 rounded-[10px] border border-[#E7E9EE] bg-white space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#10131B]">{tb.topic}</span>
                        <span className="font-mono-num text-[11px] text-[#0F766E]">
                          {tb.mentionCount}x · {tb.sentiment}
                        </span>
                      </div>
                      {tb.worseningOverTime && (
                        <div className="text-[11px] font-semibold text-red-700">
                          Worsening in recent remarks
                        </div>
                      )}
                      <p className="text-[11px] text-[#727987]">{tb.recommendedAction}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {displayedVoice.themes.map((t, idx) => (
                <div key={idx} className="border border-[#E7E9EE] rounded-[16px] p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-[#10131B]">{t.theme}</span>
                    <span className="font-mono-num text-[#727987]">
                      {t.sentiment} · {t.mentionCount} mention(s) · {t.confidence} confidence
                    </span>
                  </div>
                  {t.evidenceQuotes.length > 0 && (
                    <div className="p-2.5 rounded bg-[#F5F6F8] border border-[#E7E9EE] italic text-[#727987]">
                      &ldquo;{t.evidenceQuotes[0]}&rdquo;
                    </div>
                  )}
                  <div className="text-[#171B24]">
                    <strong>Business Impact:</strong> {t.businessImpact}
                  </div>
                  <div className="text-[#0F766E] font-medium">
                    <strong>Suggested Action:</strong> {t.suggestedAction}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Monthly Trend when 2+ months exist */}
        {monthlySentimentSeries.length >= 2 && (
          <div className="pt-4 border-t border-[#E7E9EE] space-y-2">
            <div className="text-xs font-semibold text-[#10131B]">
              Sentiment Shift Across Logged Periods
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlySentimentSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E9EE" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="Positive" stackId="a" fill="#0F766E" />
                  <Bar dataKey="Neutral" stackId="a" fill="#8E96A4" />
                  <Bar dataKey="Negative" stackId="a" fill="#EF4444" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="text-[11px] text-[#727987]">
              Metric: Feedback Sentiment Counts · Period: {monthlySentimentSeries[0].month}–
              {monthlySentimentSeries[monthlySentimentSeries.length - 1].month} · Source:
              Owner-logged feedback · Limitations: Reflects responding customers only.
            </div>
          </div>
        )}
      </section>

      {/* AI Review Response Assistant + Saved Feedback List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-white border border-[#B9A0F5]/45 rounded-[16px] elevation-1 p-6 space-y-4">
          <div className="text-xs font-semibold text-[#6D28D9] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#7C3AED]" />
            <span>Review Response Assistant · Draft &amp; Edit Only (Never Auto-Posted)</span>
          </div>
          <h3 className="font-display font-bold text-base text-[#10131B]">
            Draft Thoughtful Replies to Customer Reviews
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-[#727987] mb-1">
                Pick Logged Entry (Optional)
              </label>
              <select
                value={selectedFeedbackId}
                onChange={(e) => setSelectedFeedbackId(e.target.value)}
                className="w-full px-2.5 py-2 border border-[#E7E9EE] rounded-[10px] bg-white"
              >
                <option value="">Or paste comment below</option>
                {feedbackRecords.map((r) => (
                  <option key={r.id} value={r.id}>
                    [{r.sentiment}] {r.customerText.slice(0, 48)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#727987] mb-1">Reply Tone</label>
              <select
                value={replyTone}
                onChange={(e) => setReplyTone(e.target.value as typeof replyTone)}
                className="w-full px-2.5 py-2 border border-[#E7E9EE] rounded-[10px] bg-white"
              >
                <option value="Empathetic">Empathetic</option>
                <option value="Appreciative">Appreciative</option>
                <option value="Solution-Focused">Solution-Focused</option>
              </select>
            </div>
          </div>

          {!selectedRecord && (
            <textarea
              rows={2}
              value={sessionExternalText}
              onChange={(e) => setSessionExternalText(e.target.value)}
              placeholder="Or paste a review temporarily in memory to draft a reply (never saved automatically)..."
              className="w-full px-3 py-2 border border-[#E7E9EE] rounded-[10px] text-xs"
            />
          )}

          <button
            type="button"
            disabled={(!selectedRecord && !sessionExternalText.trim()) || draftingReply}
            onClick={() => void handleDraftReply()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#10131B] hover:bg-[#18243A] rounded-[10px] cursor-pointer disabled:opacity-50"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{draftingReply ? 'Drafting Reply...' : 'Generate Editable Reply'}</span>
          </button>

          {replyDraft && (
            <div className="space-y-2 pt-2 border-t border-[#E7E9EE]">
              <textarea
                rows={4}
                value={replyDraft}
                onChange={(e) => setReplyDraft(e.target.value)}
                className="w-full px-3 py-2 border border-[#E7E9EE] rounded-[10px] text-xs leading-relaxed"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(replyDraft);
                    setCopiedReply(true);
                    setTimeout(() => setCopiedReply(false), 2000);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-[#E7E9EE] rounded-[10px] hover:bg-slate-50 cursor-pointer"
                >
                  {copiedReply ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedReply ? 'Copied' : 'Copy Reply'}</span>
                </button>
                {selectedRecord && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateFeedback({
                        ...selectedRecord,
                        replied: true,
                        replyDraft,
                      })
                    }
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0F766E] rounded-[10px] cursor-pointer"
                  >
                    Save Draft to Record
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Feedback Log */}
        <section className="lg:col-span-6 bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display font-bold text-base text-[#10131B]">
              Logged Feedback Records ({filteredFeedbackRecords.length})
            </h3>
            <div className="inline-flex rounded-[8px] border border-[#E7E9EE] bg-[#F5F6F8] p-0.5 text-[11px]">
              {(['all', 'Positive', 'Neutral', 'Negative'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSentimentFilter(tab)}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                    sentimentFilter === tab
                      ? 'bg-[#10131B] text-white'
                      : 'text-[#727987] hover:text-[#10131B]'
                  }`}
                >
                  {tab === 'all' ? 'All' : tab}
                </button>
              ))}
            </div>
          </div>
          {filteredFeedbackRecords.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <EmptyStateArtwork />
              <p className="text-xs text-[#727987]">
                {feedbackRecords.length === 0
                  ? 'Your imported or entered feedback will appear here.'
                  : `No ${sentimentFilter.toLowerCase()} feedback records logged yet.`}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E7E9EE] max-h-[380px] overflow-y-auto border border-[#E7E9EE] rounded-[10px]">
              {filteredFeedbackRecords.map((r) => (
                <div key={r.id} className="p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#10131B]">
                      {r.sentiment}
                      {r.rating ? ` · ${r.rating}★` : ''} · {r.sourceLabel} · {r.feedbackDate}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteFeedback(r.id)}
                      className="text-slate-400 hover:text-red-700 cursor-pointer"
                      aria-label="Delete feedback"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[#171B24] leading-relaxed">{r.customerText}</p>
                  {r.replied && (
                    <div className="text-[11px] text-[#0F766E] font-medium">
                      Reply draft saved
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
