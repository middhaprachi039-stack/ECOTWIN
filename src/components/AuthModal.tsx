import { useState } from 'react';
import { X, ArrowRight, Cloud, Loader2, ShieldCheck, UserCheck, Sparkles } from 'lucide-react';
import { useEcoTwin, type GlobalLocationInput } from '../context/EcoTwinContext';
import { GlobalLocationPicker } from './GlobalLocationPicker';

export function AuthModal() {
  const {
    authModalOpen,
    setAuthModalOpen,
    neighborhoods,
    signInWithGoogle,
    loginDemo,
    loginFreshZero,
    startGuidedDemo,
    detectedGlobalLocation,
  } = useEcoTwin();

  const [mode, setMode] = useState<'google' | 'demo'>('google');
  const [neighborhoodId, setNeighborhoodId] = useState(neighborhoods[0]?.id ?? 'indiranagar-blr');
  const [selectedGlobalLoc, setSelectedGlobalLoc] = useState<GlobalLocationInput | null>(null);
  const [freshName, setFreshName] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const activeGlobalLocation = selectedGlobalLoc ?? detectedGlobalLocation ?? null;

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    setAuthError(null);
    const res = await signInWithGoogle(neighborhoodId, activeGlobalLocation);
    setSigningIn(false);
    if (!res.ok) {
      setAuthError(res.error || 'Google sign-in could not be completed.');
    }
  };

  const handleFreshZeroStart = () => {
    loginFreshZero(
      neighborhoodId,
      activeGlobalLocation,
      freshName.trim() || 'New Resident'
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="my-4 w-full max-w-xl rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#A3E635]">
              ECOTWIN Access · Starts Clean at Zero Level
            </p>
            <h2 id="auth-modal-title" className="mt-1 text-2xl font-semibold text-white">
              Join Your Global Carbon Pool
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            className="rounded-lg p-2 text-emerald-200/70 transition-colors hover:bg-emerald-950 hover:text-white focus-visible:outline-2 focus-visible:outline-[#A3E635]"
            aria-label="Close sign in dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 flex items-center gap-1 rounded-xl border border-emerald-900/50 bg-[#070D0A] p-1">
          <button
            type="button"
            onClick={() => setMode('google')}
            className={`flex-1 rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
              mode === 'google'
                ? 'bg-[#13221B] text-[#A3E635]'
                : 'text-emerald-200/70 hover:text-white'
            }`}
          >
            New / Cloud Account (Zero Start)
          </button>
          <button
            type="button"
            onClick={() => setMode('demo')}
            className={`flex-1 rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
              mode === 'demo'
                ? 'bg-[#13221B] text-[#A3E635]'
                : 'text-emerald-200/70 hover:text-white'
            }`}
          >
            Instant Demo Mode
          </button>
        </div>

        {mode === 'google' ? (
          <div className="mt-5 space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-emerald-900/60 bg-[#070D0A] p-3.5 text-xs leading-relaxed text-emerald-100/80">
              <Cloud className="mt-0.5 h-4 w-4 shrink-0 text-[#A3E635]" />
              <span>
                Every new account begins at <strong className="text-white">0.0 kg CO₂e, 0 EcoPoints, and 0 Credits</strong>. Metrics calculate and grow only after you enter your own electricity, transport, or bill data.
              </span>
            </div>

            <GlobalLocationPicker
              compact
              selectedLocation={activeGlobalLocation}
              onSelect={(loc) => {
                setSelectedGlobalLoc(loc);
                if (loc.id) setNeighborhoodId(loc.id);
              }}
              title="Pick Any City Worldwide or Detect GPS"
            />

            {!activeGlobalLocation && (
              <div>
                <label
                  htmlFor="google-neighborhood"
                  className="block text-xs font-medium text-emerald-200/80"
                >
                  Or Select Pre-Configured Community Pool
                </label>
                <select
                  id="google-neighborhood"
                  value={neighborhoodId}
                  onChange={(e) => setNeighborhoodId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-emerald-900/70 bg-[#070D0A] px-4 py-2.5 text-sm text-white focus:border-[#A3E635] focus:outline-none"
                >
                  {neighborhoods.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.name} ({n.cityArea})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {authError && (
              <p className="rounded-lg border border-red-500/40 bg-red-950/40 px-3 py-2 text-xs text-red-200">
                {authError}
              </p>
            )}

            <button
              type="button"
              disabled={signingIn}
              onClick={() => void handleGoogleLogin()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#A3E635] px-5 py-3 text-sm font-semibold text-[#07110B] transition-colors hover:bg-[#BEF264] disabled:opacity-60 whitespace-nowrap"
            >
              {signingIn ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowRight className="h-4 w-4" />
              )}
              <span>{signingIn ? 'Signing in...' : 'Continue with Google (Starts at 0)'}</span>
            </button>

            <div className="rounded-xl border border-emerald-900/50 bg-[#070D0A] p-3.5 space-y-2.5">
              <p className="text-[11px] font-medium text-emerald-200/75">
                Or start locally without Google Sign-In (all counters at 0):
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={freshName}
                  onChange={(e) => setFreshName(e.target.value)}
                  placeholder="Your display name (optional)"
                  className="flex-1 rounded-xl border border-emerald-900/70 bg-[#0B1510] px-3.5 py-2 text-xs text-white placeholder:text-emerald-200/40 focus:border-[#A3E635] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleFreshZeroStart}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-700 bg-[#102218] px-4 py-2 text-xs font-semibold text-[#A3E635] hover:border-[#A3E635] whitespace-nowrap"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Start Fresh at Zero (Local)</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <p className="text-sm leading-relaxed text-emerald-100/75">
              Explore the complete end-to-end platform using pre-populated simulated neighborhood data without signing in.
            </p>

            <button
              type="button"
              onClick={() => loginDemo('resident', 'res-aarav')}
              className="flex w-full items-center justify-between rounded-xl border border-[#A3E635]/50 bg-[#102218] p-4 text-left transition-colors hover:border-[#A3E635] hover:bg-[#13291D]"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#A3E635]/20 font-mono text-sm font-semibold text-[#A3E635]">
                  AS
                </div>
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <UserCheck className="h-4 w-4 text-[#A3E635]" />
                    <span>Aarav Sharma · India Resident Demo</span>
                  </div>
                  <p className="mt-0.5 text-xs text-emerald-200/75">
                    Indiranagar Eco-Ward (Bengaluru, India) · 212 Demo Credits · 22-day streak
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#A3E635]" />
            </button>

            <button
              type="button"
              onClick={() => loginDemo('resident', 'res-maya')}
              className="flex w-full items-center justify-between rounded-xl border border-emerald-800/60 bg-[#101E17] p-4 text-left transition-colors hover:border-[#A3E635]/60 hover:bg-[#13241C]"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#A3E635]/15 font-mono text-sm font-semibold text-[#A3E635]">
                  ML
                </div>
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <UserCheck className="h-4 w-4 text-[#A3E635]" />
                    <span>Maya Lin · Global Resident Demo</span>
                  </div>
                  <p className="mt-0.5 text-xs text-emerald-200/70">
                    Oakwood Commons (Portland, USA) · 118 Demo Credits · 12-day streak
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#A3E635]" />
            </button>

            <button
              type="button"
              onClick={() => loginDemo('moderator')}
              className="flex w-full items-center justify-between rounded-xl border border-emerald-800/60 bg-[#101E17] p-4 text-left transition-colors hover:border-[#A3E635]/60 hover:bg-[#13241C]"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 font-mono text-sm font-semibold text-emerald-300">
                  MV
                </div>
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    <span>Community Moderator View</span>
                  </div>
                  <p className="mt-0.5 text-xs text-emerald-200/70">
                    Approve or reject GreenProof submissions &amp; manage challenges
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-emerald-300" />
            </button>

            <button
              type="button"
              onClick={() => {
                setAuthModalOpen(false);
                startGuidedDemo();
              }}
              className="w-full rounded-xl border border-emerald-800/70 bg-[#0D1A13] px-5 py-2.5 text-xs font-semibold text-emerald-100 hover:border-[#A3E635]/60 whitespace-nowrap"
            >
              Start 9-Step Guided Story Demo
            </button>
          </div>
        )}

        <p className="mt-5 border-t border-emerald-900/50 pt-4 text-xs leading-relaxed text-emerald-200/55">
          All Green Credits and Community Dividend pools are non-monetary hackathon demo units.
        </p>
      </div>
    </div>
  );
}
