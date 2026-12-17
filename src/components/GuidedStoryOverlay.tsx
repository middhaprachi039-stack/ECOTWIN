import { useState } from 'react';
import { ChevronLeft, ChevronRight, Play, X } from 'lucide-react';
import { useEcoTwin } from '../context/EcoTwinContext';
import { generateSampleUtilityBillPng } from '../utils/carbonMath';

interface GuidedStepMeta {
  step: number;
  title: string;
  description: string;
  actionLabel?: string;
}

const GUIDED_STEPS: GuidedStepMeta[] = [
  {
    step: 1,
    title: 'Resident Carbon Footprint',
    description:
      'Maya Lin starts in Oakwood Commons with an estimated monthly footprint of 396.4 kg CO₂e and 118 verified Green Credits.',
  },
  {
    step: 2,
    title: 'Upload & Extract Electricity Bill',
    description:
      'Analyze a utility statement with Gemini multimodal AI to extract 388 kWh usage (-132 kWh vs baseline) for user confirmation.',
    actionLabel: 'Extract Sample Bill Now',
  },
  {
    step: 3,
    title: 'EcoTwin Identifies Opportunity',
    description:
      'EcoTwin spots Maya’s top reduction opportunities across home electricity and short personal car errands.',
  },
  {
    step: 4,
    title: 'Simulate Lifestyle Improvement',
    description:
      'Adjusting 4 short car trips/week to transit plus 25% electricity cut shows exact Before vs After carbon and cost savings.',
    actionLabel: 'Apply High-Impact Swap',
  },
  {
    step: 5,
    title: 'Submit Activity to GreenProof',
    description:
      'Submit the confirmed 388 kWh bill (55.4 kg CO₂e saved) into GreenProof. Notice it enters Pending — never auto-verified.',
    actionLabel: 'Submit 55.4 kg Bill Claim',
  },
  {
    step: 6,
    title: 'Moderator Evidence Verification',
    description:
      'Switch to Moderator View in Oakwood Commons and approve the pending bill submission to mint verified reductions.',
    actionLabel: 'Approve Pending Submission',
  },
  {
    step: 7,
    title: 'Green Credits Ledger Updated',
    description:
      'Maya’s GreenProof Credit balance and immutable transaction ledger reflect +55 Demo Credits from verified savings.',
  },
  {
    step: 8,
    title: 'Neighborhood Approaches Target',
    description:
      'Oakwood Commons jumps from 2,152 kg toward and past its 2,200 kg CO₂e collective neighborhood threshold.',
  },
  {
    step: 9,
    title: 'Community Carbon Dividend Unlocked',
    description:
      'Oakwood hits 100% target and unlocks the 2,500 Demo Credit Community Dividend across active verified residents!',
  },
];

