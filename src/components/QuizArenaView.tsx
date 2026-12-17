import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import { useEcoTwin } from '../context/EcoTwinContext';
import type { QuizSubmissionResult, SanitizedQuiz } from '../types/ecotwin';

const QUIZ_FILTERS: Array<'All' | 'Weekly' | 'Monthly' | 'Annual Mega'> = [
  'All',
  'Weekly',
  'Monthly',
  'Annual Mega',
];

export function QuizArenaView() {
  const {
    currentUser,
    residents,
    quizAttempts,
    recordQuizSubmission,
    activeQuizMultiplier,
    setActiveTab,
    catalogQuizzes,
  } = useEcoTwin();

  const [quizzes, setQuizzes] = useState<SanitizedQuiz[]>(catalogQuizzes);
  const [loading, setLoading] = useState(catalogQuizzes.length === 0);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'All' | 'Weekly' | 'Monthly' | 'Annual Mega'>('All');

  // Active quiz session
  const [activeQuiz, setActiveQuiz] = useState<SanitizedQuiz | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<QuizSubmissionResult | null>(null);

  const answersRef = useRef<number[]>([]);
  answersRef.current = answers;

  const loadQuizzes = useCallback(async () => {
    if (catalogQuizzes.length > 0) {
      setQuizzes(catalogQuizzes);
      setLoading(false);
      setFetchError(null);
      return;
    }
    setLoading(true);
    setFetchError(null);
    try {
      const resp = await fetch('/api/quizzes');
      if (!resp.ok) throw new Error('Unable to load EcoQuiz Arena catalog.');
      const data = (await resp.json()) as { quizzes?: SanitizedQuiz[] };
      setQuizzes(data.quizzes ?? []);
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : 'Failed to fetch quizzes.');
    } finally {
      setLoading(false);
    }
  }, [catalogQuizzes]);

  useEffect(() => {
    void loadQuizzes();
  }, [loadQuizzes]);

  const handleSubmitQuiz = useCallback(
    async (quizToSubmit: SanitizedQuiz, chosenAnswers: number[]) => {
      if (submitting) return;
      setSubmitting(true);
      setSubmitError(null);
      try {
        const resp = await fetch('/api/quiz-submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            quizId: quizToSubmit.id,
            userId: currentUser.id,
            answers: chosenAnswers,
            multiplier: activeQuizMultiplier,
          }),
        });
        const data = (await resp.json()) as QuizSubmissionResult & { error?: string };
        if (!resp.ok) {
          setSubmitError(data.error ?? 'Quiz submission rejected by server.');
          return;
        }
        setResult(data);
        recordQuizSubmission(data);
      } catch (err) {
        setSubmitError(err instanceof Error ? err.message : 'Network error submitting quiz.');
      } finally {
        setSubmitting(false);
      }
    },
    [activeQuizMultiplier, currentUser.id, recordQuizSubmission, submitting]
  );

  // Countdown timer while taking a quiz
  useEffect(() => {
    if (!activeQuiz || result) return;
    if (secondsLeft <= 0) {
      void handleSubmitQuiz(activeQuiz, answersRef.current);
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeQuiz, result, secondsLeft, handleSubmitQuiz]);

  const startQuiz = (quiz: SanitizedQuiz) => {
    setActiveQuiz(quiz);
    setCurrentIdx(0);
    setAnswers(new Array(quiz.questions.length).fill(-1));
    setSecondsLeft(quiz.durationSeconds);
    setSubmitError(null);
    setResult(null);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(Math.max(0, sec) / 60);
    const s = Math.max(0, sec) % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const filteredQuizzes = useMemo(() => {
    if (filter === 'All') return quizzes;
    return quizzes.filter((q) => q.frequency === filter);
  }, [quizzes, filter]);

  const attemptsForQuiz = (quizId: string) =>
    quizAttempts.filter((a) => a.quizId === quizId).length;

  // Annual & Arena leaderboard entries combining top simulated neighbors + active user quiz pts
  const quizLeaderboard = useMemo(() => {
    const userQuizPts = quizAttempts.reduce((sum, a) => sum + a.pointsAwarded, 0);
    const rows = residents.slice(0, 6).map((r, i) => ({
      id: r.id,
      name: r.name,
      isCurrentUser: r.id === currentUser.id,
      quizScorePts:
        r.id === currentUser.id ? 280 + userQuizPts : Math.max(120, 480 - i * 45),
      quizzesCompleted: r.id === currentUser.id ? 3 + quizAttempts.length : Math.max(2, 6 - i),
    }));
    rows.sort((a, b) => b.quizScorePts - a.quizScorePts);
    return rows;
  }, [residents, currentUser.id, quizAttempts]);

  // ACTIVE QUIZ RESULT VIEW
  if (activeQuiz && result) {
    return (
      <div className="space-y-6">
        <section className="rounded-2xl border border-[#A3E635]/40 bg-[#0B1510] p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-[#A3E635]">
                SERVER-VERIFIED QUIZ RESULT · {result.frequency}
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                {result.quizTitle}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setActiveQuiz(null);
                  setResult(null);
                }}
                className="rounded-xl border border-emerald-800 px-4 py-2 text-xs font-semibold text-emerald-100 hover:border-[#A3E635]"
              >
                Back to Quiz Arena
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('rewards')}
                className="rounded-xl bg-[#A3E635] px-4 py-2 text-xs font-semibold text-[#07110B] hover:bg-[#BEF264]"
              >
                Spend Points in Rewards Hub
              </button>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-emerald-950 bg-[#08100C] p-4">
              <p className="text-xs text-emerald-200/70">Score</p>
              <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                {result.scorePct}%
              </p>
            </div>
            <div className="rounded-xl border border-emerald-950 bg-[#08100C] p-4">
              <p className="text-xs text-emerald-200/70">Correct Answers</p>
              <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                {result.correctCount} / {result.totalQuestions}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-950 bg-[#08100C] p-4">
              <p className="text-xs text-emerald-200/70">EcoPoints Earned</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#A3E635] tabular-nums">
                +{result.pointsAwarded} pts
              </p>
            </div>
            <div className="rounded-xl border border-emerald-950 bg-[#08100C] p-4">
              <p className="text-xs text-emerald-200/70">Attempts Used</p>
              <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                {result.attemptsUsed} / {result.maxAttempts}
              </p>
            </div>
          </div>

          {result.certificateEarned && (
            <div className="mt-6 rounded-2xl border border-[#A3E635]/60 bg-gradient-to-r from-[#112A1C] to-[#0B1510] p-5">
              <div className="flex items-start gap-3">
                <Award className="mt-0.5 h-6 w-6 shrink-0 text-[#A3E635]" />
                <div>
                  <p className="font-mono text-xs uppercase text-[#A3E635]">
                    2026 ANNUAL SUSTAINABILITY CHAMPIONSHIP CERTIFICATE EARNED
                  </p>
                  <h3 className="mt-1 font-display text-lg font-bold text-white">
                    Awarded to {currentUser.name} · Score {result.scorePct}%
                  </h3>
                  <p className="mt-1 text-xs text-emerald-100/80">
                    Your Annual Mega Quiz badge & certificate endorsement have been added to your
                    ECOTWIN profile, qualifying you for the Annual Mega Prize Draw.
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Question-by-Question Explanations */}
        <section className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6">
          <h3 className="font-display text-lg font-semibold text-white">
            Answer Key & Climate Explanations
          </h3>
          <div className="mt-4 space-y-4">
            {activeQuiz.questions.map((q, idx) => {
              const rev = result.review[idx];
              const isRight = rev?.isCorrect;
              return (
                <div
                  key={q.id}
                  className={`rounded-xl border p-4 ${
                    isRight
                      ? 'border-emerald-700/60 bg-[#0D1E15]'
                      : 'border-amber-700/50 bg-[#1B160D]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-white">
                      {idx + 1}. {q.prompt}
                    </p>
                    {isRight ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-[#A3E635]" />
                    ) : (
                      <XCircle className="h-5 w-5 shrink-0 text-amber-400" />
                    )}
                  </div>
                  <p className="mt-2 text-xs text-emerald-200/80">
                    Your answer:{' '}
                    <span className="font-medium text-white">
                      {rev && rev.selectedIndex >= 0
                        ? q.options[rev.selectedIndex]
                        : 'No answer selected'}
                    </span>{' '}
                    · Correct:{' '}
                    <span className="font-semibold text-[#A3E635]">
                      {q.options[rev?.correctIndex ?? 0]}
                    </span>
                  </p>
                  <p className="mt-2 rounded-lg bg-black/25 p-2.5 text-xs leading-relaxed text-emerald-100/85">
                    {rev?.explanation}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // ACTIVE QUIZ RUNNER VIEW
  if (activeQuiz) {
    const q = activeQuiz.questions[currentIdx];
    const answeredCount = answers.filter((a) => a >= 0).length;

    return (
      <div className="space-y-6">
        <section className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-950 pb-4">
            <div>
              <p className="font-mono text-xs text-[#A3E635]">
                {activeQuiz.frequency} · Question {currentIdx + 1} of {activeQuiz.questions.length}
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-white">{activeQuiz.title}</h2>
            </div>

            <div className="flex items-center gap-3">
              <div
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 font-mono text-sm font-semibold tabular-nums ${
                  secondsLeft <= 30
                    ? 'border-amber-500/60 bg-amber-950/40 text-amber-300'
                    : 'border-emerald-800 bg-[#08100C] text-[#A3E635]'
                }`}
              >
                <Clock className="h-4 w-4" />
                <span>{formatTimer(secondsLeft)}</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveQuiz(null)}
                className="rounded-xl border border-emerald-900 px-3 py-2 text-xs text-emerald-200 hover:text-white"
              >
                Exit Quiz
              </button>
            </div>
          </div>

          {/* Question Navigator Dots */}
          <div className="mt-4 flex flex-wrap gap-1.5">
            {activeQuiz.questions.map((item, idx) => {
              const isCurrent = idx === currentIdx;
              const isAnswered = answers[idx] >= 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`h-8 w-8 rounded-lg font-mono text-xs font-semibold transition-colors ${
                    isCurrent
                      ? 'bg-[#A3E635] text-[#07110B]'
                      : isAnswered
                        ? 'bg-[#173526] text-[#A3E635] ring-1 ring-[#A3E635]/40'
                        : 'bg-[#08100C] text-emerald-200/60 hover:text-white'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {/* Question Prompt & Options */}
          <div className="mt-6">
            <p className="font-mono text-xs uppercase text-emerald-300/75">{q.topic}</p>
            <h3 className="mt-1.5 font-display text-lg font-semibold text-white">{q.prompt}</h3>

            <div className="mt-4 space-y-2.5">
              {q.options.map((opt, optIdx) => {
                const selected = answers[currentIdx] === optIdx;
                return (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => prev.map((v, i) => (i === currentIdx ? optIdx : v)))
                    }
                    className={`flex w-full items-center gap-3 rounded-xl border p-4 text-left text-sm transition-colors ${
                      selected
                        ? 'border-[#A3E635] bg-[#13261D] text-white'
                        : 'border-emerald-900/70 bg-[#08100C] text-emerald-100/85 hover:border-emerald-700'
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold ${
                        selected
                          ? 'bg-[#A3E635] text-[#07110B]'
                          : 'bg-emerald-950 text-emerald-300/80'
                      }`}
                    >
                      {String.fromCharCode(65 + optIdx)}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {submitError && (
            <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-950/35 px-4 py-2.5 text-xs text-amber-200">
              {submitError}
            </div>
          )}

          {/* Footer Controls */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-emerald-950 pt-4">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-900 px-4 py-2 text-xs font-medium text-emerald-200 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous</span>
            </button>

            <span className="font-mono text-xs text-emerald-200/70">
              {answeredCount} of {activeQuiz.questions.length} answered
            </span>

            {currentIdx < activeQuiz.questions.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setCurrentIdx((i) => Math.min(activeQuiz.questions.length - 1, i + 1))
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#173526] px-4 py-2 text-xs font-semibold text-[#A3E635] hover:bg-[#1E4632]"
              >
                <span>Next Question</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmitQuiz(activeQuiz, answers)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#A3E635] px-5 py-2.5 text-xs font-semibold text-[#07110B] hover:bg-[#BEF264] disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{submitting ? 'Verifying on Server...' : 'Submit & Verify Answers'}</span>
              </button>
            )}
          </div>
        </section>
      </div>
    );
  }

  // MAIN ARENA DIRECTORY VIEW
  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[#A3E635]">
              ECOQUIZ ARENA
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
              Learn Green. Earn Green.
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-emerald-100/75">
              100% free sustainability quizzes validated server-side with instant explanations,
              anti-repeat reward protection, and championship certificates.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl border border-[#A3E635]/40 bg-[#102118] px-4 py-3">
              <p className="text-xs text-emerald-200/70">Active Bonus Multiplier</p>
              <p className="mt-0.5 flex items-center gap-1.5 font-mono text-xl font-bold text-[#A3E635] tabular-nums">
                <Zap className="h-4 w-4" />
                <span>{activeQuizMultiplier}x Points</span>
              </p>
            </div>
            <div className="rounded-xl border border-emerald-800/60 bg-[#0E1B14] px-4 py-3">
              <p className="text-xs text-emerald-200/70">Quizzes Completed</p>
              <p className="mt-0.5 font-mono text-xl font-bold text-white tabular-nums">
                {quizAttempts.length}
              </p>
            </div>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-emerald-950 pt-4">
          <div className="flex flex-wrap gap-2">
            {QUIZ_FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  filter === f
                    ? 'bg-[#A3E635] text-[#07110B]'
                    : 'border border-emerald-900/70 bg-[#0E1A14] text-emerald-100/80 hover:text-white'
                }`}
              >
                {f === 'All' ? 'All Quizzes' : `${f} Quizzes`}
              </button>
            ))}
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-200/75">
            <ShieldCheck className="h-4 w-4 text-[#A3E635]" />
            <span>Free to Enter · Server Score Verification</span>
          </span>
        </div>
      </section>

      {loading && (
        <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-8 text-center text-sm text-emerald-200/75">
          Loading authoritative quiz bank...
        </div>
      )}

      {fetchError && (
        <div className="flex items-center justify-between rounded-2xl border border-amber-500/40 bg-amber-950/30 p-5 text-sm text-amber-200">
          <span>{fetchError}</span>
          <button
            type="button"
            onClick={() => void loadQuizzes()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400/20 px-3.5 py-2 text-xs font-semibold text-amber-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {!loading && !fetchError && (
        <div className="grid gap-5 lg:grid-cols-2">
          {filteredQuizzes.map((quiz) => {
            const used = attemptsForQuiz(quiz.id);
            const exhausted = used >= quiz.maxAttempts;
            const boostedReward = Math.round(quiz.rewardPoints * activeQuizMultiplier);

            return (
              <article
                key={quiz.id}
                className="flex flex-col justify-between rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#A3E635]">
                      {quiz.frequency} · {quiz.questions.length} Questions
                    </span>
                    <span className="font-mono text-xs text-emerald-200/70">
                      {Math.round(quiz.durationSeconds / 60)}m timer
                    </span>
                  </div>

                  <h3 className="mt-2 font-display text-xl font-bold text-white">{quiz.title}</h3>
                  {quiz.sponsorLabel && (
                    <p className="mt-1 font-mono text-xs text-emerald-300/80">
                      {quiz.sponsorLabel}
                    </p>
                  )}
                  <p className="mt-2 text-xs leading-relaxed text-emerald-100/75">
                    {quiz.description}
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-emerald-950 bg-[#08100C] p-3.5 text-xs">
                    <div>
                      <span className="text-emerald-200/60">Schedule</span>
                      <p className="mt-0.5 text-emerald-100">{quiz.scheduleLabel}</p>
                    </div>
                    <div>
                      <span className="text-emerald-200/60">Attempt Limit</span>
                      <p className="mt-0.5 font-mono text-white tabular-nums">
                        {used} / {quiz.maxAttempts} used
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-emerald-200/75">{quiz.prizeNote}</p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-emerald-950 pt-4">
                  <div>
                    <p className="font-mono text-lg font-bold text-[#A3E635] tabular-nums">
                      Up to {boostedReward} pts
                    </p>
                    {activeQuizMultiplier > 1 && (
                      <p className="font-mono text-xs text-emerald-200/60">
                        Base {quiz.rewardPoints} × {activeQuizMultiplier}x
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={exhausted}
                    onClick={() => startQuiz(quiz)}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      exhausted
                        ? 'cursor-not-allowed border border-emerald-900 text-emerald-200/45'
                        : 'bg-[#A3E635] text-[#07110B] hover:bg-[#BEF264]'
                    }`}
                  >
                    <BookOpen className="h-4 w-4" />
                    <span>
                      {exhausted
                        ? 'Attempt Limit Reached'
                        : used > 0
                          ? 'Practice Retry (No Duplicate Pts)'
                          : 'Start Quiz Free'}
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* History & Quiz Leaderboard */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6">
          <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
            <Sparkles className="h-5 w-5 text-[#A3E635]" />
            <span>Your Quiz History</span>
          </h3>
          {quizAttempts.length === 0 ? (
            <p className="mt-3 text-xs text-emerald-200/65">
              Complete your first Weekly, Monthly, or Annual quiz to view verified score history.
            </p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {quizAttempts.map((a) => (
                <li
                  key={a.id}
                  className="flex items-center justify-between rounded-xl border border-emerald-950 bg-[#08100C] p-3.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-white">{a.quizTitle}</p>
                    <p className="mt-0.5 text-emerald-200/65">
                      {a.correctCount}/{a.totalQuestions} correct ({a.scorePct}%) · {a.timestamp}
                      {a.certificateEarned ? ' · Certificate Earned' : ''}
                    </p>
                  </div>
                  <span className="font-mono font-bold text-[#A3E635] tabular-nums">
                    +{a.pointsAwarded} pts
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6">
          <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
            <Trophy className="h-5 w-5 text-[#A3E635]" />
            <span>Annual EcoQuiz Leaderboard (Simulated)</span>
          </h3>
          <ul className="mt-4 space-y-2">
            {quizLeaderboard.map((row, idx) => (
              <li
                key={row.id}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs ${
                  row.isCurrentUser
                    ? 'border-[#A3E635]/60 bg-[#12261B] text-white'
                    : 'border-emerald-950 bg-[#08100C] text-emerald-100/80'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className="font-mono text-emerald-300/80 tabular-nums">#{idx + 1}</span>
                  <span className="font-medium">
                    {row.name}
                    {row.isCurrentUser ? ' (You)' : ''}
                  </span>
                </span>
                <span className="font-mono font-semibold text-[#A3E635] tabular-nums">
                  {row.quizScorePts} quiz pts
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
