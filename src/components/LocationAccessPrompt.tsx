import { useState } from 'react';
import { Globe2, Loader2, LocateFixed, MapPin, X } from 'lucide-react';
import { useEcoTwin } from '../context/EcoTwinContext';
import { GlobalLocationPicker } from './GlobalLocationPicker';

export function LocationAccessPrompt() {
  const {
    locationPromptOpen,
    setLocationPromptOpen,
    locationPromptStatus,
    locationError,
    detectedGlobalLocation,
    requestBrowserLocation,
    selectGlobalLocation,
  } = useEcoTwin();

  const [showManualPicker, setShowManualPicker] = useState(false);

  if (!locationPromptOpen) return null;

  const isRequesting = locationPromptStatus === 'requesting';

  return (
    <div
      className="fixed inset-x-0 bottom-4 z-50 mx-auto w-[calc(100%-1.5rem)] max-w-xl"
      role="region"
      aria-label="Global location access prompt"
    >
      <div className="rounded-2xl border border-[#A3E635]/45 bg-[#0A140F]/95 p-5 shadow-2xl backdrop-blur-md">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#A3E635]/15 text-[#A3E635]">
              <LocateFixed className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#A3E635]">
                Global Location Access
              </p>
              <h3 className="mt-0.5 font-display text-base font-semibold text-white">
                {detectedGlobalLocation
                  ? `Detected: ${detectedGlobalLocation.city}, ${detectedGlobalLocation.country}`
                  : 'Allow Location Access for Your City & Grid Factor'}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-emerald-100/75">
                {isRequesting
                  ? 'Requesting fresh browser GPS access to detect your city and country electricity emission factor...'
                  : 'ECOTWIN asks for your live location each session so you join your local city Eco-Hub and use accurate country grid emission factors worldwide.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLocationPromptOpen(false)}
            className="rounded-lg p-1.5 text-emerald-200/65 hover:bg-emerald-950 hover:text-white"
            aria-label="Dismiss location prompt"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {locationError && (
          <p className="mt-3 rounded-lg border border-amber-500/40 bg-amber-950/35 px-3 py-2 text-xs text-amber-200">
            {locationError}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isRequesting}
            onClick={() => void requestBrowserLocation({ autoApplyPool: true })}
            className="inline-flex items-center gap-2 rounded-xl bg-[#A3E635] px-4 py-2 text-xs font-semibold text-[#07110B] transition-colors hover:bg-[#BEF264] disabled:opacity-60 whitespace-nowrap"
          >
            {isRequesting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <MapPin className="h-3.5 w-3.5" />
            )}
            <span>{isRequesting ? 'Requesting Location...' : 'Allow Location Access (GPS)'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowManualPicker((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-800 bg-[#101F18] px-3.5 py-2 text-xs font-medium text-emerald-100 hover:border-[#A3E635]/60 whitespace-nowrap"
          >
            <Globe2 className="h-3.5 w-3.5 text-[#A3E635]" />
            <span>{showManualPicker ? 'Hide City Search' : 'Choose City Worldwide'}</span>
          </button>

          <button
            type="button"
            onClick={() => setLocationPromptOpen(false)}
            className="ml-auto px-2 py-1.5 text-xs text-emerald-200/60 hover:text-white"
          >
            Not now
          </button>
        </div>

        {showManualPicker && (
          <div className="mt-4">
            <GlobalLocationPicker
              compact
              onSelect={async (loc) => {
                await selectGlobalLocation(loc);
                setLocationPromptOpen(false);
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
