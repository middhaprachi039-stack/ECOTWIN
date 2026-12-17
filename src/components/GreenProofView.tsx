import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileCheck2,
  Inbox,
  Info,
  Loader2,
  Send,
  ShieldAlert,
  Trash2,
  Upload,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useEcoTwin } from '../context/EcoTwinContext';
import type {
  EvidenceTier,
  EvidenceType,
  ProofMediaKind,
  VerificationStatus,
} from '../types/ecotwin';
import { ProofMediaPreview } from './ProofMediaPreview';

const EVIDENCE_TYPE_LABELS: Record<EvidenceType, string> = {
  electricity_bill: 'Electricity Bill',
  public_transport: 'Public Transport Activity',
  cycling_walking: 'Cycling / Walking Activity',
  home_efficiency: 'Home Energy Efficiency',
};

const TIER_LABELS: Record<EvidenceTier, string> = {
  self_reported: 'Self-Reported',
  document_supported: 'Document-Supported',
  moderator_verified: 'Peer / Moderator Verified',
};

interface UploadedMediaMeta {
  attachmentName: string;
  attachmentUrl: string;
  attachmentMimeType: string;
  attachmentMediaKind: ProofMediaKind;
  attachmentSizeBytes: number;
}

const ACCEPTED_FILE_TYPES =
  'image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime,application/pdf,text/plain,text/csv,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export function GreenProofView() {
  const {
    isCloudSynced,
    isFirebaseAdmin,
    carbonBreakdown,
    currentUser,
    residents,
    submissions,
    approvalRequests,
    incomingPendingRequests,
    transactions,
    submitEvidence,
    reviewSubmission,
    getAutoReviewer,
    switchLocalProfileId,
    setActiveTab,
    userRole,
    setUserRole,
  } = useEcoTwin();

  const isZeroStart = isCloudSynced || carbonBreakdown.totalMonthlyKg === 0;
  const autoReviewer = useMemo(() => getAutoReviewer(), [residents, currentUser.id]);
  const peerCandidates = useMemo(
    () => residents.filter((r) => r.id !== currentUser.id),
    [residents, currentUser.id]
  );

  const [title, setTitle] = useState(
    isZeroStart ? '' : 'November Electricity Reduction Bill'
  );
  const [evidenceType, setEvidenceType] = useState<EvidenceType>('electricity_bill');
  const [evidenceTier, setEvidenceTier] = useState<EvidenceTier>('document_supported');
  const [periodKey, setPeriodKey] = useState(isZeroStart ? '' : '2026-11-electricity');
  const [activitySummary, setActivitySummary] = useState(
    isZeroStart
      ? ''
      : 'Reduced electricity consumption from 520 kWh baseline to 388 kWh (-132 kWh).'
  );
  const [baselineKg, setBaselineKg] = useState(isZeroStart ? '' : '218.4');
  const [actualKg, setActualKg] = useState(isZeroStart ? '' : '163.0');
  const [attachmentName, setAttachmentName] = useState(
    isZeroStart ? '' : 'oakwood-electric-nov-2026.png'
  );
  const [uploadedMedia, setUploadedMedia] = useState<UploadedMediaMeta | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [reviewerMode, setReviewerMode] = useState<'auto' | 'custom'>('auto');
  const [selectedPeerId, setSelectedPeerId] = useState<string>('');
  const [customReviewerId, setCustomReviewerId] = useState<string>('');
  const [copiedId, setCopiedId] = useState(false);

  const [statusFilter, setStatusFilter] = useState<'All' | VerificationStatus>('All');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [peerReviewNotes, setPeerReviewNotes] = useState<Record<string, string>>({});

  const effectiveReviewerId =
    reviewerMode === 'custom'
      ? customReviewerId.trim()
      : selectedPeerId || autoReviewer.id;

  const effectiveReviewerName =
    reviewerMode === 'custom'
      ? residents.find((r) => r.id === customReviewerId.trim())?.name ||
        (customReviewerId.trim() ? `User ${customReviewerId.trim().slice(0, 10)}` : '')
      : residents.find((r) => r.id === effectiveReviewerId)?.name || autoReviewer.name;

  const handleCopyMyId = () => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(currentUser.id);
    }
    setCopiedId(true);
    window.setTimeout(() => setCopiedId(false), 1800);
  };

  const handleFillSample = () => {
    setTitle('BESCOM Electricity Reduction Bill');
    setEvidenceType('electricity_bill');
    setEvidenceTier('document_supported');
    setPeriodKey(`2026-12-elec-${Math.floor(10 + Math.random() * 89)}`);
    setActivitySummary('Reduced monthly grid power from 420 kWh baseline to 342 kWh (-78 kWh).');
    setBaselineKg('298.2');
    setActualKg('242.8');
    if (!uploadedMedia) {
      setAttachmentName('bescom-dec-2026.png');
    }
    setSubmitError(null);
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    if (file.size > 20 * 1024 * 1024) {
      setUploadError('File exceeds the 20 MB upload limit.');
      return;
    }

    setUploadingMedia(true);
    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read selected file.'));
        reader.readAsDataURL(file);
      });

      const response = await fetch('/api/proof-upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type,
          base64Data,
        }),
      });

      const data = (await response.json()) as {
        url?: string;
        fileName?: string;
        mimeType?: string;
        mediaKind?: ProofMediaKind;
        sizeBytes?: number;
        error?: string;
      };
      if (!response.ok || !data.url || !data.mediaKind) {
        throw new Error(data.error || 'Proof file upload failed.');
      }

      const meta: UploadedMediaMeta = {
        attachmentName: data.fileName || file.name,
        attachmentUrl: data.url,
        attachmentMimeType: data.mimeType || file.type,
        attachmentMediaKind: data.mediaKind,
        attachmentSizeBytes: data.sizeBytes ?? file.size,
      };
      setUploadedMedia(meta);
      setAttachmentName(meta.attachmentName);
      setEvidenceTier('document_supported');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload proof media.');
    } finally {
      setUploadingMedia(false);
    }
  };

  const userSubmissions = submissions.filter((s) => s.residentId === currentUser.id);
  const filteredSubmissions =
    statusFilter === 'All'
      ? userSubmissions
      : userSubmissions.filter((s) => s.status === statusFilter);

  const sentApprovalRequests = approvalRequests.filter(
    (req) => req.requesterId === currentUser.id
  );
  const outgoingPendingRequestsForSoloSwitch = !isCloudSynced
    ? sentApprovalRequests.filter((req) => req.status === 'Pending')
    : [];

  const userTransactions = transactions.filter((t) => t.residentId === currentUser.id);

  const verifiedTotalKg = userSubmissions
    .filter((s) => s.status === 'Verified')
    .reduce((sum, s) => sum + s.estimatedReductionKg, 0);
  const pendingTotalKg = userSubmissions
    .filter((s) => s.status === 'Pending')
    .reduce((sum, s) => sum + s.estimatedReductionKg, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);

    const baseVal = Number(baselineKg);
    const actVal = Number(actualKg);
    if (!title.trim() || !periodKey.trim() || !activitySummary.trim()) {
      setSubmitError('Please fill in title, unique period key, and activity summary.');
      return;
    }
    if (!Number.isFinite(baseVal) || !Number.isFinite(actVal) || baseVal <= actVal) {
      setSubmitError('Baseline emissions must exceed actual emissions.');
      return;
    }
    if (reviewerMode === 'custom' && !customReviewerId.trim()) {
      setSubmitError('Enter a recipient User ID or switch back to Auto-Selected Peer.');
      return;
    }

    const res = submitEvidence({
      title,
      evidenceType,
      evidenceTier,
      periodKey,
      activitySummary,
      baselineEmissionsKg: baseVal,
      actualEmissionsKg: actVal,
      attachmentName: uploadedMedia?.attachmentName || attachmentName.trim() || undefined,
      attachmentUrl: uploadedMedia?.attachmentUrl,
      attachmentMimeType: uploadedMedia?.attachmentMimeType,
      attachmentMediaKind: uploadedMedia?.attachmentMediaKind,
      attachmentSizeBytes: uploadedMedia?.attachmentSizeBytes,
      targetReviewerId: effectiveReviewerId,
      targetReviewerName: effectiveReviewerName,
    });

    if (!res.ok) {
      setSubmitError(res.error || 'Submission failed.');
      return;
    }

    setSubmitSuccess(
      `Submitted "${title}" (${res.submission?.estimatedReductionKg} kg CO₂e). An approval request was automatically sent to ${res.request?.reviewerName} (User ID: ${res.request?.reviewerId}).`
    );
  };

  return (
    <div className="space-y-6">
      {/* Peer-Verified Policy & Shareable User ID Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5 lg:flex-row lg:items-center">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#A3E635]" />
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Proof Upload &amp; Automatic Peer User ID Approval
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-emerald-100/75">
              Upload an image, video, or document as GreenProof evidence. Submitting automatically dispatches an approval request to another User ID—you cannot self-approve your own submission.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-2 rounded-xl border border-emerald-800/80 bg-[#070D0A] px-3 py-2 text-xs">
            <span className="text-emerald-200/65">Your User ID:</span>
            <code className="font-mono font-semibold text-[#A3E635]">{currentUser.id}</code>
            <button
              type="button"
              onClick={handleCopyMyId}
              className="rounded-md p-1 text-emerald-200/70 hover:bg-emerald-950 hover:text-white"
              title="Copy your User ID"
            >
              {copiedId ? <Check className="h-3.5 w-3.5 text-[#A3E635]" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (userRole !== 'moderator') setUserRole('moderator');
              setActiveTab('community');
            }}
            className="rounded-xl border border-emerald-800 bg-[#102118] px-4 py-2 text-xs font-semibold text-[#A3E635] hover:border-[#A3E635] whitespace-nowrap"
          >
            Moderator Queue
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5">
          <p className="text-xs text-emerald-200/65">Verified CO₂e Avoided</p>
          <p className="mt-1.5 font-mono text-3xl font-semibold text-[#A3E635] tabular-nums">
            {verifiedTotalKg.toFixed(1)} kg
          </p>
          <p className="mt-1 text-xs text-emerald-200/60">Approved by peer User ID or admin</p>
        </div>

        <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5">
          <p className="text-xs text-emerald-200/65">Pending Peer Approval</p>
          <p className="mt-1.5 font-mono text-3xl font-semibold text-amber-300 tabular-nums">
            {pendingTotalKg.toFixed(1)} kg
          </p>
          <p className="mt-1 text-xs text-emerald-200/60">Awaiting recipient User ID decision</p>
        </div>

        <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5">
          <p className="text-xs text-emerald-200/65">Green Credit Balance (Demo)</p>
          <p className="mt-1.5 font-mono text-3xl font-semibold text-white tabular-nums">
            {currentUser.greenCredits} cr
          </p>
          <p className="mt-1 text-xs text-emerald-200/60">Minted when your requests are approved</p>
        </div>
      </div>

      {/* Incoming Approval Requests Inbox (Sent to Current User ID) */}
      <div className="rounded-2xl border border-emerald-800/70 bg-[#0B1510] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-900/50 pb-4">
          <div className="flex items-center gap-2.5">
            <Inbox className="h-5 w-5 text-[#A3E635]" />
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                Incoming Approval Requests for Your User ID ({incomingPendingRequests.length})
              </h3>
              <p className="text-xs text-emerald-200/65">
                Inspect uploaded images, videos, or documents sent to <span className="font-mono text-emerald-200">{currentUser.id}</span> and approve or reject them.
              </p>
            </div>
          </div>

          {!isCloudSynced && peerCandidates.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-emerald-200/65">Local User Switcher:</span>
              <select
                value={currentUser.id}
                onChange={(e) => switchLocalProfileId(e.target.value)}
                className="rounded-lg border border-emerald-800 bg-[#070D0A] px-2.5 py-1.5 font-mono text-xs text-[#A3E635] focus:border-[#A3E635] focus:outline-none"
              >
                <option value={currentUser.id}>
                  {currentUser.name} ({currentUser.id})
                </option>
                {peerCandidates.map((peer) => (
                  <option key={peer.id} value={peer.id}>
                    {peer.name} ({peer.id})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {incomingPendingRequests.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-emerald-900/70 p-6 text-center text-xs text-emerald-200/65">
            <p>
              No pending approval requests are currently assigned to <code className="font-mono text-[#A3E635]">{currentUser.id}</code>.
            </p>
            <p className="mt-1 text-emerald-200/50">
              Share your User ID above with another member so their submissions route automatically to your inbox.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {incomingPendingRequests.map((req) => {
              const isSelf = req.requesterId === currentUser.id;
              return (
                <div
                  key={req.id}
                  className="rounded-xl border border-emerald-800/70 bg-[#070D0A] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-200/70">
                        <span className="font-semibold text-white">{req.requesterName}</span>
                        <code className="rounded bg-[#13261D] px-1.5 py-0.5 font-mono text-[11px] text-emerald-300">
                          From ID: {req.requesterId}
                        </code>
                        <span aria-hidden="true">→</span>
                        <code className="rounded bg-[#13261D] px-1.5 py-0.5 font-mono text-[11px] text-[#A3E635]">
                          To ID: {req.reviewerId}
                        </code>
                      </div>
                      <h4 className="mt-1.5 font-display text-sm font-semibold text-white">
                        {req.title}
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-emerald-100/75">
                        {req.activitySummary}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="font-mono text-base font-semibold text-[#A3E635] tabular-nums">
                        +{req.estimatedReductionKg} kg CO₂e
                      </p>
                      <p className="text-[11px] text-emerald-200/60">
                        {Math.max(1, Math.round(req.estimatedReductionKg))} credits on approval
                      </p>
                    </div>
                  </div>

                  <ProofMediaPreview
                    attachmentName={req.attachmentName}
                    attachmentUrl={req.attachmentUrl}
                    attachmentMimeType={req.attachmentMimeType}
                    attachmentMediaKind={req.attachmentMediaKind}
                    attachmentSizeBytes={req.attachmentSizeBytes}
                  />

                  <div className="mt-3 flex flex-col gap-2.5 border-t border-emerald-900/50 pt-3 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      placeholder="Optional peer verification note..."
                      value={peerReviewNotes[req.submissionId] ?? ''}
                      onChange={(e) =>
                        setPeerReviewNotes((prev) => ({
                          ...prev,
                          [req.submissionId]: e.target.value,
                        }))
                      }
                      className="flex-1 rounded-lg border border-emerald-900 bg-[#0B1510] px-3 py-2 text-xs text-white placeholder:text-emerald-200/35"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isSelf && !isFirebaseAdmin}
                        onClick={() =>
                          reviewSubmission(
                            req.submissionId,
                            'Verified',
                            peerReviewNotes[req.submissionId] ||
                              'Proof verified by recipient User ID.'
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#A3E635] px-3.5 py-2 text-xs font-semibold text-[#07110B] hover:bg-[#BEF264] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Approve &amp; Credit</span>
                      </button>
                      <button
                        type="button"
                        disabled={isSelf && !isFirebaseAdmin}
                        onClick={() =>
                          reviewSubmission(
                            req.submissionId,
                            'Rejected',
                            peerReviewNotes[req.submissionId] ||
                              'Proof did not verify the claimed reduction.'
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-950/30 px-3.5 py-2 text-xs font-semibold text-red-200 hover:bg-red-950/60 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Quick Solo-Test Switcher for Pending Outgoing Requests in Local Mode */}
        {outgoingPendingRequestsForSoloSwitch.length > 0 && (
          <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-950/20 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-amber-200">
                Outgoing Requests Automatically Dispatched ({outgoingPendingRequestsForSoloSwitch.length} pending peer approval)
              </p>
              <span className="text-[11px] text-amber-200/70">
                Self-approval is blocked for {currentUser.id}
              </span>
            </div>
            <div className="mt-2.5 space-y-2">
              {outgoingPendingRequestsForSoloSwitch.map((req) => (
                <div
                  key={req.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-900/60 bg-[#070D0A] px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-white">{req.title}</p>
                    <p className="text-[11px] text-emerald-200/65">
                      Sent automatically to <span className="font-mono text-[#A3E635]">{req.reviewerName} ({req.reviewerId})</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchLocalProfileId(req.reviewerId)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#A3E635]/50 bg-[#13261D] px-3 py-1.5 text-[11px] font-semibold text-[#A3E635] hover:bg-[#1A3528] whitespace-nowrap"
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" />
                    <span>Switch to {req.reviewerId} &amp; Review</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Split: Submit Evidence + Submission Status */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Submit Evidence Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6 lg:col-span-5"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                Submit Carbon Reduction Proof
              </h3>
              <p className="mt-1 text-xs text-emerald-200/65">
                Upload image, video, or document proof &amp; auto-send for approval.
              </p>
            </div>
            <button
              type="button"
              onClick={handleFillSample}
              className="rounded-lg border border-emerald-800 bg-[#101F18] px-2.5 py-1 text-[11px] font-medium text-emerald-200 hover:border-[#A3E635] hover:text-[#A3E635] whitespace-nowrap"
            >
              Fill Sample
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-emerald-200/80">Activity Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., BESCOM Electricity Bill - Dec 2026"
              className="mt-1.5 w-full rounded-xl border border-emerald-900/70 bg-[#070D0A] px-3.5 py-2.5 text-sm text-white placeholder:text-emerald-200/35 focus:border-[#A3E635] focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-emerald-200/80">Evidence Type</label>
              <select
                value={evidenceType}
                onChange={(e) => setEvidenceType(e.target.value as EvidenceType)}
                className="mt-1.5 w-full rounded-xl border border-emerald-900/70 bg-[#070D0A] px-3 py-2.5 text-xs text-white focus:border-[#A3E635] focus:outline-none"
              >
                <option value="electricity_bill">Electricity Bill</option>
                <option value="public_transport">Public Transport Log</option>
                <option value="cycling_walking">Cycling / Walking Log</option>
                <option value="home_efficiency">Home Energy Efficiency</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-emerald-200/80">
                Verification Support Level
              </label>
              <select
                value={evidenceTier}
                onChange={(e) => setEvidenceTier(e.target.value as EvidenceTier)}
                className="mt-1.5 w-full rounded-xl border border-emerald-900/70 bg-[#070D0A] px-3 py-2.5 text-xs text-white focus:border-[#A3E635] focus:outline-none"
              >
                <option value="document_supported">Image / Video / Document Proof</option>
                <option value="self_reported">Self-Reported Activity</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-emerald-200/80">Period Key</label>
              <input
                type="text"
                value={periodKey}
                onChange={(e) => setPeriodKey(e.target.value)}
                placeholder="2026-11-electricity"
                className="mt-1.5 w-full rounded-xl border border-emerald-900/70 bg-[#070D0A] px-3 py-2 font-mono text-xs text-white focus:border-[#A3E635] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-emerald-200/80">Baseline (kg)</label>
              <input
                type="number"
                step="0.1"
                value={baselineKg}
                onChange={(e) => setBaselineKg(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-emerald-900/70 bg-[#070D0A] px-3 py-2 font-mono text-xs text-white focus:border-[#A3E635] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-emerald-200/80">Actual (kg)</label>
              <input
                type="number"
                step="0.1"
                value={actualKg}
                onChange={(e) => setActualKg(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-emerald-900/70 bg-[#070D0A] px-3 py-2 font-mono text-xs text-white focus:border-[#A3E635] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-emerald-200/80">
              Evidence Summary &amp; Baseline Assumption
            </label>
            <textarea
              rows={2}
              value={activitySummary}
              onChange={(e) => setActivitySummary(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-emerald-900/70 bg-[#070D0A] px-3.5 py-2 text-xs text-white focus:border-[#A3E635] focus:outline-none"
            />
          </div>

          {/* Real Image / Video / Document Upload */}
          <div className="rounded-xl border border-emerald-800/70 bg-[#070D0A] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-emerald-100">
                Upload Proof Media (Image / Video / Document)
              </label>
              {uploadedMedia && (
                <button
                  type="button"
                  onClick={() => {
                    setUploadedMedia(null);
                    setAttachmentName('');
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-red-300 hover:text-red-200"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Remove</span>
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_FILE_TYPES}
              onChange={(e) => void handleFileChange(e.target.files?.[0])}
              className="hidden"
            />

            <button
              type="button"
              disabled={uploadingMedia}
              onClick={() => fileInputRef.current?.click()}
              className="mt-2 flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-emerald-700/80 bg-[#0B1510] px-4 py-4 text-center transition-colors hover:border-[#A3E635] disabled:opacity-60"
            >
              {uploadingMedia ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin text-[#A3E635]" />
                  <span className="text-xs font-medium text-white">Uploading proof file...</span>
                </>
              ) : (
                <>
                  <Upload className="h-5 w-5 text-[#A3E635]" />
                  <span className="text-xs font-medium text-white">
                    Click to attach Photo, Video, or Document
                  </span>
                  <span className="text-[11px] text-emerald-200/55">
                    PNG, JPEG, WebP, MP4, WebM, MOV, PDF, TXT, CSV, DOC/DOCX (max 20 MB)
                  </span>
                </>
              )}
            </button>

            {uploadError && (
              <p className="mt-2 text-xs text-red-300">{uploadError}</p>
            )}

            {uploadedMedia && (
              <ProofMediaPreview
                attachmentName={uploadedMedia.attachmentName}
                attachmentUrl={uploadedMedia.attachmentUrl}
                attachmentMimeType={uploadedMedia.attachmentMimeType}
                attachmentMediaKind={uploadedMedia.attachmentMediaKind}
                attachmentSizeBytes={uploadedMedia.attachmentSizeBytes}
              />
            )}

            {!uploadedMedia && (
              <input
                type="text"
                value={attachmentName}
                onChange={(e) => setAttachmentName(e.target.value)}
                placeholder="Or enter reference filename (optional)"
                className="mt-2 w-full rounded-lg border border-emerald-900/70 bg-[#0B1510] px-3 py-1.5 font-mono text-[11px] text-emerald-100 placeholder:text-emerald-200/35 focus:border-[#A3E635] focus:outline-none"
              />
            )}
          </div>

          {/* Automatic Approval Request Target User ID */}
          <div className="rounded-xl border border-emerald-800/70 bg-[#070D0A] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#A3E635]">
                <UserCheck className="h-4 w-4" />
                <span>Auto-Approval Request Recipient</span>
              </div>
              <div className="flex rounded-lg border border-emerald-900 bg-[#0B1510] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setReviewerMode('auto')}
                  className={`rounded-md px-2 py-1 font-medium ${
                    reviewerMode === 'auto'
                      ? 'bg-[#13261D] text-[#A3E635]'
                      : 'text-emerald-200/65 hover:text-white'
                  }`}
                >
                  Select Peer
                </button>
                <button
                  type="button"
                  onClick={() => setReviewerMode('custom')}
                  className={`rounded-md px-2 py-1 font-medium ${
                    reviewerMode === 'custom'
                      ? 'bg-[#13261D] text-[#A3E635]'
                      : 'text-emerald-200/65 hover:text-white'
                  }`}
                >
                  Enter User ID
                </button>
              </div>
            </div>

            {reviewerMode === 'auto' ? (
              <select
                value={selectedPeerId || autoReviewer.id}
                onChange={(e) => setSelectedPeerId(e.target.value)}
                className="w-full rounded-lg border border-emerald-900/70 bg-[#0B1510] px-3 py-2 text-xs text-white focus:border-[#A3E635] focus:outline-none"
              >
                {peerCandidates.length === 0 ? (
                  <option value={autoReviewer.id}>
                    {autoReviewer.name} ({autoReviewer.id})
                  </option>
                ) : (
                  peerCandidates.map((peer) => (
                    <option key={peer.id} value={peer.id}>
                      {peer.name} · ID: {peer.id} {!peer.isSimulatedDemo ? '(Cloud User)' : '(Peer)'}
                    </option>
                  ))
                )}
              </select>
            ) : (
              <input
                type="text"
                value={customReviewerId}
                onChange={(e) => setCustomReviewerId(e.target.value)}
                placeholder="Paste recipient Firebase User ID (≠ your own ID)"
                className="w-full rounded-lg border border-emerald-900/70 bg-[#0B1510] px-3 py-2 font-mono text-xs text-white placeholder:text-emerald-200/35 focus:border-[#A3E635] focus:outline-none"
              />
            )}

            <p className="flex items-center gap-1.5 text-[11px] text-emerald-200/65">
              <Send className="h-3 w-3 shrink-0 text-[#A3E635]" />
              <span>
                Submitting automatically sends an approval request to{' '}
                <strong className="text-white">{effectiveReviewerName || 'recipient'}</strong>{' '}
                (<code className="font-mono text-[#A3E635]">{effectiveReviewerId || '—'}</code>).
              </span>
            </p>
          </div>

          {submitError && (
            <div className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-950/40 p-3 text-xs text-red-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{submitError}</span>
            </div>
          )}

          {submitSuccess && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/50 p-3 text-xs text-emerald-100">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#A3E635]" />
              <span>{submitSuccess}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={uploadingMedia}
            className="w-full rounded-xl bg-[#A3E635] px-5 py-3 text-sm font-semibold text-[#07110B] transition-colors hover:bg-[#BEF264] disabled:opacity-60"
          >
            Submit Proof &amp; Auto-Send Request (
            {Math.max(0, Number(baselineKg || 0) - Number(actualKg || 0)).toFixed(1)} kg CO₂e)
          </button>
        </form>

        {/* Submission Status List */}
        <div className="space-y-4 rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-lg font-semibold text-white">
              My Evidence Submissions
            </h3>

            <div className="flex items-center gap-1 rounded-xl border border-emerald-900/70 bg-[#070D0A] p-1">
              {(['All', 'Pending', 'Verified', 'Rejected'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    statusFilter === status
                      ? 'bg-[#13261D] text-[#A3E635]'
                      : 'text-emerald-200/65 hover:text-white'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filteredSubmissions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-emerald-900/70 p-8 text-center text-xs text-emerald-200/60">
                No submissions match this status filter.
              </div>
            ) : (
              filteredSubmissions.map((sub) => (
                <div
                  key={sub.id}
                  className="rounded-xl border border-emerald-900/60 bg-[#070D0A] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-200/65">
                        <span>{EVIDENCE_TYPE_LABELS[sub.evidenceType]}</span>
                        <span aria-hidden="true">·</span>
                        <span>{TIER_LABELS[sub.evidenceTier]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{sub.periodKey}</span>
                      </div>
                      <h4 className="mt-1 font-display text-sm font-semibold text-white">
                        {sub.title}
                      </h4>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      {sub.status === 'Verified' && (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-[#A3E635]" />
                          <span className="text-[#A3E635]">Verified</span>
                        </>
                      )}
                      {sub.status === 'Pending' && (
                        <>
                          <Clock className="h-4 w-4 text-amber-400" />
                          <span className="text-amber-300">Pending</span>
                        </>
                      )}
                      {sub.status === 'Rejected' && (
                        <>
                          <XCircle className="h-4 w-4 text-red-400" />
                          <span className="text-red-300">Rejected</span>
                        </>
                      )}
                    </div>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-emerald-100/75">
                    {sub.activitySummary}
                  </p>

                  {sub.assignedReviewerId && (
                    <p className="mt-2 text-[11px] text-emerald-200/70">
                      Approval request dispatched to{' '}
                      <span className="font-semibold text-white">
                        {sub.assignedReviewerName || sub.assignedReviewerId}
                      </span>{' '}
                      (<code className="font-mono text-[#A3E635]">{sub.assignedReviewerId}</code>)
                    </p>
                  )}

                  <ProofMediaPreview
                    attachmentName={sub.attachmentName}
                    attachmentUrl={sub.attachmentUrl}
                    attachmentMimeType={sub.attachmentMimeType}
                    attachmentMediaKind={sub.attachmentMediaKind}
                    attachmentSizeBytes={sub.attachmentSizeBytes}
                  />

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-emerald-900/40 pt-2.5 text-xs">
                    <span className="font-mono text-emerald-200/75 tabular-nums">
                      Avoided: {sub.estimatedReductionKg} kg CO₂e ({sub.baselineEmissionsKg} →{' '}
                      {sub.actualEmissionsKg} kg)
                    </span>
                    <span className="font-mono font-semibold text-[#A3E635] tabular-nums">
                      {sub.status === 'Verified'
                        ? `+${sub.creditsAwarded} credits minted`
                        : sub.status === 'Pending'
                          ? '0 credits (pending)'
                          : '0 credits (rejected)'}
                    </span>
                  </div>

                  {sub.reviewNote && (
                    <p className="mt-2 text-[11px] text-emerald-200/60">
                      Reviewer note ({sub.reviewedBy || 'Peer'}): {sub.reviewNote}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Green Credit Ledger & Transaction History */}
      <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <FileCheck2 className="h-5 w-5 text-[#A3E635]" />
            <h3 className="font-display text-lg font-semibold text-white">
              Green Credit Ledger &amp; Transaction History (Demo)
            </h3>
          </div>
          <span className="text-xs text-emerald-200/60">Non-monetary simulation ledger</span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead>
              <tr className="border-b border-emerald-900/60 text-xs text-emerald-200/60">
                <th className="py-3 pr-4 font-medium">Transaction</th>
                <th className="px-4 py-3 font-medium">Timestamp</th>
                <th className="px-4 py-3 font-medium text-right">Verified CO₂e</th>
                <th className="pl-4 py-3 font-medium text-right">Demo Credits</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-900/40">
              {userTransactions.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-xs text-emerald-200/60">
                    No credit transactions yet. Submit GreenProof evidence above to begin earning verified credits.
                  </td>
                </tr>
              ) : (
                userTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#101E17]">
                    <td className="py-3.5 pr-4">
                      <div className="font-medium text-white">{tx.title}</div>
                      <div className="text-xs text-emerald-200/60">{tx.note}</div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-emerald-200/75 tabular-nums">
                      {tx.timestamp}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-emerald-100 tabular-nums">
                      {tx.co2VerifiedKg > 0 ? `${tx.co2VerifiedKg.toFixed(1)} kg` : 'Bonus'}
                    </td>
                    <td className="pl-4 py-3.5 text-right font-mono text-sm font-semibold text-[#A3E635] tabular-nums">
                      +{tx.creditsDelta} cr
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
