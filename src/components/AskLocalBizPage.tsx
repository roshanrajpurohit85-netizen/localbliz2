import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  History,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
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
import { formatCurrency, formatShortDate } from '../utils/formatters';
import {
  Badge,
  Button,
  Card,
  Drawer,
  Input,
  Modal,
  SectionHeader,
} from './ds';
import { ConsultantContextEmblem } from './graphics/LocalBizVisuals';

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
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  const currency = profile.currencyCode || 'INR';
  const kpis = profile.kpiHistory || [];
  const discovered = profile.discoveredResearch?.competitors || [];
  const scanDate = profile.discoveredResearch?.researchedAt
    ? formatShortDate(profile.discoveredResearch.researchedAt)
    : null;

  const retrievedSources = useMemo(() => {
    const list: string[] = [];
    if (analysis.financials.monthlyRevenue !== null || analysis.financials.monthlyOperatingExpenses !== null) {
      list.push(
        `Monthly baseline: ${formatCurrency(analysis.financials.monthlyRevenue, currency)} sales, ${formatCurrency(analysis.financials.monthlyOperatingExpenses, currency)} expenses`
      );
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
  }, [analysis.financials, currency, kpis.length, discovered.length, scanDate, feedbackRecords.length, executionTasks.length]);

  // Dynamically generate suggested questions from current findings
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
      out.push(`Which customer complaint should I fix first this week?`);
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

  return (
    <div className="space-y-6 ds-enter">
      <SectionHeader
        eyebrow="AI Assistant"
        title="AI Assistant"
        description="Ask anything about your business."
        whyItMatters="Every answer lists the owner records it checked and excludes bulk Google Maps review text."
        action={
          <Button variant="secondary" onClick={() => setMemoryOpen(true)}>
            <History className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <span>
              Business memory ({rejectedDecisions.length + completedWithOutcome.length + memoryNotes.length})
            </span>
          </Button>
        }
      />

      {/* Explicit notice when avoiding rejected/failed actions */}
      {rejectedDecisions.length > 0 && (
        <div className="rounded-[12px] border border-[#D8C9FA] bg-[#F3EFFE] px-4 py-3 text-[14px] text-[#5B3FA8] text-left">
          Avoiding {rejectedDecisions.length} previously rejected or unsuccessful recommendation(s).
          Inspect or clear this anytime in Business memory.
        </div>
      )}

      {/* Collapsible retrieved sources */}
      <Card padding="sm" className="space-y-2">
        <button
          type="button"
          onClick={() => setSourcesOpen((o) => !o)}
          aria-expanded={sourcesOpen}
          className="w-full flex items-center justify-between gap-2 text-left cursor-pointer px-1 py-0.5"
        >
          <span className="text-[14px] font-medium text-[#10131B]">
            Owner data checked before answering ({retrievedSources.length} sources)
          </span>
          {sourcesOpen ? (
            <ChevronUp className="w-4 h-4 text-[#575E6B]" strokeWidth={1.75} />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#575E6B]" strokeWidth={1.75} />
          )}
        </button>
        {sourcesOpen && (
          <div className="pt-2 border-t border-[#E7E9EE] flex flex-wrap gap-2">
            {retrievedSources.map((src) => (
              <Badge key={src} variant="source">
                {src}
              </Badge>
            ))}
            <Badge variant="neutral">Google Maps review text excluded</Badge>
          </div>
        )}
      </Card>

      {/* Sign-in hint for live AI when browsing as guest */}
      {!user && (
        <Card tone="subtle" padding="sm" className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[14px] text-[#575E6B]">
            Guest mode uses our built-in rule advisor. Sign in to enable live AI explanations.
          </span>
          {onNavigatePath && (
            <Button variant="secondary" size="sm" onClick={() => onNavigatePath('/signin')}>
              Sign in
            </Button>
          )}
        </Card>
      )}

      {/* Chat thread */}
      <Card padding="md" className="space-y-5 min-h-[340px] flex flex-col justify-between">
        <div className="space-y-4">
          {messages.length === 0 ? (
            <div className="space-y-5 py-4">
              <div className="flex items-start gap-3.5">
                <ConsultantContextEmblem className="w-10 h-10 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <h2 className="type-card text-[#10131B]">Ready with your latest numbers</h2>
                  <p className="type-supporting text-[#575E6B]">
                    Pick a question based on your records, or type your own below.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {suggestedQuestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendQuestion(q)}
                    className="p-3.5 rounded-[10px] border border-[#E7E9EE] bg-[#F9FAFB] hover:bg-[#F0F2F5] hover:border-[#CBD1DC] text-left text-[14px] leading-[1.45] text-[#171B24] transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[min(88%,68ch)] rounded-[12px] px-4 py-3 text-left space-y-2 ${
                      isUser
                        ? 'bg-[#10131B] text-white'
                        : 'bg-[#F9FAFB] border border-[#E7E9EE] text-[#171B24]'
                    }`}
                  >
                    {!isUser && (
                      <div className="flex flex-wrap items-center gap-2">
                        {msg.sourceMode === 'ai-consultant' ? (
                          <Badge variant="ai">AI explanation</Badge>
                        ) : (
                          <Badge variant="calculated">Rule-based summary</Badge>
                        )}
                        {profile.isDemo && <Badge variant="sample" />}
                      </div>
                    )}
                    <div className="text-[14.5px] whitespace-pre-wrap leading-[1.6]">
                      {msg.content || (sending ? 'Thinking...' : '')}
                    </div>
                    {!isUser && msg.content && !sending && (
                      <div className="pt-2 border-t border-[#E7E9EE] flex flex-wrap items-center justify-between gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => onConvertAdviceToTask(msg.content, msg.matchedTopic)}
                        >
                          <Plus className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                          <span>Create a task</span>
                        </Button>
                        {msg.referencedMetrics && msg.referencedMetrics.length > 0 && (
                          <span className="text-[12px] text-[#575E6B]">
                            Checked: {msg.referencedMetrics.slice(0, 2).join(', ')}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        {/* Input bar — ONE primary Teal Send button */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendQuestion(input);
          }}
          className="pt-4 border-t border-[#E7E9EE] flex items-center gap-2"
        >
          <Input
            wrapperClassName="flex-1"
            aria-label="Ask a question about your business"
            placeholder="Ask e.g. Why did my profit drop when sales went up?"
            value={input}
            disabled={sending}
            onChange={(e) => setInput(e.target.value)}
          />
          <Button type="submit" variant="primary" loading={sending} disabled={!input.trim()}>
            {!sending && <Send className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />}
            <span>Ask</span>
          </Button>
        </form>
      </Card>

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
            disabled={
              rejectedDecisions.length === 0 &&
              completedWithOutcome.length === 0 &&
              memoryNotes.length === 0
            }
          >
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>Clear business memory</span>
          </Button>
        }
      >
        <div className="space-y-6">
          <section className="space-y-2">
            <h3 className="text-[14px] font-semibold text-[#10131B]">
              Rejected or unsuccessful recommendations ({rejectedDecisions.length})
            </h3>
            {rejectedDecisions.length === 0 ? (
              <p className="text-[14px] text-[#575E6B]">None recorded yet.</p>
            ) : (
              <ul className="space-y-2">
                {rejectedDecisions.map(([recId, dec]) => (
                  <li key={recId} className="p-3 rounded-[8px] border border-[#E7E9EE] bg-[#F9FAFB] text-[14px]">
                    <div className="font-medium text-[#10131B]">{recId}</div>
                    <div className="text-[12px] text-[#575E6B]">
                      Reason: {(dec.reason || dec.status).replace(/_/g, ' ')} ·{' '}
                      {formatShortDate(dec.updatedAt)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-2 pt-4 border-t border-[#E7E9EE]">
            <h3 className="text-[14px] font-semibold text-[#10131B]">
              Task outcomes ({completedWithOutcome.length})
            </h3>
            {completedWithOutcome.length === 0 ? (
              <p className="text-[14px] text-[#575E6B]">No completed task outcomes yet.</p>
            ) : (
              <ul className="space-y-2">
                {completedWithOutcome.map((t) => (
                  <li key={t.id} className="p-3 rounded-[8px] border border-[#E7E9EE] text-[14px]">
                    <div className="font-medium text-[#10131B]">{t.title}</div>
                    <div className="text-[12px] text-[#575E6B]">
                      Outcome: {t.outcomeResult || t.status}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-3 pt-4 border-t border-[#E7E9EE]">
            <h3 className="text-[14px] font-semibold text-[#10131B]">Personal notes (this browser)</h3>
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
              <ul className="space-y-1.5 text-[14px] text-[#171B24]">
                {memoryNotes.map((note, idx) => (
                  <li key={idx} className="p-2.5 rounded-[8px] bg-[#F9FAFB] border border-[#E7E9EE]">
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
        <p className="text-[14px] text-[#575E6B]">
          After clearing, previously rejected suggestions may appear again until you dismiss them.
        </p>
      </Modal>
    </div>
  );
};
