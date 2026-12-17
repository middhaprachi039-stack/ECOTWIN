import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  FileCheck2,
  Globe2,
  Play,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useEcoTwin } from '../context/EcoTwinContext';

export function LandingPage() {
  const {
    neighborhoods,
    residents,
    setAuthModalOpen,
    loginDemo,
    startGuidedDemo,
  } = useEcoTwin();

  const [selectedDistrictId, setSelectedDistrictId] = useState(neighborhoods[0]?.id ?? 'oakwood');
  const [heroImgError, setHeroImgError] = useState(false);
  const [billImgError, setBillImgError] = useState(false);
  const [hubImgError, setHubImgError] = useState(false);

  const selectedDistrict =
    neighborhoods.find((n) => n.id === selectedDistrictId) ?? neighborhoods[0];

  const totalVerifiedKg = neighborhoods.reduce((sum, n) => sum + n.verifiedCo2SavedKg, 0);
  const totalParticipants = neighborhoods.reduce((sum, n) => sum + n.activeParticipants, 0);
  const totalPoolCredits = neighborhoods.reduce((sum, n) => sum + n.rewardPoolCredits, 0);

  return (
    <div className="min-h-screen bg-[#070D0A] text-[#ECFDF5]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-emerald-950/80 bg-[#070D0A]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            ECOTWIN
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-emerald-100/75 md:flex">
            <a
              href="#how-it-works"
              className="transition-colors hover:text-[#A3E635] hover:underline hover:underline-offset-4 whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#innovations"
              className="transition-colors hover:text-[#A3E635] hover:underline hover:underline-offset-4 whitespace-nowrap shrink-0"
            >
              Innovations
            </a>
            <a
              href="#community-impact"
              className="transition-colors hover:text-[#A3E635] hover:underline hover:underline-offset-4 whitespace-nowrap shrink-0"
            >
              Community Impact
            </a>
            <button
              type="button"
              onClick={startGuidedDemo}
              className="transition-colors hover:text-[#A3E635] hover:underline hover:underline-offset-4 whitespace-nowrap shrink-0"
            >
              Guided Demo
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="rounded-xl bg-[#A3E635] px-5 py-2.5 text-sm font-semibold text-[#07110B] transition-colors hover:bg-[#BEF264] whitespace-nowrap shrink-0"
            >
              Start Your Green Journey
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split */}
        <section className="mx-auto max-w-7xl px-6 pt-12 pb-10 lg:pt-16 lg:pb-14">
          <div className="grid items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-between lg:col-span-6">
              <div>
                <p className="text-xs font-medium tracking-wide text-[#A3E635]">
                  Community Carbon Dividend · Hackathon Live Demo (Simulated Data)
                </p>

                <h1
                  className="mt-4 font-display font-bold tracking-tight text-white [text-wrap:balance]"
                  style={{ fontSize: 'clamp(2.35rem, 4.2vw, 3.85rem)', lineHeight: 1.06 }}
                >
                  Your Carbon. Your Community. Your Impact.
                </h1>

                <p className="mt-5 max-w-xl text-base leading-relaxed text-emerald-100/80 sm:text-lg">
                  Turn everyday sustainable choices into measurable environmental progress and collective rewards.
                </p>

                <p className="mt-4 max-w-xl text-sm leading-relaxed text-emerald-200/65">
                  Most platforms measure individual carbon footprints. ECOTWIN turns verified individual emission reductions into collective neighborhood rewards.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => setAuthModalOpen(true)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#A3E635] px-6 py-3.5 text-sm font-semibold text-[#07110B] transition-colors hover:bg-[#BEF264] whitespace-nowrap shrink-0"
                  >
                    <span>Start Your Green Journey</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={startGuidedDemo}
                    className="inline-flex items-center gap-2 rounded-xl border border-emerald-800/80 bg-[#0D1712] px-5 py-3.5 text-sm font-medium text-emerald-100 transition-colors hover:border-[#A3E635]/60 hover:text-white whitespace-nowrap shrink-0"
                  >
                    <Play className="h-4 w-4 text-[#A3E635]" />
                    <span>Launch 9-Step Guided Demo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => loginDemo('resident')}
                    className="px-2 py-2 text-sm font-medium text-emerald-300 underline-offset-4 hover:text-[#A3E635] hover:underline whitespace-nowrap shrink-0"
                  >
                    Open Resident Workspace
                  </button>
                </div>
              </div>

              {/* Interactive Earth & District Telemetry Selector */}
              <div className="mt-10 rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-900/50 pb-3.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-emerald-200/80">
                    <Globe2 className="h-4 w-4 text-[#A3E635]" />
                    <span>Interactive Global &amp; Neighborhood Earth Ring</span>
                  </div>
                  <span className="text-xs text-emerald-200/55">GPS + any city worldwide</span>
                </div>

                <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-center">
                  {/* Animated Orbital SVG Visual */}
                  <div className="relative flex h-36 w-36 shrink-0 items-center justify-center self-center">
                    <svg viewBox="0 0 160 160" className="h-full w-full">
                      <defs>
                        <radialGradient id="earthCore" cx="40%" cy="35%" r="65%">
                          <stop offset="0%" stopColor="#10B981" stopOpacity="0.85" />
                          <stop offset="55%" stopColor="#065F46" stopOpacity="0.9" />
                          <stop offset="100%" stopColor="#042F2E" stopOpacity="1" />
                        </radialGradient>
                      </defs>
                      <circle
                        cx="80"
                        cy="80"
                        r="68"
                        fill="none"
                        stroke="rgba(163, 230, 53, 0.18)"
                        strokeWidth="1"
                        strokeDasharray="4 4"
                        className="animate-orbit origin-center"
                      />
                      <circle
                        cx="80"
                        cy="80"
                        r="54"
                        fill="none"
                        stroke="rgba(16, 185, 129, 0.35)"
                        strokeWidth="1.5"
                        strokeDasharray="24 10"
                        className="animate-orbit-reverse origin-center"
                      />
                      <circle cx="80" cy="80" r="38" fill="url(#earthCore)" />
                      <path
                        d="M58 72 C68 62, 82 65, 92 75 C100 83, 94 98, 79 99 C65 100, 55 86, 58 72 Z"
                        fill="rgba(163, 230, 53, 0.25)"
                      />
                      <circle
                        cx="80"
                        cy="80"
                        r="45"
                        fill="none"
                        stroke="#A3E635"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeDasharray={`${Math.round(
                          (Math.min(1, selectedDistrict.verifiedCo2SavedKg / selectedDistrict.monthlyTargetKg) *
                            283)
                        )} 283`}
                        transform="rotate(-90 80 80)"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="font-mono text-sm font-semibold text-white tabular-nums">
                        {Math.round(
                          (selectedDistrict.verifiedCo2SavedKg / selectedDistrict.monthlyTargetKg) * 100
                        )}
                        %
                      </span>
                      <span className="text-[10px] text-emerald-100/75">of goal</span>
                    </div>
                  </div>

                  <div className="flex-1 space-y-3">
                    <div className="flex flex-wrap gap-1.5">
                      {neighborhoods.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => setSelectedDistrictId(n.id)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                            n.id === selectedDistrict.id
                              ? 'bg-[#A3E635] text-[#07110B]'
                              : 'bg-[#13221B] text-emerald-200/80 hover:text-white'
                          }`}
                        >
                          {n.name}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-3 gap-3 pt-1">
                      <div>
                        <p className="text-xs text-emerald-200/60">Verified Saved</p>
                        <p className="mt-0.5 font-mono text-base font-semibold text-white tabular-nums">
                          {selectedDistrict.verifiedCo2SavedKg.toLocaleString()} kg
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-emerald-200/60">Target Goal</p>
                        <p className="mt-0.5 font-mono text-base font-semibold text-emerald-200 tabular-nums">
                          {selectedDistrict.monthlyTargetKg.toLocaleString()} kg
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-emerald-200/60">Dividend Pool</p>
                        <p className="mt-0.5 font-mono text-base font-semibold text-[#A3E635] tabular-nums">
                          {selectedDistrict.rewardPoolCredits.toLocaleString()} cr
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Hero District Architectural Photograph */}
            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[380px] overflow-hidden rounded-2xl border border-emerald-900/60 bg-[#0D1712]">
                {!heroImgError ? (
                  <img
                    src="/src/assets/images/hero_sustainable_district_1797518766162.jpg"
                    alt="Sustainable neighborhood with rooftop solar panels and tree-lined cycling lanes"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="h-full w-full object-cover lg:h-full"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0D2118] to-[#070D0A] p-8 text-center">
                    <Globe2 className="h-12 w-12 text-[#A3E635]" />
                    <p className="mt-3 font-display text-lg font-semibold text-white">
                      Oakwood Sustainable Corridor
                    </p>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#070D0A]/90 via-[#070D0A]/25 to-transparent" />
                <div className="absolute right-0 bottom-0 left-0 p-6">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-200/80">
                    <span>Oakwood Commons</span>
                    <span aria-hidden="true">·</span>
                    <span>42 Active Households</span>
                    <span aria-hidden="true">·</span>
                    <span>97.8% Toward Monthly Dividend</span>
                  </div>
                  <p className="mt-1.5 font-display text-xl font-semibold text-white">
                    One verified electricity bill pushes Oakwood over its 2,200 kg collective target.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width 4-Column KPI Strip Below Hero Split */}
          <div className="mt-8 grid grid-cols-1 gap-4 border-y border-emerald-900/60 py-6 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-xs text-emerald-200/65">Verified Emissions Avoided</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
                {totalVerifiedKg.toLocaleString()} kg CO₂e
              </p>
              <p className="mt-1 text-xs text-emerald-200/55">
                Simulated across {neighborhoods.length} communities (India &amp; Global)
              </p>
            </div>
            <div>
              <p className="text-xs text-emerald-200/65">Active Participating Residents</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
                {totalParticipants} residents
              </p>
              <p className="mt-1 text-xs text-emerald-200/55">Normalized per-resident scoring</p>
            </div>
            <div>
              <p className="text-xs text-emerald-200/65">Collective Dividend Pools</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#A3E635] tabular-nums">
                {totalPoolCredits.toLocaleString()} Demo Credits
              </p>
              <p className="mt-1 text-xs text-emerald-200/55">Non-monetary community rewards</p>
            </div>
            <div>
              <p className="text-xs text-emerald-200/65">Evidence Verification Standard</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-emerald-300 tabular-nums">
                3-Tier Audit
              </p>
              <p className="mt-1 text-xs text-emerald-200/55">Self-reported vs Document vs Verified</p>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="mx-auto max-w-7xl px-6 py-14">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-white [text-wrap:balance]">
              From individual footprint insight to neighborhood-wide dividend payouts
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-emerald-100/75">
              Every step separates raw estimates from submitted claims and independently reviewed reductions so communities never double-count impact.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-4">
            {[
              {
                num: '01.',
                title: 'Measure & Extract',
                body: 'Calculate household electricity and transport emissions, or upload a utility bill for Gemini multimodal extraction.',
              },
              {
                num: '02.',
                title: 'Simulate with EcoTwin',
                body: 'Preview Before vs After savings when swapping short car trips or shaving peak kilowatt-hours.',
              },
              {
                num: '03.',
                title: 'Verify via GreenProof',
                body: 'Submit utility bills or transit logs. Demo credits mint only after moderator approval.',
              },
              {
                num: '04.',
                title: 'Unlock Community Dividend',
                body: 'Every verified reduction advances your neighborhood meter toward shared reward milestones.',
              },
            ].map((step) => (
              <div
                key={step.num}
                className="rounded-2xl border border-emerald-900/55 bg-[#0B1510] p-6"
              >
                <span className="font-mono text-sm font-semibold text-[#A3E635]">{step.num}</span>
                <h3 className="mt-3 font-display text-lg font-semibold text-white">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-emerald-100/70">{step.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Three Interconnected Innovations — Asymmetric Bento */}
        <section id="innovations" className="mx-auto max-w-7xl px-6 py-12">
          <h2 className="font-display text-3xl font-semibold tracking-tight text-white">
            Three interconnected innovations built for measurable action
          </h2>

          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            {/* Innovation 1: EcoTwin AI Simulator */}
            <div className="flex flex-col justify-between rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-7 lg:col-span-2">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#A3E635]">
                  <Cpu className="h-4 w-4" />
                  <span>01. ECOTWIN AI Lifestyle Simulator</span>
                </div>
                <h3 className="mt-3 font-display text-2xl font-semibold text-white">
                  Actionable Before vs After simulations tailored to your highest emission source
                </h3>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-emerald-100/75">
                  Instead of static annual guilt numbers, EcoTwin models real weekly swaps—like shifting 2 short car trips to metro transit or trimming 15% of evening grid load—showing exact kg CO₂e avoided and monthly utility savings.
                </p>
              </div>

              <div className="mt-6 grid gap-4 border-t border-emerald-900/50 pt-6 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-emerald-200/60">Highest Source Detection</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-white">Automated</p>
                  <p className="mt-0.5 text-xs text-emerald-200/55">Electricity vs Mobility split</p>
                </div>
                <div>
                  <p className="text-xs text-emerald-200/60">Multimodal Bill Reader</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-[#A3E635]">PDF & Image</p>
                  <p className="mt-0.5 text-xs text-emerald-200/55">User confirms before saving</p>
                </div>
                <div>
                  <p className="text-xs text-emerald-200/60">Conversational Coach</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-white">Gemini AI</p>
                  <p className="mt-0.5 text-xs text-emerald-200/55">Grounded in your real totals</p>
                </div>
              </div>
            </div>

            {/* Innovation 2: GreenProof Ledger */}
            <div className="overflow-hidden rounded-2xl border border-emerald-900/60 bg-[#0B1510]">
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#101E17]">
                {!billImgError ? (
                  <img
                    src="/src/assets/images/smart_meter_bill_1797518767042.jpg"
                    alt="Home energy monitor tablet and electricity statement"
                    referrerPolicy="no-referrer"
                    onError={() => setBillImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <FileCheck2 className="h-10 w-10 text-[#A3E635]" />
                  </div>
                )}
              </div>
              <div className="p-6">
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-300">
                  <ShieldCheck className="h-4 w-4" />
                  <span>02. GREENPROOF Evidence Ledger</span>
                </div>
                <h3 className="mt-2 font-display text-xl font-semibold text-white">
                  Honest verification before credits mint
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-emerald-100/70">
                  Self-reported claims never auto-verify. Submissions enter a Pending audit queue with duplicate-period guards until reviewed.
                </p>
              </div>
            </div>

            {/* Innovation 3: Community Carbon Dividend */}
            <div className="overflow-hidden rounded-2xl border border-emerald-900/60 bg-[#0B1510] lg:col-span-3">
              <div className="grid items-stretch lg:grid-cols-12">
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#101E17] lg:col-span-5 lg:aspect-auto">
                  {!hubImgError ? (
                    <img
                      src="/src/assets/images/community_solar_hub_1797518766397.jpg"
                      alt="Neighborhood community solar pavilion with docked electric bicycles"
                      referrerPolicy="no-referrer"
                      onError={() => setHubImgError(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <Users className="h-10 w-10 text-[#A3E635]" />
                    </div>
                  )}
                </div>
                <div className="flex flex-col justify-between p-7 lg:col-span-7">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-medium text-[#A3E635]">
                      <Users className="h-4 w-4" />
                      <span>03. COMMUNITY CARBON DIVIDEND</span>
                    </div>
                    <h3 className="mt-2 font-display text-2xl font-semibold text-white">
                      Collective neighborhood milestones unlocked by verified resident action
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-emerald-100/75">
                      Each neighborhood competes on a fair normalized metric—verified kg CO₂e avoided per active participant—so smaller districts stand on equal footing with larger ones. When a neighborhood hits 100% of its target, the collective demo dividend pool unlocks for every verified resident.
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => loginDemo('resident')}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#A3E635] px-5 py-2.5 text-sm font-semibold text-[#07110B] transition-colors hover:bg-[#BEF264] whitespace-nowrap"
                    >
                      <span>Explore Live Community Dashboard</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <span className="text-xs text-emerald-200/60">
                      Includes {residents.length} simulated residents across {neighborhoods.length} districts (India &amp; Global)
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Community Impact Live Table Preview */}
        <section id="community-impact" className="mx-auto max-w-7xl px-6 py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-white">
                Neighborhood Dividend Standings (Simulated)
              </h2>
              <p className="mt-2 text-sm text-emerald-100/70">
                Ranked fairly by verified CO₂e avoided per active participant alongside total neighborhood reductions.
              </p>
            </div>
            <button
              type="button"
              onClick={startGuidedDemo}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-800/80 bg-[#0D1712] px-4 py-2.5 text-xs font-semibold text-[#A3E635] transition-colors hover:border-[#A3E635]"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Watch Oakwood Unlock Milestone</span>
            </button>
          </div>

          <div className="mt-6 overflow-x-auto rounded-2xl border border-emerald-900/60 bg-[#0B1510]">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-emerald-900/60 text-xs text-emerald-200/60">
                  <th className="px-6 py-4 font-medium">Neighborhood</th>
                  <th className="px-4 py-4 font-medium text-right">Participants</th>
                  <th className="px-4 py-4 font-medium text-right">Verified Saved</th>
                  <th className="px-4 py-4 font-medium text-right">Per Resident</th>
                  <th className="px-4 py-4 font-medium">Target Progress</th>
                  <th className="px-6 py-4 font-medium text-right">Reward Pool</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-900/40">
                {[...neighborhoods]
                  .sort(
                    (a, b) =>
                      b.verifiedCo2SavedKg / b.activeParticipants -
                      a.verifiedCo2SavedKg / a.activeParticipants
                  )
                  .map((n, index) => {
                    const perResident = (n.verifiedCo2SavedKg / n.activeParticipants).toFixed(1);
                    const pct = Math.min(100, Math.round((n.verifiedCo2SavedKg / n.monthlyTargetKg) * 100));
                    return (
                      <tr key={n.id} className="transition-colors hover:bg-[#101E17]">
                        <td className="px-6 py-4">
                          <div className="font-semibold text-white">
                            #{index + 1} · {n.name}
                          </div>
                          <div className="text-xs text-emerald-200/55">{n.cityArea}</div>
                        </td>
                        <td className="px-4 py-4 text-right font-mono tabular-nums text-emerald-100">
                          {n.activeParticipants}
                        </td>
                        <td className="px-4 py-4 text-right font-mono tabular-nums text-white">
                          {n.verifiedCo2SavedKg.toLocaleString()} kg
                        </td>
                        <td className="px-4 py-4 text-right font-mono font-semibold tabular-nums text-[#A3E635]">
                          {perResident} kg
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <div className="h-2 w-28 overflow-hidden rounded-full bg-emerald-950">
                              <div
                                className="h-full rounded-full bg-[#A3E635]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="font-mono text-xs tabular-nums text-emerald-200/80">
                              {pct}%
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right font-mono tabular-nums text-emerald-200">
                          {n.rewardPoolCredits.toLocaleString()} cr
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="mx-auto max-w-7xl px-6 pb-20 pt-6">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-emerald-800/50 bg-[#0D1A13] p-8 md:flex-row md:items-center">
            <div>
              <h2 className="font-display text-2xl font-semibold text-white">
                Ready to see your footprint turn into neighborhood impact?
              </h2>
              <p className="mt-2 flex items-center gap-2 text-sm text-emerald-100/75">
                <CheckCircle2 className="h-4 w-4 text-[#A3E635]" />
                <span>No external keys required to explore — Gemini bill & AI coaching ready live.</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="rounded-xl bg-[#A3E635] px-6 py-3.5 text-sm font-semibold text-[#07110B] transition-colors hover:bg-[#BEF264] whitespace-nowrap shrink-0"
            >
              Start Your Green Journey
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-emerald-950/80 px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 text-xs text-emerald-200/55 sm:flex-row sm:items-center">
          <span>ECOTWIN · The Community Carbon Dividend (Hackathon Prototype)</span>
          <span>All reward credits, neighborhood targets, and verification records are simulated demo data.</span>
        </div>
      </footer>
    </div>
  );
}
