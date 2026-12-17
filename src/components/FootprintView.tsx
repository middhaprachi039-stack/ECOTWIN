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
  AlertCircle,
  CheckCircle2,
  FileText,
  Info,
  Loader2,
  LocateFixed,
  RotateCcw,
  Sliders,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEcoTwin } from '../context/EcoTwinContext';
import type { ExtractedBillData, VehicleType } from '../types/ecotwin';
import {
  generateSampleIndiaUtilityBillPng,
  generateSampleUtilityBillPng,
  round1,
} from '../utils/carbonMath';
import { GlobalLocationPicker } from './GlobalLocationPicker';

export function FootprintView() {
  const {
    carbonProfile,
    updateCarbonProfile,
    emissionFactors,
    updateEmissionFactors,
    resetEmissionFactors,
    carbonBreakdown,
    extractedBill,
    extractedBillFileName,
    setExtractedBillResult,
    applyExtractedBillToFootprint,
    submitEvidence,
    setActiveTab,
    pushNotification,
    catalogEmissionFactors,
    selectGlobalLocation,
    detectedGlobalLocation,
    requestBrowserLocation,
  } = useEcoTwin();

  const [showFactors, setShowFactors] = useState(false);
  const [billLoading, setBillLoading] = useState(false);
  const [billError, setBillError] = useState<string | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);

  // Editable confirmation state after Gemini extraction
  const [confirmedKwh, setConfirmedKwh] = useState<string>('');
  const [confirmedProvider, setConfirmedProvider] = useState<string>('');
  const [confirmedPeriod, setConfirmedPeriod] = useState<string>('');
  const [billConfirmed, setBillConfirmed] = useState(false);

  const breakdownChartData = [
    { name: 'Electricity', kg: carbonBreakdown.electricityKg, fill: '#A3E635' },
    { name: 'Car', kg: carbonBreakdown.carKg, fill: '#10B981' },
    { name: 'Transit', kg: carbonBreakdown.transitKg, fill: '#34D399' },
    { name: 'Lifestyle', kg: carbonBreakdown.lifestyleKg, fill: '#059669' },
  ];

  const runBillExtraction = async (fileName: string, mimeType: string, base64Data: string) => {
    setBillLoading(true);
    setBillError(null);
    setBillConfirmed(false);

    try {
      const response = await fetch('/api/analyze-bill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName, mimeType, base64Data }),
      });

      const payload = (await response.json()) as {
        extracted?: ExtractedBillData;
        error?: string;
      };

      if (!response.ok || !payload.extracted) {
        throw new Error(payload.error || 'Failed to analyze utility bill.');
      }

      const data = payload.extracted;
      setExtractedBillResult(data, fileName);
      setConfirmedKwh(typeof data.kwhConsumed === 'number' ? String(data.kwhConsumed) : '');
      setConfirmedProvider(data.utilityProvider ?? '');
      setConfirmedPeriod(
        data.billingPeriodLabel ||
          (data.billingPeriodStart && data.billingPeriodEnd
            ? `${data.billingPeriodStart} to ${data.billingPeriodEnd}`
            : '')
      );
    } catch (err) {
      setBillError(err instanceof Error ? err.message : 'Unable to process electricity bill.');
    } finally {
      setBillLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      setBillError('Please upload a PNG, JPEG, WebP, or PDF file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      if (file.type.startsWith('image/')) {
        setPreviewDataUrl(result);
      } else {
        setPreviewDataUrl(null);
      }
      const base64 = result.replace(/^data:[^;]+;base64,/, '');
      void runBillExtraction(file.name, file.type, base64);
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzeSampleBill = () => {
    const sample = generateSampleUtilityBillPng();
    setPreviewDataUrl(sample.dataUrl);
    void runBillExtraction(sample.fileName, sample.mimeType, sample.base64Data);
  };

  const handleAnalyzeIndiaSampleBill = () => {
    const sample = generateSampleIndiaUtilityBillPng();
    setPreviewDataUrl(sample.dataUrl);
    void runBillExtraction(sample.fileName, sample.mimeType, sample.base64Data);
  };

  const handleConfirmAndApplyBill = () => {
    const parsedKwh = Number(confirmedKwh);
    if (!Number.isFinite(parsedKwh) || parsedKwh < 0) {
      setBillError('Please confirm a valid non-negative kWh value before applying.');
      return;
    }
    if (extractedBill) {
      setExtractedBillResult(
        {
          ...extractedBill,
          kwhConsumed: parsedKwh,
          utilityProvider: confirmedProvider || extractedBill.utilityProvider,
          billingPeriodLabel: confirmedPeriod || extractedBill.billingPeriodLabel,
        },
        extractedBillFileName
      );
    }
    updateCarbonProfile({ electricityKwhPerMonth: parsedKwh });
    setBillConfirmed(true);
    pushNotification({
      kind: 'success',
      title: 'Bill Consumption Confirmed',
      detail: `Applied ${parsedKwh} kWh to your monthly carbon calculation.`,
    });
  };

  const handleSendBillToGreenProof = () => {
    const parsedKwh = Number(confirmedKwh);
    if (!Number.isFinite(parsedKwh) || parsedKwh <= 0) {
      setBillError('Confirm a valid kWh reading first.');
      return;
    }
    const baselineKg = round1(
      carbonProfile.baselineElectricityKwh * emissionFactors.electricityKgPerKwh
    );
    const actualKg = round1(parsedKwh * emissionFactors.electricityKgPerKwh);

    const periodKey = (confirmedPeriod || '2026-11-electricity')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 48);

    const res = submitEvidence({
      title: `${confirmedProvider || 'Utility'} Electricity Bill (${parsedKwh} kWh)`,
      evidenceType: 'electricity_bill',
      evidenceTier: 'document_supported',
      periodKey,
      activitySummary: `Metered ${parsedKwh} kWh vs ${carbonProfile.baselineElectricityKwh} kWh baseline (${confirmedPeriod || 'Monthly cycle'}).`,
      baselineEmissionsKg: baselineKg,
      actualEmissionsKg: actualKg,
      attachmentName: extractedBillFileName || 'electricity-bill.png',
    });

    if (!res.ok) {
      setBillError(res.error || 'Could not submit evidence.');
      return;
    }
    applyExtractedBillToFootprint();
    setActiveTab('greenproof');
  };

  return (
    <div className="space-y-6">
      {/* Top Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5">
          <p className="text-xs text-emerald-200/65">Estimated Monthly Footprint</p>
          <p className="mt-1.5 font-mono text-3xl font-semibold text-white tabular-nums">
            {carbonBreakdown.totalMonthlyKg.toFixed(1)} kg CO₂e
          </p>
          <p className="mt-1 text-xs text-emerald-200/60">
            Baseline comparison: {carbonBreakdown.baselineMonthlyKg.toFixed(1)} kg CO₂e
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5">
          <p className="text-xs text-emerald-200/65">Highest Emission Source</p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[#A3E635]">
            {carbonBreakdown.biggestSource}
          </p>
          <p className="mt-1 text-xs text-emerald-200/60">
            {carbonBreakdown.totalMonthlyKg > 0
              ? `Electricity ${carbonBreakdown.electricityKg.toFixed(1)} kg · Transport ${carbonBreakdown.transportTotalKg.toFixed(1)} kg`
              : 'Enter electricity, commute, or upload a bill below'}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5">
          <p className="text-xs text-emerald-200/65">Estimated Avoided vs Baseline</p>
          <p className="mt-1.5 font-mono text-3xl font-semibold text-emerald-300 tabular-nums">
            {carbonBreakdown.estimatedAvoidedVsBaselineKg.toFixed(1)} kg
          </p>
          <p className="mt-1 text-xs text-emerald-200/60">
            Self-calculated estimate (unverified until GreenProof review)
          </p>
        </div>
      </div>

      {/* Main Grid: Manual Calculator + Smart Bill Analyzer */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Carbon Calculator & Configurable Factors */}
        <div className="space-y-6 rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-white">
                Transparent Carbon Calculator
              </h2>
              <p className="text-xs text-emerald-200/65">
                Formula: Estimated emissions = Activity quantity × Emission factor
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  updateCarbonProfile({
                    electricityKwhPerMonth: 0,
                    baselineElectricityKwh: 0,
                    carKmPerWeek: 0,
                    fuelLitersPerMonth: 0,
                    useFuelOverride: false,
                    transitKmPerWeek: 0,
                    cyclingWalkingKmPerWeek: 0,
                    lifestyleMonthlyKg: 0,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-800/70 bg-[#0B1510] px-3 py-2 text-xs font-medium text-emerald-200/80 hover:border-amber-400/60 hover:text-amber-200"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear Inputs to 0</span>
              </button>
              <button
                type="button"
                onClick={() => setShowFactors((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-800/70 bg-[#101F18] px-3 py-2 text-xs font-medium text-emerald-100 hover:border-[#A3E635]/60"
              >
                <Sliders className="h-3.5 w-3.5 text-[#A3E635]" />
                <span>{showFactors ? 'Hide Factors' : 'Emission Factors'}</span>
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="elec-kwh" className="block text-xs font-medium text-emerald-200/80">
                Electricity Consumption (kWh / month)
              </label>
              <input
                id="elec-kwh"
                type="number"
                min={0}
                max={5000}
                value={carbonProfile.electricityKwhPerMonth}
                onChange={(e) =>
                  updateCarbonProfile({ electricityKwhPerMonth: Math.max(0, Number(e.target.value) || 0) })
                }
                className="mt-1.5 w-full rounded-xl border border-emerald-900/70 bg-[#070D0A] px-3.5 py-2.5 font-mono text-sm text-white focus:border-[#A3E635] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="baseline-kwh" className="block text-xs font-medium text-emerald-200/80">
                Historical Baseline (kWh / month)
              </label>
              <input
                id="baseline-kwh"
                type="number"
                min={0}
                max={5000}
                value={carbonProfile.baselineElectricityKwh}
                onChange={(e) =>
                  updateCarbonProfile({ baselineElectricityKwh: Math.max(0, Number(e.target.value) || 0) })
                }
                className="mt-1.5 w-full rounded-xl border border-emerald-900/70 bg-[#070D0A] px-3.5 py-2.5 font-mono text-sm text-white focus:border-[#A3E635] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="vehicle-type" className="block text-xs font-medium text-emerald-200/80">
                Primary Vehicle Type
              </label>
              <select
                id="vehicle-type"
                value={carbonProfile.vehicleType}
                onChange={(e) =>
                  updateCarbonProfile({ vehicleType: e.target.value as VehicleType })
                }
                className="mt-1.5 w-full rounded-xl border border-emerald-900/70 bg-[#070D0A] px-3.5 py-2.5 text-sm text-white focus:border-[#A3E635] focus:outline-none"
              >
                <option value="petrol">Petrol Car ({emissionFactors.petrolCarKgPerKm} kg/km)</option>
                <option value="hybrid">Hybrid Car ({emissionFactors.hybridCarKgPerKm} kg/km)</option>
                <option value="ev">Electric Vehicle ({emissionFactors.evCarKgPerKm} kg/km)</option>
                <option value="none">No Personal Car (0 kg/km)</option>
              </select>
            </div>

            <div>
              <label htmlFor="car-km" className="block text-xs font-medium text-emerald-200/80">
                Vehicle Distance (km / week)
              </label>
              <input
                id="car-km"
                type="number"
                min={0}
                max={2000}
                disabled={carbonProfile.vehicleType === 'none'}
                value={carbonProfile.carKmPerWeek}
                onChange={(e) =>
                  updateCarbonProfile({ carKmPerWeek: Math.max(0, Number(e.target.value) || 0) })
                }
                className="mt-1.5 w-full rounded-xl border border-emerald-900/70 bg-[#070D0A] px-3.5 py-2.5 font-mono text-sm text-white disabled:opacity-45 focus:border-[#A3E635] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="transit-km" className="block text-xs font-medium text-emerald-200/80">
                Public Transport (km / week)
              </label>
              <input
                id="transit-km"
                type="number"
                min={0}
                max={2000}
                value={carbonProfile.transitKmPerWeek}
                onChange={(e) =>
                  updateCarbonProfile({ transitKmPerWeek: Math.max(0, Number(e.target.value) || 0) })
                }
                className="mt-1.5 w-full rounded-xl border border-emerald-900/70 bg-[#070D0A] px-3.5 py-2.5 font-mono text-sm text-white focus:border-[#A3E635] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="fuel-liters" className="block text-xs font-medium text-emerald-200/80">
                Monthly Fuel Override (Liters)
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id="fuel-liters"
                  type="number"
                  min={0}
                  max={500}
                  disabled={!carbonProfile.useFuelOverride || carbonProfile.vehicleType === 'none'}
                  value={carbonProfile.fuelLitersPerMonth}
                  onChange={(e) =>
                    updateCarbonProfile({ fuelLitersPerMonth: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full rounded-xl border border-emerald-900/70 bg-[#070D0A] px-3.5 py-2.5 font-mono text-sm text-white disabled:opacity-45 focus:border-[#A3E635] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateCarbonProfile({ useFuelOverride: !carbonProfile.useFuelOverride })
                  }
                  className={`rounded-xl px-3 py-2.5 text-xs font-medium whitespace-nowrap ${
                    carbonProfile.useFuelOverride
                      ? 'bg-[#A3E635] text-[#07110B]'
                      : 'border border-emerald-800 bg-[#070D0A] text-emerald-200'
                  }`}
                >
                  {carbonProfile.useFuelOverride ? 'Active' : 'Use Fuel'}
                </button>
              </div>
            </div>
          </div>

          {showFactors && (
            <div className="rounded-xl border border-emerald-800/60 bg-[#070D0A] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#A3E635]">
                  Configurable Emission Factors
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void requestBrowserLocation({ autoApplyPool: true })}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#A3E635] px-2.5 py-1 text-[11px] font-semibold text-[#07110B] hover:bg-[#BEF264]"
                  >
                    <LocateFixed className="h-3 w-3" />
                    <span>Detect Location Grid (GPS)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateEmissionFactors({ electricityKgPerKwh: 0.71 })}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      emissionFactors.electricityKgPerKwh === 0.71
                        ? 'bg-[#A3E635] text-[#07110B]'
                        : 'border border-emerald-800 bg-[#0B1510] text-emerald-200 hover:border-[#A3E635]'
                    }`}
                  >
                    India CEA (0.71)
                  </button>
                  <button
                    type="button"
                    onClick={resetEmissionFactors}
                    className="inline-flex items-center gap-1 text-xs text-emerald-200/70 hover:text-white"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Global Avg (0.42)</span>
                  </button>
                </div>
              </div>
              <div className="mt-3">
                <GlobalLocationPicker
                  compact
                  selectedLocation={detectedGlobalLocation}
                  onSelect={async (loc) => {
                    await selectGlobalLocation({ ...loc, applyGridFactor: true });
                  }}
                  title="Search Any Country / City for Regional Grid Factor"
                />
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] text-emerald-200/65">
                    Grid (kg CO₂e / kWh)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={emissionFactors.electricityKgPerKwh}
                    onChange={(e) =>
                      updateEmissionFactors({
                        electricityKgPerKwh: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-emerald-900 bg-[#0B1510] px-2.5 py-1.5 font-mono text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-emerald-200/65">
                    Petrol Car (kg / km)
                  </label>
                  <input
                    type="number"
                    step="0.005"
                    min="0"
                    value={emissionFactors.petrolCarKgPerKm}
                    onChange={(e) =>
                      updateEmissionFactors({
                        petrolCarKgPerKm: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-emerald-900 bg-[#0B1510] px-2.5 py-1.5 font-mono text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-emerald-200/65">
                    Transit (kg / km)
                  </label>
                  <input
                    type="number"
                    step="0.005"
                    min="0"
                    value={emissionFactors.transitKgPerKm}
                    onChange={(e) =>
                      updateEmissionFactors({
                        transitKgPerKm: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-emerald-900 bg-[#0B1510] px-2.5 py-1.5 font-mono text-xs text-white"
                  />
                </div>
              </div>
              <div className="mt-4 border-t border-emerald-900/60 pt-3">
                <p className="text-[11px] font-medium text-emerald-200/75">
                  Reference Emission Factor Registry ({catalogEmissionFactors.length} factors loaded)
                </p>
                <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  {catalogEmissionFactors.map((ef) => (
                    <div
                      key={ef.id}
                      className="flex items-center justify-between rounded-lg border border-emerald-950 bg-[#0B1510] px-2.5 py-1.5 text-[11px]"
                    >
                      <span className="truncate text-emerald-100/80">{ef.label}</span>
                      <span className="ml-2 shrink-0 font-mono text-[#A3E635] tabular-nums">
                        {ef.factorValue} {ef.unit}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Breakdown Chart */}
          <div className="h-52 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={breakdownChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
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
                <Bar dataKey="kg" name="Monthly Emissions (kg CO₂e)" radius={[8, 8, 0, 0]}>
                  {breakdownChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-900/50 bg-[#070D0A] p-3.5 text-xs leading-relaxed text-emerald-200/70">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              Calculation assumptions: 4.33 weeks/month; grid factor {emissionFactors.electricityKgPerKwh} kg CO₂e/kWh; petrol {emissionFactors.petrolCarKgPerKm} kg/km; transit {emissionFactors.transitKgPerKm} kg/km. Estimates are indicative and never marked as verified without GreenProof review.
            </span>
          </div>
        </div>

        {/* Right: Smart Bill Analyzer (Gemini Multimodal) */}
        <div className="space-y-5 rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6 lg:col-span-6">
          <div>
            <p className="text-xs font-semibold text-[#A3E635]">
              Gemini Multimodal Extraction
            </p>
            <h2 className="mt-1 font-display text-xl font-semibold text-white">
              Smart Electricity Bill Analyzer
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-emerald-200/70">
              Upload a PDF or image utility bill. Gemini extracts only explicitly visible values and requires your confirmation before calculating emissions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-emerald-800 bg-[#101F18] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-[#A3E635]/60">
              <Upload className="h-4 w-4 text-[#A3E635]" />
              <span>Upload Bill (PDF / Image)</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,application/pdf"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            <button
              type="button"
              disabled={billLoading}
              onClick={handleAnalyzeIndiaSampleBill}
              className="inline-flex items-center gap-2 rounded-xl bg-[#A3E635] px-4 py-2.5 text-xs font-semibold text-[#07110B] transition-colors hover:bg-[#BEF264] disabled:opacity-60 whitespace-nowrap"
            >
              {billLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileText className="h-4 w-4" />
              )}
              <span>India Sample Bill (BESCOM 342 kWh)</span>
            </button>

            <button
              type="button"
              disabled={billLoading}
              onClick={handleAnalyzeSampleBill}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-700 bg-[#101F18] px-4 py-2.5 text-xs font-semibold text-emerald-100 transition-colors hover:border-[#A3E635] disabled:opacity-60 whitespace-nowrap"
            >
              <FileText className="h-4 w-4 text-[#A3E635]" />
              <span>US Sample Bill (388 kWh)</span>
            </button>
          </div>

          {previewDataUrl && (
            <div className="overflow-hidden rounded-xl border border-emerald-900/60 bg-[#070D0A] p-3">
              <div className="flex items-center justify-between pb-2 text-xs text-emerald-200/65">
                <span>Uploaded Document Preview</span>
                <span className="font-mono">{extractedBillFileName || 'utility-statement.png'}</span>
              </div>
              <img
                src={previewDataUrl}
                alt="Uploaded utility statement preview"
                className="max-h-52 w-full rounded-lg object-contain bg-white/5"
              />
            </div>
          )}

          {billLoading && (
            <div className="flex items-center gap-3 rounded-xl border border-emerald-800/60 bg-[#0D1C15] p-4 text-sm text-emerald-100">
              <Loader2 className="h-5 w-5 animate-spin text-[#A3E635]" />
              <span>Reading billing period, units consumed, and usage breakdown with Gemini...</span>
            </div>
          )}

          {billError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-950/35 p-4 text-xs leading-relaxed text-red-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <div>
                <p className="font-semibold">Bill Analysis Error</p>
                <p className="mt-0.5">{billError}</p>
              </div>
            </div>
          )}

          {extractedBill && !billLoading && (
            <div className="space-y-4 rounded-xl border border-emerald-800/70 bg-[#070D0A] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#A3E635]">
                  Confirm Extracted Bill Data
                </span>
                <span className="text-xs text-emerald-200/65">
                  {extractedBill.isElectricityBill ? 'Electricity bill detected' : 'Non-bill document'}
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] text-emerald-200/65">Utility Provider</label>
                  <input
                    type="text"
                    value={confirmedProvider}
                    onChange={(e) => setConfirmedProvider(e.target.value)}
                    placeholder="Not found on document"
                    className="mt-1 w-full rounded-lg border border-emerald-900 bg-[#0B1510] px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-emerald-200/65">Billing Period</label>
                  <input
                    type="text"
                    value={confirmedPeriod}
                    onChange={(e) => setConfirmedPeriod(e.target.value)}
                    placeholder="Not found on document"
                    className="mt-1 w-full rounded-lg border border-emerald-900 bg-[#0B1510] px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-emerald-200/65">
                    Electricity Consumed ({extractedBill.unitLabel || 'kWh'})
                  </label>
                  <input
                    type="number"
                    value={confirmedKwh}
                    onChange={(e) => setConfirmedKwh(e.target.value)}
                    placeholder="Enter kWh"
                    className="mt-1 w-full rounded-lg border border-emerald-900 bg-[#0B1510] px-3 py-2 font-mono text-xs text-[#A3E635]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-emerald-200/65">Estimated Emissions</label>
                  <div className="mt-1 rounded-lg border border-emerald-900/50 bg-[#0B1510] px-3 py-2 font-mono text-xs text-white tabular-nums">
                    {(Number(confirmedKwh || 0) * emissionFactors.electricityKgPerKwh).toFixed(1)} kg CO₂e
                  </div>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-emerald-200/70">
                <span className="font-semibold text-emerald-100">Extraction note: </span>
                {extractedBill.confidenceNotes}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleConfirmAndApplyBill}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-700 bg-[#102219] px-4 py-2 text-xs font-semibold text-white hover:border-[#A3E635]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#A3E635]" />
                  <span>{billConfirmed ? 'Applied to Footprint' : 'Confirm & Update Footprint'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSendBillToGreenProof}
                  className="rounded-xl bg-[#A3E635] px-4 py-2 text-xs font-semibold text-[#07110B] hover:bg-[#BEF264] whitespace-nowrap"
                >
                  Submit Bill to GreenProof
                </button>
              </div>
            </div>
          )}

          {!extractedBill && !billLoading && !billError && (
            <div className="rounded-xl border border-dashed border-emerald-900/70 bg-[#070D0A]/60 p-6 text-center">
              <FileText className="mx-auto h-8 w-8 text-emerald-500/60" />
              <p className="mt-2 text-sm font-medium text-emerald-100">
                No bill uploaded yet
              </p>
              <p className="mt-1 text-xs text-emerald-200/60">
                Upload your electricity statement or click &ldquo;Analyze Sample Bill (388 kWh)&rdquo; to see Gemini extract usage data live.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
