import React from 'react';
import { Download, ExternalLink, FileText, Film, Image as ImageIcon, Paperclip } from 'lucide-react';
import type { ProofMediaKind } from '../types/ecotwin';

interface ProofMediaPreviewProps {
  attachmentName?: string;
  attachmentUrl?: string;
  attachmentMimeType?: string;
  attachmentMediaKind?: ProofMediaKind;
  attachmentSizeBytes?: number;
}

function isSafeProofUrl(url?: string): url is string {
  if (!url) return false;
  if (/^\/api\/proof-files\/[a-zA-Z0-9_-]+\.[a-z0-9]{2,6}$/.test(url)) {
    return true;
  }
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(url)) {
    return true;
  }
  return false;
}

function formatBytes(bytes?: number): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ProofMediaPreview({
  attachmentName,
  attachmentUrl,
  attachmentMimeType,
  attachmentMediaKind,
  attachmentSizeBytes,
}: ProofMediaPreviewProps) {
  const safeUrl = isSafeProofUrl(attachmentUrl) ? attachmentUrl : null;
  if (!attachmentName && !safeUrl) return null;

  const inferredKind: ProofMediaKind =
    attachmentMediaKind ??
    (attachmentMimeType?.startsWith('image/')
      ? 'image'
      : attachmentMimeType?.startsWith('video/')
        ? 'video'
        : 'document');

  const sizeLabel = formatBytes(attachmentSizeBytes);

  return (
    <div className="mt-3 rounded-xl border border-emerald-900/60 bg-[#0A140F] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex min-w-0 items-center gap-2">
          {inferredKind === 'image' && <ImageIcon className="h-4 w-4 shrink-0 text-[#A3E635]" />}
          {inferredKind === 'video' && <Film className="h-4 w-4 shrink-0 text-[#A3E635]" />}
          {inferredKind === 'document' && <FileText className="h-4 w-4 shrink-0 text-[#A3E635]" />}
          {!safeUrl && !attachmentMediaKind && (
            <Paperclip className="h-4 w-4 shrink-0 text-emerald-300" />
          )}
          <span className="truncate font-mono text-emerald-100">
            {attachmentName || 'Uploaded Proof Media'}
          </span>
          <span className="rounded bg-[#13261D] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#A3E635]">
            {inferredKind}
          </span>
          {sizeLabel && (
            <span className="font-mono text-[11px] text-emerald-200/60">{sizeLabel}</span>
          )}
        </div>

        {safeUrl && (
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-800/80 bg-[#0D1A14] px-2.5 py-1 text-[11px] font-medium text-[#A3E635] hover:border-[#A3E635]"
            >
              <ExternalLink className="h-3 w-3" />
              <span>Open</span>
            </a>
            <a
              href={safeUrl}
              download={attachmentName || 'greenproof-evidence'}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-800/80 bg-[#0D1A14] px-2.5 py-1 text-[11px] font-medium text-emerald-100 hover:border-[#A3E635]"
            >
              <Download className="h-3 w-3" />
              <span>Download</span>
            </a>
          </div>
        )}
      </div>

      {safeUrl && inferredKind === 'image' && (
        <div className="mt-2.5 overflow-hidden rounded-lg border border-emerald-900/50 bg-black/50">
          <img
            src={safeUrl}
            alt={attachmentName || 'Uploaded GreenProof image evidence'}
            className="max-h-56 w-full object-contain"
          />
        </div>
      )}

      {safeUrl && inferredKind === 'video' && (
        <div className="mt-2.5 overflow-hidden rounded-lg border border-emerald-900/50 bg-black">
          <video
            src={safeUrl}
            controls
            playsInline
            preload="metadata"
            className="max-h-60 w-full"
          />
        </div>
      )}

      {!safeUrl && attachmentName && (
        <p className="mt-1.5 text-[11px] text-emerald-200/55">
          Reference attached (upload a real image, video, or document file to enable inline peer preview).
        </p>
      )}
    </div>
  );
}
