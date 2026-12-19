import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  History,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useAuth } from '../contexts/AuthContext';
import {
  askLocalBizConsultantStream,
  SUGGESTED_QUESTIONS,
} from '../engine/askLocalBizEngine';
import type {
  AnalysisResult,
  BusinessProfile,
  ChatMessage,
  CustomerFeedbackRecord,
  ExecutionTask,
} from '../types/business';
import { formatCurrency, formatPercent, formatShortDate } from '../utils/formatters';
import {
  Badge,
  Button,
  Drawer,
  Input,
  Modal,
  SectionHeader,
  Skeleton,
} from './ds';
import { MOTION_DURATIONS, MOTION_EASE } from './motion';

interface AskLocalBizPageProps {
  profile: BusinessProfile;
  analysis: AnalysisResult;
  executionTasks: ExecutionTask[];
  feedbackRecords?: CustomerFeedbackRecord[];
  onConvertAdviceToTask: (adviceContent: string, matchedTopic?: string) => void;
  onClearBusinessMemory: () => void;
  initialPrefillPrompt?: string | null;
  onClearPrefill?: () => void;
  onNavigatePath?: (path: string) => void;
}

interface ParsedSection {
  key: 'observation' | 'reason' | 'action' | 'other';
  heading: string;
  body: string;
}

