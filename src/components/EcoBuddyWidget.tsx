import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bot,
  MessageSquare,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { useEcoTwin } from '../context/EcoTwinContext';
import { ECO_MULTIPLIER_EVENTS } from '../data/upgradeData';
import type { DashboardTab } from '../types/ecotwin';

interface BuddyMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestedNavTab?: DashboardTab;
  suggestedNavLabel?: string;
  requiresConfirmationPrompt?: string;
}

const VALID_TABS = new Set<DashboardTab>([
  'overview',
  'footprint',
  'ecotwin',
  'greenproof',
  'rewards',
  'quiz',
  'membership',
  'streaks',
  'community',
  'challenges',
  'leaderboard',
  'profile',
]);

const SUGGESTED_QUESTIONS = [
  'What rewards can I afford right now?',
  'How do I unlock the Mystery Green Box?',
  'How many points do I need for the ANC headphones?',
  'How do I upload an electricity bill?',
  'Explain my membership benefits',
  'How do I earn EcoPoints faster?',
  'Which quiz should I take next?',
];

export function EcoBuddyWidget() {
  const {
    currentUser,
    currentNeighborhood,
    ecoLevel,
    submissions,
    challenges,
    redemptions,
    membershipTier,
    longestStreak,
    mysteryBoxAvailableCount,
    mysteryBoxHistory,
    setActiveTab,
    guidedStep,
    catalogRewards,
    catalogMemberships,
    catalogQuizzes,
    aiKnowledgeBase,
  } = useEcoTwin();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [messages, setMessages] = useState<BuddyMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hi ${currentUser.name.split(' ')[0]}! I’m EcoBuddy AI — Your Personal Green Guide. Ask me about your ${currentUser.ecoPoints} EcoPoints, affordable rewards, Mystery Box progress, quizzes, membership tiers, or how to upload an electricity bill.`,
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  const appContext = useMemo(() => {
    const userSubs = submissions.filter((s) => s.residentId === currentUser.id);
    const pendingSubmissions = userSubs.filter((s) => s.status === 'Pending').length;
    const verifiedSubmissions = userSubs.filter((s) => s.status === 'Verified').length;
    const rejectedSubmissions = userSubs.filter((s) => s.status === 'Rejected').length;

    const affordableRewards = catalogRewards
      .filter((r) => r.pointsCost <= currentUser.ecoPoints)
      .slice(0, 6)
      .map((r) => ({ name: r.name, points: r.pointsCost }));

    const nextOutOfReach = catalogRewards
      .filter((r) => r.pointsCost > currentUser.ecoPoints)
      .sort((a, b) => a.pointsCost - b.pointsCost)[0];

    const tierObj = catalogMemberships.find((t) => t.id === membershipTier) ?? catalogMemberships[0];
    const activeMult = ECO_MULTIPLIER_EVENTS.find((m) => m.active);
    const featuredQuiz = catalogQuizzes[0];

    return {
      userName: currentUser.name,
      neighborhoodName: currentNeighborhood.name,
      ecoPoints: currentUser.ecoPoints,
      greenCredits: currentUser.greenCredits,
      ecoLevelTitle: ecoLevel.title,
      ecoLevelNumber: ecoLevel.level,
      streakDays: currentUser.streakDays,
      longestStreak,
      mysteryBoxUnlocked: mysteryBoxAvailableCount > 0 || mysteryBoxHistory.length > 0,
      mysteryBoxDaysRemaining: Math.max(0, 10 - currentUser.streakDays),
      membershipTier: tierObj?.name ?? 'GREEN STARTER',
      pendingSubmissions,
      verifiedSubmissions,
      rejectedSubmissions,
      activeMultiplierTitle: activeMult
        ? `${activeMult.title} (${activeMult.multiplier}x)`
        : 'Standard 1x',
      nextQuizTitle: featuredQuiz?.title ?? 'Home Energy & Peak Grid Mastery',
      nextQuizSchedule: featuredQuiz?.scheduleLabel ?? 'Open This Week · Resets Monday',
      affordableRewards,
      nextRewardGap: nextOutOfReach
        ? {
            name: nextOutOfReach.name,
            pointsNeeded: nextOutOfReach.pointsCost - currentUser.ecoPoints,
          }
        : null,
      activeChallenges: challenges.filter((c) => c.joined && !c.completed).map((c) => c.title),
      recentRedemptions: redemptions.slice(0, 3).map((r) => r.rewardName),
    };
  }, [
    currentUser,
    currentNeighborhood,
    ecoLevel,
    submissions,
    challenges,
    redemptions,
    membershipTier,
    longestStreak,
    mysteryBoxAvailableCount,
    mysteryBoxHistory.length,
    catalogRewards,
    catalogMemberships,
    catalogQuizzes,
  ]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: BuddyMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);
    setErrorMsg(null);

    window.setTimeout(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }, 50);

    try {
      const words = trimmed
        .toLowerCase()
        .split(/\W+/)
        .filter((w) => w.length >= 3);
      const matchedFaqs = [...aiKnowledgeBase]
        .map((faq) => {
          const haystack = `${faq.category} ${faq.question} ${faq.answer} ${faq.tags.join(' ')}`.toLowerCase();
          const score = words.reduce((acc, w) => acc + (haystack.includes(w) ? 1 : 0), 0);
          return { faq, score };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 6)
        .map(({ faq }) => ({
          category: faq.category,
          question: faq.question,
          answer: faq.answer,
        }));

      const resp = await fetch('/api/ecobuddy-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextMessages.slice(-8).map((m) => ({ role: m.role, text: m.text })),
          appContext: {
            ...appContext,
            knowledgeSnippets: matchedFaqs,
          },
        }),
      });
      const data = (await resp.json()) as {
        reply?: string;
        suggestedNavTab?: string;
        suggestedNavLabel?: string;
        requiresConfirmationPrompt?: string;
        error?: string;
      };
      if (!resp.ok || !data.reply) {
        throw new Error(data.error ?? 'EcoBuddy AI is temporarily unavailable.');
      }

      const validNav =
        data.suggestedNavTab && VALID_TABS.has(data.suggestedNavTab as DashboardTab)
          ? (data.suggestedNavTab as DashboardTab)
          : undefined;

      const assistantMsg: BuddyMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        suggestedNavTab: validNav,
        suggestedNavLabel: data.suggestedNavLabel,
        requiresConfirmationPrompt: data.requiresConfirmationPrompt,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach EcoBuddy AI.');
    } finally {
      setLoading(false);
      window.setTimeout(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
      }, 60);
    }
  };

  const handleClear = () => {
    setErrorMsg(null);
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        text: `Fresh conversation started! Ask me anything about ECOTWIN features, your ${currentUser.ecoPoints} EcoPoints, quizzes, or green rewards.`,
      },
    ]);
  };

  const bottomOffsetClass = guidedStep !== null ? 'bottom-24' : 'bottom-5';

  return (
    <div className={`fixed right-5 z-40 ${bottomOffsetClass}`}>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open EcoBuddy AI Assistant"
          className="inline-flex items-center gap-2.5 rounded-2xl border border-[#A3E635]/60 bg-[#0D1E15] px-4 py-3 text-sm font-semibold text-white shadow-2xl transition-all hover:scale-[1.02] hover:bg-[#13291D]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#A3E635] text-[#07110B]">
            <Bot className="h-4 w-4" />
          </span>
          <div className="text-left">
            <p className="font-display text-xs font-bold leading-tight text-white">EcoBuddy AI</p>
            <p className="text-[11px] leading-tight text-[#A3E635]">Ask Your Green Guide</p>
          </div>
          <MessageSquare className="ml-1 h-4 w-4 text-emerald-200/75" />
        </button>
      ) : (
        <section
          aria-label="EcoBuddy AI Chat Assistant"
          className="flex h-[540px] max-h-[78vh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-emerald-700/70 bg-[#08120D] shadow-2xl sm:w-[410px]"
        >
          {/* Header */}
          <header className="flex items-center justify-between border-b border-emerald-900/80 bg-[#0C1B13] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#A3E635] text-[#07110B]">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-white">EcoBuddy AI</h3>
                <p className="text-[11px] text-[#A3E635]">Your Personal Green Guide</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClear}
                title="Clear conversation"
                aria-label="Clear conversation"
                className="rounded-lg p-1.5 text-emerald-200/70 hover:bg-emerald-950 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Minimize EcoBuddy AI"
                aria-label="Close EcoBuddy AI"
                className="rounded-lg p-1.5 text-emerald-200/70 hover:bg-emerald-950 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#A3E635] font-medium text-[#07110B]'
                      : 'border border-emerald-900/70 bg-[#0E1E16] text-emerald-50'
                  }`}
                >
                  <p className="whitespace-pre-line">{msg.text}</p>

                  {msg.requiresConfirmationPrompt && (
                    <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-950/35 p-2.5 text-[11px] text-amber-200">
                      <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{msg.requiresConfirmationPrompt}</span>
                    </div>
                  )}

                  {msg.suggestedNavTab && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab(msg.suggestedNavTab!);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl bg-[#A3E635] px-3 py-1.5 text-[11px] font-semibold text-[#07110B] hover:bg-[#BEF264]"
                    >
                      <span>{msg.suggestedNavLabel || `Go to ${msg.suggestedNavTab}`}</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-start">
                <div className="rounded-2xl border border-emerald-900/70 bg-[#0E1E16] px-3.5 py-2.5 text-xs text-emerald-200/80">
                  EcoBuddy AI is checking your green stats...
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-950/35 p-2.5 text-xs text-amber-200">
                {errorMsg}
              </div>
            )}
          </div>

          {/* Suggested Prompts */}
          <div className="border-t border-emerald-950 bg-[#0A1610] px-3 py-2">
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={loading}
                  onClick={() => void sendMessage(q)}
                  className="shrink-0 rounded-lg border border-emerald-900/80 bg-[#0F2017] px-2.5 py-1 text-[11px] text-emerald-100/85 hover:border-[#A3E635] hover:text-white"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-emerald-900/80 bg-[#0C1B13] p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about rewards, quizzes, bills, streaks..."
              className="flex-1 rounded-xl border border-emerald-900/70 bg-[#070D0A] px-3 py-2 text-xs text-white placeholder:text-emerald-200/40 focus:border-[#A3E635] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Send message to EcoBuddy AI"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#A3E635] text-[#07110B] hover:bg-[#BEF264] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
