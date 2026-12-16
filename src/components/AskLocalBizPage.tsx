import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Info,
  Loader2,
  PlusSquare,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  SUGGESTED_QUESTIONS,
  askLocalBizConsultant,
} from '../engine/askLocalBizEngine';
import {
  appendConsultantChatMessage,
  clearConsultantChatHistory,
  loadConsultantChatHistory,
} from '../services/firestoreSaasService';
import {
  AnalysisResult,
  BusinessProfile,
  ChatMessage,
  ExecutionTask,
} from '../types/business';
import { ConsultantContextEmblem } from './graphics/LocalBizVisuals';

interface AskLocalBizPageProps {
  profile: BusinessProfile;
  analysis: AnalysisResult;
  executionTasks: ExecutionTask[];
  onConvertAdviceToTask: (adviceContent: string, matchedTopic?: string) => void;
  initialPrefillPrompt?: string | null;
  onClearPrefill?: () => void;
}

export const AskLocalBizPage: React.FC<AskLocalBizPageProps> = ({
  profile,
  analysis,
  executionTasks,
  onConvertAdviceToTask,
  initialPrefillPrompt,
  onClearPrefill,
}) => {
  const { user, plan, account, recordAiChatUsage } = useAuth();
  const discoveredCount = profile.discoveredResearch?.connected
    ? profile.discoveredResearch.competitors.length
    : 0;

  const createInitialMessages = (): ChatMessage[] => [
    {
      id: 'welcome-msg',
      role: 'assistant',
      content: `Hello! I am your LocalBiz AI Business Consultant for ${profile.businessName} (${profile.category} in ${profile.location || 'your area'}).\n\nI have reviewed your Health Score (${analysis.healthScore.overallScore}/100), your financial structure${
        analysis.financials.hasCoreFinancials
          ? ` (${analysis.financials.operatingMarginPct?.toFixed(1)}% est. operating margin)`
          : ' (awaiting expense inputs)'
      }, ${profile.kpiHistory.length} KPI record(s), ${executionTasks.length} execution task(s), and ${
        discoveredCount > 0
          ? `${discoveredCount} verified local competitors.`
          : 'your positioning notes.'
      } Ask me anything—including pushback on marketing spend, pricing pressure, or what to prioritize next.`,
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      followUpSuggestions: SUGGESTED_QUESTIONS.slice(0, 4),
      sourceMode: 'rule-engine',
    },
  ];

  interface SavedInsightItem {
    id: string;
    content: string;
    topic?: string;
    savedAt: string;
  }

  const insightsStorageKey = `localbiz_saved_insights_${profile.id}`;
  const [messages, setMessages] = useState<ChatMessage[]>(createInitialMessages);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [quotaNotice, setQuotaNotice] = useState<string | null>(null);
  const [convertedMsgIds, setConvertedMsgIds] = useState<string[]>([]);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [showContextDrawer, setShowContextDrawer] = useState(false);
  const [savedInsights, setSavedInsights] = useState<SavedInsightItem[]>(() => {
    try {
      const raw = localStorage.getItem(insightsStorageKey);
      return raw ? (JSON.parse(raw) as SavedInsightItem[]) : [];
    } catch {
      return [];
    }
  });
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(insightsStorageKey);
      setSavedInsights(raw ? (JSON.parse(raw) as SavedInsightItem[]) : []);
    } catch {
      setSavedInsights([]);
    }
  }, [insightsStorageKey]);

  const toggleSaveInsight = (msg: ChatMessage) => {
    setSavedInsights((prev) => {
      const exists = prev.some((item) => item.id === msg.id);
      const next = exists
        ? prev.filter((item) => item.id !== msg.id)
        : [
            {
              id: msg.id,
              content: msg.content,
              topic: msg.matchedTopic,
              savedAt: new Date().toLocaleDateString(),
            },
            ...prev,
          ].slice(0, 12);
      try {
        localStorage.setItem(insightsStorageKey, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  useEffect(() => {
    let active = true;
    const loadSaved = async () => {
      if (user && !profile.isDemo) {
        const saved = await loadConsultantChatHistory(user.uid, profile.id);
        if (active && saved.length > 0) {
          setMessages([...createInitialMessages(), ...saved]);
          return;
        }
      }
      if (active) setMessages(createInitialMessages());
    };
    void loadSaved();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.id, user?.uid]);

  useEffect(() => {
    if (initialPrefillPrompt && initialPrefillPrompt.trim()) {
      setInput(initialPrefillPrompt);
      onClearPrefill?.();
    }
  }, [initialPrefillPrompt, onClearPrefill]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || isThinking) return;
    setQuotaNotice(null);

    if (user) {
      const usage = await recordAiChatUsage();
      if (!usage.allowed) {
        setQuotaNotice(
          `Daily ${plan.name} plan limit (${plan.entitlements.dailyConsultantMessages} consultant prompts/day) reached. Deterministic answers still work, or upgrade your plan in Account Settings.`
        );
      }
    }

    const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: now,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setIsThinking(true);

    if (user && !profile.isDemo) {
      void appendConsultantChatMessage(user.uid, profile.id, userMsg);
    }

    const reply = await askLocalBizConsultant(
      trimmed,
      profile,
      analysis,
      nextHistory,
      executionTasks
    );
    const replyTime = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const assistantMsg: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      role: 'assistant',
      timestamp: replyTime,
      ...reply,
    };

    setMessages((prev) => [...prev, assistantMsg]);
    setIsThinking(false);

    if (user && !profile.isDemo) {
      void appendConsultantChatMessage(user.uid, profile.id, assistantMsg);
    }
  };

  const handleResetSession = async () => {
    if (user && !profile.isDemo) {
      await clearConsultantChatHistory(user.uid, profile.id);
    }
    setMessages(createInitialMessages());
  };

  const handleCopy = (msgId: string, content: string) => {
    void navigator.clipboard.writeText(content);
    setCopiedMsgId(msgId);
    setTimeout(() => setCopiedMsgId(null), 1800);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const usedToday = account?.aiChatsToday ?? 0;
  const dailyLimit = plan.entitlements.dailyConsultantMessages;
  const isFreshSession = messages.length <= 1;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Studio Rail */}
      <aside className="lg:col-span-4 bg-white border border-[#E7E9EE] rounded-[16px] p-5 space-y-5 elevation-1">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#6D28D9]">
            <Sparkles className="w-3.5 h-3.5 text-[#8B5CF6]" />
            <span>AI Business Assistant</span>
          </div>
          <h2 className="mt-1.5 font-display font-bold text-lg text-[#10131B] tracking-tight">
            Ask Plain-English Questions
          </h2>
          <p className="mt-1 text-xs text-[#727987] leading-relaxed">
            Answers use {profile.businessName}&apos;s saved numbers, {profile.kpiHistory.length}{' '}
            monthly update(s), {executionTasks.length} action task(s), and nearby competitor data.
          </p>
        </div>

        <div className="p-3.5 rounded-[12px] bg-[#F5F6F8] border border-[#E7E9EE] text-xs space-y-1.5">
          <div className="flex items-center justify-between font-semibold text-[#10131B]">
            <span>{user ? `${plan.name} Plan Usage` : 'Local Demo Session'}</span>
            {user && (
              <span className="font-mono-num text-[#0F766E]">
                {usedToday}/{dailyLimit} today
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#727987] leading-relaxed">
            {user
              ? 'Live Gemini AI answers active and saved automatically to your account.'
              : 'Sign in with Google to save your question history and unlock live AI answers.'}
          </p>
        </div>

        <div>
          <div className="text-xs font-semibold text-[#10131B] mb-2.5">
            Common Questions Owners Ask
          </div>
          <div className="space-y-2">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={isThinking}
                onClick={() => void sendQuestion(q)}
                className="w-full text-left px-3 py-2.5 text-xs font-medium text-[#171B24] bg-[#F5F6F8] hover:bg-[#B9A0F5]/14 border border-[#E7E9EE] hover:border-[#B9A0F5] rounded-[10px] transition-all cursor-pointer disabled:opacity-60"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {savedInsights.length > 0 && (
          <div className="pt-2 border-t border-[#E7E9EE] space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-[#10131B]">
              <span className="inline-flex items-center gap-1.5">
                <Bookmark className="w-3.5 h-3.5 text-[#0F766E]" />
                <span>Saved Insights ({savedInsights.length})</span>
              </span>
            </div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {savedInsights.map((item) => (
                <div
                  key={item.id}
                  className="p-2.5 rounded-[10px] bg-[#F5F6F8] border border-[#E7E9EE] text-[11px] space-y-1"
                >
                  <p className="text-[#171B24] line-clamp-2 leading-snug">{item.content}</p>
                  <div className="flex items-center justify-between text-[10px] text-[#727987]">
                    <span>{item.savedAt}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopy(item.id, item.content)}
                        className="hover:text-[#10131B] cursor-pointer"
                      >
                        {copiedMsgId === item.id ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSavedInsights((prev) => {
                            const next = prev.filter((s) => s.id !== item.id);
                            try {
                              localStorage.setItem(insightsStorageKey, JSON.stringify(next));
                            } catch {
                              // Ignore storage quota errors
                            }
                            return next;
                          })
                        }
                        className="hover:text-red-700 cursor-pointer"
                        aria-label="Remove saved insight"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={isThinking}
          onClick={() => void handleResetSession()}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#727987] hover:text-[#10131B] hover:bg-[#F5F6F8] border border-[#E7E9EE] rounded-[10px] transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>New Advisory Session</span>
        </button>
      </aside>

      {/* Main Studio Conversation Canvas (Reference 3 Ethereal Glow) */}
      <section className="lg:col-span-8 bg-white border border-[#E7E9EE] rounded-[16px] flex flex-col h-[670px] overflow-hidden elevation-1">
        {/* Top Context Strip + Grounding Drawer Toggle */}
        <div className="px-5 py-3.5 border-b border-[#E7E9EE] bg-white space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-display font-semibold text-sm text-[#10131B] truncate">
                Advisory Session · {profile.businessName}
              </div>
              <div className="text-xs text-[#727987] truncate">
                {profile.category} · {profile.location || 'Location unspecified'} ·{' '}
                {discoveredCount > 0 ? `${discoveredCount} verified peers` : 'Local profile'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowContextDrawer((v) => !v)}
              aria-expanded={showContextDrawer}
              className="shrink-0 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#6D28D9] bg-[#B9A0F5]/15 hover:bg-[#B9A0F5]/25 px-2.5 py-1.5 rounded-[8px] cursor-pointer transition-colors"
            >
              <Info className="w-3 h-3" />
              <span>Grounding Data</span>
              {showContextDrawer ? (
                <ChevronUp className="w-3 h-3" />
              ) : (
                <ChevronDown className="w-3 h-3" />
              )}
            </button>
          </div>

          {showContextDrawer && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#E7E9EE] text-[11px]">
              <div className="p-2 rounded-[8px] bg-[#F5F6F8] border border-[#E7E9EE]">
                <div className="text-[#727987]">Health Score</div>
                <div className="font-mono-num font-bold text-[#10131B]">
                  {analysis.healthScore.overallScore}/100
                </div>
              </div>
              <div className="p-2 rounded-[8px] bg-[#F5F6F8] border border-[#E7E9EE]">
                <div className="text-[#727987]">Est. Operating Margin</div>
                <div className="font-mono-num font-bold text-[#0F766E]">
                  {analysis.financials.operatingMarginPct !== null
                    ? `${analysis.financials.operatingMarginPct.toFixed(1)}%`
                    : 'Pending inputs'}
                </div>
              </div>
              <div className="p-2 rounded-[8px] bg-[#F5F6F8] border border-[#E7E9EE]">
                <div className="text-[#727987]">Verified Area Peers</div>
                <div className="font-mono-num font-bold text-[#10131B]">{discoveredCount}</div>
              </div>
              <div className="p-2 rounded-[8px] bg-[#F5F6F8] border border-[#E7E9EE]">
                <div className="text-[#727987]">KPIs &amp; Tasks</div>
                <div className="font-mono-num font-bold text-[#10131B]">
                  {profile.kpiHistory.length} mo · {executionTasks.length} tasks
                </div>
              </div>
            </div>
          )}
        </div>

        {quotaNotice && (
          <div className="px-5 py-2.5 bg-[#E7A85C]/15 border-b border-[#E7A85C]/40 text-xs text-[#78350F]">
            {quotaNotice}
          </div>
        )}

        {/* Ambient Ethereal Studio Backdrop */}
        <div
          className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 relative"
          style={{
            background:
              'radial-gradient(circle at 20% 18%, rgba(185, 160, 245, 0.13), transparent 52%), radial-gradient(circle at 82% 84%, rgba(231, 168, 92, 0.10), transparent 50%), #FBFBFC',
          }}
        >
          {isFreshSession && (
            <div className="pt-2 pb-4 text-center max-w-md mx-auto space-y-3">
              <ConsultantContextEmblem className="w-11 h-11 mx-auto" />
              <h3 className="font-editorial text-2xl text-[#10131B] leading-snug">
                What business decision would you like clarity on?
              </h3>
            </div>
          )}

          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const converted = convertedMsgIds.includes(msg.id);
            const copied = copiedMsgId === msg.id;

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-[14px] px-4 py-3.5 text-sm leading-relaxed whitespace-pre-line ${
                    isUser
                      ? 'bg-[#10131B] text-white elevation-1'
                      : 'bg-white border border-[#B9A0F5]/40 text-[#171B24] elevation-1'
                  }`}
                >
                  {msg.content}

                  {!isUser && msg.referencedMetrics && msg.referencedMetrics.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-[#E7E9EE] text-[11px] text-[#727987] font-mono-num">
                      Context: {msg.referencedMetrics.join(' · ')}
                    </div>
                  )}
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-3 px-1">
                  <span className="text-[11px] text-[#727987] font-mono-num">
                    {isUser
                      ? 'You'
                      : msg.sourceMode === 'ai-consultant'
                        ? 'Live AI Consultant'
                        : 'Deterministic Engine'}{' '}
                    · {msg.timestamp}
                  </span>

                  {!isUser && (
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.id, msg.content)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#727987] hover:text-[#10131B] cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3 h-3 text-[#0F766E]" />
                          <span className="text-[#0F766E]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  )}

                  {!isUser && msg.id !== 'welcome-msg' && (
                    <>
                      <button
                        type="button"
                        onClick={() => toggleSaveInsight(msg)}
                        className={`inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer ${
                          savedInsights.some((s) => s.id === msg.id)
                            ? 'text-[#0F766E]'
                            : 'text-[#727987] hover:text-[#10131B]'
                        }`}
                      >
                        <Bookmark className="w-3 h-3" />
                        <span>
                          {savedInsights.some((s) => s.id === msg.id) ? 'Saved' : 'Save Insight'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={converted}
                        onClick={() => {
                          onConvertAdviceToTask(msg.content, msg.matchedTopic);
                          setConvertedMsgIds((prev) => [...prev, msg.id]);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F766E] hover:text-[#10131B] cursor-pointer disabled:text-[#0F766E]"
                      >
                        {converted ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Added to Execution Centre</span>
                          </>
                        ) : (
                          <>
                            <PlusSquare className="w-3 h-3" />
                            <span>Convert Advice to Task</span>
                          </>
                        )}
                      </button>
                    </>
                  )}
                </div>

                {!isUser && msg.followUpSuggestions && msg.followUpSuggestions.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {msg.followUpSuggestions.map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        disabled={isThinking}
                        onClick={() => void sendQuestion(sug)}
                        className="px-3 py-1.5 text-xs font-medium text-[#171B24] bg-white border border-[#E7E9EE] hover:border-[#B9A0F5] hover:bg-[#B9A0F5]/10 rounded-[8px] transition-colors cursor-pointer"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {isThinking && (
            <div className="flex items-center gap-2.5 text-xs text-[#727987] bg-white border border-[#B9A0F5]/40 rounded-[12px] px-4 py-3 w-fit elevation-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#6D28D9]" />
              <span>Evaluating your numbers, KPIs, and competitor landscape...</span>
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Floating Composer Dock */}
        <form onSubmit={handleSubmit} className="p-4 border-t border-[#E7E9EE] bg-white">
          <div className="flex items-center gap-2.5 rounded-[14px] border border-[#E7E9EE] bg-white px-3 py-2 focus-within:border-[#10131B] focus-within:ring-2 focus-within:ring-[#B9A0F5]/25 elevation-1 transition-all">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about margins, marketing spend, nearby competitors, or your 30-day plan..."
              className="flex-1 bg-transparent px-1.5 py-1.5 text-sm text-[#171B24] placeholder:text-[#727987] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || isThinking}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#10131B] hover:bg-[#18243A] disabled:opacity-45 rounded-[10px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Ask</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
