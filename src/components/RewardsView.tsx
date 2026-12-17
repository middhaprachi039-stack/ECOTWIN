import { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Flame,
  Gift,
  HeartHandshake,
  Info,
  Lock,
  Package,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Ticket,
  Unlock,
  X,
  Zap,
} from 'lucide-react';
import { useEcoTwin } from '../context/EcoTwinContext';
import {
  COSMETIC_UPGRADES,
  DONATION_CAUSES,
  ECO_MULTIPLIER_EVENTS,
  LUCKY_DRAW_CAMPAIGNS,
  MYSTERY_BOX_IMAGE_URL,
  MYSTERY_BOX_POOL,
} from '../data/upgradeData';
import type { MysteryBoxClaimRecord, RewardCategory, RewardItem } from '../types/ecotwin';

type HubSection =
  | 'marketplace'
  | 'lottery'
  | 'cosmetics'
  | 'gift'
  | 'donate'
  | 'mystery'
  | 'multipliers';

const CATEGORIES: Array<'All' | RewardCategory> = [
  'All',
  'Physical',
  'Entertainment',
  'Student',
  'Shopping',
  'Environmental',
  'Lifestyle',
  'Exclusive',
];

export function RewardsView() {
  const {
    currentUser,
    residents,
    rewardStockMap,
    redemptions,
    redeemReward,
    lotteryEntries,
    lotteryWinners,
    enterLuckyDraw,
    unlockedCosmeticIds,
    equippedThemeId,
    equippedFrameId,
    unlockCosmetic,
    equipCosmetic,
    giftHistory,
    dailyGiftedRemaining,
    giftEcoPoints,
    donationRecords,
    causeRaisedBonus,
    donateEcoPoints,
    mysteryBoxAvailableCount,
    mysteryBoxEventUnlocked,
    mysteryBoxHistory,
    unlockEventMysteryBox,
    openMysteryBox,
    membershipTier,
    catalogRewards,
  } = useEcoTwin();

  const [section, setSection] = useState<HubSection>('marketplace');
  const [selectedCategory, setSelectedCategory] = useState<'All' | RewardCategory>('All');
  const [affordableOnly, setAffordableOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmItem, setConfirmItem] = useState<RewardItem | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Gifting form state
  const [recipientQuery, setRecipientQuery] = useState('');
  const [selectedRecipientId, setSelectedRecipientId] = useState<string>('');
  const [giftAmount, setGiftAmount] = useState<number>(50);
  const [giftNote, setGiftNote] = useState('');
  const [confirmGiftOpen, setConfirmGiftOpen] = useState(false);

  // Donation modal state
  const [selectedCauseId, setSelectedCauseId] = useState<string | null>(null);
  const [donationAmount, setDonationAmount] = useState<number>(100);

  // Mystery box animation state
  const [isOpeningBox, setIsOpeningBox] = useState(false);
  const [latestBoxReveal, setLatestBoxReveal] = useState<MysteryBoxClaimRecord | null>(null);

  const filteredRewards = useMemo(() => {
    return catalogRewards.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (affordableOnly && item.pointsCost > currentUser.ecoPoints) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hit =
          item.name.toLowerCase().includes(q) ||
          item.subCategory.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [catalogRewards, selectedCategory, affordableOnly, searchQuery, currentUser.ecoPoints]);

  const giftableNeighbors = useMemo(() => {
    return residents.filter((r) => {
      if (r.id === currentUser.id) return false;
      if (!recipientQuery.trim()) return true;
      return r.name.toLowerCase().includes(recipientQuery.toLowerCase());
    });
  }, [residents, currentUser.id, recipientQuery]);

  const selectedRecipient = residents.find((r) => r.id === selectedRecipientId) ?? null;
  const selectedCause = DONATION_CAUSES.find((c) => c.id === selectedCauseId) ?? null;

  const handleConfirmRedeem = () => {
    if (!confirmItem) return;
    const res = redeemReward(confirmItem.id);
    if (!res.ok) {
      setActionError(res.error ?? 'Could not redeem reward.');
    } else {
      setActionError(null);
      setConfirmItem(null);
    }
  };

  const handleConfirmGift = () => {
    if (!selectedRecipient) return;
    const res = giftEcoPoints(selectedRecipient.id, giftAmount, giftNote);
    if (!res.ok) {
      setActionError(res.error ?? 'Gift failed.');
    } else {
      setActionError(null);
      setConfirmGiftOpen(false);
      setGiftNote('');
    }
  };

  const handleConfirmDonation = () => {
    if (!selectedCause) return;
    const res = donateEcoPoints(selectedCause.id, donationAmount);
    if (!res.ok) {
      setActionError(res.error ?? 'Donation failed.');
    } else {
      setActionError(null);
      setSelectedCauseId(null);
    }
  };

  const handleOpenMysteryBox = () => {
    if (isOpeningBox) return;
    setActionError(null);
    setIsOpeningBox(true);
    window.setTimeout(() => {
      const res = openMysteryBox();
      setIsOpeningBox(false);
      if (!res.ok) {
        setActionError(res.error ?? 'Mystery Box could not be opened.');
      } else if (res.claim) {
        setLatestBoxReveal(res.claim);
      }
    }, 850);
  };

  const streakProgressForBox = Math.min(10, currentUser.streakDays);
  const streakPctForBox = Math.round((streakProgressForBox / 10) * 100);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[#A3E635]">
              GREEN REWARDS HUB
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
              Your Green Actions Deserve Great Rewards.
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-emerald-100/75">
              Redeem verified EcoPoints across simulated partner vouchers, eco-tech, free promotional
              lucky draws, cosmetic themes, peer gifts, and environmental causes.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center">
            <div className="rounded-xl border border-[#A3E635]/35 bg-[#102118] px-4 py-3">
              <p className="text-xs text-emerald-200/70">Available Balance</p>
              <p className="mt-0.5 font-mono text-2xl font-bold text-[#A3E635] tabular-nums">
                {currentUser.ecoPoints.toLocaleString()} <span className="text-xs">pts</span>
              </p>
            </div>
            <div className="rounded-xl border border-emerald-800/60 bg-[#0E1B14] px-4 py-3">
              <p className="text-xs text-emerald-200/70">Mystery Boxes Ready</p>
              <p className="mt-0.5 font-mono text-2xl font-bold text-white tabular-nums">
                {mysteryBoxAvailableCount}
              </p>
            </div>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 border-t border-emerald-950 pt-4">
          {(
            [
              { id: 'marketplace', label: 'Marketplace', icon: Package },
              { id: 'lottery', label: 'Green Lucky Draw', icon: Ticket },
              { id: 'mystery', label: `Mystery Green Box${mysteryBoxAvailableCount > 0 ? ` (${mysteryBoxAvailableCount})` : ''}`, icon: Gift },
              { id: 'cosmetics', label: 'Unlock Cosmetics', icon: Sparkles },
              { id: 'gift', label: 'Gift Eco-Points', icon: Send },
              { id: 'donate', label: 'Green Donations', icon: HeartHandshake },
              { id: 'multipliers', label: 'Multipliers & History', icon: Zap },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSection(tab.id);
                  setActionError(null);
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#A3E635] text-[#07110B]'
                    : 'border border-emerald-900/70 bg-[#0E1A14] text-emerald-100/80 hover:border-emerald-700 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {actionError && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-amber-500/40 bg-amber-950/35 px-4 py-2.5 text-xs text-amber-200">
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="ml-3 text-amber-200/70 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </section>

      {/* SECTION 1: MARKETPLACE */}
      {section === 'marketplace' && (
        <div className="space-y-6">
          {/* Active Multiplier Strip */}
          <div className="flex flex-col gap-3 rounded-2xl border border-emerald-800/60 bg-gradient-to-r from-[#0F2419] to-[#0B1510] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Zap className="mt-0.5 h-5 w-5 shrink-0 text-[#A3E635]" />
              <div>
                <p className="text-sm font-semibold text-white">
                  Simulated Demo Catalog · Clear Funding & Stock Disclosure
                </p>
                <p className="text-xs text-emerald-100/70">
                  All physical electronics, vouchers, and gift perks shown here represent simulated
                  hackathon demo rewards funded by demo partner pools or ECOTWIN demo credits.
                </p>
              </div>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-emerald-100 whitespace-nowrap">
              <input
                type="checkbox"
                checked={affordableOnly}
                onChange={(e) => setAffordableOnly(e.target.checked)}
                className="h-4 w-4 rounded border-emerald-700 accent-[#A3E635]"
              />
              <span>Affordable Only ({currentUser.ecoPoints} pts)</span>
            </label>
          </div>

          {/* Search & Category Filter */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-[#173526] text-[#A3E635] ring-1 ring-[#A3E635]/50'
                      : 'bg-[#0D1A14] text-emerald-200/70 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="relative w-full md:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-emerald-200/50" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search rewards..."
                className="w-full rounded-xl border border-emerald-900/70 bg-[#0B1510] py-2 pr-3 pl-9 text-xs text-white placeholder:text-emerald-200/40 focus:border-[#A3E635] focus:outline-none"
              />
            </div>
          </div>

          {/* Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredRewards.map((item) => {
              const stockLeft = rewardStockMap[item.id] ?? item.stock;
              const canAfford = currentUser.ecoPoints >= item.pointsCost;
              const pointsGap = item.pointsCost - currentUser.ecoPoints;

              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-emerald-900/60 bg-[#0B1510] transition-colors hover:border-emerald-700/80"
                >
                  <div>
                    {item.imageUrl ? (
                      <div className="relative h-44 w-full overflow-hidden bg-[#070D0A]">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="flex h-24 items-center justify-between border-b border-emerald-950 bg-[#0E1B15] px-5">
                        <span className="font-mono text-xs uppercase tracking-wider text-emerald-300/80">
                          {item.category} · {item.subCategory}
                        </span>
                        <Award className="h-5 w-5 text-[#A3E635]/80" />
                      </div>
                    )}

                    <div className="p-5">
                      <p className="font-mono text-xs text-emerald-300/75">
                        {item.fundingSource}
                        {item.sponsorName ? ` · ${item.sponsorName}` : ''}
                      </p>
                      <h3 className="mt-1.5 font-display text-lg font-semibold text-white">
                        {item.name}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-emerald-100/75">
                        {item.description}
                      </p>

                      <div className="mt-4 space-y-1.5 border-t border-emerald-950 pt-3 text-xs text-emerald-200/70">
                        <p>Eligibility: {item.eligibilityNote}</p>
                        <p>Fulfillment: {item.fulfillmentInfo}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-emerald-950 bg-[#09120D] px-5 py-3.5">
                    <div>
                      <p className="font-mono text-lg font-bold text-[#A3E635] tabular-nums">
                        {item.pointsCost.toLocaleString()} pts
                      </p>
                      <p className="font-mono text-xs text-emerald-200/60 tabular-nums">
                        Demo stock: {stockLeft}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={stockLeft <= 0 || !canAfford}
                      onClick={() => setConfirmItem(item)}
                      className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        stockLeft <= 0
                          ? 'cursor-not-allowed bg-emerald-950 text-emerald-200/40'
                          : canAfford
                            ? 'bg-[#A3E635] text-[#07110B] hover:bg-[#BEF264]'
                            : 'cursor-not-allowed border border-emerald-800/70 bg-transparent text-emerald-200/60'
                      }`}
                    >
                      {stockLeft <= 0
                        ? 'Out of Stock'
                        : canAfford
                          ? 'Redeem Reward'
                          : `Need ${pointsGap} pts`}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {filteredRewards.length === 0 && (
            <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-8 text-center text-sm text-emerald-200/70">
              No rewards match your filter. Try clearing the search box or toggling Affordable Only.
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: GREEN LUCKY DRAW */}
      {section === 'lottery' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#A3E635]/30 bg-[#0D1E15] p-5">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#A3E635]" />
              <div>
                <h3 className="font-display text-base font-semibold text-white">
                  100% Free Promotional Sustainability Sweepstakes
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-emerald-100/75">
                  ECOTWIN never charges money, never asks users to stake or lose earned EcoPoints,
                  and keeps draws strictly promotional. Earn free draw entries through verified green
                  activities, weekly EcoQuizzes, and streak milestones.
                  {membershipTier !== 'starter' &&
                    ' Your Green Membership grants +1 complimentary entry per campaign.'}
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {LUCKY_DRAW_CAMPAIGNS.map((campaign) => {
              const userTickets = lotteryEntries[campaign.id] ?? 0;
              const bonusCap = membershipTier !== 'starter' ? 1 : 0;
              const maxEntries = campaign.maxFreeEntries + bonusCap;
              return (
                <div
                  key={campaign.id}
                  className="overflow-hidden rounded-2xl border border-emerald-900/60 bg-[#0B1510]"
                >
                  {campaign.imageUrl && (
                    <div className="h-44 w-full overflow-hidden bg-[#070D0A]">
                      <img
                        src={campaign.imageUrl}
                        alt={campaign.prizeName}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  <div className="p-6">
                    <p className="font-mono text-xs text-[#A3E635]">{campaign.sponsorName}</p>
                    <h3 className="mt-1 font-display text-xl font-bold text-white">
                      {campaign.title}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-emerald-200">
                      Prize: {campaign.prizeName}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-emerald-100/75">
                      {campaign.description}
                    </p>

                    <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-emerald-950 bg-[#08100C] p-3.5 text-xs">
                      <div>
                        <span className="text-emerald-200/60">Closing Date</span>
                        <p className="mt-0.5 font-mono text-white">{campaign.closingDate}</p>
                      </div>
                      <div>
                        <span className="text-emerald-200/60">Your Free Tickets</span>
                        <p className="mt-0.5 font-mono text-[#A3E635] tabular-nums">
                          {userTickets} / {maxEntries} claimed
                        </p>
                      </div>
                    </div>

                    <p className="mt-3 text-xs text-emerald-200/65">
                      Rule: {campaign.eligibilityRule} · Total pool entries:{' '}
                      {(campaign.totalPoolEntries + userTickets).toLocaleString()}
                    </p>

                    <button
                      type="button"
                      disabled={userTickets >= maxEntries}
                      onClick={() => enterLuckyDraw(campaign.id)}
                      className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        userTickets >= maxEntries
                          ? 'cursor-not-allowed bg-emerald-950 text-emerald-200/50'
                          : 'bg-[#A3E635] text-[#07110B] hover:bg-[#BEF264]'
                      }`}
                    >
                      <Ticket className="h-4 w-4" />
                      <span>
                        {userTickets >= maxEntries
                          ? 'Max Free Entries Claimed'
                          : 'Claim Free Draw Entry (0 pts Cost)'}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Transparent Winner History */}
          <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6">
            <h3 className="font-display text-lg font-semibold text-white">
              Transparent Past Draw Winner History (Simulated Archive)
            </h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-emerald-950 text-emerald-200/60">
                    <th className="py-2.5 pr-4 font-medium">Draw Campaign</th>
                    <th className="py-2.5 pr-4 font-medium">Winner</th>
                    <th className="py-2.5 pr-4 font-medium">District</th>
                    <th className="py-2.5 pr-4 font-medium">Prize</th>
                    <th className="py-2.5 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-950/70">
                  {lotteryWinners.map((w) => (
                    <tr key={w.id} className="text-emerald-100/85">
                      <td className="py-3 pr-4 font-medium text-white">{w.drawTitle}</td>
                      <td className="py-3 pr-4">{w.winnerName}</td>
                      <td className="py-3 pr-4 text-emerald-200/70">{w.neighborhood}</td>
                      <td className="py-3 pr-4 text-[#A3E635]">{w.prizeName}</td>
                      <td className="py-3 font-mono text-emerald-200/70">{w.drawDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: MYSTERY GREEN BOX */}
      {section === 'mystery' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6 lg:col-span-7">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <div
                className={`relative h-48 w-full shrink-0 overflow-hidden rounded-2xl border border-[#A3E635]/40 bg-[#070D0A] sm:w-48 ${
                  isOpeningBox ? 'animate-pulse ring-2 ring-[#A3E635]' : ''
                }`}
              >
                <img
                  src={MYSTERY_BOX_IMAGE_URL}
                  alt="ECOTWIN Mystery Green Box"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                {mysteryBoxAvailableCount <= 0 && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/65 backdrop-blur-[2px]">
                    <Lock className="h-8 w-8 text-amber-300" />
                    <span className="mt-2 font-mono text-xs font-semibold text-amber-200">
                      LOCKED
                    </span>
                  </div>
                )}
              </div>

              <div className="flex-1">
                <p className="font-mono text-xs uppercase tracking-wider text-[#A3E635]">
                  MILESTONE EXCLUSIVE · NOT FOR POINT SALE
                </p>
                <h3 className="mt-1 font-display text-2xl font-bold text-white">
                  Mystery Green Box
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-emerald-100/75">
                  Mystery Green Boxes cannot be purchased with everyday EcoPoints. They unlock
                  strictly when you complete a continuous <strong>10-day Eco-Streak</strong> or meet
                  the active <strong>Earth Awareness Special Event</strong> milestone.
                </p>

                {/* 10-day streak progress */}
                <div className="mt-4 rounded-xl border border-emerald-950 bg-[#08100C] p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-emerald-100">
                      <Flame className="h-4 w-4 text-amber-400" />
                      <span>10-Day Streak Progress</span>
                    </span>
                    <span className="font-mono text-[#A3E635] tabular-nums">
                      {streakProgressForBox} / 10 days ({streakPctForBox}%)
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-emerald-950">
                    <div
                      className="h-full rounded-full bg-[#A3E635] transition-all duration-500"
                      style={{ width: `${streakPctForBox}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={mysteryBoxAvailableCount <= 0 || isOpeningBox}
                    onClick={handleOpenMysteryBox}
                    className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      mysteryBoxAvailableCount > 0
                        ? 'bg-[#A3E635] text-[#07110B] hover:bg-[#BEF264]'
                        : 'cursor-not-allowed border border-emerald-900 text-emerald-200/50'
                    }`}
                  >
                    {mysteryBoxAvailableCount > 0 ? (
                      <Unlock className="h-4 w-4" />
                    ) : (
                      <Lock className="h-4 w-4" />
                    )}
                    <span>
                      {isOpeningBox
                        ? 'Unlocking Reward...'
                        : mysteryBoxAvailableCount > 0
                          ? `Open Mystery Green Box (${mysteryBoxAvailableCount} ready)`
                          : 'Complete 10-Day Streak to Unlock'}
                    </span>
                  </button>

                  {!mysteryBoxEventUnlocked && (
                    <button
                      type="button"
                      onClick={unlockEventMysteryBox}
                      className="inline-flex items-center gap-2 rounded-xl border border-emerald-700/70 bg-[#0E1E16] px-4 py-2.5 text-xs font-medium text-emerald-100 hover:border-[#A3E635] whitespace-nowrap"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#A3E635]" />
                      <span>Claim Earth Awareness Event Box</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {latestBoxReveal && (
              <div className="mt-6 rounded-2xl border border-[#A3E635]/60 bg-[#12261B] p-5">
                <p className="font-mono text-xs text-[#A3E635]">MYSTERY REWARD REVEALED!</p>
                <h4 className="mt-1 font-display text-lg font-bold text-white">
                  {latestBoxReveal.rewardLabel}
                </h4>
                <p className="mt-1 text-xs text-emerald-100/80">
                  Unlocked via {latestBoxReveal.unlockedVia} · Credited immediately to your account.
                </p>
              </div>
            )}
          </div>

          {/* Odds Disclosure & Box History */}
          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5">
              <h4 className="font-display text-base font-semibold text-white">
                Disclosed Possible Box Contents & Drop Odds
              </h4>
              <ul className="mt-3 space-y-2.5">
                {MYSTERY_BOX_POOL.map((drop) => (
                  <li
                    key={drop.id}
                    className="flex items-center justify-between rounded-xl border border-emerald-950 bg-[#08100C] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-medium text-white">{drop.label}</p>
                      <p className="text-emerald-200/60">
                        {drop.type} · {drop.rarity}
                      </p>
                    </div>
                    <span className="font-mono font-semibold text-[#A3E635] tabular-nums">
                      {drop.oddsLabel}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5">
              <h4 className="font-display text-base font-semibold text-white">
                Your Mystery Box History
              </h4>
              {mysteryBoxHistory.length === 0 ? (
                <p className="mt-2 text-xs text-emerald-200/60">
                  No Mystery Green Boxes opened yet.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {mysteryBoxHistory.map((h) => (
                    <li
                      key={h.id}
                      className="rounded-xl border border-emerald-950 bg-[#08100C] p-3 text-xs"
                    >
                      <p className="font-semibold text-white">{h.rewardLabel}</p>
                      <p className="mt-0.5 text-emerald-200/65">
                        {h.unlockedVia} · {h.timestamp}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 4: UNLOCK NEW LEVELS (COSMETIC ONLY) */}
      {section === 'cosmetics' && (
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-900/60 bg-[#0D1A14] p-4 text-xs text-emerald-100/80">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#A3E635]" />
            <p>
              Optional aesthetic upgrades only: Unlock custom profile themes, luminous frames, and
              collectible crests using EcoPoints. Core carbon tracking, EcoQuizzes, and GreenProof
              verification always remain 100% open to every resident.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {COSMETIC_UPGRADES.map((cos) => {
              const unlocked = unlockedCosmeticIds.includes(cos.id);
              const equipped =
                (cos.slot === 'theme' && equippedThemeId === cos.id) ||
                (cos.slot === 'frame' && equippedFrameId === cos.id);
              const canAfford = currentUser.ecoPoints >= cos.pointsCost;

              return (
                <div
                  key={cos.id}
                  className="flex flex-col justify-between rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs uppercase text-emerald-300/80">
                        Slot: {cos.slot}
                      </span>
                      <span
                        className="h-4 w-4 rounded-full border border-white/20"
                        style={{ backgroundColor: cos.previewAccentHex }}
                      />
                    </div>
                    <h3 className="mt-2 font-display text-lg font-semibold text-white">
                      {cos.name}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/75">
                      {cos.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-emerald-950 pt-4">
                    <span className="font-mono text-base font-bold text-[#A3E635] tabular-nums">
                      {cos.pointsCost} pts
                    </span>

                    {unlocked ? (
                      cos.slot === 'badge' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A3E635]">
                          <CheckCircle2 className="h-4 w-4" /> Unlocked on Profile
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            equipCosmetic(equipped ? null : cos.id, cos.slot as 'theme' | 'frame')
                          }
                          className={`rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap ${
                            equipped
                              ? 'border border-[#A3E635] bg-[#13261D] text-[#A3E635]'
                              : 'bg-[#A3E635] text-[#07110B]'
                          }`}
                        >
                          {equipped ? 'Equipped (Click to Unequip)' : 'Equip Cosmetic'}
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => unlockCosmetic(cos.id)}
                        className={`rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap ${
                          canAfford
                            ? 'bg-[#A3E635] text-[#07110B] hover:bg-[#BEF264]'
                            : 'cursor-not-allowed border border-emerald-900 text-emerald-200/50'
                        }`}
                      >
                        {canAfford ? 'Unlock & Equip' : `Need ${cos.pointsCost - currentUser.ecoPoints} pts`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 5: GIFT ECO-POINTS */}
      {section === 'gift' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6 lg:col-span-7">
            <h3 className="font-display text-lg font-semibold text-white">
              Gift Eco-Points to a Neighbor or Teammate
            </h3>
            <p className="mt-1 text-xs text-emerald-100/75">
              Share earned demo EcoPoints to encourage neighbors nearing a reward or community
              milestone. Anti-fraud controls enforce daily gifting limits and balance checks.
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-950 bg-[#08100C] px-4 py-3 text-xs">
              <span className="text-emerald-200/75">
                Daily Remaining Gift Limit:{' '}
                <strong className="font-mono text-[#A3E635] tabular-nums">
                  {dailyGiftedRemaining} pts
                </strong>
              </span>
              <span className="text-emerald-200/75">
                Your Balance:{' '}
                <strong className="font-mono text-white tabular-nums">
                  {currentUser.ecoPoints} pts
                </strong>
              </span>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-medium text-emerald-200/80">
                1. Search & Select Recipient
              </label>
              <div className="relative mt-1.5">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-emerald-200/50" />
                <input
                  type="text"
                  value={recipientQuery}
                  onChange={(e) => setRecipientQuery(e.target.value)}
                  placeholder="Filter neighbors by name..."
                  className="w-full rounded-xl border border-emerald-900/70 bg-[#08100C] py-2 pr-3 pl-9 text-xs text-white focus:border-[#A3E635] focus:outline-none"
                />
              </div>

              <div className="mt-2.5 grid max-h-44 gap-2 overflow-y-auto sm:grid-cols-2">
                {giftableNeighbors.map((neighbor) => {
                  const isSel = selectedRecipientId === neighbor.id;
                  return (
                    <button
                      key={neighbor.id}
                      type="button"
                      onClick={() => setSelectedRecipientId(neighbor.id)}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs transition-colors ${
                        isSel
                          ? 'border-[#A3E635] bg-[#13261D] text-white'
                          : 'border-emerald-950 bg-[#08100C] text-emerald-100/80 hover:border-emerald-800'
                      }`}
                    >
                      <span className="truncate font-medium">{neighbor.name}</span>
                      <span className="ml-2 shrink-0 font-mono text-emerald-300/75 tabular-nums">
                        {neighbor.ecoPoints} pts
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-emerald-200/80">
                  2. Points to Gift (min 10)
                </label>
                <input
                  type="number"
                  min={10}
                  max={Math.min(currentUser.ecoPoints, dailyGiftedRemaining)}
                  value={giftAmount}
                  onChange={(e) => setGiftAmount(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-xl border border-emerald-900/70 bg-[#08100C] px-3 py-2 font-mono text-sm text-white focus:border-[#A3E635] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-emerald-200/80">
                  3. Recognition Note (Optional)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={giftNote}
                  onChange={(e) => setGiftNote(e.target.value)}
                  placeholder="Great bike commute streak!"
                  className="mt-1.5 w-full rounded-xl border border-emerald-900/70 bg-[#08100C] px-3 py-2 text-xs text-white focus:border-[#A3E635] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={!selectedRecipient || giftAmount < 10}
              onClick={() => setConfirmGiftOpen(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#A3E635] px-5 py-2.5 text-xs font-semibold text-[#07110B] hover:bg-[#BEF264] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              <Send className="h-4 w-4" />
              <span>
                {selectedRecipient
                  ? `Review Gift to ${selectedRecipient.name}`
                  : 'Select a Neighbor First'}
              </span>
            </button>
          </div>

          <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6 lg:col-span-5">
            <h4 className="font-display text-base font-semibold text-white">
              Gift Transaction History
            </h4>
            {giftHistory.length === 0 ? (
              <p className="mt-3 text-xs text-emerald-200/60">
                No Eco-Point gifts sent yet. Select a neighbor to send your first recognition gift.
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {giftHistory.map((g) => (
                  <li
                    key={g.id}
                    className="rounded-xl border border-emerald-950 bg-[#08100C] p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between font-semibold text-white">
                      <span>To {g.recipientName}</span>
                      <span className="font-mono text-[#A3E635] tabular-nums">-{g.amount} pts</span>
                    </div>
                    <p className="mt-1 text-emerald-100/75">{g.note}</p>
                    <p className="mt-1 font-mono text-emerald-200/50">{g.timestamp}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* SECTION 6: GREEN DONATION */}
      {section === 'donate' && (
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-900/60 bg-[#0D1A14] p-4 text-xs text-emerald-100/80">
            <HeartHandshake className="mt-0.5 h-4 w-4 shrink-0 text-[#A3E635]" />
            <p>
              <strong>Clear Distinction:</strong> Contributions here donate simulated ECOTWIN
              EcoPoints toward demo district environmental pools — these are non-monetary eco-point
              allocations and not cash tax-deductible financial transactions.
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {DONATION_CAUSES.map((cause) => {
              const totalRaised = cause.communityPointsRaised + (causeRaisedBonus[cause.id] ?? 0);
              const pct = Math.min(100, Math.round((totalRaised / cause.goalPoints) * 100));

              return (
                <div
                  key={cause.id}
                  className="flex flex-col justify-between rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-5"
                >
                  <div>
                    <p className="font-mono text-xs text-[#A3E635]">{cause.organization}</p>
                    <h3 className="mt-1.5 font-display text-lg font-semibold text-white">
                      {cause.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-emerald-100/75">
                      {cause.description}
                    </p>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-white tabular-nums">
                          {totalRaised.toLocaleString()} / {cause.goalPoints.toLocaleString()} pts
                        </span>
                        <span className="font-mono text-[#A3E635] tabular-nums">{pct}%</span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-emerald-950">
                        <div
                          className="h-full rounded-full bg-[#A3E635]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <p className="mt-3 rounded-lg bg-[#08100C] p-2.5 text-xs text-emerald-200/75">
                      Impact Update: {cause.recentUpdate}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCauseId(cause.id);
                      setDonationAmount(100);
                    }}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#A3E635] px-4 py-2.5 text-xs font-semibold text-[#07110B] hover:bg-[#BEF264] whitespace-nowrap"
                  >
                    <HeartHandshake className="h-4 w-4" />
                    <span>Donate Demo EcoPoints</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 7: MULTIPLIERS & HISTORY */}
      {section === 'multipliers' && (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            {ECO_MULTIPLIER_EVENTS.map((ev) => (
              <div
                key={ev.id}
                className="rounded-2xl border border-[#A3E635]/35 bg-[#0D1E15] p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#A3E635]">
                    {ev.multiplier}x MULTIPLIER
                  </span>
                  <span className="font-mono text-xs text-emerald-200/70">{ev.durationLabel}</span>
                </div>
                <h3 className="mt-2 font-display text-base font-bold text-white">{ev.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/75">
                  {ev.description}
                </p>
                <p className="mt-3 border-t border-emerald-900/70 pt-2.5 text-xs text-emerald-200/70">
                  Scope: {ev.eligibleScope}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6">
              <h3 className="font-display text-lg font-semibold text-white">
                Redemption History & Claim Codes
              </h3>
              {redemptions.length === 0 ? (
                <p className="mt-3 text-xs text-emerald-200/60">
                  No marketplace rewards redeemed yet. Browse Physical, Student, Entertainment, or
                  Environmental rewards to get started.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {redemptions.map((r) => (
                    <li
                      key={r.id}
                      className="rounded-xl border border-emerald-950 bg-[#08100C] p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between font-semibold text-white">
                        <span>{r.rewardName}</span>
                        <span className="font-mono text-[#A3E635] tabular-nums">
                          -{r.pointsSpent} pts
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-emerald-300">
                        Demo Claim Code: {r.claimCode}
                      </p>
                      <p className="mt-0.5 text-emerald-200/60">
                        {r.status} · {r.timestamp}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl border border-emerald-900/60 bg-[#0B1510] p-6">
              <h3 className="font-display text-lg font-semibold text-white">
                Green Cause Donations Log
              </h3>
              {donationRecords.length === 0 ? (
                <p className="mt-3 text-xs text-emerald-200/60">
                  No eco-point cause donations recorded yet.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {donationRecords.map((d) => (
                    <li
                      key={d.id}
                      className="rounded-xl border border-emerald-950 bg-[#08100C] p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between font-semibold text-white">
                        <span>{d.causeTitle}</span>
                        <span className="font-mono text-[#A3E635] tabular-nums">
                          -{d.pointsDonated} pts
                        </span>
                      </div>
                      <p className="mt-1 text-emerald-200/80">{d.impactAchievedLabel}</p>
                      <p className="mt-0.5 font-mono text-emerald-200/50">{d.timestamp}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM REDEMPTION MODAL */}
      {confirmItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-emerald-800 bg-[#0B1510] p-6 shadow-2xl">
            <h3 className="font-display text-xl font-bold text-white">Confirm Reward Redemption</h3>
            <p className="mt-2 text-xs leading-relaxed text-emerald-100/75">
              You are about to redeem <strong>{confirmItem.name}</strong> for{' '}
              <span className="font-mono font-semibold text-[#A3E635]">
                {confirmItem.pointsCost} EcoPoints
              </span>
              .
            </p>
            <div className="mt-4 rounded-xl border border-emerald-950 bg-[#08100C] p-3.5 text-xs text-emerald-200/80 space-y-1">
              <p>Funding: {confirmItem.fundingSource}</p>
              <p>Fulfillment: {confirmItem.fulfillmentInfo}</p>
              <p className="font-mono text-white">
                Remaining Balance After Confirm:{' '}
                {(currentUser.ecoPoints - confirmItem.pointsCost).toLocaleString()} pts
              </p>
            </div>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmItem(null)}
                className="rounded-xl border border-emerald-900 px-4 py-2 text-xs font-medium text-emerald-200 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRedeem}
                className="rounded-xl bg-[#A3E635] px-5 py-2 text-xs font-semibold text-[#07110B] hover:bg-[#BEF264]"
              >
                Confirm & Generate Demo Code
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM GIFT MODAL */}
      {confirmGiftOpen && selectedRecipient && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-emerald-800 bg-[#0B1510] p-6 shadow-2xl">
            <h3 className="font-display text-xl font-bold text-white">Confirm Eco-Point Gift</h3>
            <p className="mt-2 text-xs text-emerald-100/80">
              Send <strong className="font-mono text-[#A3E635]">{giftAmount} EcoPoints</strong> to{' '}
              <strong>{selectedRecipient.name}</strong>?
            </p>
            <p className="mt-2 rounded-xl border border-emerald-950 bg-[#08100C] p-3 text-xs text-emerald-200/75">
              Note: {giftNote.trim() || 'Thanks for powering our neighborhood carbon goal!'}
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmGiftOpen(false)}
                className="rounded-xl border border-emerald-900 px-4 py-2 text-xs font-medium text-emerald-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmGift}
                className="rounded-xl bg-[#A3E635] px-5 py-2 text-xs font-semibold text-[#07110B]"
              >
                Confirm Transfer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM DONATION MODAL */}
      {selectedCause && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-emerald-800 bg-[#0B1510] p-6 shadow-2xl">
            <h3 className="font-display text-xl font-bold text-white">Donate Demo EcoPoints</h3>
            <p className="mt-1.5 text-xs text-emerald-200/75">{selectedCause.title}</p>

            <label className="mt-4 block text-xs font-medium text-emerald-100">
              Points to Contribute (min 25, max {currentUser.ecoPoints})
            </label>
            <div className="mt-2 flex gap-2">
              {[50, 100, 200].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setDonationAmount(preset)}
                  className={`rounded-lg px-3 py-1.5 font-mono text-xs ${
                    donationAmount === preset
                      ? 'bg-[#A3E635] font-semibold text-[#07110B]'
                      : 'border border-emerald-900 text-emerald-200'
                  }`}
                >
                  {preset} pts
                </button>
              ))}
            </div>
            <input
              type="number"
              min={25}
              max={currentUser.ecoPoints}
              value={donationAmount}
              onChange={(e) => setDonationAmount(Number(e.target.value))}
              className="mt-2.5 w-full rounded-xl border border-emerald-900/70 bg-[#08100C] px-3 py-2 font-mono text-sm text-white focus:border-[#A3E635] focus:outline-none"
            />
            <p className="mt-2 text-xs text-[#A3E635]">
              Estimated Demo Impact: ~
              {Math.max(
                1,
                Math.round((donationAmount / selectedCause.pointsPerImpactUnit) * 10) / 10
              )}{' '}
              {selectedCause.impactUnitLabel}
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedCauseId(null)}
                className="rounded-xl border border-emerald-900 px-4 py-2 text-xs font-medium text-emerald-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDonation}
                className="rounded-xl bg-[#A3E635] px-5 py-2 text-xs font-semibold text-[#07110B]"
              >
                Confirm Donation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
