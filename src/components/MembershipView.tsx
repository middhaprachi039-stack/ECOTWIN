import { CheckCircle2, Crown, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import { useEcoTwin } from '../context/EcoTwinContext';

export function MembershipView() {
  const {
    currentUser,
    membershipTier,
    membershipHistory,
    upgradeMembership,
    pushNotification,
    catalogMemberships,
  } = useEcoTwin();

  const currentTierObj =
    catalogMemberships.find((t) => t.id === membershipTier) ?? catalogMemberships[0];

  const nextTierObj =
    membershipTier === 'starter'
      ? catalogMemberships[1]
      : membershipTier === 'plus'
        ? catalogMemberships[2]
        : null;

  const co2ProgressPct = nextTierObj
    ? Math.min(
        100,
        Math.round((currentUser.verifiedCo2SavedKg / nextTierObj.verifiedKgRequired) * 100)
      )
    : 100;

  const streakProgressPct = nextTierObj
    ? Math.min(100, Math.round((currentUser.streakDays / nextTierObj.streakRequired) * 100))
    : 100;

  const handleAction = (tierId: 'starter' | 'plus' | 'elite', method: 'earned' | 'demo_preview') => {
    const res = upgradeMembership(tierId, method);
    if (!res.ok && res.error) {
      pushNotification({
        kind: 'warning',
        title: 'Qualification Needed',
        detail: res.error,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[#A3E635]">
              ECOTWIN GREEN MEMBERSHIP
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
              Current Tier: {currentTierObj.name}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-emerald-100/75">
              {currentTierObj.tagline}. Earn higher membership tiers free through verified
              sustainability milestones, or preview enhanced perks in demo mode.
            </p>
          </div>

          <div className="rounded-2xl border border-[#A3E635]/40 bg-[#102118] px-5 py-4">
            <p className="font-mono text-xs text-emerald-200/70">Active Quiz & Streak Bonus</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#A3E635] tabular-nums">
              +{currentTierObj.pointsBonusPct}% Bonus Points
            </p>
            <p className="mt-1 text-xs text-emerald-200/70">
              Gift cap: {currentTierObj.monthlyGiftLimit} pts/day
            </p>
          </div>
        </div>

        {/* Non-gating Assurance */}
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-900/70 bg-[#08100C] p-3.5 text-xs text-emerald-100/80">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#A3E635]" />
          <p>
            <strong>Fair Access Guarantee:</strong> Core carbon tracking, AI bill extraction,
            GreenProof submissions, EcoQuizzes, and eco-point rewards are never locked behind paid
            membership. Green Plus and Green Elite reward sustained climate action and optional
            bonus perks.
          </p>
        </div>
      </section>

      {/* Progress to Next Tier */}
      {nextTierObj && (
        <section className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
              <TrendingUp className="h-5 w-5 text-[#A3E635]" />
              <span>Path to Earn {nextTierObj.name} Free</span>
            </h3>
            <span className="font-mono text-xs text-[#A3E635]">{nextTierObj.earnCriteriaLabel}</span>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-950 bg-[#08100C] p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-emerald-200/75">Verified CO₂e Saved</span>
                <span className="font-mono font-semibold text-white tabular-nums">
                  {currentUser.verifiedCo2SavedKg} / {nextTierObj.verifiedKgRequired} kg
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-emerald-950">
                <div
                  className="h-full rounded-full bg-[#A3E635]"
                  style={{ width: `${co2ProgressPct}%` }}
                />
              </div>
            </div>

            <div className="rounded-xl border border-emerald-950 bg-[#08100C] p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-emerald-200/75">Continuous Eco-Streak</span>
                <span className="font-mono font-semibold text-white tabular-nums">
                  {currentUser.streakDays} / {nextTierObj.streakRequired} days
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-emerald-950">
                <div
                  className="h-full rounded-full bg-[#A3E635]"
                  style={{ width: `${streakProgressPct}%` }}
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3-Tier Comparison */}
      <section className="grid gap-5 lg:grid-cols-3">
        {catalogMemberships.map((tier) => {
          const isCurrent = membershipTier === tier.id;
          const qualifiesEarned =
            currentUser.verifiedCo2SavedKg >= tier.verifiedKgRequired &&
            currentUser.streakDays >= tier.streakRequired;

          return (
            <article
              key={tier.id}
              className={`flex flex-col justify-between rounded-2xl border p-6 ${
                isCurrent
                  ? 'border-[#A3E635] bg-[#102218]'
                  : 'border-emerald-900/60 bg-[#0B1510]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold tracking-wider text-[#A3E635]">
                    {tier.name}
                  </span>
                  {isCurrent && (
                    <span className="font-mono text-xs font-semibold text-white">ACTIVE TIER</span>
                  )}
                </div>
                <p className="mt-2 font-display text-lg font-bold text-white">
                  {tier.demoPreviewCostLabel}
                </p>
                <p className="mt-1 text-xs text-emerald-200/70">{tier.earnCriteriaLabel}</p>

                <ul className="mt-5 space-y-2.5 border-t border-emerald-950 pt-4 text-xs text-emerald-100/85">
                  {tier.benefits.map((b, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#A3E635]" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 space-y-2 border-t border-emerald-950 pt-4">
                {isCurrent ? (
                  <div className="flex items-center justify-center gap-2 rounded-xl bg-[#173526] py-2.5 text-xs font-semibold text-[#A3E635]">
                    <Crown className="h-4 w-4" />
                    <span>Currently Active</span>
                  </div>
                ) : tier.id === 'starter' ? (
                  <button
                    type="button"
                    onClick={() => handleAction('starter', 'earned')}
                    className="w-full rounded-xl border border-emerald-800 py-2.5 text-xs font-semibold text-emerald-200 hover:text-white"
                  >
                    Switch to Free Starter
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={!qualifiesEarned}
                      onClick={() => handleAction(tier.id, 'earned')}
                      className={`w-full rounded-xl py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        qualifiesEarned
                          ? 'bg-[#A3E635] text-[#07110B] hover:bg-[#BEF264]'
                          : 'cursor-not-allowed border border-emerald-900 text-emerald-200/45'
                      }`}
                    >
                      {qualifiesEarned
                        ? `Claim ${tier.name} Free (Earned!)`
                        : `Need ${tier.verifiedKgRequired} kg & ${tier.streakRequired}d streak`}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction(tier.id, 'demo_preview')}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-800/80 bg-[#08100C] py-2 text-xs font-medium text-emerald-100 hover:border-[#A3E635] whitespace-nowrap"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#A3E635]" />
                      <span>Activate Demo Preview (No Billing)</span>
                    </button>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </section>

      {/* Membership History */}
      <section className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6">
        <h3 className="font-display text-lg font-semibold text-white">
          Membership History & Renewal Status
        </h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-emerald-950 text-emerald-200/60">
                <th className="py-2.5 pr-4 font-medium">Tier</th>
                <th className="py-2.5 pr-4 font-medium">Activation Method</th>
                <th className="py-2.5 pr-4 font-medium">Renewal & Validity</th>
                <th className="py-2.5 font-medium">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-950/70">
              {membershipHistory.map((m) => (
                <tr key={m.id} className="text-emerald-100/85">
                  <td className="py-3 pr-4 font-mono font-semibold text-[#A3E635]">{m.tierName}</td>
                  <td className="py-3 pr-4">{m.method}</td>
                  <td className="py-3 pr-4 text-emerald-200/75">{m.renewalNote}</td>
                  <td className="py-3 font-mono text-emerald-200/60">{m.timestamp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
