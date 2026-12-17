import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  Bot,
  BookOpen,
  Calculator,
  Compass,
  Crown,
  Flame,
  Gift,
  LayoutDashboard,
  LocateFixed,
  LogOut,
  Menu,
  Play,
  ShieldCheck,
  Trophy,
  User,
  Users,
  X,
} from 'lucide-react';
import { useEcoTwin } from '../context/EcoTwinContext';
import type { DashboardTab } from '../types/ecotwin';

const NAV_ITEMS: Array<{
  id: DashboardTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'footprint', label: 'My Carbon Footprint', icon: Calculator },
  { id: 'ecotwin', label: 'EcoTwin AI', icon: Bot },
  { id: 'greenproof', label: 'GreenProof Credits', icon: ShieldCheck },
  { id: 'rewards', label: 'Green Rewards Hub', icon: Gift },
  { id: 'quiz', label: 'EcoQuiz Arena', icon: BookOpen },
  { id: 'membership', label: 'Green Membership', icon: Crown },
  { id: 'streaks', label: 'Eco-Streaks', icon: Flame },
  { id: 'community', label: 'Community', icon: Users },
  { id: 'challenges', label: 'Challenges', icon: Trophy },
  { id: 'leaderboard', label: 'Leaderboard', icon: BarChart3 },
  { id: 'profile', label: 'Profile', icon: User },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const {
    isCloudSynced,
    activeTab,
    setActiveTab,
    setViewMode,
    currentUser,
    currentNeighborhood,
    userRole,
    setUserRole,
    ecoLevel,
    submissions,
    notifications,
    dismissNotification,
    logout,
    guidedStep,
    startGuidedDemo,
    unlockedDividendModal,
    dismissDividendModal,
    equippedTheme,
    equippedFrame,
    mysteryBoxAvailableCount,
    incomingPendingRequests,
    setLocationPromptOpen,
    requestBrowserLocation,
  } = useEcoTwin();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const pendingCount = submissions.filter((s) => s.status === 'Pending').length;
  const incomingApprovalCount = incomingPendingRequests.length;
  const activeNavLabel = NAV_ITEMS.find((item) => item.id === activeTab)?.label ?? 'Overview';

  const handleNavClick = (tab: DashboardTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#070D0A] text-[#ECFDF5] lg:flex">
      {/* Desktop Sidebar (256px) */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-emerald-950/90 bg-[#09120E] lg:flex">
        <div>
          <div className="flex items-center justify-between border-b border-emerald-950/80 px-6 py-5">
            <button
              type="button"
              onClick={() => setViewMode('landing')}
              className="font-display text-xl font-bold tracking-tight text-white hover:text-[#A3E635] transition-colors whitespace-nowrap"
            >
              ECOTWIN
            </button>
            <span className="font-mono text-xs text-emerald-300/75">
              {isCloudSynced ? 'CLOUD' : 'DEMO'}
            </span>
          </div>

          <div className="px-4 py-4">
            <div
              className={`rounded-xl border border-emerald-900/50 bg-[#0D1A14] p-3.5 transition-all ${
                equippedTheme ? equippedTheme.previewSurfaceClass : ''
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#A3E635]/15 font-mono text-xs font-semibold text-[#A3E635] ${
                    equippedFrame ? equippedFrame.previewSurfaceClass : ''
                  }`}
                >
                  {currentUser.avatarInitials}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">{currentUser.name}</p>
                  <p className="truncate text-xs text-emerald-200/65">{currentNeighborhood.name}</p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-emerald-200/70">
                <span>Lvl {ecoLevel.level} · {ecoLevel.title}</span>
                <span className="font-mono text-[#A3E635] tabular-nums">
                  {currentUser.ecoPoints.toLocaleString()} pts
                </span>
              </div>
            </div>
          </div>

          <nav className="space-y-1 px-3 py-2" aria-label="Dashboard navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#13261D] text-[#A3E635]'
                      : 'text-emerald-100/70 hover:bg-[#0E1B15] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'greenproof' && incomingApprovalCount > 0 && (
                    <span className="font-mono text-xs text-amber-300 tabular-nums">
                      {incomingApprovalCount}
                    </span>
                  )}
                  {item.id === 'community' && pendingCount > 0 && (
                    <span className="font-mono text-xs text-amber-300 tabular-nums">
                      {pendingCount}
                    </span>
                  )}
                  {item.id === 'rewards' && mysteryBoxAvailableCount > 0 && (
                    <span className="font-mono text-xs text-[#A3E635] tabular-nums">
                      {mysteryBoxAvailableCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-emerald-950/80 p-4">
          <button
            type="button"
            onClick={() => setViewMode('landing')}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-emerald-200/70 transition-colors hover:bg-[#0E1B15] hover:text-white"
          >
            <Compass className="h-4 w-4" />
            <span>Landing Overview</span>
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-emerald-200/70 transition-colors hover:bg-[#0E1B15] hover:text-red-300"
          >
            <LogOut className="h-4 w-4" />
            <span>Exit Workspace</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col justify-between bg-[#09120E] p-4">
            <div>
              <div className="flex items-center justify-between border-b border-emerald-900/60 pb-4">
                <span className="font-display text-lg font-bold text-white">ECOTWIN</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-2 text-emerald-200 hover:bg-emerald-950"
                  aria-label="Close navigation menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium ${
                        isActive
                          ? 'bg-[#13261D] text-[#A3E635]'
                          : 'text-emerald-100/75 hover:bg-[#0E1B15]'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <button
              type="button"
              onClick={() => void logout()}
              className="flex w-full items-center gap-2.5 rounded-xl border border-emerald-900/60 px-3.5 py-2.5 text-xs font-medium text-emerald-200/80"
            >
              <LogOut className="h-4 w-4" />
              <span>Exit Workspace</span>
            </button>
          </aside>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-emerald-950/90 bg-[#070D0A]/90 px-4 py-3.5 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-emerald-900/70 p-2 text-emerald-200 hover:text-white lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-emerald-200/50 sm:inline">Workspace</span>
              <span className="hidden text-emerald-200/40 sm:inline">/</span>
              <h1 className="truncate font-display text-base font-semibold text-white sm:text-lg">
                {activeNavLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setLocationPromptOpen(true);
                void requestBrowserLocation({ autoApplyPool: true });
              }}
              className="hidden items-center gap-1.5 rounded-xl border border-emerald-900/70 bg-[#0B1510] px-3 py-1.5 text-xs font-medium text-emerald-200 hover:border-[#A3E635]/60 hover:text-[#A3E635] md:inline-flex whitespace-nowrap"
              title="Request GPS location access & set city pool"
            >
              <LocateFixed className="h-3.5 w-3.5 text-[#A3E635]" />
              <span className="max-w-[140px] truncate">{currentNeighborhood.name}</span>
            </button>

            {/* Role Switcher for Hackathon Demo */}
            <div className="hidden items-center rounded-xl border border-emerald-900/70 bg-[#0B1510] p-1 sm:flex">
              <button
                type="button"
                onClick={() => setUserRole('resident')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  userRole === 'resident'
                    ? 'bg-[#13261D] text-[#A3E635]'
                    : 'text-emerald-200/65 hover:text-white'
                }`}
              >
                Resident
              </button>
              <button
                type="button"
                onClick={() => setUserRole('moderator')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  userRole === 'moderator'
                    ? 'bg-[#13261D] text-[#A3E635]'
                    : 'text-emerald-200/65 hover:text-white'
                }`}
              >
                Moderator{pendingCount > 0 ? ` (${pendingCount})` : ''}
              </button>
            </div>

            {guidedStep === null && (
              <button
                type="button"
                onClick={startGuidedDemo}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#A3E635] px-3.5 py-2 text-xs font-semibold text-[#07110B] transition-colors hover:bg-[#BEF264] whitespace-nowrap shrink-0"
              >
                <Play className="h-3.5 w-3.5" />
                <span>9-Step Demo</span>
              </button>
            )}
          </div>
        </header>

        <main className={`flex-1 px-4 py-6 sm:px-6 lg:px-8 ${guidedStep !== null ? 'pb-36' : 'pb-12'}`}>
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>

      {/* Achievement & Action Toast Stack */}
      {notifications.length > 0 && (
        <div
          className="fixed top-20 right-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2.5"
          aria-live="polite"
        >
          {notifications.map((note) => (
            <div
              key={note.id}
              className="glass-surface rounded-xl border border-emerald-800/70 p-4 shadow-xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#A3E635]">{note.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-emerald-100/85">{note.detail}</p>
                </div>
                <button
                  type="button"
                  onClick={() => dismissNotification(note.id)}
                  className="rounded p-1 text-emerald-200/60 hover:text-white"
                  aria-label="Dismiss notification"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Milestone Unlocked Celebration Dialog */}
      {unlockedDividendModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#A3E635]/60 bg-[#0B1711] p-7 text-center shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#A3E635]/15 text-[#A3E635]">
              <Award className="h-8 w-8" />
            </div>
            <p className="mt-4 text-xs font-semibold tracking-wide text-[#A3E635]">
              COMMUNITY CARBON DIVIDEND UNLOCKED
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-white">
              {unlockedDividendModal.name} Hit 100% Target
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-emerald-100/80">
              Verified resident reductions reached{' '}
              <span className="font-mono font-semibold text-white">
                {unlockedDividendModal.verifiedCo2SavedKg.toLocaleString()} kg CO₂e
              </span>
              , unlocking the{' '}
              <span className="font-mono font-semibold text-[#A3E635]">
                {unlockedDividendModal.rewardPoolCredits.toLocaleString()} Demo Credit
              </span>{' '}
              neighborhood reward pool! Your share has been credited to your GreenProof ledger.
            </p>
            <p className="mt-2 text-xs text-emerald-200/55">
              Simulated hackathon community reward — non-monetary demo credit.
            </p>
            <button
              type="button"
              onClick={dismissDividendModal}
              className="mt-6 w-full rounded-xl bg-[#A3E635] px-5 py-3 text-sm font-semibold text-[#07110B] hover:bg-[#BEF264]"
            >
              Continue Exploring Dividend
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
