import { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Flame,
  Gift,
  Plus,
  RefreshCw,
  Shield,
  Trophy,
} from 'lucide-react';
import { useEcoTwin } from '../context/EcoTwinContext';
import { STREAK_MILESTONES } from '../data/upgradeData';

const QUICK_ACTIVITIES = [
  'Car-free commute via bus, metro, or bike',
  'Off-peak laundry & dishwasher load',
  'Zero short-distance car trips under 3 km',
  'Tracked home smart-meter conservation check-in',
];

export function StreaksView() {
  const {
    currentUser,
    longestStreak,
    streakShieldsRemaining,
    streakCalendar,
    logDailyStreakActivity,
    recoverMissedStreak,
    setActiveTab,
    pushNotification,
  } = useEcoTwin();

  const [activityInput, setActivityInput] = useState(QUICK_ACTIVITIES[0]);
  const todayDone = streakCalendar[streakCalendar.length - 1]?.completed ?? false;

  const nextMilestone =
    STREAK_MILESTONES.find((m) => m.days > currentUser.streakDays) ??
    STREAK_MILESTONES[STREAK_MILESTONES.length - 1];
  const daysToNext = Math.max(0, nextMilestone.days - currentUser.streakDays);

  const handleLogToday = () => {
    const res = logDailyStreakActivity(activityInput);
    if (!res.ok && res.error) {
      pushNotification({ kind: 'info', title: 'Daily Streak', detail: res.error });
    }
  };

  const handleRecover = () => {
    const res = recoverMissedStreak();
    if (!res.ok && res.error) {
      pushNotification({ kind: 'warning', title: 'Streak Recovery', detail: res.error });
    }
  };

  return (
    <div className="space-y-6">
      {/* Summary Header */}
      <section className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[#A3E635]">
              DAILY & WEEKLY ECO-STREAKS
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
              Consistency Turns Small Habits into District Impact.
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-emerald-100/75">
              Keep your daily green habit chain alive to unlock milestone bonus points, exclusive
              badges, and your 10-Day Mystery Green Box key.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#A3E635]/40 bg-[#102118] px-4 py-3">
              <p className="text-xs text-emerald-200/70">Current Streak</p>
              <p className="mt-0.5 flex items-center gap-1.5 font-mono text-2xl font-bold text-[#A3E635] tabular-nums">
                <Flame className="h-5 w-5 text-amber-400" />
                <span>{currentUser.streakDays}d</span>
              </p>
            </div>
            <div className="rounded-xl border border-emerald-800/60 bg-[#0E1B14] px-4 py-3">
              <p className="text-xs text-emerald-200/70">Longest Streak</p>
              <p className="mt-0.5 font-mono text-2xl font-bold text-white tabular-nums">
                {longestStreak}d
              </p>
            </div>
            <div className="col-span-2 rounded-xl border border-emerald-800/60 bg-[#0E1B14] px-4 py-3 sm:col-span-1">
              <p className="text-xs text-emerald-200/70">Recovery Shields</p>
              <p className="mt-0.5 font-mono text-2xl font-bold text-white tabular-nums">
                {streakShieldsRemaining}
              </p>
            </div>
          </div>
        </div>

        {/* Daily Log Action */}
        <div className="mt-6 flex flex-col gap-3 rounded-xl border border-emerald-950 bg-[#08100C] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1">
            <label className="block text-xs font-medium text-emerald-200/80">
              Log Today’s Daily Eco-Action
            </label>
            <select
              value={activityInput}
              onChange={(e) => setActivityInput(e.target.value)}
              disabled={todayDone}
              className="mt-1.5 w-full rounded-xl border border-emerald-900/70 bg-[#0B1510] px-3 py-2 text-xs text-white focus:border-[#A3E635] focus:outline-none disabled:opacity-50"
            >
              {QUICK_ACTIVITIES.map((act) => (
                <option key={act} value={act}>
                  {act}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 sm:pt-5">
            <button
              type="button"
              disabled={todayDone}
              onClick={handleLogToday}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold whitespace-nowrap ${
                todayDone
                  ? 'cursor-not-allowed bg-[#13261D] text-[#A3E635]'
                  : 'bg-[#A3E635] text-[#07110B] hover:bg-[#BEF264]'
              }`}
            >
              {todayDone ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Today Logged!</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  <span>Log Today (+25 Base pts)</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleRecover}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-800 bg-[#0E1B14] px-3.5 py-2.5 text-xs font-medium text-emerald-100 hover:border-[#A3E635] whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#A3E635]" />
              <span>Recover Missed Day ({streakShieldsRemaining} shield)</span>
            </button>
          </div>
        </div>
      </section>

      {/* Next Milestone + Mystery Box Tie-in */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
              <Calendar className="h-5 w-5 text-[#A3E635]" />
              <span>28-Day Daily Activity Calendar</span>
            </h3>
            <span className="font-mono text-xs text-emerald-200/70">Rolling 4 Weeks</span>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-2.5 sm:grid-cols-7">
            {streakCalendar.map((day, idx) => {
              const isToday = idx === streakCalendar.length - 1;
              return (
                <div
                  key={day.dateKey}
                  title={day.activitySummary || 'No eco-activity logged'}
                  className={`rounded-xl border p-2.5 text-center transition-colors ${
                    day.completed
                      ? 'border-[#A3E635]/50 bg-[#12261B]'
                      : isToday
                        ? 'border-amber-400/50 bg-amber-950/25'
                        : 'border-emerald-950 bg-[#08100C]'
                  }`}
                >
                  <p className="font-mono text-[11px] text-emerald-200/75">{day.label}</p>
                  <div className="mt-1.5 flex justify-center">
                    {day.completed ? (
                      <CheckCircle2 className="h-4 w-4 text-[#A3E635]" />
                    ) : (
                      <span className="h-4 w-4 rounded-full border border-emerald-900/80" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 rounded-xl border border-emerald-950 bg-[#08100C] p-4 text-xs text-emerald-100/80">
            <p className="flex items-center gap-2 font-semibold text-white">
              <Shield className="h-4 w-4 text-[#A3E635]" />
              <span>How Streak Recovery Works</span>
            </p>
            <p className="mt-1 leading-relaxed text-emerald-200/75">
              Missed a day? Use a Streak Recovery Shield (1 granted monthly on Starter/Plus,
              automatically refreshed on Green Elite) or complete an EcoQuiz + Challenge combo to
              restore continuity without losing progress toward your 30-day or 100-day milestone.
            </p>
          </div>
        </div>

        {/* 7 Milestone Timeline */}
        <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
              <Trophy className="h-5 w-5 text-[#A3E635]" />
              <span>Streak Milestones</span>
            </h3>
            <span className="font-mono text-xs text-[#A3E635] tabular-nums">
              {daysToNext === 0 ? 'Max reached!' : `${daysToNext}d to ${nextMilestone.days}d`}
            </span>
          </div>

          <ul className="mt-4 space-y-2.5">
            {STREAK_MILESTONES.map((m) => {
              const reached = currentUser.streakDays >= m.days;
              return (
                <li
                  key={m.days}
                  className={`flex items-start justify-between gap-3 rounded-xl border p-3 text-xs ${
                    reached
                      ? 'border-[#A3E635]/50 bg-[#12261B]'
                      : 'border-emerald-950 bg-[#08100C]'
                  }`}
                >
                  <div>
                    <p className="font-semibold text-white">
                      {m.days} Days · {m.title}
                    </p>
                    <p className="mt-0.5 text-emerald-200/75">{m.rewardSummary}</p>
                  </div>
                  {m.unlocksMysteryBox ? (
                    <button
                      type="button"
                      onClick={() => setActiveTab('rewards')}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#A3E635]/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#A3E635]"
                    >
                      <Gift className="h-3 w-3" />
                      <span>{reached ? 'Open Box' : 'Box Key'}</span>
                    </button>
                  ) : (
                    <span
                      className={`shrink-0 font-mono text-[11px] font-semibold ${
                        reached ? 'text-[#A3E635]' : 'text-emerald-200/50'
                      }`}
                    >
                      {reached ? 'UNLOCKED' : `${m.days}d`}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </div>
  );
}
