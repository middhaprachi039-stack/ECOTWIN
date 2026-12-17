import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Bot, Leaf, ShieldCheck, Target } from 'lucide-react';
import { useEcoTwin } from '../context/EcoTwinContext';

export function OverviewView() {
  const {
    currentUser,
    currentNeighborhood,
    ecoLevel,
    carbonBreakdown,
    simulationResult,
    weeklyTrend,
    submissions,
    setActiveTab,
  } = useEcoTwin();

  const neighborhoodPct = Math.min(
    100,
    Math.round((currentNeighborhood.verifiedCo2SavedKg / currentNeighborhood.monthlyTargetKg) * 100)
  );
  const remainingToTargetKg = Math.max(
    0,
    Math.round((currentNeighborhood.monthlyTargetKg - currentNeighborhood.verifiedCo2SavedKg) * 10) / 10
  );
  const contributionSharePct =
    currentNeighborhood.verifiedCo2SavedKg > 0
      ? ((currentUser.verifiedCo2SavedKg / currentNeighborhood.verifiedCo2SavedKg) * 100).toFixed(1)
      : '0.0';

  const pendingUserKg = submissions
    .filter((s) => s.residentId === currentUser.id && s.status === 'Pending')
    .reduce((sum, s) => sum + s.estimatedReductionKg, 0);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium text-emerald-200/65">
            {currentNeighborhood.name} · Simulated Resident Snapshot
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-white">
            Welcome back, {currentUser.name}
          </h2>
          <p className="mt-1 text-sm text-emerald-100/75">
            Level {ecoLevel.level} {ecoLevel.title} · {currentUser.streakDays}-day reduction streak
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('footprint')}
            className="rounded-xl border border-emerald-800/70 bg-[#101F18] px-4 py-2.5 text-xs font-semibold text-emerald-100 transition-colors hover:border-[#A3E635]/60 hover:text-white whitespace-nowrap"
          >
            Analyze Utility Bill
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('greenproof')}
            className="rounded-xl bg-[#A3E635] px-4 py-2.5 text-xs font-semibold text-[#07110B] transition-colors hover:bg-[#BEF264] whitespace-nowrap"
          >
            Submit GreenProof
          </button>
        </div>
      </div>

      {/* 4 Primary Overview KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* 1. Carbon footprint score */}
        <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5">
          <div className="flex items-center justify-between text-xs text-emerald-200/65">
            <span>Monthly Carbon Footprint</span>
            <Leaf className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold text-white tabular-nums">
            {carbonBreakdown.totalMonthlyKg.toFixed(1)}{' '}
            <span className="text-sm font-normal text-emerald-200/65">kg CO₂e</span>
          </p>
          <p className="mt-2 text-xs text-emerald-200/70">
            Top source: <span className="font-medium text-white">{carbonBreakdown.biggestSource}</span> ·{' '}
            {carbonBreakdown.annualizedTonnes} t/yr
          </p>
        </div>

        {/* 2. CO2 saved this month */}
        <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5">
          <div className="flex items-center justify-between text-xs text-emerald-200/65">
            <span>Verified CO₂ Saved</span>
            <ShieldCheck className="h-4 w-4 text-[#A3E635]" />
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#A3E635] tabular-nums">
            {currentUser.verifiedCo2SavedKg.toFixed(1)}{' '}
            <span className="text-sm font-normal text-emerald-200/65">kg CO₂e</span>
          </p>
          <p className="mt-2 text-xs text-emerald-200/70">
            Pending review: <span className="font-mono tabular-nums">{pendingUserKg.toFixed(1)} kg</span>
          </p>
        </div>

        {/* 3. Green credits */}
        <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5">
          <div className="flex items-center justify-between text-xs text-emerald-200/65">
            <span>GreenProof Credits (Demo)</span>
            <span className="font-mono text-xs text-emerald-300">Lvl {ecoLevel.level}</span>
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold text-white tabular-nums">
            {currentUser.greenCredits}{' '}
            <span className="text-sm font-normal text-emerald-200/65">credits</span>
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-emerald-950">
              <div
                className="h-full rounded-full bg-[#A3E635]"
                style={{ width: `${ecoLevel.progressPct}%` }}
              />
            </div>
            <span className="font-mono text-[11px] text-emerald-200/65 tabular-nums">
              {currentUser.ecoPoints}/{ecoLevel.nextThreshold} pts
            </span>
          </div>
        </div>

        {/* 4. Community contribution */}
        <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5">
          <div className="flex items-center justify-between text-xs text-emerald-200/65">
            <span>Community Contribution</span>
            <Target className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold text-white tabular-nums">
            {contributionSharePct}%
          </p>
          <p className="mt-2 text-xs text-emerald-200/70">
            of {currentNeighborhood.name}’s verified {currentNeighborhood.verifiedCo2SavedKg.toLocaleString()} kg
          </p>
        </div>
      </div>

      {/* Main Split: 5. Weekly Trend Graph + 6. Personalized AI Recommendation + 7. Next Community Milestone */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* 5. Weekly Carbon Trend Graph */}
        <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                Weekly Carbon & Reduction Trend
              </h3>
              <p className="text-xs text-emerald-200/60">
                Estimated weekly emissions (kg CO₂e) vs verified savings
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-emerald-200/75">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-400" />
                Footprint
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#A3E635]" />
                Verified Saved
              </span>
            </div>
          </div>

          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyTrend} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="footprintFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="savedFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#A3E635" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#A3E635" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(16, 185, 129, 0.12)" />
                <XAxis dataKey="week" stroke="#6EE7B7" fontSize={12} tickLine={false} />
                <YAxis stroke="#6EE7B7" fontSize={12} tickLine={false} unit=" kg" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0A1510',
                    borderColor: 'rgba(163, 230, 53, 0.25)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#ECFDF5',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="footprintKg"
                  name="Weekly Footprint (kg)"
                  stroke="#10B981"
                  strokeWidth={2}
                  fill="url(#footprintFill)"
                />
                <Area
                  type="monotone"
                  dataKey="verifiedSavedKg"
                  name="Verified Saved (kg)"
                  stroke="#A3E635"
                  strokeWidth={2}
                  fill="url(#savedFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Column: 6. Personalized AI Recommendation + 7. Next Community Milestone */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          {/* 6. Personalized AI Recommendation */}
          <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#A3E635]">
                <Bot className="h-4 w-4" />
                <span>Personalized EcoTwin Insight</span>
              </div>
              <span className="text-xs text-emerald-200/55">Based on current profile</span>
            </div>

            {carbonBreakdown.totalMonthlyKg === 0 ? (
              <>
                <p className="mt-3 text-sm leading-relaxed text-emerald-50">
                  Your carbon twin starts at <span className="font-mono font-semibold text-[#A3E635]">0.0 kg CO₂e</span>. Enter your monthly electricity, commute distance, or upload a utility bill in My Carbon Footprint to start calculating real savings.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('footprint')}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#A3E635] hover:underline"
                >
                  <span>Enter Your Footprint Data Now</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </>
            ) : (
              <>
                <p className="mt-3 text-sm leading-relaxed text-emerald-50">
                  Your highest source is{' '}
                  <span className="font-semibold text-white">{carbonBreakdown.biggestSource}</span> (
                  <span className="font-mono text-[#A3E635] tabular-nums">
                    {carbonBreakdown.biggestSource === 'Electricity'
                      ? `${carbonBreakdown.electricityKg.toFixed(1)} kg`
                      : `${carbonBreakdown.carKg.toFixed(1)} kg`}
                  </span>
                  /mo). Shifting 3 short weekly car errands to transit plus trimming 20% electricity saves{' '}
                  <span className="font-mono font-semibold text-[#A3E635] tabular-nums">
                    {simulationResult.monthlyCo2SavedKg.toFixed(1)} kg CO₂e
                  </span>{' '}
                  and ~${simulationResult.estimatedMonthlyUsdSaved.toFixed(0)}/mo.
                </p>

                <button
                  type="button"
                  onClick={() => setActiveTab('ecotwin')}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#A3E635] hover:underline"
                >
                  <span>Open EcoTwin Before vs After Simulator</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>

          {/* 7. Next Community Milestone */}
          <div className="flex-1 rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-300">
                Next Community Milestone
              </span>
              <span className="font-mono text-xs text-[#A3E635] tabular-nums">
                {neighborhoodPct}% reached
              </span>
            </div>

            <h3 className="mt-2 font-display text-lg font-semibold text-white">
              {currentNeighborhood.name} Carbon Dividend
            </h3>

            <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-emerald-950">
              <div
                className="h-full rounded-full bg-[#A3E635] transition-all duration-300"
                style={{ width: `${neighborhoodPct}%` }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-emerald-200/75">
              <span className="font-mono tabular-nums">
                {currentNeighborhood.verifiedCo2SavedKg.toLocaleString()} /{' '}
                {currentNeighborhood.monthlyTargetKg.toLocaleString()} kg verified
              </span>
              <span className="font-mono text-[#A3E635] tabular-nums">
                {currentNeighborhood.rewardPoolCredits.toLocaleString()} cr pool
              </span>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-emerald-100/70">
              {remainingToTargetKg > 0
                ? `${remainingToTargetKg.toFixed(1)} kg more verified neighborhood reduction unlocks the ${currentNeighborhood.rewardPoolCredits.toLocaleString()} Demo Credit dividend pool.`
                : 'Target achieved! The collective dividend pool has unlocked for verified participants.'}
            </p>

            <button
              type="button"
              onClick={() => setActiveTab('community')}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:text-[#A3E635] hover:underline"
            >
              <span>View Community Dividend Meter</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Rewards, Quiz, Membership & Streak Quick-Launch Bar */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setActiveTab('rewards')}
          className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-4 text-left transition-colors hover:border-[#A3E635]/60"
        >
          <p className="font-mono text-xs text-[#A3E635]">GREEN REWARDS HUB</p>
          <p className="mt-1 font-display text-base font-semibold text-white">
            {currentUser.ecoPoints.toLocaleString()} EcoPoints Ready
          </p>
          <p className="mt-1 text-xs text-emerald-200/70">
            Browse Marketplace, Lucky Draw & Mystery Box →
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('quiz')}
          className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-4 text-left transition-colors hover:border-[#A3E635]/60"
        >
          <p className="font-mono text-xs text-[#A3E635]">ECOQUIZ ARENA</p>
          <p className="mt-1 font-display text-base font-semibold text-white">
            Weekly & Annual Quizzes
          </p>
          <p className="mt-1 text-xs text-emerald-200/70">
            Free entry with active 2x Weekend Multiplier →
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('membership')}
          className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-4 text-left transition-colors hover:border-[#A3E635]/60"
        >
          <p className="font-mono text-xs text-[#A3E635]">GREEN MEMBERSHIP</p>
          <p className="mt-1 font-display text-base font-semibold text-white">
            Earn Plus & Elite Free
          </p>
          <p className="mt-1 text-xs text-emerald-200/70">
            Check tier perks & verified progress →
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('streaks')}
          className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-4 text-left transition-colors hover:border-[#A3E635]/60"
        >
          <p className="font-mono text-xs text-[#A3E635]">ECO-STREAKS</p>
          <p className="mt-1 font-display text-base font-semibold text-white">
            {currentUser.streakDays}-Day Habit Streak
          </p>
          <p className="mt-1 text-xs text-emerald-200/70">
            Log today & view 28-day activity calendar →
          </p>
        </button>
      </div>
    </div>
  );
}