export function GuidedStoryOverlay() {
  const {
    guidedStep,
    setGuidedStep,
    exitGuidedDemo,
    setExtractedBillResult,
    updateCarbonProfile,
    updateScenario,
    submitEvidence,
    submissions,
    reviewSubmission,
    pushNotification,
  } = useEcoTwin();

  const [busy, setBusy] = useState(false);

  if (guidedStep === null) return null;

  const meta = GUIDED_STEPS.find((s) => s.step === guidedStep) ?? GUIDED_STEPS[0];

  const handleRunStepAction = async () => {
    setBusy(true);
    try {
      if (guidedStep === 2) {
        const sample = generateSampleUtilityBillPng();
        try {
          const resp = await fetch('/api/analyze-bill', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fileName: sample.fileName,
              mimeType: sample.mimeType,
              base64Data: sample.base64Data,
            }),
          });
          const data = await resp.json();
          if (resp.ok && data.extracted) {
            setExtractedBillResult(data.extracted, sample.fileName);
            updateCarbonProfile({ electricityKwhPerMonth: data.extracted.kwhConsumed ?? 388 });
            pushNotification({
              kind: 'success',
              title: 'Step 2 Complete: Gemini Extracted Bill',
              detail: `Read ${data.extracted.kwhConsumed ?? 388} kWh from ${data.extracted.utilityProvider || 'Oakwood Municipal Electric'}.`,
            });
          } else {
            throw new Error(data.error || 'Gemini extraction unavailable');
          }
        } catch (err) {
          pushNotification({
            kind: 'warning',
            title: 'Bill Extraction Notice',
            detail: err instanceof Error ? err.message : 'Check GEMINI_API_KEY in Secrets.',
          });
        }
      } else if (guidedStep === 4) {
        updateScenario({
          carTripsReplacedPerWeek: 4,
          avgTripDistanceKm: 8,
          replacementMode: 'transit',
          electricityReductionPct: 25,
          offPeakShiftPct: 40,
        });
        pushNotification({
          kind: 'success',
          title: 'Step 4 Complete: Scenario Simulated',
          detail: 'Applied 4 transit swaps/week + 25% electricity cut in Before vs After chart.',
        });
      } else if (guidedStep === 5) {
        const res = submitEvidence({
          title: 'Nov 2026 Oakwood Electric Bill (388 kWh)',
          evidenceType: 'electricity_bill',
          evidenceTier: 'document_supported',
          periodKey: '2026-11-guided-demo',
          activitySummary: 'Metered 388 kWh vs 520 kWh baseline (-132 kWh verified on statement).',
          baselineEmissionsKg: 218.4,
          actualEmissionsKg: 163.0,
          attachmentName: 'oakwood-electric-nov-2026.png',
        });
        if (!res.ok) {
          pushNotification({
            kind: 'info',
            title: 'Submission Already Queued',
            detail: res.error || 'Ready for Step 6 verification.',
          });
        }
      } else if (guidedStep === 6) {
        const target =
          submissions.find(
            (s) => s.status === 'Pending' && s.periodKey === '2026-11-guided-demo'
          ) ?? submissions.find((s) => s.status === 'Pending' && s.neighborhoodId === 'oakwood');
        if (target) {
          reviewSubmission(
            target.id,
            'Verified',
            'Confirmed utility kWh drop against 3-month baseline.'
          );
        } else {
          pushNotification({
            kind: 'info',
            title: 'Queue Empty',
            detail: 'All pending submissions for Oakwood Commons are already verified.',
          });
        }
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed right-4 bottom-4 left-4 z-40 mx-auto max-w-4xl lg:left-68">
      <div className="glass-surface rounded-2xl border border-[#A3E635]/45 p-4 shadow-2xl sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#A3E635]">
              <span>GUIDED HACKATHON STORY · STEP {meta.step} OF 9</span>
            </div>
            <h3 className="mt-1 font-display text-base font-semibold text-white">
              {meta.title}
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-emerald-100/80">
              {meta.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {meta.actionLabel && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleRunStepAction()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#A3E635] px-3.5 py-2 text-xs font-semibold text-[#07110B] hover:bg-[#BEF264] disabled:opacity-60 whitespace-nowrap"
              >
                <Play className="h-3.5 w-3.5" />
                <span>{busy ? 'Running...' : meta.actionLabel}</span>
              </button>
            )}

            <button
              type="button"
              disabled={guidedStep <= 1}
              onClick={() => setGuidedStep(Math.max(1, guidedStep - 1))}
              className="rounded-xl border border-emerald-800 bg-[#0A1510] p-2 text-emerald-100 hover:border-[#A3E635] disabled:opacity-40"
              aria-label="Previous guided step"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {guidedStep < 9 ? (
              <button
                type="button"
                onClick={() => setGuidedStep(guidedStep + 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-emerald-700 bg-[#10241A] px-3.5 py-2 text-xs font-semibold text-white hover:border-[#A3E635]"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={exitGuidedDemo}
                className="rounded-xl bg-[#A3E635] px-3.5 py-2 text-xs font-semibold text-[#07110B]"
              >
                Finish Tour
              </button>
            )}

            <button
              type="button"
              onClick={exitGuidedDemo}
              className="rounded-xl p-2 text-emerald-200/60 hover:text-white"
              aria-label="Close guided tour"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
