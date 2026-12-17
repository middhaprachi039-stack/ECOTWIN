import { useState } from 'react';
import { Award, Search, Users } from 'lucide-react';
import { useEcoTwin } from '../context/EcoTwinContext';
import { getEcoLevel } from '../utils/carbonMath';

export function LeaderboardView() {
  const { neighborhoods, residents, currentUser } = useEcoTwin();
  const [districtFilter, setDistrictFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const sortedNeighborhoods = [...neighborhoods].sort(
    (a, b) =>
      b.verifiedCo2SavedKg / b.activeParticipants -
      a.verifiedCo2SavedKg / a.activeParticipants
  );

  const filteredResidents = [...residents]
    .filter((r) => (districtFilter === 'all' ? true : r.neighborhoodId === districtFilter))
    .filter((r) =>
      searchTerm.trim()
        ? r.name.toLowerCase().includes(searchTerm.trim().toLowerCase())
        : true
    )
    .sort((a, b) => b.verifiedCo2SavedKg - a.verifiedCo2SavedKg);

  return (
    <div className="space-y-6">
      {/* Neighborhood Fair Normalized Leaderboard */}
      <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#A3E635]">
              <Users className="h-4 w-4" />
              <span>Fair Normalized Neighborhood Rankings</span>
            </div>
            <h2 className="mt-1 font-display text-xl font-semibold text-white">
              Community Carbon Dividend Standings
            </h2>
          </div>
          <span className="text-xs text-emerald-200/60">
            Ranked by Verified kg CO₂e / Active Participant
          </span>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {sortedNeighborhoods.map((n, index) => {
            const perCapita = (n.verifiedCo2SavedKg / n.activeParticipants).toFixed(1);
            const pct = Math.min(100, Math.round((n.verifiedCo2SavedKg / n.monthlyTargetKg) * 100));
            const isMine = n.id === currentUser.neighborhoodId;
            return (
              <div
                key={n.id}
                className={`rounded-xl border p-5 ${
                  isMine
                    ? 'border-[#A3E635]/60 bg-[#0F1F17]'
                    : 'border-emerald-900/60 bg-[#070D0A]'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-[#A3E635]">Rank #{index + 1}</span>
                  <span className="text-emerald-200/65">
                    {isMine ? 'Your Neighborhood' : n.districtCode}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-lg font-semibold text-white">{n.name}</h3>
                <p className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
                  {perCapita} <span className="text-xs font-normal text-emerald-200/65">kg / resident</span>
                </p>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-emerald-950">
                  <div className="h-full rounded-full bg-[#A3E635]" style={{ width: `${pct}%` }} />
                </div>
                <div className="mt-2.5 flex items-center justify-between text-xs text-emerald-200/70">
                  <span className="font-mono tabular-nums">
                    {n.verifiedCo2SavedKg.toLocaleString()} kg total
                  </span>
                  <span className="font-mono tabular-nums">{pct}% of goal</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Individual Resident Leaderboard */}
      <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <Award className="h-4 w-4" />
              <span>Personal Resident Leaderboard (Simulated Demo Data)</span>
            </div>
            <h3 className="mt-1 font-display text-lg font-semibold text-white">
              Top Verified Contributors
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-emerald-200/50" />
              <input
                type="text"
                placeholder="Search resident..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="rounded-xl border border-emerald-900/70 bg-[#070D0A] py-2 pr-3 pl-8 text-xs text-white placeholder:text-emerald-200/40 focus:border-[#A3E635] focus:outline-none"
              />
            </div>

            <select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="rounded-xl border border-emerald-900/70 bg-[#070D0A] px-3 py-2 text-xs text-white focus:border-[#A3E635] focus:outline-none"
            >
              <option value="all">All Neighborhoods</option>
              {neighborhoods.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[660px] text-left text-sm">
            <thead>
              <tr className="border-b border-emerald-900/60 text-xs text-emerald-200/60">
                <th className="py-3 pr-4 font-medium">Rank</th>
                <th className="px-4 py-3 font-medium">Resident</th>
                <th className="px-4 py-3 font-medium">Neighborhood</th>
                <th className="px-4 py-3 font-medium">Level & Streak</th>
                <th className="px-4 py-3 font-medium text-right">Verified CO₂e</th>
                <th className="pl-4 py-3 font-medium text-right">Green Credits</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-900/40">
              {filteredResidents.map((res, idx) => {
                const hood = neighborhoods.find((n) => n.id === res.neighborhoodId)?.name ?? '';
                const lvl = getEcoLevel(res.ecoPoints);
                const isSelf = res.id === currentUser.id;
                return (
                  <tr
                    key={res.id}
                    className={isSelf ? 'bg-[#12261C]' : 'hover:bg-[#101E17]'}
                  >
                    <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-[#A3E635] tabular-nums">
                      #{idx + 1}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-900/60 font-mono text-xs font-semibold text-white">
                          {res.avatarInitials}
                        </div>
                        <div>
                          <div className="font-medium text-white">
                            {res.name} {isSelf ? '(You)' : ''}
                          </div>
                          <div className="text-[11px] text-emerald-200/55">
                            {res.badges.slice(0, 2).join(' · ')}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-emerald-100/80">{hood}</td>
                    <td className="px-4 py-3.5 text-xs text-emerald-200/75">
                      Lvl {lvl.level} · {res.streakDays}d streak
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold text-white tabular-nums">
                      {res.verifiedCo2SavedKg.toFixed(1)} kg
                    </td>
                    <td className="pl-4 py-3.5 text-right font-mono font-semibold text-[#A3E635] tabular-nums">
                      {res.greenCredits} cr
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
