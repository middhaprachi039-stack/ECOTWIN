import type {
  CarbonBreakdown,
  CarbonProfileInput,
  EmissionFactors,
  GreenProofSubmission,
  SimulationScenario,
} from '../types/ecotwin';

export const DEFAULT_EMISSION_FACTORS: EmissionFactors = {
  electricityKgPerKwh: 0.42, // Regional mixed-grid average kg CO2e / kWh
  petrolCarKgPerKm: 0.192, // Medium passenger petrol car
  hybridCarKgPerKm: 0.105, // Hybrid passenger car
  evCarKgPerKm: 0.055, // Grid-charged EV average
  fuelKgPerLiter: 2.31, // Petrol combustion factor
  transitKgPerKm: 0.058, // Urban bus & metro weighted average
  cyclingWalkingKgPerKm: 0.0, // Zero tailpipe operational emissions
};

const WEEKS_PER_MONTH = 4.33;
const ELECTRICITY_COST_PER_KWH = 0.18;
const FUEL_COST_PER_KM_PETROL = 0.14;

export function getVehicleFactor(
  vehicleType: CarbonProfileInput['vehicleType'],
  factors: EmissionFactors
): number {
  switch (vehicleType) {
    case 'petrol':
      return factors.petrolCarKgPerKm;
    case 'hybrid':
      return factors.hybridCarKgPerKm;
    case 'ev':
      return factors.evCarKgPerKm;
    case 'none':
      return 0;
  }
}

export function calculateCarbonBreakdown(
  input: CarbonProfileInput,
  factors: EmissionFactors
): CarbonBreakdown {
  const safeKwh = Math.max(0, input.electricityKwhPerMonth);
  const safeBaselineKwh = Math.max(safeKwh, input.baselineElectricityKwh);
  const electricityKg = safeKwh * factors.electricityKgPerKwh;

  const vehicleFactor = getVehicleFactor(input.vehicleType, factors);
  const carKg =
    input.vehicleType === 'none'
      ? 0
      : input.useFuelOverride && input.fuelLitersPerMonth > 0
        ? Math.max(0, input.fuelLitersPerMonth) * factors.fuelKgPerLiter
        : Math.max(0, input.carKmPerWeek) * WEEKS_PER_MONTH * vehicleFactor;

  const transitKg = Math.max(0, input.transitKmPerWeek) * WEEKS_PER_MONTH * factors.transitKgPerKm;
  const transportTotalKg = carKg + transitKg;
  const lifestyleKg = Math.max(0, input.lifestyleMonthlyKg);
  const totalMonthlyKg = electricityKg + transportTotalKg + lifestyleKg;

  const hasCarUsage =
    input.vehicleType !== 'none' &&
    (input.carKmPerWeek > 0 || (input.useFuelOverride && input.fuelLitersPerMonth > 0));
  const baselineCarKg = hasCarUsage
    ? Math.max(input.carKmPerWeek, 75) * WEEKS_PER_MONTH * factors.petrolCarKgPerKm
    : 0;
  const baselineMonthlyKg =
    safeBaselineKwh * factors.electricityKgPerKwh + baselineCarKg + lifestyleKg;
  const estimatedAvoidedVsBaselineKg = Math.max(0, baselineMonthlyKg - totalMonthlyKg);

  const buckets: Array<{
    label: CarbonBreakdown['biggestSource'];
    value: number;
  }> = [
    { label: 'Electricity', value: electricityKg },
    { label: 'Personal Vehicle', value: carKg },
    { label: 'Public Transit', value: transitKg },
    { label: 'Lifestyle Baseline', value: lifestyleKg },
  ];
  buckets.sort((a, b) => b.value - a.value);

  return {
    electricityKg: round1(electricityKg),
    carKg: round1(carKg),
    transitKg: round1(transitKg),
    transportTotalKg: round1(transportTotalKg),
    lifestyleKg: round1(lifestyleKg),
    totalMonthlyKg: round1(totalMonthlyKg),
    annualizedTonnes: Number(((totalMonthlyKg * 12) / 1000).toFixed(2)),
    biggestSource: totalMonthlyKg > 0 ? buckets[0].label : 'No Data Yet',
    baselineMonthlyKg: round1(baselineMonthlyKg),
    estimatedAvoidedVsBaselineKg: round1(estimatedAvoidedVsBaselineKg),
  };
}

