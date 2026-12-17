import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, Bot, Loader2, Send, Sparkles } from 'lucide-react';
import { useEcoTwin } from '../context/EcoTwinContext';
import type { EcoTwinBriefing } from '../types/ecotwin';

const PRESET_QUESTIONS = [
  'What is my biggest source of emissions?',
  'How can I reduce my carbon footprint?',
  'What action gives me the highest impact?',
  'How much could I save if I changed my commute?',
  'What should my next weekly challenge be?',
];

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

export function EcoTwinView() {
  const {
    currentUser,
    currentNeighborhood,
    ecoLevel,
    carbonProfile,
    carbonBreakdown,
    scenario,
    updateScenario,
    simulationResult,
    challenges,
  } = useEcoTwin();

  const [briefing, setBriefing] = useState<EcoTwinBriefing | null>(null);
  const [briefingLoading, setBriefingLoading] = useState(false);
  const [briefingError, setBriefingError] = useState<string | null>(null);

  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      role: 'assistant',
      text:
        carbonBreakdown.totalMonthlyKg > 0
          ? `Hi ${currentUser.name} — your current estimated footprint is ${carbonBreakdown.totalMonthlyKg.toFixed(1)} kg CO₂e/month, led by ${carbonBreakdown.biggestSource}. Ask me anything or adjust the simulator on the left to test lifestyle swaps.`
          : `Hi ${currentUser.name} — your profile starts clean at 0.0 kg CO₂e. Enter your monthly electricity or commute details in My Carbon Footprint, or ask me how to start tracking!`,
    },
  ]);

  const comparisonData = [
    {
      category: 'Electricity',
      Before: simulationResult.beforeElectricityKg,
      After: simulationResult.afterElectricityKg,
    },
    {
      category: 'Transport',
      Before: simulationResult.beforeTransportKg,
      After: simulationResult.afterTransportKg,
    },
    {
      category: 'Lifestyle',
      Before: simulationResult.beforeLifestyleKg,
      After: simulationResult.afterLifestyleKg,
    },
    {
      category: 'Total Monthly',
      Before: simulationResult.beforeMonthlyKg,
      After: simulationResult.afterMonthlyKg,
    },
  ];

  const cumulativeSavingsData = Array.from({ length: 6 }, (_, i) => {
    const monthNum = i + 1;
    return {
      month: `M${monthNum}`,
      baselineCumKg: Math.round(simulationResult.beforeMonthlyKg * monthNum),
      simulatedCumKg: Math.round(simulationResult.afterMonthlyKg * monthNum),
      avoidedCumKg: Math.round(simulationResult.monthlyCo2SavedKg * monthNum),
    };
  });

  const buildUserContext = () => ({
    name: currentUser.name,
    neighborhoodName: currentNeighborhood.name,
    monthlyEmissionsKg: carbonBreakdown.totalMonthlyKg,
    electricityKg: carbonBreakdown.electricityKg,
    transportKg: carbonBreakdown.transportTotalKg,
    lifestyleKg: carbonBreakdown.lifestyleKg,
    electricityKwh: carbonProfile.electricityKwhPerMonth,
    carKmPerWeek: carbonProfile.carKmPerWeek,
    transitKmPerWeek: carbonProfile.transitKmPerWeek,
    verifiedSavedKg: currentUser.verifiedCo2SavedKg,
    greenCredits: currentUser.greenCredits,
    ecoLevel: ecoLevel.title,
    activeChallenges: challenges.filter((c) => c.joined).map((c) => c.title),
  });

  const handleGenerateBriefing = async () => {
    setBriefingLoading(true);
    setBriefingError(null);
    try {
      const response = await fetch('/api/ecotwin-briefing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userContext: buildUserContext(),
          projectedSavedKg: simulationResult.monthlyCo2SavedKg,
          projectedMonthlyCostSaved: simulationResult.estimatedMonthlyUsdSaved,
        }),
      });
      const payload = (await response.json()) as {
        briefing?: EcoTwinBriefing;
        error?: string;
      };
      if (!response.ok || !payload.briefing) {
        throw new Error(payload.error || 'Could not generate Gemini briefing.');
      }
      setBriefing(payload.briefing);
    } catch (err) {
      setBriefingError(err instanceof Error ? err.message : 'Failed to generate AI briefing.');
    } finally {
      setBriefingLoading(false);
    }
  };

  const sendChatMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || chatLoading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setChatInput('');
    setChatLoading(true);
    setChatError(null);

    try {
      const response = await fetch('/api/ecotwin-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: messages.map((m) => ({ role: m.role, text: m.text })),
          userContext: buildUserContext(),
        }),
      });
      const payload = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !payload.reply) {
        throw new Error(payload.error || 'EcoTwin chat request failed.');
      }
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: payload.reply! },
      ]);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to reach EcoTwin AI.');
    } finally {
      setChatLoading(false);
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendChatMessage(chatInput);
  };

  return (
    <div className="space-y-6">
      {/* Simulator + Before/After Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Controls Column */}
        <div className="space-y-5 rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6 lg:col-span-5">
          <div>
            <p className="text-xs font-semibold text-[#A3E635]">
              Interactive Lifestyle Simulator
            </p>
            <h2 className="mt-1 font-display text-xl font-semibold text-white">
              Test Before vs After Decisions
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-emerald-200/70">
              Simulate practical weekly habit shifts and inspect projected CO₂e and utility/fuel savings.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs">
                <span className="text-emerald-100/85">Short car trips replaced / week</span>
                <span className="font-mono font-semibold text-[#A3E635] tabular-nums">
                  {scenario.carTripsReplacedPerWeek} trips
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                value={scenario.carTripsReplacedPerWeek}
                onChange={(e) =>
                  updateScenario({ carTripsReplacedPerWeek: Number(e.target.value) })
                }
                className="mt-2 w-full accent-[#A3E635]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-emerald-200/75">Avg Trip Distance (km)</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={scenario.avgTripDistanceKm}
                  onChange={(e) =>
                    updateScenario({ avgTripDistanceKm: Math.max(1, Number(e.target.value) || 1) })
                  }
                  className="mt-1.5 w-full rounded-xl border border-emerald-900 bg-[#070D0A] px-3 py-2 font-mono text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-emerald-200/75">Replacement Mode</label>
                <div className="mt-1.5 flex rounded-xl border border-emerald-900 bg-[#070D0A] p-1">
                  <button
                    type="button"
                    onClick={() => updateScenario({ replacementMode: 'transit' })}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-medium ${
                      scenario.replacementMode === 'transit'
                        ? 'bg-[#A3E635] text-[#07110B]'
                        : 'text-emerald-200/70'
                    }`}
                  >
                    Transit
                  </button>
                  <button
                    type="button"
                    onClick={() => updateScenario({ replacementMode: 'cycling' })}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-medium ${
                      scenario.replacementMode === 'cycling'
                        ? 'bg-[#A3E635] text-[#07110B]'
                        : 'text-emerald-200/70'
                    }`}
                  >
                    Cycle/Walk
                  </button>
                </div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-emerald-100/85">Electricity usage reduction</span>
                <span className="font-mono font-semibold text-[#A3E635] tabular-nums">
                  {scenario.electricityReductionPct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={45}
                step={5}
                value={scenario.electricityReductionPct}
                onChange={(e) =>
                  updateScenario({ electricityReductionPct: Number(e.target.value) })
                }
                className="mt-2 w-full accent-[#A3E635]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-emerald-100/85">Shift appliances off-peak</span>
                <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                  {scenario.offPeakShiftPct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={80}
                step={5}
                value={scenario.offPeakShiftPct}
                onChange={(e) =>
                  updateScenario({ offPeakShiftPct: Number(e.target.value) })
                }
                className="mt-2 w-full accent-emerald-400"
              />
            </div>
          </div>

          {/* Simulation Impact Summary */}
          <div className="grid grid-cols-2 gap-3 border-t border-emerald-900/50 pt-4">
            <div className="rounded-xl border border-emerald-900/50 bg-[#070D0A] p-3.5">
              <p className="text-[11px] text-emerald-200/65">Monthly CO₂e Avoided</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#A3E635] tabular-nums">
                -{simulationResult.monthlyCo2SavedKg.toFixed(1)} kg
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-200/55">
                {simulationResult.reductionPct}% total drop
              </p>
            </div>
            <div className="rounded-xl border border-emerald-900/50 bg-[#070D0A] p-3.5">
              <p className="text-[11px] text-emerald-200/65">Estimated Savings</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
                ~${simulationResult.estimatedMonthlyUsdSaved.toFixed(0)}/mo
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-200/55">
                Up to {simulationResult.estimatedGreenCreditsIfVerified} credits if verified
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={briefingLoading}
            onClick={handleGenerateBriefing}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#A3E635] px-4 py-3 text-xs font-semibold text-[#07110B] transition-colors hover:bg-[#BEF264] disabled:opacity-60"
          >
            {briefingLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>Analyze Highest-Impact Actions with Gemini</span>
          </button>
        </div>

        {/* Charts Column */}
        <div className="space-y-6 rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                Before vs After Monthly Emissions (kg CO₂e)
              </h3>
              <p className="text-xs text-emerald-200/60">
                Before: {simulationResult.beforeMonthlyKg.toFixed(1)} kg → After:{' '}
                {simulationResult.afterMonthlyKg.toFixed(1)} kg ({simulationResult.annualCo2SavedKg.toFixed(0)} kg/yr avoided)
              </p>
            </div>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(16, 185, 129, 0.12)" />
                <XAxis dataKey="category" stroke="#6EE7B7" fontSize={12} tickLine={false} />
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
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Before" name="Current Baseline (kg)" fill="#1E3A2F" radius={[6, 6, 0, 0]} />
                <Bar dataKey="After" name="Simulated After (kg)" fill="#A3E635" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="border-t border-emerald-900/50 pt-5">
            <h4 className="font-display text-sm font-semibold text-white">
              6-Month Cumulative Carbon Trajectory
            </h4>
            <div className="mt-3 h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={cumulativeSavingsData} margin={{ top: 6, right: 12, left: -8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(16, 185, 129, 0.12)" />
                  <XAxis dataKey="month" stroke="#6EE7B7" fontSize={11} tickLine={false} />
                  <YAxis stroke="#6EE7B7" fontSize={11} tickLine={false} unit=" kg" />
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
                    dataKey="baselineCumKg"
                    name="Business-as-usual (kg)"
                    stroke="#34D399"
                    fill="rgba(52, 211, 153, 0.12)"
                  />
                  <Area
                    type="monotone"
                    dataKey="simulatedCumKg"
                    name="With EcoTwin Plan (kg)"
                    stroke="#A3E635"
                    fill="rgba(163, 230, 53, 0.24)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Gemini Briefing Result (when triggered) */}
      {briefingError && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-950/35 p-4 text-xs text-red-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          <span>{briefingError}</span>
        </div>
      )}

      {briefing && (
        <div className="rounded-2xl border border-[#A3E635]/40 bg-[#0D1A13] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#A3E635]">
              Gemini Personalized Opportunity Briefing · Top Source: {briefing.topSource}
            </span>
          </div>
          <p className="mt-2 font-display text-lg font-semibold text-white">
            {briefing.headlineInsight}
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {briefing.recommendations.map((rec, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-emerald-900/60 bg-[#070D0A] p-4"
              >
                <div className="flex items-center justify-between text-xs text-emerald-300">
                  <span>{rec.difficulty}</span>
                  <span className="font-mono text-[#A3E635] tabular-nums">
                    -{rec.estimatedMonthlyCo2Kg} kg/mo
                  </span>
                </div>
                <h4 className="mt-2 font-display text-sm font-semibold text-white">{rec.title}</h4>
                <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/75">
                  {rec.actionDetail}
                </p>
                <p className="mt-2 font-mono text-xs text-emerald-200/70 tabular-nums">
                  Est. ~${rec.estimatedMonthlySavingsUsd}/mo saved
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interactive EcoTwin AI Chat */}
      <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-900/50 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#A3E635]/15 text-[#A3E635]">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                EcoTwin AI Assistant
              </h3>
              <p className="text-xs text-emerald-200/65">
                Powered by Gemini · Context-aware of your real consumption & neighborhood goals
              </p>
            </div>
          </div>
        </div>

        {/* Preset Quick Prompts */}
        <div className="mt-4 flex flex-wrap gap-2">
          {PRESET_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={chatLoading}
              onClick={() => void sendChatMessage(q)}
              className="rounded-xl border border-emerald-800/70 bg-[#101F18] px-3 py-1.5 text-xs font-medium text-emerald-100 transition-colors hover:border-[#A3E635]/70 hover:text-[#A3E635] disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Chat History */}
        <div className="mt-4 max-h-80 space-y-3 overflow-y-auto rounded-xl border border-emerald-900/50 bg-[#070D0A] p-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                  msg.role === 'user'
                    ? 'bg-[#A3E635] font-medium text-[#07110B]'
                    : 'border border-emerald-900/60 bg-[#0E1B15] text-emerald-50'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {chatLoading && (
            <div className="flex items-center gap-2 text-xs text-emerald-200/75">
              <Loader2 className="h-4 w-4 animate-spin text-[#A3E635]" />
              <span>EcoTwin is analyzing your footprint...</span>
            </div>
          )}
        </div>

        {chatError && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-950/35 px-3.5 py-2.5 text-xs text-red-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
            <span>{chatError}</span>
          </div>
        )}

        <form onSubmit={handleChatSubmit} className="mt-4 flex gap-3">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Ask EcoTwin how to lower your carbon footprint or earn GreenProof credits..."
            className="flex-1 rounded-xl border border-emerald-900/70 bg-[#070D0A] px-4 py-3 text-sm text-white placeholder:text-emerald-200/40 focus:border-[#A3E635] focus:outline-none"
          />
          <button
            type="submit"
            disabled={chatLoading || !chatInput.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#A3E635] px-5 py-3 text-sm font-semibold text-[#07110B] transition-colors hover:bg-[#BEF264] disabled:opacity-50 whitespace-nowrap"
          >
            <Send className="h-4 w-4" />
            <span>Ask</span>
          </button>
        </form>
      </div>
    </div>
  );
}
