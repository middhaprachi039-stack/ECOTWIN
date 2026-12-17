import React, { useState } from 'react';
import { Award, Check, Cloud, Copy, Database, MapPin, RotateCcw, ShieldCheck, Trash2, User } from 'lucide-react';
import { useEcoTwin } from '../context/EcoTwinContext';
import { GlobalLocationPicker } from './GlobalLocationPicker';

export function ProfileView() {
  const {
    isCloudSynced,
    isFirebaseAdmin,
    firebaseUser,
    signInWithGoogle,
    seedCloudDemoData,
    currentUser,
    currentNeighborhood,
    neighborhoods,
    ecoLevel,
    userRole,
    setUserRole,
    switchNeighborhood,
    selectGlobalLocation,
    detectedGlobalLocation,
    resetAccountToZero,
    resetDemoData,
    logout,
  } = useEcoTwin();
  const [copiedId, setCopiedId] = useState(false);

  const handleCopyId = () => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(currentUser.id);
    }
    setCopiedId(true);
    window.setTimeout(() => setCopiedId(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Identity & Neighborhood Settings */}
        <div className="space-y-5 rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#A3E635]/15 font-mono text-lg font-semibold text-[#A3E635]">
                {currentUser.avatarInitials}
              </div>
              <div>
                <h2 className="font-display text-2xl font-semibold text-white">
                  {currentUser.name}
                </h2>
                <p className="text-xs text-emerald-200/70">
                  {firebaseUser?.email || currentUser.email || 'Local Zero-Start Session'} ·{' '}
                  {isCloudSynced ? 'Synced with Cloud Firestore' : 'Local Session'}
                </p>
                <div className="mt-1.5 flex items-center gap-2 text-xs">
                  <span className="text-emerald-200/60">User ID:</span>
                  <code className="rounded bg-[#070D0A] px-2 py-0.5 font-mono text-[11px] text-[#A3E635]">
                    {currentUser.id}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    className="inline-flex items-center gap-1 rounded border border-emerald-800 bg-[#070D0A] px-2 py-0.5 text-[11px] text-emerald-200 hover:border-[#A3E635]"
                  >
                    {copiedId ? <Check className="h-3 w-3 text-[#A3E635]" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedId ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            </div>

            {!isCloudSynced && (
              <button
                type="button"
                onClick={() => void signInWithGoogle(currentNeighborhood.id, detectedGlobalLocation)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#A3E635] px-4 py-2 text-xs font-semibold text-[#07110B] hover:bg-[#BEF264]"
              >
                <Cloud className="h-3.5 w-3.5" />
                <span>Connect Google &amp; Firestore</span>
              </button>
            )}
          </div>

          <div className="grid gap-4 border-t border-emerald-900/50 pt-5 sm:grid-cols-2">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-emerald-200/80">
                <MapPin className="h-3.5 w-3.5 text-[#A3E635]" />
                <span>Assigned City / Neighborhood Pool</span>
              </label>
              <select
                value={currentNeighborhood.id}
                onChange={(e) => switchNeighborhood(e.target.value)}
                className="mt-2 w-full rounded-xl border border-emerald-900/70 bg-[#070D0A] px-3.5 py-2.5 text-sm text-white focus:border-[#A3E635] focus:outline-none"
              >
                {neighborhoods.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name} ({n.cityArea})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-emerald-200/80">
                <ShieldCheck className="h-3.5 w-3.5 text-[#A3E635]" />
                <span>Workspace Role</span>
              </label>
              <div className="mt-2 flex rounded-xl border border-emerald-900/70 bg-[#070D0A] p-1">
                <button
                  type="button"
                  onClick={() => setUserRole('resident')}
                  className={`flex-1 rounded-lg py-2 text-xs font-medium transition-colors ${
                    userRole === 'resident'
                      ? 'bg-[#A3E635] text-[#07110B]'
                      : 'text-emerald-200/70 hover:text-white'
                  }`}
                >
                  Resident
                </button>
                <button
                  type="button"
                  onClick={() => setUserRole('moderator')}
                  className={`flex-1 rounded-lg py-2 text-xs font-medium transition-colors ${
                    userRole === 'moderator'
                      ? 'bg-[#A3E635] text-[#07110B]'
                      : 'text-emerald-200/70 hover:text-white'
                  }`}
                >
                  Moderator
                </button>
              </div>
            </div>
          </div>

          <GlobalLocationPicker
            selectedLocation={detectedGlobalLocation}
            onSelect={async (loc) => {
              await selectGlobalLocation(loc);
            }}
            title="Global Location & GPS Pool Selector (Any Country / City)"
          />

          <div className="flex flex-wrap items-center gap-3 border-t border-emerald-900/50 pt-5">
            {isFirebaseAdmin && (
              <button
                type="button"
                onClick={() => void seedCloudDemoData()}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-700 bg-[#10241A] px-4 py-2.5 text-xs font-semibold text-[#A3E635] hover:border-[#A3E635]"
              >
                <Database className="h-3.5 w-3.5" />
                <span>Seed Demo Pools to Firestore</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void resetAccountToZero()}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-700/70 bg-amber-950/25 px-4 py-2.5 text-xs font-semibold text-amber-200 hover:border-amber-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Reset My Account to Zero</span>
            </button>

            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-800/80 bg-[#101F18] px-4 py-2.5 text-xs font-semibold text-emerald-100 hover:border-[#A3E635]/60"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#A3E635]" />
              <span>Load Demo Showcase Data</span>
            </button>

            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-2 rounded-xl border border-red-900/60 bg-red-950/20 px-4 py-2.5 text-xs font-semibold text-red-200 hover:bg-red-950/40"
            >
              <User className="h-3.5 w-3.5" />
              <span>Sign Out to Landing</span>
            </button>
          </div>
        </div>

        {/* Eco Level & Earned Badges */}
        <div className="space-y-5 rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6 lg:col-span-5">
          <div>
            <p className="text-xs font-semibold text-[#A3E635]">Eco Progression</p>
            <h3 className="mt-1 font-display text-xl font-semibold text-white">
              Level {ecoLevel.level} · {ecoLevel.title}
            </h3>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-emerald-950">
              <div
                className="h-full rounded-full bg-[#A3E635]"
                style={{ width: `${ecoLevel.progressPct}%` }}
              />
            </div>
            <p className="mt-2 font-mono text-xs text-emerald-200/70 tabular-nums">
              {currentUser.ecoPoints} / {ecoLevel.nextThreshold} EcoPoints to next tier
            </p>
          </div>

          <div className="border-t border-emerald-900/50 pt-4">
            <h4 className="flex items-center gap-2 text-xs font-semibold text-emerald-200/80">
              <Award className="h-4 w-4 text-[#A3E635]" />
              <span>Unlocked Badges ({currentUser.badges.length})</span>
            </h4>
            <div className="mt-3 grid gap-2.5">
              {currentUser.badges.length === 0 ? (
                <p className="rounded-xl border border-dashed border-emerald-900/60 bg-[#070D0A]/60 px-4 py-4 text-xs text-emerald-200/60">
                  No badges unlocked yet — enter your footprint data or complete challenges to earn your first badge.
                </p>
              ) : (
                currentUser.badges.map((badge) => (
                  <div
                    key={badge}
                    className="flex items-center justify-between rounded-xl border border-emerald-900/60 bg-[#070D0A] px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-medium text-white">{badge}</span>
                    <span className="text-emerald-300/80">Unlocked</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