export interface SimulationResult {
  beforeMonthlyKg: number;
  afterMonthlyKg: number;
  monthlyCo2SavedKg: number;
  annualCo2SavedKg: number;
  reductionPct: number;
  estimatedMonthlyUsdSaved: number;
  estimatedGreenCreditsIfVerified: number;
  beforeElectricityKg: number;
  afterElectricityKg: number;
  beforeTransportKg: number;
  afterTransportKg: number;
  beforeLifestyleKg: number;
  afterLifestyleKg: number;
  replacedCarKmPerMonth: number;
}

export function simulateLifestyleScenario(
  input: CarbonProfileInput,
  factors: EmissionFactors,
  scenario: SimulationScenario
): SimulationResult {
  const before = calculateCarbonBreakdown(input, factors);

  const currentCarKmPerMonth = Math.max(0, input.carKmPerWeek) * WEEKS_PER_MONTH;
  const requestedReplacedKmPerMonth =
    Math.max(0, scenario.carTripsReplacedPerWeek) *
    Math.max(1, scenario.avgTripDistanceKm) *
    WEEKS_PER_MONTH;
  const replacedCarKmPerMonth = Math.min(currentCarKmPerMonth, requestedReplacedKmPerMonth);

  const vehicleFactor = getVehicleFactor(input.vehicleType, factors);
  const replacementFactor =
    scenario.replacementMode === 'cycling'
      ? factors.cyclingWalkingKgPerKm
      : factors.transitKgPerKm;

  const carEmissionSavedKg = replacedCarKmPerMonth * Math.max(0, vehicleFactor - replacementFactor);
  const afterTransportKg = Math.max(0, before.transportTotalKg - carEmissionSavedKg);

  const elecReductionRatio = Math.min(0.65, Math.max(0, scenario.electricityReductionPct) / 100);
  // Shifting flexible loads off-peak lowers marginal grid carbon intensity by up to 8%
  const offPeakGridBonus = Math.min(0.08, (Math.max(0, scenario.offPeakShiftPct) / 100) * 0.08);
  const afterElectricityKg = Math.max(
    0,
    before.electricityKg * (1 - elecReductionRatio) * (1 - offPeakGridBonus)
  );

  const afterLifestyleKg = before.lifestyleKg;
  const afterMonthlyKg = afterElectricityKg + afterTransportKg + afterLifestyleKg;
  const monthlyCo2SavedKg = Math.max(0, before.totalMonthlyKg - afterMonthlyKg);

  const kwhSaved = input.electricityKwhPerMonth * elecReductionRatio;
  const electricityUsdSaved = kwhSaved * ELECTRICITY_COST_PER_KWH;
  const transitCostPerKm = scenario.replacementMode === 'transit' ? 0.06 : 0;
  const transportUsdSaved =
    input.vehicleType === 'none'
      ? 0
      : replacedCarKmPerMonth * Math.max(0, FUEL_COST_PER_KM_PETROL - transitCostPerKm);

  const estimatedMonthlyUsdSaved = electricityUsdSaved + transportUsdSaved;

  return {
    beforeMonthlyKg: round1(before.totalMonthlyKg),
    afterMonthlyKg: round1(afterMonthlyKg),
    monthlyCo2SavedKg: round1(monthlyCo2SavedKg),
    annualCo2SavedKg: round1(monthlyCo2SavedKg * 12),
    reductionPct:
      before.totalMonthlyKg > 0
        ? round1((monthlyCo2SavedKg / before.totalMonthlyKg) * 100)
        : 0,
    estimatedMonthlyUsdSaved: round1(estimatedMonthlyUsdSaved),
    estimatedGreenCreditsIfVerified: Math.round(monthlyCo2SavedKg),
    beforeElectricityKg: before.electricityKg,
    afterElectricityKg: round1(afterElectricityKg),
    beforeTransportKg: before.transportTotalKg,
    afterTransportKg: round1(afterTransportKg),
    beforeLifestyleKg: before.lifestyleKg,
    afterLifestyleKg: round1(afterLifestyleKg),
    replacedCarKmPerMonth: round1(replacedCarKmPerMonth),
  };
}

