import { useEffect, useState } from 'react';
import { Globe2, Loader2, LocateFixed, MapPin, Search } from 'lucide-react';
import {
  getGridFactorForCountry,
  searchBuiltInLocations,
  slugifyCityPoolId,
} from '../data/globalLocations';
import { useEcoTwin, type GlobalLocationInput } from '../context/EcoTwinContext';

interface SearchResultItem {
  id?: string;
  city: string;
  state?: string;
  country: string;
  countryCode: string;
  lat: number;
  lon: number;
  displayName: string;
  gridFactorKgPerKwh: number;
}

interface GlobalLocationPickerProps {
  selectedLocation?: GlobalLocationInput | null;
  onSelect: (location: GlobalLocationInput) => void | Promise<void>;
  compact?: boolean;
  autoApplyGridFactorDefault?: boolean;
  title?: string;
}

export function GlobalLocationPicker({
  selectedLocation,
  onSelect,
  compact = false,
  autoApplyGridFactorDefault = true,
  title = 'Worldwide Location & Regional Grid Selector',
}: GlobalLocationPickerProps) {
  const {
    requestBrowserLocation,
    locationPromptStatus,
    locationError,
    detectedGlobalLocation,
  } = useEcoTwin();

  const [query, setQuery] = useState('');
  const [applyGridFactor, setApplyGridFactor] = useState(autoApplyGridFactorDefault);
  const [remoteResults, setRemoteResults] = useState<SearchResultItem[]>([]);
  const [searchingRemote, setSearchingRemote] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const activeSelection = selectedLocation ?? detectedGlobalLocation ?? null;

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setRemoteResults([]);
      setSearchingRemote(false);
      return;
    }

    let cancelled = false;
    setSearchingRemote(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/location/search?q=${encodeURIComponent(trimmed)}`);
        if (!res.ok) {
          if (!cancelled) setRemoteResults([]);
          return;
        }
        const payload = (await res.json()) as {
          results?: Array<{
            city: string;
            state?: string;
            country: string;
            countryCode: string;
            lat: number;
            lon: number;
            displayName: string;
          }>;
        };
        if (cancelled) return;
        const mapped: SearchResultItem[] = (payload.results ?? []).map((item) => ({
          id: slugifyCityPoolId(item.city, item.countryCode),
          city: item.city,
          state: item.state,
          country: item.country,
          countryCode: item.countryCode,
          lat: item.lat,
          lon: item.lon,
          displayName: item.displayName,
          gridFactorKgPerKwh: getGridFactorForCountry(item.countryCode, item.country),
        }));
        setRemoteResults(mapped);
      } catch {
        if (!cancelled) setRemoteResults([]);
      } finally {
        if (!cancelled) setSearchingRemote(false);
      }
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const builtInMatches: SearchResultItem[] = searchBuiltInLocations(query).map((loc) => ({
    id: loc.id,
    city: loc.city,
    state: loc.state,
    country: loc.country,
    countryCode: loc.countryCode,
    lat: loc.lat,
    lon: loc.lon,
    displayName: loc.displayName,
    gridFactorKgPerKwh: loc.gridFactorKgPerKwh,
  }));

  // Combine built-in + worldwide OpenStreetMap matches without duplicate city+country entries
  const combinedResults: SearchResultItem[] = [];
  const seenKeys = new Set<string>();
  for (const item of [...builtInMatches, ...remoteResults]) {
    const key = `${item.city.toLowerCase()}|${item.countryCode.toLowerCase()}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    combinedResults.push(item);
  }

  const handleUseGps = async () => {
    setGpsError(null);
    const resolved = await requestBrowserLocation({ autoApplyPool: false });
    if (resolved) {
      await onSelect({ ...resolved, applyGridFactor });
    } else {
      setGpsError(
        locationError || 'Unable to access GPS. Please allow browser location permission or search your city below.'
      );
    }
  };

  const handlePickItem = async (item: SearchResultItem) => {
    await onSelect({
      id: item.id,
      city: item.city,
      state: item.state,
      country: item.country,
      countryCode: item.countryCode,
      lat: item.lat,
      lon: item.lon,
      applyGridFactor,
    });
  };

  const isRequestingGps = locationPromptStatus === 'requesting';

  return (
    <div className="rounded-xl border border-emerald-900/70 bg-[#070D0A] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#A3E635]">
          <Globe2 className="h-4 w-4 shrink-0" />
          <span>{title}</span>
        </div>

        <button
          type="button"
          disabled={isRequestingGps}
          onClick={() => void handleUseGps()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#A3E635] px-3 py-1.5 text-xs font-semibold text-[#07110B] transition-colors hover:bg-[#BEF264] disabled:opacity-60 whitespace-nowrap"
        >
          {isRequestingGps ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <LocateFixed className="h-3.5 w-3.5" />
          )}
          <span>{isRequestingGps ? 'Detecting GPS...' : 'Use Current Location (GPS)'}</span>
        </button>
      </div>

      {activeSelection && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-800/70 bg-[#0D1A13] px-3 py-2 text-xs">
          <div className="flex items-center gap-2 text-white">
            <MapPin className="h-3.5 w-3.5 text-[#A3E635] shrink-0" />
            <span className="font-medium">
              {[activeSelection.city, activeSelection.state, activeSelection.country]
                .filter(Boolean)
                .join(', ')}
            </span>
          </div>
          <span className="font-mono text-[#A3E635] tabular-nums">
            Grid: {getGridFactorForCountry(activeSelection.countryCode, activeSelection.country)} kg CO₂e/kWh
          </span>
        </div>
      )}

      {(gpsError || (locationPromptStatus === 'denied' && locationError)) && (
        <p className="rounded-lg border border-amber-500/40 bg-amber-950/30 px-3 py-2 text-[11px] text-amber-200">
          {gpsError || locationError}
        </p>
      )}

      <div className="relative">
        <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-emerald-300/60" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search any city or country worldwide (e.g. Delhi, London, Tokyo, Nairobi, São Paulo)..."
          className="w-full rounded-lg border border-emerald-900/80 bg-[#0B1510] py-2 pr-8 pl-9 text-xs text-white placeholder:text-emerald-200/40 focus:border-[#A3E635] focus:outline-none"
        />
        {searchingRemote && (
          <Loader2 className="absolute top-2.5 right-3 h-4 w-4 animate-spin text-[#A3E635]" />
        )}
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-[11px] text-emerald-200/75">
        <input
          type="checkbox"
          checked={applyGridFactor}
          onChange={(e) => setApplyGridFactor(e.target.checked)}
          className="h-3.5 w-3.5 rounded border-emerald-700 accent-[#A3E635]"
        />
        <span>Auto-apply selected country&rsquo;s electricity emission factor (kg CO₂e/kWh)</span>
      </label>

      <div
        className={`grid gap-1.5 overflow-y-auto pr-1 ${
          compact ? 'max-h-36 grid-cols-1 sm:grid-cols-2' : 'max-h-48 grid-cols-1 sm:grid-cols-2'
        }`}
      >
        {combinedResults.slice(0, compact ? 8 : 12).map((item) => {
          const isSelected =
            activeSelection &&
            activeSelection.city.toLowerCase() === item.city.toLowerCase() &&
            activeSelection.countryCode.toLowerCase() === item.countryCode.toLowerCase();

          return (
            <button
              key={`${item.city}-${item.countryCode}-${item.lat}`}
              type="button"
              onClick={() => void handlePickItem(item)}
              className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                isSelected
                  ? 'border-[#A3E635] bg-[#13291D] text-white'
                  : 'border-emerald-900/60 bg-[#0B1510] text-emerald-100/85 hover:border-[#A3E635]/60 hover:text-white'
              }`}
            >
              <div className="min-w-0">
                <p className="truncate font-medium">{item.city}</p>
                <p className="truncate text-[10px] text-emerald-200/60">
                  {[item.state, item.country].filter(Boolean).join(', ')}
                </p>
              </div>
              <span className="shrink-0 font-mono text-[10px] text-[#A3E635] tabular-nums">
                {item.gridFactorKgPerKwh} kg
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
