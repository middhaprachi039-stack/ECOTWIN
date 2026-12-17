import { CheckCircle2, Flame, Trophy } from 'lucide-react';
import { useEcoTwin } from '../context/EcoTwinContext';

export function ChallengesView() {
  const { challenges, currentUser, ecoLevel, joinChallenge, logChallengeProgress } = useEcoTwin();

  return (
    <div className="space-y-6">
      {/* Gamification Summary Header */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5">
          <div className="flex items-center justify-between text-xs text-emerald-200/65">
            <span>Current Eco Level</span>
            <Trophy className="h-4 w-4 text-[#A3E635]" />
          </div>
          <p className="mt-1.5 font-display text-2xl font-semibold text-white">
            Level {ecoLevel.level} · {ecoLevel.title}
          </p>
          <p className="mt-1 font-mono text-xs text-emerald-200/70 tabular-nums">
            {currentUser.ecoPoints} / {ecoLevel.nextThreshold} EcoPoints
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5">
          <div className="flex items-center justify-between text-xs text-emerald-200/65">
            <span>Active Reduction Streak</span>
            <Flame className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-1.5 font-mono text-3xl font-semibold text-white tabular-nums">
            {currentUser.streakDays} days
          </p>
          <p className="mt-1 text-xs text-emerald-200/60">Consecutive verified or logged habit days</p>
        </div>

        <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5">
          <p className="text-xs text-emerald-200/65">Badges Unlocked</p>
          <p className="mt-1.5 font-mono text-3xl font-semibold text-[#A3E635] tabular-nums">
            {currentUser.badges.length}
          </p>
          <p className="mt-1 truncate text-xs text-emerald-100/75">
            {currentUser.badges.length > 0 ? currentUser.badges.join(' · ') : 'No badges earned yet'}
          </p>
        </div>
      </div>

      {/* Challenge Cards */}
      <div className="grid gap-5 md:grid-cols-2">
        {challenges.map((ch) => {
          const pct = Math.min(100, Math.round((ch.currentProgress / ch.targetValue) * 100));
          return (
            <div
              key={ch.id}
              className="flex flex-col justify-between rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-emerald-200/65">
                  <span>
                    {ch.cadence} · {ch.category} · {ch.participantsCount} neighbors joined
                  </span>
                  <span className="font-mono">{ch.endsInLabel}</span>
                </div>

                <h3 className="mt-2 font-display text-xl font-semibold text-white">{ch.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-emerald-100/75">{ch.description}</p>

                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-emerald-200/75">
                      Progress: {ch.currentProgress} / {ch.targetValue} {ch.targetMetricLabel}
                    </span>
                    <span className="font-mono font-semibold text-[#A3E635] tabular-nums">
                      {pct}%
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-emerald-950">
                    <div
                      className="h-full rounded-full bg-[#A3E635] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-emerald-900/45 pt-4">
                <span className="font-mono text-xs text-emerald-200/80 tabular-nums">
                  Reward: +{ch.rewardCredits} demo cr · +{ch.rewardPoints} pts
                </span>

                {ch.completed ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A3E635]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Completed</span>
                  </span>
                ) : !ch.joined ? (
                  <button
                    type="button"
                    onClick={() => joinChallenge(ch.id)}
                    className="rounded-xl bg-[#A3E635] px-4 py-2 text-xs font-semibold text-[#07110B] hover:bg-[#BEF264] whitespace-nowrap"
                  >
                    Join Challenge
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => logChallengeProgress(ch.id, 1)}
                    className="rounded-xl border border-[#A3E635]/60 bg-[#10241A] px-4 py-2 text-xs font-semibold text-[#A3E635] hover:bg-[#A3E635] hover:text-[#07110B] transition-colors whitespace-nowrap"
                  >
                    Log +1 {ch.targetMetricLabel.replace(/s$/, '')}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
