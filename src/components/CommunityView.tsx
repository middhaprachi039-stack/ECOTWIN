import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Database,
  Loader2,
  Lock,
  Plus,
  ShieldCheck,
  Unlock,
  Users,
  XCircle,
} from 'lucide-react';
import { useEcoTwin } from '../context/EcoTwinContext';
import type { Challenge } from '../types/ecotwin';
import { ProofMediaPreview } from './ProofMediaPreview';

export function CommunityView() {
  const {
    isCloudSynced,
    currentUser,
    neighborhoods,
    currentNeighborhood,
    submissions,
    userRole,
    setUserRole,
    reviewSubmission,
    createCommunityChallenge,
    updateNeighborhoodTarget,
    isFirebaseAdmin,
    seedingDemoData,
    lastSeedReport,
    runLoadDemoData,
    setAuthModalOpen,
  } = useEcoTwin();

  const [inspectedNeighborhoodId, setInspectedNeighborhoodId] = useState(currentNeighborhood.id);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [showNewChallengeForm, setShowNewChallengeForm] = useState(false);

  // Moderator Challenge Creation State
  const [newChallengeTitle, setNewChallengeTitle] = useState('');
  const [newChallengeCategory, setNewChallengeCategory] = useState<Challenge['category']>('Energy');
  const [newChallengeDesc, setNewChallengeDesc] = useState('');
  const [newChallengeTarget, setNewChallengeTarget] = useState('10');
  const [newChallengeCredits, setNewChallengeCredits] = useState('25');

  const inspected =
    neighborhoods.find((n) => n.id === inspectedNeighborhoodId) ?? currentNeighborhood;

  const progressPct = Math.min(
    100,
    Math.round((inspected.verifiedCo2SavedKg / inspected.monthlyTargetKg) * 100)
  );
  const perParticipantKg = (inspected.verifiedCo2SavedKg / inspected.activeParticipants).toFixed(1);

  const normalizedChartData = neighborhoods.map((n) => ({
    name: n.name.replace(' Eco-District', ''),
    perResident: Number((n.verifiedCo2SavedKg / n.activeParticipants).toFixed(1)),
    totalKg: n.verifiedCo2SavedKg,
    isCurrent: n.id === inspected.id,
  }));

  const pendingQueue = submissions.filter((s) => s.status === 'Pending');
  const reviewHistory = submissions.filter((s) => s.status !== 'Pending').slice(0, 8);

  const handleCreateChallenge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChallengeTitle.trim() || !newChallengeDesc.trim()) return;
    createCommunityChallenge({
      title: newChallengeTitle.trim(),
      category: newChallengeCategory,
      cadence: 'Community',
      description: newChallengeDesc.trim(),
      targetMetricLabel: 'actions logged',
      targetValue: Math.max(1, Number(newChallengeTarget) || 5),
      rewardCredits: Math.max(5, Number(newChallengeCredits) || 20),
      rewardPoints: 140,
    });
    setNewChallengeTitle('');
    setNewChallengeDesc('');
    setShowNewChallengeForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Neighborhood Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5">
        <div>
          <p className="text-xs font-semibold text-[#A3E635]">
            Community Carbon Dividend · Simulated Neighborhood Pools
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-white">
            {inspected.name}
          </h2>
          <p className="text-xs text-emerald-200/65">
            {inspected.cityArea} · {inspected.activeParticipants} active participants · Code{' '}
            {inspected.districtCode}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-emerald-900/70 bg-[#070D0A] p-1">
          {neighborhoods.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => setInspectedNeighborhoodId(n.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                n.id === inspected.id
                  ? 'bg-[#A3E635] text-[#07110B]'
                  : 'text-emerald-200/75 hover:text-white'
              }`}
            >
              {n.name}
            </button>
          ))}
        </div>
      </div>

      {/* Live Community Dashboard KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5">
          <p className="text-xs text-emerald-200/65">Verified Neighborhood Reduction</p>
          <p className="mt-1.5 font-mono text-3xl font-semibold text-[#A3E635] tabular-nums">
            {inspected.verifiedCo2SavedKg.toLocaleString()} kg
          </p>
          <p className="mt-1 text-xs text-emerald-200/60">
            Pending queue: {inspected.submittedPendingKg.toFixed(1)} kg CO₂e
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5">
          <p className="text-xs text-emerald-200/65">Normalized Fair Metric</p>
          <p className="mt-1.5 font-mono text-3xl font-semibold text-white tabular-nums">
            {perParticipantKg} kg
          </p>
          <p className="mt-1 text-xs text-emerald-200/60">
            Verified CO₂e avoided per active resident
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5">
          <p className="text-xs text-emerald-200/65">Active Participants</p>
          <p className="mt-1.5 font-mono text-3xl font-semibold text-white tabular-nums">
            {inspected.activeParticipants}
          </p>
          <p className="mt-1 text-xs text-emerald-200/60">Households in collective pool</p>
        </div>

        <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5">
          <p className="text-xs text-emerald-200/65">Current Reward Pool (Demo)</p>
          <p className="mt-1.5 font-mono text-3xl font-semibold text-emerald-300 tabular-nums">
            {inspected.rewardPoolCredits.toLocaleString()} cr
          </p>
          <p className="mt-1 text-xs text-emerald-200/60">Non-monetary community demo credits</p>
        </div>
      </div>

      {/* Collective Progress Meter & Milestones + Normalized Comparison Chart */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                Collective Target & Dividend Milestones
              </h3>
              <p className="text-xs text-emerald-200/65">
                {inspected.verifiedCo2SavedKg.toLocaleString()} /{' '}
                {inspected.monthlyTargetKg.toLocaleString()} kg CO₂e verified
              </p>
            </div>
            <span className="font-mono text-lg font-semibold text-[#A3E635] tabular-nums">
              {progressPct}%
            </span>
          </div>

          <div className="h-4 w-full overflow-hidden rounded-full bg-emerald-950">
            <div
              className="h-full rounded-full bg-[#A3E635] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="space-y-3 pt-2">
            {inspected.milestones.map((m) => (
              <div
                key={m.id}
                className={`flex items-start justify-between gap-4 rounded-xl border p-4 ${
                  m.unlocked
                    ? 'border-emerald-700/60 bg-[#0E1E16]'
                    : 'border-emerald-900/50 bg-[#070D0A]'
                }`}
              >
                <div className="flex items-start gap-3">
                  {m.unlocked ? (
                    <Unlock className="mt-0.5 h-4 w-4 shrink-0 text-[#A3E635]" />
                  ) : (
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-200/45" />
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-display text-sm font-semibold text-white">{m.title}</h4>
                      <span className="text-xs text-emerald-200/65">
                        · {m.unlocked ? 'Unlocked' : `Target: ${m.targetKg.toLocaleString()} kg`}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-emerald-100/70">
                      {m.description}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs font-semibold text-[#A3E635] tabular-nums whitespace-nowrap">
                  {m.rewardPoolCredits} cr
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Fair Normalized Comparison Chart */}
        <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6 lg:col-span-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#A3E635]">
            <Users className="h-4 w-4" />
            <span>Normalized Neighborhood Comparison</span>
          </div>
          <h3 className="mt-1 font-display text-lg font-semibold text-white">
            Verified kg CO₂e / Active Participant
          </h3>
          <p className="mt-1 text-xs text-emerald-200/65">
            Normalizing by active participant count keeps small and large neighborhoods competing fairly.
          </p>

          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={normalizedChartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(16, 185, 129, 0.12)" />
                <XAxis dataKey="name" stroke="#6EE7B7" fontSize={12} tickLine={false} />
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
                <Bar dataKey="perResident" name="kg CO₂e / resident" radius={[8, 8, 0, 0]}>
                  {normalizedChartData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={entry.isCurrent ? '#A3E635' : '#10B981'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Admin & Moderator Verification Console */}
      <div className="rounded-2xl border border-emerald-800/70 bg-[#0B1510] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-emerald-900/60 pb-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#A3E635]" />
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                Admin & GreenProof Verification Console
              </h3>
              <p className="text-xs text-emerald-200/65">
                Review submitted evidence, approve or reject claims, and manage community challenges.
              </p>
            </div>
          </div>

          {userRole !== 'moderator' ? (
            <button
              type="button"
              onClick={() => setUserRole('moderator')}
              className="rounded-xl bg-[#A3E635] px-4 py-2 text-xs font-semibold text-[#07110B] hover:bg-[#BEF264] whitespace-nowrap"
            >
              Switch to Moderator Mode
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowNewChallengeForm((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-700 bg-[#102118] px-3.5 py-2 text-xs font-semibold text-[#A3E635] hover:border-[#A3E635]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>New Challenge</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  updateNeighborhoodTarget(
                    inspected.id,
                    inspected.monthlyTargetKg,
                    inspected.rewardPoolCredits + 250
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-800 bg-[#070D0A] px-3.5 py-2 text-xs font-medium text-emerald-100 hover:border-[#A3E635]"
              >
                <Award className="h-3.5 w-3.5 text-[#A3E635]" />
                <span>+250 Pool Bonus</span>
              </button>
            </div>
          )}
        </div>

        {showNewChallengeForm && userRole === 'moderator' && (
          <form
            onSubmit={handleCreateChallenge}
            className="mt-4 grid gap-3 rounded-xl border border-emerald-800/60 bg-[#070D0A] p-4 sm:grid-cols-2"
          >
            <input
              type="text"
              placeholder="Challenge title (e.g. Weekend Solar Shift)"
              value={newChallengeTitle}
              onChange={(e) => setNewChallengeTitle(e.target.value)}
              className="rounded-lg border border-emerald-900 bg-[#0B1510] px-3 py-2 text-xs text-white"
            />
            <select
              value={newChallengeCategory}
              onChange={(e) => setNewChallengeCategory(e.target.value as Challenge['category'])}
              className="rounded-lg border border-emerald-900 bg-[#0B1510] px-3 py-2 text-xs text-white"
            >
              <option value="Energy">Energy</option>
              <option value="Mobility">Mobility</option>
              <option value="Habit">Habit</option>
              <option value="Community">Community</option>
            </select>
            <input
              type="text"
              placeholder="Challenge goal description"
              value={newChallengeDesc}
              onChange={(e) => setNewChallengeDesc(e.target.value)}
              className="rounded-lg border border-emerald-900 bg-[#0B1510] px-3 py-2 text-xs text-white sm:col-span-2"
            />
            <input
              type="number"
              placeholder="Target actions"
              value={newChallengeTarget}
              onChange={(e) => setNewChallengeTarget(e.target.value)}
              className="rounded-lg border border-emerald-900 bg-[#0B1510] px-3 py-2 font-mono text-xs text-white"
            />
            <div className="flex gap-2">
              <input
                type="number"
                placeholder="Reward credits"
                value={newChallengeCredits}
                onChange={(e) => setNewChallengeCredits(e.target.value)}
                className="flex-1 rounded-lg border border-emerald-900 bg-[#0B1510] px-3 py-2 font-mono text-xs text-white"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#A3E635] px-4 py-2 text-xs font-semibold text-[#07110B]"
              >
                Publish
              </button>
            </div>
          </form>
        )}

        {/* Pending Queue */}
        <div className="mt-5">
          <h4 className="text-xs font-semibold text-amber-300">
            Pending Evidence Queue ({pendingQueue.length})
          </h4>

          {pendingQueue.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-emerald-900/60 p-5 text-center text-xs text-emerald-200/60">
              All evidence submissions have been reviewed. Submit a utility bill or habit log in GreenProof to test live verification.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {pendingQueue.map((item) => {
                const isSelf = item.residentId === currentUser.id;
                const selfBlocked = isSelf && isCloudSynced && !isFirebaseAdmin;
                return (
                <div
                  key={item.id}
                  className="rounded-xl border border-emerald-900/60 bg-[#070D0A] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-200/65">
                        <span className="font-semibold text-white">{item.residentName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.evidenceTier.replace('_', '-')}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{item.periodKey}</span>
                        {item.assignedReviewerId && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[#A3E635]">
                              Peer ID: {item.assignedReviewerId}
                            </span>
                          </>
                        )}
                      </div>
                      <h5 className="mt-1 font-display text-sm font-semibold text-white">
                        {item.title}
                      </h5>
                      <p className="mt-1 text-xs text-emerald-100/75">{item.activitySummary}</p>
                    </div>

                    <div className="text-right">
                      <p className="font-mono text-base font-semibold text-[#A3E635] tabular-nums">
                        +{item.estimatedReductionKg} kg CO₂e
                      </p>
                      <p className="text-[11px] text-emerald-200/60">
                        {Math.round(item.estimatedReductionKg)} credits on approval
                      </p>
                    </div>
                  </div>

                  <ProofMediaPreview
                    attachmentName={item.attachmentName}
                    attachmentUrl={item.attachmentUrl}
                    attachmentMimeType={item.attachmentMimeType}
                    attachmentMediaKind={item.attachmentMediaKind}
                    attachmentSizeBytes={item.attachmentSizeBytes}
                  />

                  {userRole === 'moderator' ? (
                    <div className="mt-3 flex flex-col gap-2.5 border-t border-emerald-900/40 pt-3 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        placeholder={
                          selfBlocked
                            ? 'Self-approval disabled — waiting for assigned peer User ID'
                            : 'Optional moderator audit note...'
                        }
                        value={reviewNotes[item.id] ?? ''}
                        onChange={(e) =>
                          setReviewNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        className="flex-1 rounded-lg border border-emerald-900 bg-[#0B1510] px-3 py-2 text-xs text-white placeholder:text-emerald-200/35"
                      />
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={selfBlocked}
                          onClick={() =>
                            reviewSubmission(
                              item.id,
                              'Verified',
                              reviewNotes[item.id] || 'Document reviewed and verified against baseline.'
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#A3E635] px-3.5 py-2 text-xs font-semibold text-[#07110B] hover:bg-[#BEF264] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Approve & Verify</span>
                        </button>
                        <button
                          type="button"
                          disabled={selfBlocked}
                          onClick={() =>
                            reviewSubmission(
                              item.id,
                              'Rejected',
                              reviewNotes[item.id] || 'Evidence insufficient to confirm reduction.'
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-950/30 px-3.5 py-2 text-xs font-semibold text-red-200 hover:bg-red-950/60 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 flex items-center gap-2 border-t border-emerald-900/40 pt-2.5 text-xs text-amber-200/80">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Switch to Moderator Mode above or inspect in assigned Peer Inbox.</span>
                    </div>
                  )}
                </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Verification Audit History */}
        <div className="mt-6 border-t border-emerald-900/50 pt-5">
          <h4 className="text-xs font-semibold text-emerald-200/80">Recent Verification History</h4>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {reviewHistory.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-emerald-900/50 bg-[#070D0A] px-4 py-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-white">
                    {item.residentName} · {item.title}
                  </p>
                  <p className="truncate text-[11px] text-emerald-200/60">
                    {item.reviewedBy || 'Moderator'} · {item.reviewedAt}
                  </p>
                </div>
                <span
                  className={`font-mono font-semibold whitespace-nowrap ${
                    item.status === 'Verified' ? 'text-[#A3E635]' : 'text-red-300'
                  }`}
                >
                  {item.status === 'Verified' ? `+${item.creditsAwarded} cr` : 'Rejected'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Developer-Only Automated Firestore Seed Panel */}
        {(userRole === 'moderator' || isFirebaseAdmin) && (
          <div className="mt-6 border-t border-emerald-900/50 pt-5">
            <div className="flex flex-col gap-4 rounded-xl border border-emerald-800/70 bg-[#070D0A] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <Database className="mt-0.5 h-5 w-5 shrink-0 text-[#A3E635]" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-display text-sm font-semibold text-white">
                      Developer Tools · Automated Firestore Demo Seeder
                    </h4>
                    <span className="rounded bg-[#13261D] px-2 py-0.5 font-mono text-[11px] text-[#A3E635]">
                      isDemo: true · Idempotent
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-emerald-200/70">
                    Populates missing demo documents across <span className="font-mono">ai_knowledge_base</span>,{' '}
                    <span className="font-mono">rewards</span>, <span className="font-mono">quiz_questions</span>,{' '}
                    <span className="font-mono">quizzes</span>, <span className="font-mono">challenges</span>,{' '}
                    <span className="font-mono">memberships</span>, <span className="font-mono">neighborhoods</span>,{' '}
                    <span className="font-mono">users</span>, <span className="font-mono">emission_factors</span>, and{' '}
                    admin-only <span className="font-mono">quiz_answer_keys</span> without overwriting existing data.
                  </p>
                </div>
              </div>

              <button
                type="button"
                data-testid="load-demo-data-btn"
                disabled={seedingDemoData}
                onClick={() => void runLoadDemoData()}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#A3E635] px-4 py-2.5 text-xs font-semibold text-[#07110B] transition-colors hover:bg-[#BEF264] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
              >
                {seedingDemoData ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Database className="h-4 w-4" />
                )}
                <span>{seedingDemoData ? 'Seeding Firestore...' : 'Load Demo Data'}</span>
              </button>
            </div>

            {lastSeedReport && (
              <div
                className={`mt-3 rounded-xl border p-4 text-xs ${
                  lastSeedReport.ok
                    ? 'border-[#A3E635]/40 bg-[#0D1E15]'
                    : 'border-amber-500/40 bg-amber-950/25'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-white">
                    {lastSeedReport.ok ? (
                      <CheckCircle2 className="h-4 w-4 text-[#A3E635]" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-amber-400" />
                    )}
                    <span>
                      {lastSeedReport.ok
                        ? `Seed Complete · ${lastSeedReport.totalInserted} Inserted, ${lastSeedReport.totalSkipped} Existing Skipped`
                        : 'Seed Action Needs Attention'}
                    </span>
                  </div>

                  {lastSeedReport.requiresAdminSignIn && (
                    <button
                      type="button"
                      onClick={() => setAuthModalOpen(true)}
                      className="rounded-lg bg-[#A3E635] px-3 py-1.5 text-[11px] font-semibold text-[#07110B] hover:bg-[#BEF264]"
                    >
                      Sign in with Google Admin
                    </button>
                  )}
                </div>

                {lastSeedReport.errors.length > 0 && (
                  <ul className="mt-2 space-y-1 text-amber-200">
                    {lastSeedReport.errors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                )}

                {lastSeedReport.collections.length > 0 && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                    {lastSeedReport.collections.map((row) => (
                      <div
                        key={row.collection}
                        className="rounded-lg border border-emerald-900/60 bg-[#070D0A] px-3 py-2"
                      >
                        <p className="truncate font-mono text-[11px] text-emerald-300">
                          {row.collection}
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-white tabular-nums">
                          +{row.inserted} new · {row.skippedExisting} kept
                        </p>
                        {row.error && (
                          <p className="mt-0.5 text-[11px] text-red-300">{row.error}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