const HEADING_REGEX =
  /^(?:#{1,3}\s*|\*\*)?\s*(observation|what(?:'s|’s| is) happening|summary|reason|why(?: it(?:'s|’s| is) happening)?|cause|recommended(?: next)? action|next step|action)\s*(?:\*\*)?[:\-—]?\s*(.*)$/i;

function classifyHeading(raw: string): { key: ParsedSection['key']; label: string } {
  const s = raw.toLowerCase();
  if (s.startsWith('obs') || s.startsWith('what') || s.startsWith('sum')) {
    return { key: 'observation', label: 'Observation' };
  }
  if (s.startsWith('reas') || s.startsWith('why') || s.startsWith('cau')) {
    return { key: 'reason', label: 'Reason' };
  }
  return { key: 'action', label: 'Recommended next action' };
}

/**
 * Only splits real assistant text when explicit structured headings appear;
 * never invents missing sections or drops text.
 */
function parseStructuredReply(content: string): ParsedSection[] | null {
  const lines = content.split('\n');
  const sections: ParsedSection[] = [];
  let current: ParsedSection | null = null;
  let preamble: string[] = [];

  for (const line of lines) {
    const match = line.trim().match(HEADING_REGEX);
    if (match) {
      const { key, label } = classifyHeading(match[1]);
      if (current) {
        current.body = current.body.trim();
        sections.push(current);
      } else if (preamble.join('\n').trim()) {
        sections.push({ key: 'other', heading: 'Overview', body: preamble.join('\n').trim() });
        preamble = [];
      }
      current = { key, heading: label, body: match[2] ? `${match[2].trim()}\n` : '' };
    } else if (current) {
      current.body += `${line}\n`;
    } else {
      preamble.push(line);
    }
  }
  if (current) {
    current.body = current.body.trim();
    sections.push(current);
  }

  const structuredCount = sections.filter((s) => s.key !== 'other' && s.body.length > 0).length;
  return structuredCount >= 2 ? sections.filter((s) => s.body.length > 0) : null;
}

export const AskLocalBizPage: React.FC<AskLocalBizPageProps> = ({
  profile,
  analysis,
  executionTasks,
  feedbackRecords = [],
  onConvertAdviceToTask,
  onClearBusinessMemory,
  initialPrefillPrompt,
  onClearPrefill,
  onNavigatePath,
}) => {
  const { user } = useAuth();
  const reduced = useReducedMotion();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [memoryOpen, setMemoryOpen] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const memoryKey = `localbiz_memory_notes_${profile.id}`;
  const [memoryNotes, setMemoryNotes] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(memoryKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [newNote, setNewNote] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(memoryKey);
      const parsed = raw ? JSON.parse(raw) : [];
      setMemoryNotes(Array.isArray(parsed) ? parsed : []);
    } catch {
      setMemoryNotes([]);
    }
  }, [memoryKey]);

  useEffect(() => {
    if (initialPrefillPrompt) {
      setInput(initialPrefillPrompt);
      onClearPrefill?.();
    }
  }, [initialPrefillPrompt, onClearPrefill]);

  useEffect(() => {
    if (messages.length === 0 && !sending) return;
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  const currency = profile.currencyCode || 'INR';
  const kpis = profile.kpiHistory || [];
  const discovered = profile.discoveredResearch?.competitors || [];
  const scanDate = profile.discoveredResearch?.researchedAt
    ? formatShortDate(profile.discoveredResearch.researchedAt)
    : null;

  const rev = analysis.financials.monthlyRevenue;
  const exp = analysis.financials.monthlyOperatingExpenses;
  const profit = analysis.financials.grossOperatingSurplus;
  const margin = rev !== null && rev > 0 && profit !== null ? (profit / rev) * 100 : null;

  const retrievedSources = useMemo(() => {
    const list: string[] = [];
    if (rev !== null || exp !== null) {
      list.push(`Baseline: ${formatCurrency(rev, currency)} sales, ${formatCurrency(exp, currency)} expenses`);
    }
    list.push(`KPI history: ${kpis.length} logged month(s)`);
    list.push(
      discovered.length > 0
        ? `Competitors: ${discovered.length} public listing(s)${scanDate ? ` (${scanDate})` : ''}`
        : 'Competitors: none fetched yet'
    );
    list.push(`Customer remarks: ${feedbackRecords.length} owner-entered note(s)`);
    list.push(`Tasks: ${executionTasks.length} tracked`);
    return list;
  }, [rev, exp, currency, kpis.length, discovered.length, scanDate, feedbackRecords.length, executionTasks.length]);

  const suggestedQuestions = useMemo(() => {
    const out: string[] = [];
    const v2 = analysis.intelligenceV2;
    if (v2?.relationships?.[0]) {
      out.push(`Explain "${v2.relationships[0].patternTitle}" and what to check first.`);
    }
    if (v2?.hypotheses?.[0]) {
      out.push(`How do I test whether "${v2.hypotheses[0].issueTitle}" is the real cause?`);
    }
    if (v2?.conflictingInputs?.[0]) {
      out.push(`Help me resolve the discrepancy: ${v2.conflictingInputs[0].title}.`);
    }
    const negCount = feedbackRecords.filter((f) => f.sentiment === 'Negative').length;
    if (negCount > 0) {
      out.push('Which customer complaint should I fix first this week?');
    }
    for (const q of SUGGESTED_QUESTIONS) {
      if (out.length >= 4) break;
      if (!out.includes(q)) out.push(q);
    }
    return out.slice(0, 4);
  }, [analysis.intelligenceV2, feedbackRecords]);

  const rejectedDecisions = useMemo(() => {
    const entries = Object.entries(profile.recommendationDecisions || {});
    return entries.filter(([, d]) => d.status === 'rejected' || d.reason === 'did_not_work');
  }, [profile.recommendationDecisions]);

  const completedWithOutcome = useMemo(
    () => executionTasks.filter((t) => t.status === 'Completed' || t.outcomeResult),
    [executionTasks]
  );

  const sendQuestion = async (questionText: string) => {
    const q = questionText.trim();
    if (!q || sending) return;

    const userMsg: ChatMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      content: q,
      timestamp: new Date().toISOString(),
    };
    const replyId = `msg-a-${Date.now() + 1}`;
    const placeholder: ChatMessage = {
      id: replyId,
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
      sourceMode: user ? 'ai-consultant' : 'rule-engine',
    };

    const nextHistory = [...messages, userMsg];
    setMessages([...nextHistory, placeholder]);
    setInput('');
    setSending(true);

    try {
      const finalReply = await askLocalBizConsultantStream(
        q,
        profile,
        analysis,
        nextHistory,
        executionTasks,
        (partial) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === replyId ? { ...m, content: partial } : m))
          );
        }
      );

      setMessages((prev) =>
        prev.map((m) =>
          m.id === replyId
            ? {
                ...m,
                content: finalReply.content,
                matchedTopic: finalReply.matchedTopic,
                referencedMetrics: finalReply.referencedMetrics,
                followUpSuggestions: finalReply.followUpSuggestions,
                sourceMode: finalReply.sourceMode,
              }
            : m
        )
      );
    } finally {
      setSending(false);
    }
  };

  const handleAddMemoryNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    const next = [newNote.trim(), ...memoryNotes].slice(0, 20);
    setMemoryNotes(next);
    try {
      localStorage.setItem(memoryKey, JSON.stringify(next));
    } catch {
      // ignore
    }
    setNewNote('');
  };

  const handleConfirmClearMemory = () => {
    setMemoryNotes([]);
    try {
      localStorage.removeItem(memoryKey);
    } catch {
      // ignore
    }
    onClearBusinessMemory();
    setClearConfirmOpen(false);
    setMemoryOpen(false);
  };

  const memoryCount = rejectedDecisions.length + completedWithOutcome.length + memoryNotes.length;

  return (
    <div className="space-y-6 ds-enter text-left">
      <SectionHeader
        title="LocalBiz AI Advisor"
        description="Ask plain-language questions about your store margins, cash flow, expenses, and local competitors."
      />

      {!user && (
        <div className="rounded-[12px] border border-[#E2E5DF] bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[13.5px] text-[#545F6C]">
          <span>
            Guest mode uses the built-in rule advisor. Sign in to enable live AI explanations.
          </span>
          {onNavigatePath && (
            <Button variant="secondary" size="sm" onClick={() => onNavigatePath('/signin')}>
              Sign in
            </Button>
          )}
        </div>
      )}

      {/* 12-col split: 8-col conversation + 4-col sticky Suggested Questions & Grounded Context */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 flex flex-col min-h-[540px] justify-between gap-5">
          {/* Messages */}
          <div className="space-y-4">
            {messages.length === 0 ? (
              <div className="rounded-[16px] border border-[#D9CCF9] bg-white p-6 sm:p-7 ds-elevation-sm space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#5E43A6]">
                    <Sparkles className="w-3.5 h-3.5 text-[#5E43A6]" strokeWidth={2} aria-hidden="true" />
                    <span>LOCALBIZ AI ANALYSIS</span>
                  </div>
                  <span className="text-[11px] font-medium text-[#4E5A6B] tabular-nums">
                    {kpis.length} {kpis.length === 1 ? 'month' : 'months'} · {discovered.length} listings
                  </span>
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-[18px] font-semibold text-[#10131B]">
                    Ready with {profile.businessName}
                    {profile.businessName.endsWith('s') ? '\u2019' : '\u2019s'} recorded numbers
                  </h2>
                  <p className="text-[14px] text-[#4E5A6B] max-w-[60ch] leading-[1.6]">
                    Pick a suggested question or ask your own below. All figures are read directly
                    from your workspace formulas; Google Maps review text is never included.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-[12px] border border-[#E2E6EC] bg-[#F5F6F8] px-4 py-3">
                    <div className="text-[11.5px] text-[#4E5A6B]">Monthly Sales</div>
                    <div className="text-[18px] font-semibold text-[#10131B] tabular-nums mt-1 truncate">
                      {formatCurrency(rev, currency)}
                    </div>
                    <div
                      data-provenance={profile.isDemo ? 'Sample data' : 'Entered by you'}
                      className="text-[10px] uppercase tracking-[0.06em] text-[#5D697A] mt-1"
                    >
                      {profile.isDemo ? 'Sample data' : 'Entered by you'}
                    </div>
                  </div>
                  <div className="rounded-[12px] border border-[#E2E6EC] bg-[#F5F6F8] px-4 py-3">
                    <div className="text-[11.5px] text-[#4E5A6B]">Operating Profit</div>
                    <div className={`text-[18px] font-semibold tabular-nums mt-1 truncate ${profit !== null && profit < 0 ? 'text-[#B03632]' : 'text-[#0B7A6E]'}`}>
                      {formatCurrency(profit, currency)}
                    </div>
                    <div
                      data-provenance={profile.isDemo ? 'Sample · calculated' : 'Calculated'}
                      className="text-[10px] uppercase tracking-[0.06em] text-[#5D697A] mt-1"
                    >
                      {profile.isDemo ? 'Sample · calculated' : 'Calculated'}
                    </div>
                  </div>
                  <div className="rounded-[12px] border border-[#E2E6EC] bg-[#F5F6F8] px-4 py-3">
                    <div className="text-[11.5px] text-[#4E5A6B]">Operating Margin</div>
                    <div className="text-[18px] font-semibold text-[#10131B] tabular-nums mt-1">
                      {margin !== null ? formatPercent(margin) : '—'}
                    </div>
                    <div
                      data-provenance={profile.isDemo ? 'Sample · calculated' : 'Calculated'}
                      className="text-[10px] uppercase tracking-[0.06em] text-[#5D697A] mt-1"
                    >
                      {profile.isDemo ? 'Sample · calculated' : 'Calculated'}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === 'user';
                const isAi = !isUser && msg.sourceMode === 'ai-consultant';
                const parsed = !isUser && msg.content ? parseStructuredReply(msg.content) : null;

                return (
                  <motion.div
                    key={msg.id}
                    initial={reduced ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.24, ease: MOTION_EASE }}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`text-left space-y-4 ${
                        isUser
                          ? 'max-w-[min(86%,58ch)] rounded-[16px] rounded-br-[4px] bg-[#10131B] text-[#F5F6F8] px-5 py-3.5 text-[14.5px] leading-[1.55] shadow-[0_8px_20px_rgba(16,19,27,0.12)]'
                          : `w-full rounded-[16px] bg-white border ${isAi ? 'border-[#D9CCF9]' : 'border-[#E2E6EC]'} text-[#10131B] p-6 ds-elevation-sm`
                      }`}
                    >
                      {!isUser && (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] ${
                                isAi ? 'text-[#5E43A6]' : 'text-[#0B7A6E]'
                              }`}
                            >
                              <Sparkles className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                              <span>{isAi ? 'LOCALBIZ AI ANALYSIS' : 'RULE-BASED SUMMARY'}</span>
                            </span>
                            {profile.isDemo && <Badge variant="sample" />}
                          </div>
                          {msg.timestamp && (
                            <span className="text-[11px] text-[#4E5A6B] tabular-nums">
                              {formatShortDate(msg.timestamp)}
                            </span>
                          )}
                        </div>
                      )}

                      {!msg.content && sending ? (
                        <div className="space-y-2.5 text-[13.5px] text-[#4E5A6B]" aria-live="polite">
                          <Skeleton className="h-3.5 w-3/4" />
                          <Skeleton className="h-3.5 w-1/2" />
                          <span className="block pt-0.5 text-[12.5px] text-[#5D697A]">Reviewing your records…</span>
                        </div>
                      ) : parsed ? (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          {parsed.map((sec, idx) => (
                            <motion.div
                              key={`${sec.key}-${idx}`}
                              initial={reduced ? false : { opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.45, delay: idx * 0.09, ease: MOTION_EASE }}
                              className={`rounded-[12px] border px-4 py-3.5 ${
                                sec.key === 'action'
                                  ? 'bg-[#E5F4F0]/55 border-[#BFE3D9]'
                                  : 'bg-[#F5F6F2]/80 border-[#E2E5DF]'
                              }`}
                            >
                              <div
                                className={`font-sans text-[11px] font-semibold uppercase tracking-[0.06em] mb-1.5 ${
                                  sec.key === 'action'
                                    ? 'text-[#006B5F]'
                                    : sec.key === 'reason'
                                      ? 'text-[#835416]'
                                      : 'text-[#545F6C]'
                                }`}
                              >
                                {sec.heading}
                              </div>
                              <div className="text-[13.5px] whitespace-pre-wrap leading-[1.55] text-[#17222D]">
                                {sec.body}
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      ) : (
                        <div className={`whitespace-pre-wrap leading-[1.6] ${isUser ? 'text-[14.5px]' : 'text-[14.5px] text-[#17222D]'}`}>
                          {msg.content}
                        </div>
                      )}

                      {!isUser && msg.content && !sending && (
                        <motion.div
                          initial={reduced ? false : { opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: MOTION_DURATIONS.normal, delay: 0.16, ease: MOTION_EASE }}
                          className="pt-2 flex flex-wrap items-center justify-between gap-3"
                        >
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => onConvertAdviceToTask(msg.content, msg.matchedTopic)}
                          >
                            <Plus className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                            <span>Create a task</span>
                          </Button>
                          {msg.referencedMetrics && msg.referencedMetrics.length > 0 && (
                            <span className="font-mono text-[11px] text-[#545F6C]">
                              Checked: {msg.referencedMetrics.slice(0, 2).join(', ')}
                            </span>
                          )}
                        </motion.div>
                      )}
                    </div>
                  </motion.div>
                );
              })
            )}
            <div ref={endRef} />
          </div>

          {/* Sticky single-bar rounded white composer (Stitch 06) */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendQuestion(input);
            }}
            className="sticky bottom-[72px] md:bottom-4 z-20 rounded-[14px] border border-[#E2E5DF] bg-white p-2 pl-4 shadow-[0_10px_28px_rgba(12,20,32,0.08)] flex items-center gap-3"
          >
            <Sparkles className="w-4 h-4 text-[#5E43A6] shrink-0" strokeWidth={1.8} aria-hidden="true" />
            <textarea
              rows={1}
              aria-label="Ask a question about your business"
              placeholder="Ask about margins or costs…"
              value={input}
              disabled={sending}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendQuestion(input);
                }
              }}
              className="flex-1 min-w-0 resize-none border-0 bg-transparent py-2 text-[14.5px] text-[#10131B] placeholder:text-[#5D697A]/80 focus:outline-none max-h-32 leading-[1.45] overflow-y-auto"
            />
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={sending || !input.trim()}
            >
              <span>{sending ? 'Working…' : 'Ask AI'}</span>
            </Button>
          </form>
        </div>

        {/* Right 4-col sticky sidebar: White Suggested Questions + Dark Grounded Data Context */}
        <aside className="lg:col-span-4 lg:sticky lg:top-[84px] space-y-5">
          {/* Always-visible Suggested Questions card */}
          <div className="rounded-[16px] border border-[#E2E5DF] bg-white p-5 ds-elevation-sm space-y-3.5">
            <h2 className="text-[15.5px] font-semibold text-[#0C1420]">Suggested Questions</h2>
            <div className="space-y-2.5">
              {suggestedQuestions.slice(0, 3).map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={sending}
                  onClick={() => void sendQuestion(q)}
                  className="w-full rounded-[12px] border border-[#E2E6EC] bg-[#F5F6F8] hover:bg-[#F2EEFD] hover:border-[#B9A0F5]/60 hover:-translate-y-[1px] p-4 text-left text-[13.5px] font-medium leading-[1.45] text-[#10131B] transition-transform duration-[160ms] ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer disabled:opacity-60"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Dark Midnight GROUNDED DATA CONTEXT card */}
          <div className="rounded-[16px] border border-[#B9A0F5]/25 bg-[#10131B] text-[#F5F6F8] p-5 shadow-[0_14px_30px_rgba(16,19,27,0.16)] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#B9A0F5]">
                GROUNDED DATA CONTEXT
              </p>
              {profile.isDemo && (
                <span className="text-[10px] font-semibold uppercase tracking-[0.07em] px-2 py-0.5 rounded-full bg-[#2D2010] text-[#E7A85C]">
                  Sample
                </span>
              )}
            </div>

            <dl className="space-y-2.5 text-[13px]">
              {[
                { label: 'Monthly Sales', value: formatCurrency(rev, currency), accent: false },
                { label: 'Operating Profit', value: formatCurrency(profit, currency), accent: true },
                { label: 'Logged Months', value: `${kpis.length}`, accent: false },
                { label: 'Local Listings', value: `${discovered.length} peers`, accent: discovered.length > 0 },
                { label: 'Customer Notes', value: `${feedbackRecords.length}`, accent: false },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-3">
                  <dt className="text-[#A1ACBB]">{row.label}</dt>
                  <dd className={`font-mono text-[12.5px] font-medium tabular-nums truncate ${row.accent ? 'text-[#16B8A6]' : 'text-[#F5F6F2]'}`}>
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="pt-3 border-t border-[#26313D] space-y-2.5">
              <button
                type="button"
                onClick={() => setSourcesOpen((o) => !o)}
                aria-expanded={sourcesOpen}
                className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <span className="text-[12.5px] font-medium text-[#F5F6F2]">
                  Records checked ({retrievedSources.length})
                </span>
                {sourcesOpen ? (
                  <ChevronUp className="w-4 h-4 text-[#A1ACBB]" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#A1ACBB]" aria-hidden="true" />
                )}
              </button>
              {sourcesOpen && (
                <ul className="space-y-1.5 text-[12px] text-[#A1ACBB]">
                  {retrievedSources.map((src) => (
                    <li key={src} className="leading-[1.4]">
                      · {src}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-[10px] bg-[#18243A] border border-[#25334D] px-3 py-2.5 flex items-start gap-2 text-[11.5px] text-[#A7B3C4]">
              <ShieldCheck className="w-4 h-4 text-[#B9A0F5] shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Google Maps review text is never saved or passed to the assistant.</span>
            </div>

            <Button variant="outline-light" size="sm" fullWidth onClick={() => setMemoryOpen(true)}>
              <History className="w-4 h-4" strokeWidth={1.6} aria-hidden="true" />
              <span>Business memory ({memoryCount})</span>
            </Button>

            {rejectedDecisions.length > 0 && (
              <p className="text-[11.5px] text-[#16B8A6] leading-[1.45]">
                Avoiding {rejectedDecisions.length} dismissed or unsuccessful recommendation(s).
              </p>
            )}
          </div>
        </aside>
      </div>

      {/* Business Memory Drawer */}
      <Drawer
        open={memoryOpen}
        onClose={() => setMemoryOpen(false)}
        title="Business memory"
        description="Past decisions, outcomes, and notes so the assistant does not repeat ideas that failed."
        footer={
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setClearConfirmOpen(true)}
            disabled={memoryCount === 0}
          >
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>Clear business memory</span>
          </Button>
        }
      >
        <div className="space-y-6">
          <section className="space-y-2">
            <h3 className="text-[14px] font-semibold text-[#17222D]">
              Rejected or unsuccessful recommendations ({rejectedDecisions.length})
            </h3>
            {rejectedDecisions.length === 0 ? (
              <p className="text-[14px] text-[#566374]">None recorded yet.</p>
            ) : (
              <ul className="space-y-2">
                {rejectedDecisions.map(([recId, dec]) => (
                  <li key={recId} className="p-3 rounded-[10px] border border-[#E3E8E3] bg-[#F5F6F2] text-[14px]">
                    <div className="font-medium text-[#17222D]">{recId}</div>
                    <div className="text-[12px] text-[#566374]">
                      Reason: {(dec.reason || dec.status).replace(/_/g, ' ')} ·{' '}
                      {formatShortDate(dec.updatedAt)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-2 pt-4 border-t border-[#E3E8E3]">
            <h3 className="text-[14px] font-semibold text-[#17222D]">
              Task outcomes ({completedWithOutcome.length})
            </h3>
            {completedWithOutcome.length === 0 ? (
              <p className="text-[14px] text-[#566374]">No completed task outcomes yet.</p>
            ) : (
              <ul className="space-y-2">
                {completedWithOutcome.map((t) => (
                  <li key={t.id} className="p-3 rounded-[10px] border border-[#E3E8E3] text-[14px]">
                    <div className="font-medium text-[#17222D]">{t.title}</div>
                    <div className="text-[12px] text-[#566374]">
                      Outcome: {t.outcomeResult || t.status}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-3 pt-4 border-t border-[#E3E8E3]">
            <h3 className="text-[14px] font-semibold text-[#17222D]">Personal notes (this browser)</h3>
            <form onSubmit={handleAddMemoryNote} className="flex items-center gap-2">
              <Input
                wrapperClassName="flex-1"
                placeholder="e.g. Tried flyers in Oct, no lift"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
              />
              <Button type="submit" variant="secondary" size="sm">
                Save
              </Button>
            </form>
            {memoryNotes.length > 0 && (
              <ul className="space-y-1.5 text-[14px] text-[#17222D]">
                {memoryNotes.map((note, idx) => (
                  <li key={idx} className="p-2.5 rounded-[10px] bg-[#F5F6F2] border border-[#E3E8E3]">
                    {note}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </Drawer>

      <Modal
        open={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        title="Clear business memory?"
        description="This removes saved recommendation rejection decisions and browser notes. Your financial numbers and tasks are kept."
        footer={
          <>
            <Button variant="secondary" onClick={() => setClearConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleConfirmClearMemory}>
              Clear memory
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-[#566374]">
          After clearing, previously rejected suggestions may appear again until you dismiss them.
        </p>
      </Modal>
    </div>
  );
};