export function getEcoLevel(ecoPoints: number): {
  level: number;
  title: string;
  nextThreshold: number;
  progressPct: number;
} {
  const tiers = [
    { min: 0, title: 'Seedling', next: 250 },
    { min: 250, title: 'Eco Builder', next: 600 },
    { min: 600, title: 'Grid Guardian', next: 1200 },
    { min: 1200, title: 'Dividend Catalyst', next: 2200 },
    { min: 2200, title: 'Net-Zero Steward', next: 4000 },
  ];

  let idx = 0;
  for (let i = 0; i < tiers.length; i += 1) {
    if (ecoPoints >= tiers[i].min) {
      idx = i;
    }
  }
  const current = tiers[idx];
  const span = Math.max(1, current.next - current.min);
  const pct = Math.min(100, Math.max(0, ((ecoPoints - current.min) / span) * 100));

  return {
    level: idx + 1,
    title: current.title,
    nextThreshold: current.next,
    progressPct: Math.round(pct),
  };
}

export function hasDuplicatePeriod(
  submissions: GreenProofSubmission[],
  residentId: string,
  evidenceType: GreenProofSubmission['evidenceType'],
  periodKey: string
): boolean {
  const normalized = periodKey.trim().toLowerCase();
  return submissions.some(
    (s) =>
      s.residentId === residentId &&
      s.evidenceType === evidenceType &&
      s.periodKey.trim().toLowerCase() === normalized &&
      s.status !== 'Rejected'
  );
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

// Generates a crisp realistic PNG utility bill in-browser so judges can test Gemini multimodal extraction immediately
export function generateSampleUtilityBillPng(): {
  fileName: string;
  mimeType: string;
  base64Data: string;
  dataUrl: string;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 1180;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Header band
  ctx.fillStyle = '#0B2E22';
  ctx.fillRect(0, 0, canvas.width, 150);

  ctx.fillStyle = '#A3E635';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('OAKWOOD MUNICIPAL ELECTRIC', 56, 72);

  ctx.fillStyle = '#D1FAE5';
  ctx.font = '18px sans-serif';
  ctx.fillText('Residential Electricity Statement · Account #OM-88412-09', 56, 112);

  // Bill summary box
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Service Address: 418 Canopy Lane, Apt 3B, Oakwood Commons', 56, 212);

  ctx.fillStyle = '#334155';
  ctx.font = '19px sans-serif';
  ctx.fillText('Billing Period: Nov 01, 2026 - Nov 30, 2026 (30 Days)', 56, 250);
  ctx.fillText('Meter Number: SMART-MTR-44910', 56, 284);
  ctx.fillText('Statement Date: Dec 02, 2026', 56, 318);

  // Highlighted consumption card
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(56, 360, 848, 2);

  ctx.fillStyle = '#ECFDF5';
  ctx.strokeStyle = '#10B981';
  ctx.lineWidth = 3;
  ctx.fillRect(56, 396, 848, 190);
  ctx.strokeRect(56, 396, 848, 190);

  ctx.fillStyle = '#065F46';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('ELECTRICITY CONSUMPTION SUMMARY', 88, 444);

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText('388 kWh', 88, 514);

  ctx.fillStyle = '#334155';
  ctx.font = '19px sans-serif';
  ctx.fillText('Prior Period: 520 kWh  |  Reduction: -132 kWh (-25.4%)', 88, 554);

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText('$69.84', 690, 514);
  ctx.fillStyle = '#475569';
  ctx.font = '18px sans-serif';
  ctx.fillText('Total Amount Due (USD)', 660, 552);

  // Breakdown table
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Metered Usage Breakdown', 56, 650);

  const rows = [
    ['Off-Peak Electricity Usage', '274 kWh', '$41.10'],
    ['On-Peak Electricity Usage', '114 kWh', '$21.66'],
    ['Clean Grid Distribution Fee', 'Fixed', '$7.08'],
    ['Total Electricity Consumed', '388 kWh', '$69.84'],
  ];

  let y = 700;
  rows.forEach((row, idx) => {
    ctx.fillStyle = idx === 3 ? '#F1F5F9' : '#FFFFFF';
    ctx.fillRect(56, y - 30, 848, 52);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1;
    ctx.strokeRect(56, y - 30, 848, 52);

    ctx.fillStyle = '#0F172A';
    ctx.font = idx === 3 ? 'bold 20px sans-serif' : '19px sans-serif';
    ctx.fillText(row[0], 76, y + 4);
    ctx.fillText(row[1], 500, y + 4);
    ctx.fillText(row[2], 760, y + 4);
    y += 58;
  });

  // Footer note
  ctx.fillStyle = '#64748B';
  ctx.font = '16px sans-serif';
  ctx.fillText(
    'Simulated Hackathon Utility Statement for EcoTwin Smart Bill Analyzer Demonstration.',
    56,
    1080
  );

  const dataUrl = canvas.toDataURL('image/png');
  const base64Data = dataUrl.replace(/^data:image\/png;base64,/, '');
  return {
    fileName: 'oakwood-electric-nov-2026.png',
    mimeType: 'image/png',
    base64Data,
    dataUrl,
  };
}

// Generates a crisp realistic Indian residential electricity bill (BESCOM Bengaluru, INR)
export function generateSampleIndiaUtilityBillPng(): {
  fileName: string;
  mimeType: string;
  base64Data: string;
  dataUrl: string;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 1180;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#0B2E22';
  ctx.fillRect(0, 0, canvas.width, 150);

  ctx.fillStyle = '#A3E635';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('BESCOM BENGALURU ELECTRICITY', 56, 72);

  ctx.fillStyle = '#D1FAE5';
  ctx.font = '18px sans-serif';
  ctx.fillText('Bangalore Electricity Supply Co. · Account ID #BLR-4910283', 56, 112);

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Consumer: 100ft Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038', 56, 212);

  ctx.fillStyle = '#334155';
  ctx.font = '19px sans-serif';
  ctx.fillText('Billing Period: Nov 01, 2026 - Nov 30, 2026 (30 Days)', 56, 250);
  ctx.fillText('RR / Meter Number: IND-EL-88241', 56, 284);
  ctx.fillText('Bill Date: Dec 03, 2026 · Tariff: LT-2 Domestic', 56, 318);

  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(56, 360, 848, 2);

  ctx.fillStyle = '#ECFDF5';
  ctx.strokeStyle = '#10B981';
  ctx.lineWidth = 3;
  ctx.fillRect(56, 396, 848, 190);
  ctx.strokeRect(56, 396, 848, 190);

  ctx.fillStyle = '#065F46';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('METERED ELECTRICITY UNITS CONSUMED', 88, 444);

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText('342 kWh', 88, 514);

  ctx.fillStyle = '#334155';
  ctx.font = '19px sans-serif';
  ctx.fillText('Prior Month: 460 kWh  |  Saved: -118 kWh (-25.7%)', 88, 554);

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText('INR 2,480', 670, 514);
  ctx.fillStyle = '#475569';
  ctx.font = '18px sans-serif';
  ctx.fillText('Total Amount Payable (INR)', 650, 552);

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('BESCOM Slab & Rooftop Net-Meter Breakdown', 56, 650);

  const rows = [
    ['Fixed Demand Charge (4 kW)', 'Base', 'INR 440.00'],
    ['Energy Charges (0 - 200 Units)', '200 kWh', 'INR 950.00'],
    ['Energy Charges (Above 200 Units)', '142 kWh', 'INR 1,090.00'],
    ['Total Electricity Consumed', '342 kWh', 'INR 2,480.00'],
  ];

  let y = 700;
  rows.forEach((row, idx) => {
    ctx.fillStyle = idx === 3 ? '#F1F5F9' : '#FFFFFF';
    ctx.fillRect(56, y - 30, 848, 52);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1;
    ctx.strokeRect(56, y - 30, 848, 52);

    ctx.fillStyle = '#0F172A';
    ctx.font = idx === 3 ? 'bold 20px sans-serif' : '19px sans-serif';
    ctx.fillText(row[0], 76, y + 4);
    ctx.fillText(row[1], 490, y + 4);
    ctx.fillText(row[2], 735, y + 4);
    y += 58;
  });

  ctx.fillStyle = '#64748B';
  ctx.font = '16px sans-serif';
  ctx.fillText(
    'Simulated Indian Utility Statement (BESCOM Bengaluru) for EcoTwin Smart Bill Analyzer Demo.',
    56,
    1080
  );

  const dataUrl = canvas.toDataURL('image/png');
  const base64Data = dataUrl.replace(/^data:image\/png;base64,/, '');
  return {
    fileName: 'bescom-bengaluru-nov-2026.png',
    mimeType: 'image/png',
    base64Data,
    dataUrl,
  };
}
