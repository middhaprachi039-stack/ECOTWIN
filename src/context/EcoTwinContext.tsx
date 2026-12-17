import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  INITIAL_CARBON_PROFILE,
  INITIAL_CHALLENGES,
  INITIAL_DEMO_RESIDENTS,
  INITIAL_NEIGHBORHOODS,
  INITIAL_SUBMISSIONS,
  INITIAL_TRANSACTIONS,
  INITIAL_WEEKLY_TREND,
  ZERO_CARBON_PROFILE,
  ZERO_WEEKLY_TREND,
} from '../data/demoData';
import { getGridFactorForCountry, slugifyCityPoolId } from '../data/globalLocations';
import {
  SEED_AI_KNOWLEDGE_BASE,
  SEED_EMISSION_FACTORS,
  type SeedEmissionFactorDoc,
  type SeedFaqDoc,
} from '../data/seedData';
import {
  COSMETIC_UPGRADES,
  createInitialStreakCalendar,
  DONATION_CAUSES,
  ECO_MULTIPLIER_EVENTS,
  INITIAL_LUCKY_DRAW_WINNERS,
  LUCKY_DRAW_CAMPAIGNS,
  MEMBERSHIP_TIERS,
  MYSTERY_BOX_POOL,
  REWARD_CATALOG,
} from '../data/upgradeData';
import { seedDatabase, type SeedDatabaseReport } from '../services/seedDatabase';
import type {
  AppNotification,
  ApprovalRequest,
  CarbonBreakdown,
  CarbonProfileInput,
  Challenge,
  CosmeticUpgrade,
  CreditTransaction,
  DailyStreakDay,
  DashboardTab,
  DemoResident,
  DonationRecord,
  EmissionFactors,
  EvidenceTier,
  EvidenceType,
  ExtractedBillData,
  GreenProofSubmission,
  LuckyDrawWinner,
  MembershipHistoryRecord,
  MembershipTierDef,
  MembershipTierId,
  MysteryBoxClaimRecord,
  Neighborhood,
  PointGiftRecord,
  ProofMediaKind,
  QuizAttemptRecord,
  QuizSubmissionResult,
  RedemptionRecord,
  RewardItem,
  SanitizedQuiz,
  SanitizedQuizQuestion,
  SimulationScenario,
  UserRole,
  WeeklyTrendPoint,
} from '../types/ecotwin';
import {
  calculateCarbonBreakdown,
  DEFAULT_EMISSION_FACTORS,
  getEcoLevel,
  hasDuplicatePeriod,
  round1,
  simulateLifestyleScenario,
  type SimulationResult,
} from '../utils/carbonMath';

const STORAGE_KEY = 'ecotwin_hackathon_state_v1';

interface PersistedState {
  isAuthenticated: boolean;
  viewMode: 'landing' | 'dashboard';
  activeTab: DashboardTab;
  activeResidentId: string;
  userRoleOverride: UserRole;
  carbonProfile: CarbonProfileInput;
  emissionFactors: EmissionFactors;
  scenario: SimulationScenario;
  neighborhoods: Neighborhood[];
  residents: DemoResident[];
  submissions: GreenProofSubmission[];
  approvalRequests: ApprovalRequest[];
  transactions: CreditTransaction[];
  challenges: Challenge[];
  weeklyTrend: WeeklyTrendPoint[];
  localPointsDelta: number;
  rewardStockMap: Record<string, number>;
  redemptions: RedemptionRecord[];
  lotteryEntries: Record<string, number>;
  lotteryWinners: LuckyDrawWinner[];
  unlockedCosmeticIds: string[];
  equippedThemeId: string | null;
  equippedFrameId: string | null;
  giftHistory: PointGiftRecord[];
  dailyGiftedTotal: number;
  dailyGiftedDateKey: string;
  donationRecords: DonationRecord[];
  causeRaisedBonus: Record<string, number>;
  mysteryBoxEventUnlocked: boolean;
  mysteryBoxClaimsUsed: number;
  mysteryBoxHistory: MysteryBoxClaimRecord[];
  quizAttempts: QuizAttemptRecord[];
  claimedQuizIds: string[];
  membershipTier: MembershipTierId;
  membershipHistory: MembershipHistoryRecord[];
  longestStreak: number;
  localStreakBonus: number;
  streakShieldsRemaining: number;
  streakCalendar: DailyStreakDay[];
}

const DEFAULT_SCENARIO: SimulationScenario = {
  carTripsReplacedPerWeek: 3,
  avgTripDistanceKm: 8,
  replacementMode: 'transit',
  electricityReductionPct: 20,
  offPeakShiftPct: 35,
};

const ZERO_SCENARIO: SimulationScenario = {
  carTripsReplacedPerWeek: 0,
  avgTripDistanceKm: 5,
  replacementMode: 'transit',
  electricityReductionPct: 0,
  offPeakShiftPct: 0,
};

function buildInitialStockMap(): Record<string, number> {
  const map: Record<string, number> = {};
  for (const item of REWARD_CATALOG) {
    map[item.id] = item.stock;
  }
  return map;
}

function buildZeroChallenges(): Challenge[] {
  return INITIAL_CHALLENGES.map((c) => ({
    ...c,
    currentProgress: 0,
    joined: false,
    completed: false,
  }));
}

// Fresh zero-level state for real / newly signed-in users
function createInitialPersistedState(): PersistedState {
  const todayKey = new Date().toISOString().slice(0, 10);
  return {
    isAuthenticated: false,
    viewMode: 'landing',
    activeTab: 'overview',
    activeResidentId: 'local-user',
    userRoleOverride: 'resident',
    carbonProfile: ZERO_CARBON_PROFILE,
    emissionFactors: DEFAULT_EMISSION_FACTORS,
    scenario: ZERO_SCENARIO,
    neighborhoods: INITIAL_NEIGHBORHOODS,
    residents: INITIAL_DEMO_RESIDENTS,
    submissions: [],
    approvalRequests: [],
    transactions: [],
    challenges: buildZeroChallenges(),
    weeklyTrend: ZERO_WEEKLY_TREND,
    localPointsDelta: 0,
    rewardStockMap: buildInitialStockMap(),
    redemptions: [],
    lotteryEntries: {},
    lotteryWinners: INITIAL_LUCKY_DRAW_WINNERS,
    unlockedCosmeticIds: [],
    equippedThemeId: null,
    equippedFrameId: null,
    giftHistory: [],
    dailyGiftedTotal: 0,
    dailyGiftedDateKey: todayKey,
    donationRecords: [],
    causeRaisedBonus: {},
    mysteryBoxEventUnlocked: false,
    mysteryBoxClaimsUsed: 0,
    mysteryBoxHistory: [],
    quizAttempts: [],
    claimedQuizIds: [],
    membershipTier: 'starter',
    membershipHistory: [],
    longestStreak: 0,
    localStreakBonus: 0,
    streakShieldsRemaining: 0,
    streakCalendar: createInitialStreakCalendar(0),
  };
}

// Pre-populated showcase state ONLY for Demo Mode & 9-Step Hackathon Story
function createDemoPersistedState(): PersistedState {
  const base = createInitialPersistedState();
  return {
    ...base,
    activeResidentId: 'res-aarav',
    carbonProfile: INITIAL_CARBON_PROFILE,
    scenario: DEFAULT_SCENARIO,
    submissions: INITIAL_SUBMISSIONS,
    transactions: INITIAL_TRANSACTIONS,
    challenges: INITIAL_CHALLENGES,
    weeklyTrend: INITIAL_WEEKLY_TREND,
    membershipHistory: [
      {
        id: 'mem-init',
        tierId: 'starter',
        tierName: 'GREEN STARTER',
        method: 'Default Free Tier',
        timestamp: '2026-11-01 09:00',
        renewalNote: 'Active forever · No fee',
      },
    ],
    longestStreak: 14,
    streakShieldsRemaining: 1,
    streakCalendar: createInitialStreakCalendar(12),
  };
}

function mergeById<T extends { id: string }>(defaults: T[], saved?: T[]): T[] {
  if (!Array.isArray(saved) || saved.length === 0) return defaults;
  const savedMap = new Map(saved.map((item) => [item.id, item]));
  const merged = defaults.map((def) => savedMap.get(def.id) ?? def);
  const extra = saved.filter((item) => !defaults.some((def) => def.id === item.id));
  return [...merged, ...extra];
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialPersistedState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const base = createInitialPersistedState();
    return {
      ...base,
      ...parsed,
      neighborhoods: mergeById(INITIAL_NEIGHBORHOODS, parsed.neighborhoods),
      residents: mergeById(INITIAL_DEMO_RESIDENTS, parsed.residents),
      submissions: Array.isArray(parsed.submissions) ? parsed.submissions : base.submissions,
      approvalRequests: Array.isArray(parsed.approvalRequests)
        ? parsed.approvalRequests
        : base.approvalRequests,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : base.transactions,
      carbonProfile: { ...base.carbonProfile, ...(parsed.carbonProfile ?? {}) },
      emissionFactors: { ...base.emissionFactors, ...(parsed.emissionFactors ?? {}) },
      scenario: { ...base.scenario, ...(parsed.scenario ?? {}) },
      rewardStockMap: { ...base.rewardStockMap, ...(parsed.rewardStockMap ?? {}) },
      lotteryEntries: { ...base.lotteryEntries, ...(parsed.lotteryEntries ?? {}) },
      causeRaisedBonus: { ...base.causeRaisedBonus, ...(parsed.causeRaisedBonus ?? {}) },
      streakCalendar:
        Array.isArray(parsed.streakCalendar) && parsed.streakCalendar.length > 0
          ? parsed.streakCalendar
          : base.streakCalendar,
    };
  } catch {
    return createInitialPersistedState();
  }
}

export interface SubmitEvidencePayload {
  title: string;
  evidenceType: EvidenceType;
  evidenceTier: EvidenceTier;
  periodKey: string;
  activitySummary: string;
  baselineEmissionsKg: number;
  actualEmissionsKg: number;
  attachmentName?: string;
  attachmentUrl?: string;
  attachmentMimeType?: string;
  attachmentMediaKind?: ProofMediaKind;
  attachmentSizeBytes?: number;
  targetReviewerId?: string;
  targetReviewerName?: string;
}

export interface GlobalLocationInput {
  id?: string;
  city: string;
  state?: string;
  country: string;
  countryCode: string;
  lat?: number;
  lon?: number;
  applyGridFactor?: boolean;
}

interface EcoTwinContextValue {
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  isCloudSynced: boolean;
  isFirebaseAdmin: boolean;
  isAuthenticated: boolean;
  viewMode: 'landing' | 'dashboard';
  activeTab: DashboardTab;
  setActiveTab: (tab: DashboardTab) => void;
  setViewMode: (mode: 'landing' | 'dashboard') => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  currentUser: DemoResident;
  currentNeighborhood: Neighborhood;
  userRole: UserRole;
  setUserRole: (role: UserRole) => void;
  ecoLevel: ReturnType<typeof getEcoLevel>;
  carbonProfile: CarbonProfileInput;
  updateCarbonProfile: (patch: Partial<CarbonProfileInput>) => void;
  emissionFactors: EmissionFactors;
  updateEmissionFactors: (patch: Partial<EmissionFactors>) => void;
  resetEmissionFactors: () => void;
  carbonBreakdown: CarbonBreakdown;
  scenario: SimulationScenario;
  updateScenario: (patch: Partial<SimulationScenario>) => void;
  simulationResult: SimulationResult;
  neighborhoods: Neighborhood[];
  residents: DemoResident[];
  submissions: GreenProofSubmission[];
  approvalRequests: ApprovalRequest[];
  incomingPendingRequests: ApprovalRequest[];
  transactions: CreditTransaction[];
  challenges: Challenge[];
  weeklyTrend: WeeklyTrendPoint[];
  extractedBill: ExtractedBillData | null;
  extractedBillFileName: string | null;
  setExtractedBillResult: (data: ExtractedBillData | null, fileName?: string | null) => void;
  applyExtractedBillToFootprint: () => void;
  signInWithGoogle: (
    preferredNeighborhoodId?: string,
    globalLocation?: GlobalLocationInput | null
  ) => Promise<{ ok: boolean; error?: string }>;
  seedCloudDemoData: () => Promise<void>;
  loginDemo: (role?: UserRole, residentId?: string) => void;
  loginFreshZero: (
    preferredNeighborhoodId?: string,
    globalLocation?: GlobalLocationInput | null,
    residentName?: string
  ) => void;
  logout: () => Promise<void>;
  switchNeighborhood: (neighborhoodId: string) => void;
  selectGlobalLocation: (location: GlobalLocationInput) => Promise<Neighborhood>;
  resetAccountToZero: () => Promise<void>;
  getAutoReviewer: () => { id: string; name: string };
  switchLocalProfileId: (residentId: string) => void;
  submitEvidence: (
    payload: SubmitEvidencePayload
  ) => { ok: boolean; error?: string; submission?: GreenProofSubmission; request?: ApprovalRequest };
  reviewSubmission: (
    submissionId: string,
    decision: 'Verified' | 'Rejected',
    reviewNote: string
  ) => void;
  joinChallenge: (challengeId: string) => void;
  logChallengeProgress: (challengeId: string, step?: number) => void;
  createCommunityChallenge: (payload: {
    title: string;
    category: Challenge['category'];
    cadence: Challenge['cadence'];
    description: string;
    targetMetricLabel: string;
    targetValue: number;
    rewardCredits: number;
    rewardPoints: number;
  }) => void;
  updateNeighborhoodTarget: (
    neighborhoodId: string,
    newTargetKg: number,
    newRewardPool: number
  ) => void;
  resetDemoData: () => void;
  notifications: AppNotification[];
  pushNotification: (note: Omit<AppNotification, 'id' | 'timestamp'>) => void;
  dismissNotification: (id: string) => void;
  guidedStep: number | null;
  startGuidedDemo: () => void;
  setGuidedStep: (step: number | null) => void;
  exitGuidedDemo: () => void;
  unlockedDividendModal: Neighborhood | null;
  dismissDividendModal: () => void;
  // Upgrade Ecosystem State & Actions
  rewardStockMap: Record<string, number>;
  redemptions: RedemptionRecord[];
  redeemReward: (rewardId: string) => { ok: boolean; error?: string; record?: RedemptionRecord };
  lotteryEntries: Record<string, number>;
  lotteryWinners: LuckyDrawWinner[];
  enterLuckyDraw: (drawId: string) => { ok: boolean; error?: string };
  unlockedCosmeticIds: string[];
  equippedThemeId: string | null;
  equippedFrameId: string | null;
  equippedTheme: CosmeticUpgrade | null;
  equippedFrame: CosmeticUpgrade | null;
  unlockCosmetic: (cosmeticId: string) => { ok: boolean; error?: string };
  equipCosmetic: (cosmeticId: string | null, slot: 'theme' | 'frame') => void;
  giftHistory: PointGiftRecord[];
  dailyGiftedRemaining: number;
  giftEcoPoints: (
    recipientId: string,
    amount: number,
    note: string
  ) => { ok: boolean; error?: string };
  donationRecords: DonationRecord[];
  causeRaisedBonus: Record<string, number>;
  donateEcoPoints: (
    causeId: string,
    amount: number
  ) => { ok: boolean; error?: string; record?: DonationRecord };
  mysteryBoxAvailableCount: number;
  mysteryBoxEventUnlocked: boolean;
  mysteryBoxHistory: MysteryBoxClaimRecord[];
  unlockEventMysteryBox: () => void;
  openMysteryBox: () => { ok: boolean; error?: string; claim?: MysteryBoxClaimRecord };
  quizAttempts: QuizAttemptRecord[];
  claimedQuizIds: string[];
  recordQuizSubmission: (result: QuizSubmissionResult) => void;
  membershipTier: MembershipTierId;
  membershipHistory: MembershipHistoryRecord[];
  upgradeMembership: (
    tierId: MembershipTierId,
    method: 'earned' | 'demo_preview'
  ) => { ok: boolean; error?: string };
  longestStreak: number;
  streakShieldsRemaining: number;
  streakCalendar: DailyStreakDay[];
  logDailyStreakActivity: (activityLabel: string) => { ok: boolean; error?: string };
  recoverMissedStreak: () => { ok: boolean; error?: string };
  activeQuizMultiplier: number;
  // Connected Firestore Catalog Collections & Automated Seeder
  catalogRewards: RewardItem[];
  catalogMemberships: MembershipTierDef[];
  catalogQuizzes: SanitizedQuiz[];
  catalogEmissionFactors: SeedEmissionFactorDoc[];
  aiKnowledgeBase: SeedFaqDoc[];
  seedingDemoData: boolean;
  lastSeedReport: SeedDatabaseReport | null;
  runLoadDemoData: () => Promise<SeedDatabaseReport>;
  // Per-session Global GPS Location Access
  locationPromptOpen: boolean;
  setLocationPromptOpen: (open: boolean) => void;
  locationPromptStatus: 'idle' | 'requesting' | 'granted' | 'denied' | 'unsupported';
  detectedGlobalLocation: GlobalLocationInput | null;
  locationError: string | null;
  requestBrowserLocation: (options?: { autoApplyPool?: boolean }) => Promise<GlobalLocationInput | null>;
}

const EcoTwinContext = createContext<EcoTwinContextValue | null>(null);

export function EcoTwinProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isAdminDocPresent, setIsAdminDocPresent] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [extractedBill, setExtractedBill] = useState<ExtractedBillData | null>(null);
  const [extractedBillFileName, setExtractedBillFileName] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [guidedStep, setGuidedStepState] = useState<number | null>(null);
  const [unlockedDividendModal, setUnlockedDividendModal] = useState<Neighborhood | null>(null);
  const [catalogRewards, setCatalogRewards] = useState<RewardItem[]>(REWARD_CATALOG);
  const [catalogMemberships, setCatalogMemberships] =
    useState<MembershipTierDef[]>(MEMBERSHIP_TIERS);
  const [catalogQuizzes, setCatalogQuizzes] = useState<SanitizedQuiz[]>([]);
  const [catalogEmissionFactors, setCatalogEmissionFactors] =
    useState<SeedEmissionFactorDoc[]>(SEED_EMISSION_FACTORS);
  const [aiKnowledgeBase, setAiKnowledgeBase] = useState<SeedFaqDoc[]>(SEED_AI_KNOWLEDGE_BASE);
  const [seedingDemoData, setSeedingDemoData] = useState(false);
  const [lastSeedReport, setLastSeedReport] = useState<SeedDatabaseReport | null>(null);
  const [locationPromptOpen, setLocationPromptOpen] = useState(true);
  const [locationPromptStatus, setLocationPromptStatus] = useState<
    'idle' | 'requesting' | 'granted' | 'denied' | 'unsupported'
  >('idle');
  const [detectedGlobalLocation, setDetectedGlobalLocation] =
    useState<GlobalLocationInput | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  const isFirebaseAdmin = Boolean(
    firebaseUser &&
      firebaseUser.emailVerified &&
      (firebaseUser.email === ADMIN_BOOTSTRAP_EMAIL || isAdminDocPresent)
  );

  const isCloudSynced = Boolean(authReady && firebaseUser);

  // Persist local demo state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota issues in private browsing
    }
  }, [state]);

  const pushNotification = (note: Omit<AppNotification, 'id' | 'timestamp'>) => {
    const id = `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setNotifications((prev) => [{ ...note, id, timestamp }, ...prev].slice(0, 4));
    window.setTimeout(() => {
      setNotifications((prev) => prev.filter((item) => item.id !== id));
    }, 6500);
  };

  const dismissNotification = (id: string) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  };

  // Seed initial demo neighborhoods & challenges once when Admin signs in and DB is empty
  const seedCloudDemoData = async () => {
    if (!firebaseUser || !isFirebaseAdmin) return;
    try {
      const sentinelRef = doc(db, 'neighborhoods', 'oakwood');
      const sentinelSnap = await getDoc(sentinelRef);
      if (sentinelSnap.exists()) {
        pushNotification({
          kind: 'info',
          title: 'Cloud Firestore Ready',
          detail: 'Neighborhood pools are already initialized in Cloud Firestore.',
        });
        return;
      }

      const batch = writeBatch(db);
      for (const hood of INITIAL_NEIGHBORHOODS) {
        batch.set(doc(db, 'neighborhoods', hood.id), {
          id: hood.id,
          name: hood.name.slice(0, 100),
          districtCode: hood.districtCode.slice(0, 24),
          cityArea: hood.cityArea.slice(0, 120),
          activeParticipants: Math.round(hood.activeParticipants),
          verifiedCo2SavedKg: hood.verifiedCo2SavedKg,
          submittedPendingKg: hood.submittedPendingKg,
          monthlyTargetKg: hood.monthlyTargetKg,
          rewardPoolCredits: Math.round(hood.rewardPoolCredits),
          updatedAt: serverTimestamp(),
        });
      }

      for (const ch of INITIAL_CHALLENGES) {
        batch.set(doc(db, 'challenges', ch.id), {
          id: ch.id,
          title: ch.title.slice(0, 120),
          category: ch.category,
          cadence: ch.cadence,
          description: ch.description.slice(0, 400),
          targetMetricLabel: ch.targetMetricLabel.slice(0, 60),
          targetValue: Math.round(ch.targetValue),
          rewardCredits: Math.round(ch.rewardCredits),
          rewardPoints: Math.round(ch.rewardPoints),
          participantsCount: Math.round(ch.participantsCount),
          endsInLabel: ch.endsInLabel.slice(0, 40),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      pushNotification({
        kind: 'success',
        title: 'Seeded Cloud Firestore',
        detail: 'Initialized 3 neighborhoods and 4 community challenges in Cloud Firestore.',
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'neighborhoods');
    }
  };

  // Load read-only catalog collections from Cloud Firestore when authenticated
  const loadFirestoreCatalogs = async () => {
    if (!auth.currentUser) return;
    try {
      const [rewardsSnap, membershipsSnap, quizzesSnap, questionsSnap, factorsSnap, faqSnap] =
        await Promise.all([
          getDocs(query(collection(db, 'rewards'), limit(50))),
          getDocs(query(collection(db, 'memberships'), limit(10))),
          getDocs(query(collection(db, 'quizzes'), limit(20))),
          getDocs(query(collection(db, 'quiz_questions'), limit(100))),
          getDocs(query(collection(db, 'emission_factors'), limit(20))),
          getDocs(query(collection(db, 'ai_knowledge_base'), limit(50))),
        ]);

      if (!rewardsSnap.empty) {
        const loadedRewards: RewardItem[] = rewardsSnap.docs.map((d) => {
          const data = d.data();
          const localAsset = REWARD_CATALOG.find((r) => r.id === d.id);
          return {
            id: d.id,
            name: String(data.name ?? localAsset?.name ?? 'Eco Reward'),
            category: (data.category ?? localAsset?.category ?? 'Shopping') as RewardItem['category'],
            subCategory: String(data.subCategory ?? localAsset?.subCategory ?? ''),
            description: String(data.description ?? localAsset?.description ?? ''),
            pointsCost: Number(data.pointsCost ?? localAsset?.pointsCost ?? 100),
            stock: Number(data.stock ?? localAsset?.stock ?? 10),
            eligibilityNote: String(data.eligibilityNote ?? localAsset?.eligibilityNote ?? ''),
            fulfillmentInfo: String(data.fulfillmentInfo ?? localAsset?.fulfillmentInfo ?? ''),
            fundingSource: (data.fundingSource ??
              localAsset?.fundingSource ??
              'Platform-Funded (Demo)') as RewardItem['fundingSource'],
            sponsorName: data.sponsorName ? String(data.sponsorName) : localAsset?.sponsorName,
            featured: Boolean(data.featured ?? localAsset?.featured),
            isMilestonePrize: Boolean(data.isMilestonePrize ?? localAsset?.isMilestonePrize),
            imageUrl: localAsset?.imageUrl,
          };
        });
        loadedRewards.sort((a, b) => a.pointsCost - b.pointsCost);
        setCatalogRewards(loadedRewards);
      }

      if (!membershipsSnap.empty) {
        const order: Record<string, number> = { starter: 0, plus: 1, elite: 2 };
        const loadedMemberships: MembershipTierDef[] = membershipsSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id as MembershipTierId,
              name: String(data.name ?? d.id),
              tagline: String(data.tagline ?? ''),
              earnCriteriaLabel: String(data.earnCriteriaLabel ?? ''),
              verifiedKgRequired: Number(data.verifiedKgRequired ?? 0),
              streakRequired: Number(data.streakRequired ?? 0),
              demoPreviewCostLabel: String(data.demoPreviewCostLabel ?? ''),
              pointsBonusPct: Number(data.pointsBonusPct ?? 0),
              monthlyGiftLimit: Number(data.monthlyGiftLimit ?? 150),
              benefits: Array.isArray(data.benefits) ? data.benefits.map(String) : [],
            };
          })
          .sort((a, b) => (order[a.id] ?? 9) - (order[b.id] ?? 9));
        setCatalogMemberships(loadedMemberships);
      }

      if (!quizzesSnap.empty && !questionsSnap.empty) {
        const qByQuiz = new Map<string, Array<SanitizedQuizQuestion & { orderIndex: number }>>();
        for (const d of questionsSnap.docs) {
          const data = d.data();
          const qId = String(data.quizId ?? '');
          if (!qId) continue;
          const arr = qByQuiz.get(qId) ?? [];
          arr.push({
            id: d.id,
            topic: String(data.topic ?? 'Sustainability'),
            prompt: String(data.prompt ?? ''),
            options: Array.isArray(data.options) ? data.options.map(String) : [],
            orderIndex: Number(data.orderIndex ?? 0),
          });
          qByQuiz.set(qId, arr);
        }

        const freqOrder: Record<string, number> = { Weekly: 0, Monthly: 1, 'Annual Mega': 2 };
        const loadedQuizzes: SanitizedQuiz[] = quizzesSnap.docs
          .map((d) => {
            const data = d.data();
            const qs = (qByQuiz.get(d.id) ?? [])
              .sort((a, b) => a.orderIndex - b.orderIndex)
              .map(({ orderIndex: _ignored, ...rest }) => rest);
            return {
              id: d.id,
              title: String(data.title ?? ''),
              frequency: (data.frequency ?? 'Weekly') as SanitizedQuiz['frequency'],
              description: String(data.description ?? ''),
              durationSeconds: Number(data.durationSeconds ?? 180),
              rewardPoints: Number(data.rewardPoints ?? 100),
              maxAttempts: Number(data.maxAttempts ?? 2),
              sponsorLabel: data.sponsorLabel ? String(data.sponsorLabel) : undefined,
              scheduleLabel: String(data.scheduleLabel ?? ''),
              prizeNote: String(data.prizeNote ?? ''),
              questions: qs,
            };
          })
          .filter((qz) => qz.questions.length > 0)
          .sort((a, b) => (freqOrder[a.frequency] ?? 9) - (freqOrder[b.frequency] ?? 9));

        if (loadedQuizzes.length > 0) {
          setCatalogQuizzes(loadedQuizzes);
        }
      }

      if (!factorsSnap.empty) {
        const loadedFactors: SeedEmissionFactorDoc[] = factorsSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            factorKey: String(data.factorKey ?? d.id),
            category: String(data.category ?? ''),
            label: String(data.label ?? ''),
            factorValue: Number(data.factorValue ?? 0),
            unit: String(data.unit ?? ''),
            sourceNote: String(data.sourceNote ?? ''),
            isDemo: true,
          };
        });
        setCatalogEmissionFactors(loadedFactors);
      }

      if (!faqSnap.empty) {
        const loadedFaqs: SeedFaqDoc[] = faqSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            category: String(data.category ?? 'General'),
            question: String(data.question ?? ''),
            answer: String(data.answer ?? ''),
            tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
            isDemo: true,
          };
        });
        setAiKnowledgeBase(loadedFaqs);
      }
    } catch {
      // Fall back gracefully to bundled demo catalogs if Firestore read is unavailable
    }
  };

  const runLoadDemoData = async (): Promise<SeedDatabaseReport> => {
    setSeedingDemoData(true);
    try {
      const report = await seedDatabase();
      setLastSeedReport(report);
      if (report.ok) {
        await loadFirestoreCatalogs();
        pushNotification({
          kind: 'success',
          title: `Loaded Demo Data (${report.totalInserted} inserted)`,
          detail: `${report.totalInserted} new documents inserted across Firestore collections (${report.totalSkipped} existing preserved).`,
        });
      } else {
        pushNotification({
          kind: 'warning',
          title: report.requiresAdminSignIn
            ? 'Admin Sign-In Required'
            : 'Demo Seeder Completed with Warnings',
          detail: report.errors[0] || 'Check the Developer Console panel for details.',
        });
      }
      return report;
    } finally {
      setSeedingDemoData(false);
    }
  };

  // Ensure authenticated Google user has public + private Firestore profile docs
  const ensureUserFirestoreProfile = async (
    user: FirebaseUser,
    preferredNeighborhoodId = 'indiranagar-blr',
    globalLocationChoice: GlobalLocationInput | null = null
  ) => {
    const uid = user.uid;
    const isAdminUser = Boolean(user.emailVerified && user.email === ADMIN_BOOTSTRAP_EMAIL);

    // Check /admins/{uid}
    try {
      const adminSnap = await getDoc(doc(db, 'admins', uid));
      setIsAdminDocPresent(adminSnap.exists());
    } catch {
      setIsAdminDocPresent(false);
    }

    // If admin, ensure all initial neighborhoods (India + Global) exist before user creation
    if (isAdminUser) {
      try {
        const existingHoodsSnap = await getDocs(query(collection(db, 'neighborhoods'), limit(30)));
        const existingIds = new Set(existingHoodsSnap.docs.map((d) => d.id));
        const missingHoods = INITIAL_NEIGHBORHOODS.filter((h) => !existingIds.has(h.id));
        if (missingHoods.length > 0 || !existingIds.has('oakwood')) {
          const batch = writeBatch(db);
          for (const hood of missingHoods) {
            batch.set(doc(db, 'neighborhoods', hood.id), {
              id: hood.id,
              name: hood.name,
              districtCode: hood.districtCode,
              cityArea: hood.cityArea,
              activeParticipants: hood.activeParticipants,
              verifiedCo2SavedKg: hood.verifiedCo2SavedKg,
              submittedPendingKg: hood.submittedPendingKg,
              monthlyTargetKg: hood.monthlyTargetKg,
              rewardPoolCredits: hood.rewardPoolCredits,
              updatedAt: serverTimestamp(),
            });
          }
          if (!existingIds.has('oakwood')) {
            for (const ch of INITIAL_CHALLENGES) {
              batch.set(doc(db, 'challenges', ch.id), {
                id: ch.id,
                title: ch.title,
                category: ch.category,
                cadence: ch.cadence,
                description: ch.description,
                targetMetricLabel: ch.targetMetricLabel,
                targetValue: ch.targetValue,
                rewardCredits: ch.rewardCredits,
                rewardPoints: ch.rewardPoints,
                participantsCount: ch.participantsCount,
                endsInLabel: ch.endsInLabel,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          }
          await batch.commit();
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'neighborhoods');
      }
    }

    const userDocRef = doc(db, 'users', uid);
    let userSnap;
    try {
      userSnap = await getDoc(userDocRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${uid}`);
    }

    const displayName = (user.displayName || user.email?.split('@')[0] || 'Resident').slice(0, 80);
    const initials =
      displayName
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? '')
        .join('') || 'ER';

    const createGlobalNeighborhoodObj = (loc: GlobalLocationInput): Neighborhood => {
      const id = loc.id && /^[a-zA-Z0-9_\-]+$/.test(loc.id)
        ? loc.id
        : slugifyCityPoolId(loc.city, loc.countryCode);
      const areaLabel = [loc.state, loc.country].filter(Boolean).join(' · ') || loc.country;
      const codePrefix = (loc.countryCode || 'GL').toUpperCase().slice(0, 2);
      const cityTag = loc.city.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 3) || 'ECO';
      return {
        id,
        name: `${loc.city} Eco-Hub`,
        districtCode: `${codePrefix}-${cityTag}`,
        cityArea: areaLabel,
        activeParticipants: 1,
        verifiedCo2SavedKg: 0,
        submittedPendingKg: 0,
        monthlyTargetKg: 1000,
        rewardPoolCredits: 1200,
        milestones: [
          {
            id: `${id}-m1`,
            title: `${loc.city} Active Mobility Starter`,
            targetKg: 500,
            rewardPoolCredits: 400,
            unlocked: false,
            description: `50% target: Unlocks local transit & cycling demo vouchers for ${loc.city}.`,
          },
          {
            id: `${id}-m2`,
            title: `${loc.city} Clean Grid Saver Pool`,
            targetKg: 750,
            rewardPoolCredits: 800,
            unlocked: false,
            description: `75% target: Community utility reduction recognition unlocked for ${loc.city}.`,
          },
          {
            id: `${id}-m3`,
            title: `${loc.city} Carbon Dividend Unlock`,
            targetKg: 1000,
            rewardPoolCredits: 1200,
            unlocked: false,
            description: `100% target: Unlocks the 1,200 Green Credit collective dividend in ${loc.city}.`,
          },
        ],
      };
    };

    let resolvedPreferredId = preferredNeighborhoodId;
    if (globalLocationChoice) {
      const candidatePool = createGlobalNeighborhoodObj(globalLocationChoice);
      resolvedPreferredId = candidatePool.id;
      try {
        const gRef = doc(db, 'neighborhoods', candidatePool.id);
        const gSnap = await getDoc(gRef);
        if (!gSnap.exists()) {
          await setDoc(gRef, {
            id: candidatePool.id,
            name: candidatePool.name.slice(0, 100),
            districtCode: candidatePool.districtCode.slice(0, 24),
            cityArea: candidatePool.cityArea.slice(0, 120),
            activeParticipants: 1,
            verifiedCo2SavedKg: 0,
            submittedPendingKg: 0,
            monthlyTargetKg: candidatePool.monthlyTargetKg,
            rewardPoolCredits: candidatePool.rewardPoolCredits,
            updatedAt: serverTimestamp(),
          });
        }
      } catch {
        // Fallback to any existing Firestore pool below if needed
      }
    }

    if (!userSnap.exists()) {
      // Confirm neighborhood exists (or fall back to any existing seeded neighborhood) before creating user doc
      let resolvedNeighborhoodId = resolvedPreferredId;
      let hoodExists = false;
      try {
        const hoodSnap = await getDoc(doc(db, 'neighborhoods', resolvedPreferredId));
        hoodExists = hoodSnap.exists();
        if (!hoodExists) {
          const fallbackSnap = await getDocs(query(collection(db, 'neighborhoods'), limit(1)));
          if (!fallbackSnap.empty) {
            resolvedNeighborhoodId = fallbackSnap.docs[0].id;
            hoodExists = true;
          }
        }
      } catch {
        hoodExists = false;
      }

      if (hoodExists) {
        try {
          await setDoc(userDocRef, {
            uid,
            name: displayName,
            avatarInitials: initials,
            neighborhoodId: resolvedNeighborhoodId,
            ecoPoints: 0,
            greenCredits: 0,
            verifiedCo2SavedKg: 0,
            monthlyFootprintKg: 0,
            streakDays: 0,
            badges: [],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
        }
      }
    }

    const privateRef = doc(db, 'users', uid, 'private', 'profile');
    let privateSnap;
    try {
      privateSnap = await getDoc(privateRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${uid}/private/profile`);
    }

    const existingUserData = userSnap.exists() ? userSnap.data() : null;
    const existingPrivateData = privateSnap.exists() ? privateSnap.data() : null;

    // Auto-reset untouched legacy pre-seeded profile from earlier builds down to true zero level
    const isUntouchedLegacyBootstrap = Boolean(
      existingUserData &&
        existingPrivateData &&
        Number(existingUserData.ecoPoints ?? 0) === 120 &&
        Number(existingUserData.verifiedCo2SavedKg ?? 0) === 0 &&
        Number(existingUserData.greenCredits ?? 0) === 0 &&
        Number(existingUserData.streakDays ?? 0) === 1 &&
        Number(existingPrivateData.electricityKwhPerMonth ?? 0) === INITIAL_CARBON_PROFILE.electricityKwhPerMonth &&
        Number(existingPrivateData.carKmPerWeek ?? 0) === INITIAL_CARBON_PROFILE.carKmPerWeek &&
        Number(existingPrivateData.lifestyleMonthlyKg ?? 0) === INITIAL_CARBON_PROFILE.lifestyleMonthlyKg
    );

    if (!privateSnap.exists() || isUntouchedLegacyBootstrap) {
      try {
        await setDoc(privateRef, {
          uid,
          email: (user.email || 'resident@ecotwin.app').slice(0, 160),
          electricityKwhPerMonth: 0,
          baselineElectricityKwh: 0,
          vehicleType: ZERO_CARBON_PROFILE.vehicleType,
          carKmPerWeek: 0,
          fuelLitersPerMonth: 0,
          useFuelOverride: false,
          transitKmPerWeek: 0,
          cyclingWalkingKmPerWeek: 0,
          lifestyleMonthlyKg: 0,
          updatedAt: serverTimestamp(),
        });
        if (isUntouchedLegacyBootstrap && userSnap.exists()) {
          await updateDoc(userDocRef, {
            ecoPoints: 0,
            greenCredits: 0,
            verifiedCo2SavedKg: 0,
            monthlyFootprintKg: 0,
            streakDays: 0,
            badges: [],
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${uid}/private/profile`);
      }
    } else if (existingPrivateData) {
      const pData = existingPrivateData;
      const loadedProfile: CarbonProfileInput = {
        electricityKwhPerMonth: Number(pData.electricityKwhPerMonth ?? 0),
        baselineElectricityKwh: Number(pData.baselineElectricityKwh ?? 0),
        vehicleType: (pData.vehicleType ?? 'petrol') as CarbonProfileInput['vehicleType'],
        carKmPerWeek: Number(pData.carKmPerWeek ?? 0),
        fuelLitersPerMonth: Number(pData.fuelLitersPerMonth ?? 0),
        useFuelOverride: Boolean(pData.useFuelOverride ?? false),
        transitKmPerWeek: Number(pData.transitKmPerWeek ?? 0),
        cyclingWalkingKmPerWeek: Number(pData.cyclingWalkingKmPerWeek ?? 0),
        lifestyleMonthlyKg: Number(pData.lifestyleMonthlyKg ?? 0),
      };
      setState((prev) => {
        const computed = calculateCarbonBreakdown(loadedProfile, prev.emissionFactors).totalMonthlyKg;
        const nextTrend =
          computed > 0
            ? prev.weeklyTrend.map((pt, idx) =>
                idx === prev.weeklyTrend.length - 1
                  ? { ...pt, footprintKg: round1(computed / 4.33) }
                  : pt
              )
            : ZERO_WEEKLY_TREND;
        return {
          ...prev,
          carbonProfile: loadedProfile,
          weeklyTrend: nextTrend,
        };
      });
    }
  };

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        // Clear any leftover local/demo values immediately so signed-in users start cleanly at zero before cloud docs hydrate
        setState((prev) => {
          const zeroFresh = createInitialPersistedState();
          return {
            ...zeroFresh,
            neighborhoods: prev.neighborhoods,
            emissionFactors: prev.emissionFactors,
            isAuthenticated: true,
            viewMode: 'dashboard',
            activeResidentId: user.uid,
            userRoleOverride:
              user.emailVerified && user.email === ADMIN_BOOTSTRAP_EMAIL
                ? 'moderator'
                : 'resident',
          };
        });
        void ensureUserFirestoreProfile(user).then(() => {
          setState((prev) => ({
            ...prev,
            isAuthenticated: true,
            viewMode: 'dashboard',
            activeResidentId: user.uid,
            userRoleOverride:
              user.emailVerified && user.email === ADMIN_BOOTSTRAP_EMAIL
                ? 'moderator'
                : 'resident',
          }));
        });
      } else {
        setIsAdminDocPresent(false);
      }
    });
    return unsubscribe;
  }, []);

  // Firestore real-time listeners (strictly gated on authReady && firebaseUser, bounded with limit())
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const uid = firebaseUser.uid;
    const isAdminUser = Boolean(
      firebaseUser.emailVerified && (firebaseUser.email === ADMIN_BOOTSTRAP_EMAIL || isAdminDocPresent)
    );

    const unsubNeighborhoods = onSnapshot(
      query(collection(db, 'neighborhoods'), limit(60)),
      (snap) => {
        if (snap.empty) return;
        const cloudHoods: Neighborhood[] = snap.docs.map((d) => {
          const data = d.data();
          const baseMatch = INITIAL_NEIGHBORHOODS.find((n) => n.id === d.id);
          const fallbackTarget = Number(data.monthlyTargetKg ?? baseMatch?.monthlyTargetKg ?? 1000);
          const fallbackName = String(data.name ?? baseMatch?.name ?? d.id);
          const verified = Number(data.verifiedCo2SavedKg ?? baseMatch?.verifiedCo2SavedKg ?? 0);
          const baseMilestones = baseMatch
            ? baseMatch.milestones
            : [
                {
                  id: `${d.id}-m1`,
                  title: `${fallbackName} Starter Pool`,
                  targetKg: Math.round(fallbackTarget * 0.5),
                  rewardPoolCredits: Math.round(Number(data.rewardPoolCredits ?? 1200) * 0.35),
                  unlocked: verified >= fallbackTarget * 0.5,
                  description: '50% collective verification milestone.',
                },
                {
                  id: `${d.id}-m2`,
                  title: `${fallbackName} Momentum Pool`,
                  targetKg: Math.round(fallbackTarget * 0.75),
                  rewardPoolCredits: Math.round(Number(data.rewardPoolCredits ?? 1200) * 0.7),
                  unlocked: verified >= fallbackTarget * 0.75,
                  description: '75% collective verification milestone.',
                },
                {
                  id: `${d.id}-m3`,
                  title: `${fallbackName} Dividend Unlock`,
                  targetKg: fallbackTarget,
                  rewardPoolCredits: Number(data.rewardPoolCredits ?? 1200),
                  unlocked: verified >= fallbackTarget,
                  description: '100% collective Carbon Dividend unlock.',
                },
              ];
          return {
            id: d.id,
            name: fallbackName,
            districtCode: String(data.districtCode ?? baseMatch?.districtCode ?? 'GLB-01'),
            cityArea: String(data.cityArea ?? baseMatch?.cityArea ?? 'Global'),
            activeParticipants: Number(data.activeParticipants ?? baseMatch?.activeParticipants ?? 1),
            verifiedCo2SavedKg: verified,
            submittedPendingKg: Number(data.submittedPendingKg ?? 0),
            monthlyTargetKg: fallbackTarget,
            rewardPoolCredits: Number(data.rewardPoolCredits ?? baseMatch?.rewardPoolCredits ?? 1200),
            milestones: baseMilestones.map((m) => ({
              ...m,
              unlocked: verified >= m.targetKg,
            })),
          };
        });
        const cloudMap = new Map(cloudHoods.map((h) => [h.id, h]));
        setState((prev) => {
          const baseIds = new Set(INITIAL_NEIGHBORHOODS.map((n) => n.id));
          const merged = [
            ...INITIAL_NEIGHBORHOODS.map((init) => cloudMap.get(init.id) ?? init),
            ...cloudHoods.filter((ch) => !baseIds.has(ch.id)),
            ...prev.neighborhoods.filter(
              (localHood) => !baseIds.has(localHood.id) && !cloudMap.has(localHood.id)
            ),
          ];
          return { ...prev, neighborhoods: merged };
        });
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'neighborhoods')
    );

    const unsubUsers = onSnapshot(
      query(collection(db, 'users'), limit(50)),
      (snap) => {
        if (snap.empty) return;
        const cloudResidents: DemoResident[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name ?? 'Resident'),
            email: d.id === uid ? firebaseUser.email || '' : '',
            neighborhoodId: String(data.neighborhoodId ?? 'indiranagar-blr'),
            avatarInitials: String(data.avatarInitials ?? 'ER'),
            role: d.id === uid && isAdminUser ? 'moderator' : 'resident',
            ecoPoints: Number(data.ecoPoints ?? 0),
            greenCredits: Number(data.greenCredits ?? 0),
            verifiedCo2SavedKg: Number(data.verifiedCo2SavedKg ?? 0),
            monthlyFootprintKg: Number(data.monthlyFootprintKg ?? 0),
            streakDays: Number(data.streakDays ?? 0),
            badges: Array.isArray(data.badges) ? data.badges.map(String) : [],
            isSimulatedDemo: false,
          };
        });
        setState((prev) => {
          const merged = [
            ...cloudResidents,
            ...INITIAL_DEMO_RESIDENTS.filter(
              (demo) => !cloudResidents.some((cr) => cr.id === demo.id)
            ),
          ];
          return { ...prev, residents: merged };
        });
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'users')
    );

    const mapSubmissionDoc = (d: { id: string; data: () => Record<string, unknown> }): GreenProofSubmission => {
      const data = d.data();
      return {
        id: d.id,
        residentId: String(data.residentId),
        residentName: String(data.residentName),
        neighborhoodId: String(data.neighborhoodId),
        title: String(data.title),
        evidenceType: data.evidenceType as EvidenceType,
        evidenceTier: data.evidenceTier as EvidenceTier,
        periodKey: String(data.periodKey),
        activitySummary: String(data.activitySummary),
        baselineEmissionsKg: Number(data.baselineEmissionsKg),
        actualEmissionsKg: Number(data.actualEmissionsKg),
        estimatedReductionKg: Number(data.estimatedReductionKg),
        creditsAwarded: Number(data.creditsAwarded ?? 0),
        status: data.status as GreenProofSubmission['status'],
        attachmentName: data.attachmentName ? String(data.attachmentName) : undefined,
        attachmentUrl: data.attachmentUrl ? String(data.attachmentUrl) : undefined,
        attachmentMimeType: data.attachmentMimeType ? String(data.attachmentMimeType) : undefined,
        attachmentMediaKind: data.attachmentMediaKind
          ? (String(data.attachmentMediaKind) as ProofMediaKind)
          : undefined,
        attachmentSizeBytes:
          typeof data.attachmentSizeBytes === 'number' ? data.attachmentSizeBytes : undefined,
        assignedReviewerId: data.assignedReviewerId ? String(data.assignedReviewerId) : undefined,
        assignedReviewerName: data.assignedReviewerName
          ? String(data.assignedReviewerName)
          : undefined,
        approvalRequestId: data.approvalRequestId ? String(data.approvalRequestId) : undefined,
        reviewNote: data.reviewNote ? String(data.reviewNote) : undefined,
        reviewedBy: data.reviewedBy ? String(data.reviewedBy) : undefined,
        submittedAt: String(data.submittedAt ?? ''),
        reviewedAt: data.reviewedAt ? String(data.reviewedAt) : undefined,
        isSimulatedDemo: false,
      };
    };

    const mapApprovalRequestDoc = (d: { id: string; data: () => Record<string, unknown> }): ApprovalRequest => {
      const data = d.data();
      const ts = data.createdAt as { toDate?: () => Date } | undefined;
      const createdStr = ts?.toDate
        ? ts.toDate().toISOString().slice(0, 16).replace('T', ' ')
        : String(data.respondedAt ?? '');
      return {
        id: d.id,
        submissionId: String(data.submissionId),
        requesterId: String(data.requesterId),
        requesterName: String(data.requesterName),
        reviewerId: String(data.reviewerId),
        reviewerName: String(data.reviewerName),
        neighborhoodId: String(data.neighborhoodId),
        title: String(data.title),
        evidenceType: data.evidenceType as EvidenceType,
        activitySummary: String(data.activitySummary),
        estimatedReductionKg: Number(data.estimatedReductionKg),
        attachmentName: data.attachmentName ? String(data.attachmentName) : undefined,
        attachmentUrl: data.attachmentUrl ? String(data.attachmentUrl) : undefined,
        attachmentMimeType: data.attachmentMimeType ? String(data.attachmentMimeType) : undefined,
        attachmentMediaKind: data.attachmentMediaKind
          ? (String(data.attachmentMediaKind) as ProofMediaKind)
          : undefined,
        attachmentSizeBytes:
          typeof data.attachmentSizeBytes === 'number' ? data.attachmentSizeBytes : undefined,
        status: data.status as ApprovalRequest['status'],
        reviewNote: data.reviewNote ? String(data.reviewNote) : undefined,
        createdAt: createdStr,
        respondedAt: data.respondedAt ? String(data.respondedAt) : undefined,
      };
    };

    const subUnsubs: Array<() => void> = [];
    const reqUnsubs: Array<() => void> = [];

    if (isAdminUser) {
      subUnsubs.push(
        onSnapshot(
          query(collection(db, 'submissions'), limit(50)),
          (snap) => {
            const cloudSubs = snap.docs
              .map(mapSubmissionDoc)
              .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
            setState((prev) => ({ ...prev, submissions: cloudSubs }));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'submissions')
        )
      );
      reqUnsubs.push(
        onSnapshot(
          query(collection(db, 'approval_requests'), limit(50)),
          (snap) => {
            const cloudReqs = snap.docs
              .map(mapApprovalRequestDoc)
              .sort((a, b) => b.id.localeCompare(a.id));
            setState((prev) => ({ ...prev, approvalRequests: cloudReqs }));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'approval_requests')
        )
      );
    } else {
      let ownSubs: GreenProofSubmission[] = [];
      let assignedSubs: GreenProofSubmission[] = [];
      const syncMergedSubs = () => {
        const map = new Map<string, GreenProofSubmission>();
        for (const s of [...ownSubs, ...assignedSubs]) {
          map.set(s.id, s);
        }
        const merged = Array.from(map.values()).sort((a, b) =>
          b.submittedAt.localeCompare(a.submittedAt)
        );
        setState((prev) => ({ ...prev, submissions: merged }));
      };

      subUnsubs.push(
        onSnapshot(
          query(collection(db, 'submissions'), where('residentId', '==', uid), limit(50)),
          (snap) => {
            ownSubs = snap.docs.map(mapSubmissionDoc);
            syncMergedSubs();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'submissions')
        ),
        onSnapshot(
          query(collection(db, 'submissions'), where('assignedReviewerId', '==', uid), limit(50)),
          (snap) => {
            assignedSubs = snap.docs.map(mapSubmissionDoc);
            syncMergedSubs();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'submissions')
        )
      );

      let sentReqs: ApprovalRequest[] = [];
      let inboxReqs: ApprovalRequest[] = [];
      const syncMergedReqs = () => {
        const map = new Map<string, ApprovalRequest>();
        for (const r of [...sentReqs, ...inboxReqs]) {
          map.set(r.id, r);
        }
        const merged = Array.from(map.values()).sort((a, b) => b.id.localeCompare(a.id));
        setState((prev) => ({ ...prev, approvalRequests: merged }));
      };

      reqUnsubs.push(
        onSnapshot(
          query(collection(db, 'approval_requests'), where('requesterId', '==', uid), limit(50)),
          (snap) => {
            sentReqs = snap.docs.map(mapApprovalRequestDoc);
            syncMergedReqs();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'approval_requests')
        ),
        onSnapshot(
          query(collection(db, 'approval_requests'), where('reviewerId', '==', uid), limit(50)),
          (snap) => {
            inboxReqs = snap.docs.map(mapApprovalRequestDoc);
            syncMergedReqs();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'approval_requests')
        )
      );
    }

    const unsubTransactions = onSnapshot(
      query(collection(db, 'transactions'), where('residentId', '==', uid), limit(50)),
      (snap) => {
        const cloudTx: CreditTransaction[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            residentId: String(data.residentId),
            title: String(data.title),
            type: data.type as CreditTransaction['type'],
            creditsDelta: Number(data.creditsDelta),
            co2VerifiedKg: Number(data.co2VerifiedKg),
            submissionId: data.submissionId ? String(data.submissionId) : undefined,
            timestamp: String(data.timestamp ?? ''),
            note: String(data.note ?? ''),
          };
        });
        setState((prev) => ({ ...prev, transactions: cloudTx }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'transactions')
    );

    let latestProgressMap = new Map<
      string,
      { joined: boolean; currentProgress: number; completed: boolean }
    >();

    const unsubChallengeProgress = onSnapshot(
      query(collection(db, 'users', uid, 'challengeProgress'), limit(30)),
      (progSnap) => {
        const nextMap = new Map<
          string,
          { joined: boolean; currentProgress: number; completed: boolean }
        >();
        for (const d of progSnap.docs) {
          const pd = d.data();
          nextMap.set(d.id, {
            joined: Boolean(pd.joined),
            currentProgress: Number(pd.currentProgress ?? 0),
            completed: Boolean(pd.completed),
          });
        }
        latestProgressMap = nextMap;
        setState((prev) => ({
          ...prev,
          challenges: prev.challenges.map((ch) => {
            const p = nextMap.get(ch.id);
            return p
              ? { ...ch, ...p }
              : { ...ch, joined: false, currentProgress: 0, completed: false };
          }),
        }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/challengeProgress`)
    );

    const unsubChallenges = onSnapshot(
      query(collection(db, 'challenges'), limit(30)),
      (snap) => {
        if (snap.empty) {
          setState((prev) => ({
            ...prev,
            challenges: buildZeroChallenges().map((ch) => {
              const p = latestProgressMap.get(ch.id);
              return p ? { ...ch, ...p } : ch;
            }),
          }));
          return;
        }
        const cloudChallenges: Challenge[] = snap.docs.map((d) => {
          const data = d.data();
          const p = latestProgressMap.get(d.id);
          return {
            id: d.id,
            title: String(data.title),
            category: data.category as Challenge['category'],
            cadence: data.cadence as Challenge['cadence'],
            description: String(data.description),
            targetMetricLabel: String(data.targetMetricLabel),
            targetValue: Number(data.targetValue),
            rewardCredits: Number(data.rewardCredits),
            rewardPoints: Number(data.rewardPoints),
            participantsCount: Number(data.participantsCount),
            endsInLabel: String(data.endsInLabel),
            currentProgress: p?.currentProgress ?? 0,
            joined: p?.joined ?? false,
            completed: p?.completed ?? false,
          };
        });
        setState((prev) => ({ ...prev, challenges: cloudChallenges }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'challenges')
    );

    void loadFirestoreCatalogs();

    return () => {
      unsubNeighborhoods();
      unsubUsers();
      subUnsubs.forEach((fn) => fn());
      reqUnsubs.forEach((fn) => fn());
      unsubTransactions();
      unsubChallengeProgress();
      unsubChallenges();
    };
  }, [authReady, firebaseUser, isAdminDocPresent]);

  const currentUser = useMemo(() => {
    const found = state.residents.find((r) => r.id === state.activeResidentId);
    const baseUser: DemoResident = found
      ? found
      : firebaseUser
        ? {
            id: firebaseUser.uid,
            name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Resident',
            email: firebaseUser.email || '',
            neighborhoodId: state.neighborhoods[0]?.id ?? 'indiranagar-blr',
            avatarInitials: (
              firebaseUser.displayName ||
              firebaseUser.email?.split('@')[0] ||
              'ER'
            )
              .slice(0, 2)
              .toUpperCase(),
            role: isFirebaseAdmin ? ('moderator' as const) : ('resident' as const),
            ecoPoints: 0,
            greenCredits: 0,
            verifiedCo2SavedKg: 0,
            monthlyFootprintKg: 0,
            streakDays: 0,
            badges: [],
            isSimulatedDemo: false,
          }
        : {
            id: 'local-user',
            name: 'New Eco Resident',
            email: '',
            neighborhoodId: state.neighborhoods[0]?.id ?? 'indiranagar-blr',
            avatarInitials: 'NR',
            role: 'resident',
            ecoPoints: 0,
            greenCredits: 0,
            verifiedCo2SavedKg: 0,
            monthlyFootprintKg: 0,
            streakDays: 0,
            badges: [],
            isSimulatedDemo: true,
          };

    const verifiedSubs = state.submissions.filter(
      (s) => s.residentId === baseUser.id && s.status === 'Verified'
    );
    const verifiedSubCredits = verifiedSubs.reduce((sum, s) => sum + s.creditsAwarded, 0);
    const verifiedSubCo2 = round1(
      verifiedSubs.reduce((sum, s) => sum + s.estimatedReductionKg, 0)
    );
    const txCredits = state.transactions
      .filter((t) => t.residentId === baseUser.id)
      .reduce((sum, t) => sum + t.creditsDelta, 0);
    const txCo2 = round1(
      state.transactions
        .filter((t) => t.residentId === baseUser.id)
        .reduce((sum, t) => sum + t.co2VerifiedKg, 0)
    );

    const resolvedCredits = Math.max(baseUser.greenCredits, verifiedSubCredits, txCredits);
    const resolvedCo2 = Math.max(baseUser.verifiedCo2SavedKg, verifiedSubCo2, txCo2);

    return {
      ...baseUser,
      greenCredits: resolvedCredits,
      verifiedCo2SavedKg: resolvedCo2,
      ecoPoints: Math.max(0, Math.max(baseUser.ecoPoints, resolvedCredits * 3) + state.localPointsDelta),
      streakDays: Math.max(0, baseUser.streakDays + state.localStreakBonus),
    };
  }, [
    state.residents,
    state.activeResidentId,
    state.localPointsDelta,
    state.localStreakBonus,
    state.submissions,
    state.transactions,
    firebaseUser,
    isFirebaseAdmin,
  ]);

  const currentNeighborhood = useMemo(() => {
    return (
      state.neighborhoods.find((n) => n.id === currentUser.neighborhoodId) ??
      state.neighborhoods[0]
    );
  }, [state.neighborhoods, currentUser.neighborhoodId]);

  const carbonBreakdown = useMemo(
    () => calculateCarbonBreakdown(state.carbonProfile, state.emissionFactors),
    [state.carbonProfile, state.emissionFactors]
  );

  const simulationResult = useMemo(
    () => simulateLifestyleScenario(state.carbonProfile, state.emissionFactors, state.scenario),
    [state.carbonProfile, state.emissionFactors, state.scenario]
  );

  const ecoLevel = useMemo(() => getEcoLevel(currentUser.ecoPoints), [currentUser.ecoPoints]);

  const setActiveTab = (tab: DashboardTab) => {
    setState((prev) => ({ ...prev, activeTab: tab }));
  };

  const setViewMode = (mode: 'landing' | 'dashboard') => {
    setState((prev) => ({ ...prev, viewMode: mode }));
  };

  const setUserRole = (role: UserRole) => {
    setState((prev) => ({ ...prev, userRoleOverride: role }));
    pushNotification({
      kind: 'info',
      title: role === 'moderator' ? 'Moderator View Enabled' : 'Resident View Enabled',
      detail:
        role === 'moderator'
          ? 'You can now review pending GreenProof evidence and manage community milestones.'
          : 'Switched back to standard resident perspective.',
    });
  };

  const syncPrivateProfileToCloud = async (
    nextProfile: CarbonProfileInput,
    nextFootprintKg: number
  ) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      await updateDoc(doc(db, 'users', uid, 'private', 'profile'), {
        electricityKwhPerMonth: nextProfile.electricityKwhPerMonth,
        baselineElectricityKwh: nextProfile.baselineElectricityKwh,
        vehicleType: nextProfile.vehicleType,
        carKmPerWeek: nextProfile.carKmPerWeek,
        fuelLitersPerMonth: nextProfile.fuelLitersPerMonth,
        useFuelOverride: nextProfile.useFuelOverride,
        transitKmPerWeek: nextProfile.transitKmPerWeek,
        cyclingWalkingKmPerWeek: nextProfile.cyclingWalkingKmPerWeek,
        lifestyleMonthlyKg: nextProfile.lifestyleMonthlyKg,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Private doc may not exist yet before first initialization
    }

    try {
      const userSnap = await getDoc(doc(db, 'users', uid));
      if (userSnap.exists()) {
        await updateDoc(doc(db, 'users', uid), {
          monthlyFootprintKg: nextFootprintKg,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const updateCarbonProfile = (patch: Partial<CarbonProfileInput>) => {
    let computedFootprint = 0;
    let nextProfileMerged: CarbonProfileInput = state.carbonProfile;

    setState((prev) => {
      const nextProfile = { ...prev.carbonProfile, ...patch };
      nextProfileMerged = nextProfile;
      const nextBreakdown = calculateCarbonBreakdown(nextProfile, prev.emissionFactors);
      computedFootprint = nextBreakdown.totalMonthlyKg;
      const weeklyKg = round1(computedFootprint / 4.33);
      const nextTrend = prev.weeklyTrend.map((pt, idx) =>
        idx === prev.weeklyTrend.length - 1 ? { ...pt, footprintKg: weeklyKg } : pt
      );
      return {
        ...prev,
        carbonProfile: nextProfile,
        weeklyTrend: nextTrend,
        residents: prev.residents.map((r) =>
          r.id === prev.activeResidentId
            ? { ...r, monthlyFootprintKg: nextBreakdown.totalMonthlyKg }
            : r
        ),
      };
    });

    if (firebaseUser) {
      void syncPrivateProfileToCloud(nextProfileMerged, computedFootprint);
    }
  };

  const updateEmissionFactors = (patch: Partial<EmissionFactors>) => {
    setState((prev) => {
      const nextFactors = { ...prev.emissionFactors, ...patch };
      const nextBreakdown = calculateCarbonBreakdown(prev.carbonProfile, nextFactors);
      return {
        ...prev,
        emissionFactors: nextFactors,
        residents: prev.residents.map((r) =>
          r.id === prev.activeResidentId
            ? { ...r, monthlyFootprintKg: nextBreakdown.totalMonthlyKg }
            : r
        ),
      };
    });
  };

  const resetEmissionFactors = () => {
    updateEmissionFactors(DEFAULT_EMISSION_FACTORS);
  };

  const updateScenario = (patch: Partial<SimulationScenario>) => {
    setState((prev) => ({
      ...prev,
      scenario: { ...prev.scenario, ...patch },
    }));
  };

  const setExtractedBillResult = (data: ExtractedBillData | null, fileName?: string | null) => {
    setExtractedBill(data);
    setExtractedBillFileName(fileName ?? null);
  };

  const applyExtractedBillToFootprint = () => {
    if (!extractedBill || typeof extractedBill.kwhConsumed !== 'number') return;
    const kwh = Math.max(0, extractedBill.kwhConsumed);
    updateCarbonProfile({ electricityKwhPerMonth: kwh });
    pushNotification({
      kind: 'success',
      title: 'Electricity Usage Applied',
      detail: `Updated monthly electricity footprint to ${kwh} kWh from confirmed bill extraction.`,
    });
  };

  const signInWithGoogle = async (
    preferredNeighborhoodId = 'indiranagar-blr',
    globalLocation: GlobalLocationInput | null = null
  ) => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await ensureUserFirestoreProfile(result.user, preferredNeighborhoodId, globalLocation);
      if (globalLocation && globalLocation.applyGridFactor !== false) {
        const factor = getGridFactorForCountry(globalLocation.countryCode, globalLocation.country);
        setState((prev) => ({
          ...prev,
          emissionFactors: { ...prev.emissionFactors, electricityKgPerKwh: factor },
        }));
      }
      setState((prev) => ({
        ...prev,
        isAuthenticated: true,
        viewMode: 'dashboard',
        activeResidentId: result.user.uid,
      }));
      setAuthModalOpen(false);
      if (!globalLocation && locationPromptStatus !== 'granted') {
        setLocationPromptOpen(true);
        void requestBrowserLocation({ autoApplyPool: true });
      }
      pushNotification({
        kind: 'success',
        title: 'Signed in with Google',
        detail: `Connected ${result.user.displayName || result.user.email} at clean zero starting level.`,
      });
      return { ok: true };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Google sign-in failed.';
      return { ok: false, error: msg };
    }
  };

  const loginDemo = (role: UserRole = 'resident', residentId = 'res-aarav') => {
    const demoState = createDemoPersistedState();
    const selectedRes =
      demoState.residents.find((r) => r.id === residentId) ??
      INITIAL_DEMO_RESIDENTS.find((r) => r.id === residentId) ??
      demoState.residents[0];
    const hoodName =
      demoState.neighborhoods.find((n) => n.id === selectedRes.neighborhoodId)?.name ??
      'Indiranagar Eco-Ward';

    setState({
      ...demoState,
      neighborhoods: mergeById(demoState.neighborhoods, state.neighborhoods),
      isAuthenticated: true,
      viewMode: 'dashboard',
      activeResidentId: selectedRes.id,
      userRoleOverride: role,
    });
    setAuthModalOpen(false);
    pushNotification({
      kind: 'info',
      title: 'Signed into Local Demo Mode',
      detail: `Active profile: ${selectedRes.name} · ${hoodName} (${role === 'moderator' ? 'Moderator Mode' : 'Resident Mode'}).`,
    });
  };

  const buildGlobalPool = (loc: GlobalLocationInput): Neighborhood => {
    const id =
      loc.id && /^[a-zA-Z0-9_\-]+$/.test(loc.id)
        ? loc.id
        : slugifyCityPoolId(loc.city, loc.countryCode);
    const areaLabel = [loc.state, loc.country].filter(Boolean).join(' · ') || loc.country;
    const codePrefix = (loc.countryCode || 'GL').toUpperCase().slice(0, 2);
    const cityTag = loc.city.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 3) || 'ECO';
    return {
      id,
      name: `${loc.city} Eco-Hub`,
      districtCode: `${codePrefix}-${cityTag}`,
      cityArea: areaLabel,
      activeParticipants: 1,
      verifiedCo2SavedKg: 0,
      submittedPendingKg: 0,
      monthlyTargetKg: 1000,
      rewardPoolCredits: 1200,
      milestones: [
        {
          id: `${id}-m1`,
          title: `${loc.city} Active Mobility Starter`,
          targetKg: 500,
          rewardPoolCredits: 400,
          unlocked: false,
          description: `50% target: Unlocks local transit & cycling demo vouchers for ${loc.city}.`,
        },
        {
          id: `${id}-m2`,
          title: `${loc.city} Clean Grid Saver Pool`,
          targetKg: 750,
          rewardPoolCredits: 800,
          unlocked: false,
          description: `75% target: Community utility reduction recognition unlocked for ${loc.city}.`,
        },
        {
          id: `${id}-m3`,
          title: `${loc.city} Carbon Dividend Unlock`,
          targetKg: 1000,
          rewardPoolCredits: 1200,
          unlocked: false,
          description: `100% target: Unlocks the 1,200 Green Credit collective dividend in ${loc.city}.`,
        },
      ],
    };
  };

  const selectGlobalLocation = async (location: GlobalLocationInput): Promise<Neighborhood> => {
    const existingMatch = state.neighborhoods.find(
      (n) =>
        (location.id && n.id === location.id) ||
        n.id === slugifyCityPoolId(location.city, location.countryCode) ||
        n.cityArea.toLowerCase().includes(location.city.toLowerCase())
    );
    const targetHood = existingMatch ?? buildGlobalPool(location);
    const applyGrid = location.applyGridFactor !== false;
    const countryFactor = getGridFactorForCountry(location.countryCode, location.country);

    setState((prev) => {
      const hasPool = prev.neighborhoods.some((n) => n.id === targetHood.id);
      const nextNeighborhoods = hasPool
        ? prev.neighborhoods
        : [targetHood, ...prev.neighborhoods];
      const nextFactors = applyGrid
        ? { ...prev.emissionFactors, electricityKgPerKwh: countryFactor }
        : prev.emissionFactors;
      const nextBreakdown = calculateCarbonBreakdown(prev.carbonProfile, nextFactors);
      return {
        ...prev,
        neighborhoods: nextNeighborhoods,
        emissionFactors: nextFactors,
        residents: prev.residents.map((r) =>
          r.id === prev.activeResidentId
            ? {
                ...r,
                neighborhoodId: targetHood.id,
                monthlyFootprintKg: nextBreakdown.totalMonthlyKg,
              }
            : r
        ),
      };
    });

    if (firebaseUser) {
      try {
        const hoodRef = doc(db, 'neighborhoods', targetHood.id);
        const hoodSnap = await getDoc(hoodRef);
        if (!hoodSnap.exists()) {
          await setDoc(hoodRef, {
            id: targetHood.id,
            name: targetHood.name.slice(0, 100),
            districtCode: targetHood.districtCode.slice(0, 24),
            cityArea: targetHood.cityArea.slice(0, 120),
            activeParticipants: 1,
            verifiedCo2SavedKg: 0,
            submittedPendingKg: 0,
            monthlyTargetKg: targetHood.monthlyTargetKg,
            rewardPoolCredits: targetHood.rewardPoolCredits,
            updatedAt: serverTimestamp(),
          });
        }
        const userRef = doc(db, 'users', firebaseUser.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          await updateDoc(userRef, {
            neighborhoodId: targetHood.id,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `neighborhoods/${targetHood.id}`);
      }
    }

    pushNotification({
      kind: 'success',
      title: `Location Set: ${location.city}, ${location.country}`,
      detail: applyGrid
        ? `Joined ${targetHood.name} and applied ${location.country} grid factor (${countryFactor} kg CO2e/kWh).`
        : `Joined ${targetHood.name}.`,
    });

    return targetHood;
  };

  const requestBrowserLocation = async (options?: {
    autoApplyPool?: boolean;
  }): Promise<GlobalLocationInput | null> => {
    const autoApplyPool = options?.autoApplyPool !== false;
    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
      setLocationPromptStatus('unsupported');
      setLocationError('Geolocation is not supported in this browser. Search your city manually below.');
      return null;
    }

    setLocationPromptStatus('requesting');
    setLocationError(null);

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const { latitude, longitude } = pos.coords;
            const res = await fetch(
              `/api/location/reverse?lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`
            );
            if (!res.ok) {
              throw new Error('Could not resolve coordinates to a city.');
            }
            const data = (await res.json()) as {
              city: string;
              state?: string;
              country: string;
              countryCode: string;
              lat: number;
              lon: number;
            };
            const resolved: GlobalLocationInput = {
              city: data.city,
              state: data.state,
              country: data.country,
              countryCode: data.countryCode,
              lat: data.lat,
              lon: data.lon,
              applyGridFactor: true,
            };
            setDetectedGlobalLocation(resolved);
            setLocationPromptStatus('granted');
            setLocationError(null);
            if (autoApplyPool) {
              await selectGlobalLocation(resolved);
              setLocationPromptOpen(false);
            }
            resolve(resolved);
          } catch (err) {
            setLocationPromptStatus('denied');
            setLocationError(
              err instanceof Error
                ? err.message
                : 'Detected GPS coordinates, but city lookup failed. Please search your city.'
            );
            resolve(null);
          }
        },
        (err) => {
          setLocationPromptStatus('denied');
          setLocationError(
            err.code === err.PERMISSION_DENIED
              ? 'Location permission was declined. Click "Allow Location Access" or pick any city worldwide.'
              : 'Unable to acquire GPS signal right now. Please retry or pick any city worldwide.'
          );
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });
  };

  // Always request fresh browser location access on app launch (every session/reload)
  useEffect(() => {
    void requestBrowserLocation({ autoApplyPool: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loginFreshZero = (
    preferredNeighborhoodId = 'indiranagar-blr',
    globalLocation: GlobalLocationInput | null = null,
    residentName = 'New Resident'
  ) => {
    const fresh = createInitialPersistedState();
    const cleanName = residentName.trim().slice(0, 60) || 'New Resident';
    const initials =
      cleanName
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? '')
        .join('') || 'NR';

    let targetHoodId = preferredNeighborhoodId;
    let nextNeighborhoods = mergeById(fresh.neighborhoods, state.neighborhoods);
    let nextFactors = fresh.emissionFactors;

    if (globalLocation) {
      const pool = buildGlobalPool(globalLocation);
      targetHoodId = pool.id;
      if (!nextNeighborhoods.some((n) => n.id === pool.id)) {
        nextNeighborhoods = [pool, ...nextNeighborhoods];
      }
      if (globalLocation.applyGridFactor !== false) {
        nextFactors = {
          ...nextFactors,
          electricityKgPerKwh: getGridFactorForCountry(
            globalLocation.countryCode,
            globalLocation.country
          ),
        };
      }
    }

    const newLocalResident: DemoResident = {
      id: 'local-user',
      name: cleanName,
      email: '',
      neighborhoodId: targetHoodId,
      avatarInitials: initials,
      role: 'resident',
      ecoPoints: 0,
      greenCredits: 0,
      verifiedCo2SavedKg: 0,
      monthlyFootprintKg: 0,
      streakDays: 0,
      badges: [],
      isSimulatedDemo: false,
    };

    setState({
      ...fresh,
      neighborhoods: nextNeighborhoods,
      emissionFactors: nextFactors,
      residents: [newLocalResident, ...INITIAL_DEMO_RESIDENTS],
      isAuthenticated: true,
      viewMode: 'dashboard',
      activeTab: 'overview',
      activeResidentId: 'local-user',
      userRoleOverride: 'resident',
    });
    setExtractedBill(null);
    setExtractedBillFileName(null);
    setAuthModalOpen(false);
    if (!globalLocation && locationPromptStatus !== 'granted') {
      setLocationPromptOpen(true);
      void requestBrowserLocation({ autoApplyPool: true });
    }
    pushNotification({
      kind: 'success',
      title: 'Fresh Zero-Level Account Started',
      detail: 'All counters start at 0. Enter your energy or transport usage in My Carbon Footprint to begin.',
    });
  };

  const resetAccountToZero = async () => {
    const fresh = createInitialPersistedState();
    const activeNeighborhoodId = currentUser.neighborhoodId;
    setState((prev) => ({
      ...fresh,
      neighborhoods: prev.neighborhoods,
      emissionFactors: prev.emissionFactors,
      isAuthenticated: true,
      viewMode: 'dashboard',
      activeTab: 'overview',
      activeResidentId: firebaseUser?.uid ?? 'local-user',
      userRoleOverride: prev.userRoleOverride,
      residents: prev.residents.map((r) =>
        r.id === (firebaseUser?.uid ?? prev.activeResidentId)
          ? {
              ...r,
              neighborhoodId: activeNeighborhoodId,
              ecoPoints: 0,
              greenCredits: 0,
              verifiedCo2SavedKg: 0,
              monthlyFootprintKg: 0,
              streakDays: 0,
              badges: [],
            }
          : r
      ),
    }));
    setExtractedBill(null);
    setExtractedBillFileName(null);

    if (firebaseUser) {
      const uid = firebaseUser.uid;
      try {
        await updateDoc(doc(db, 'users', uid), {
          ecoPoints: 0,
          greenCredits: 0,
          verifiedCo2SavedKg: 0,
          monthlyFootprintKg: 0,
          streakDays: 0,
          badges: [],
          updatedAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'users', uid, 'private', 'profile'), {
          electricityKwhPerMonth: 0,
          baselineElectricityKwh: 0,
          vehicleType: 'petrol',
          carKmPerWeek: 0,
          fuelLitersPerMonth: 0,
          useFuelOverride: false,
          transitKmPerWeek: 0,
          cyclingWalkingKmPerWeek: 0,
          lifestyleMonthlyKg: 0,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    }

    pushNotification({
      kind: 'info',
      title: 'Profile Reset to Zero',
      detail: 'All personal emissions, credits, streaks, and points are now reset to 0.',
    });
  };

  const logout = async () => {
    setGuidedStepState(null);
    if (firebaseUser) {
      await signOut(auth);
    }
    const zeroState = createInitialPersistedState();
    setState((prev) => ({
      ...zeroState,
      neighborhoods: prev.neighborhoods,
      isAuthenticated: false,
      viewMode: 'landing',
    }));
  };

  const switchNeighborhood = (neighborhoodId: string) => {
    const previousId = currentUser.neighborhoodId;
    if (previousId === neighborhoodId) return;
    setState((prev) => ({
      ...prev,
      residents: prev.residents.map((r) =>
        r.id === prev.activeResidentId ? { ...r, neighborhoodId } : r
      ),
      neighborhoods: prev.neighborhoods.map((n) => {
        if (n.id === previousId) {
          return { ...n, activeParticipants: Math.max(1, n.activeParticipants - 1) };
        }
        if (n.id === neighborhoodId) {
          return { ...n, activeParticipants: n.activeParticipants + 1 };
        }
        return n;
      }),
    }));

    if (firebaseUser) {
      const uid = firebaseUser.uid;
      void (async () => {
        try {
          const userSnap = await getDoc(doc(db, 'users', uid));
          if (userSnap.exists()) {
            await updateDoc(doc(db, 'users', uid), {
              neighborhoodId,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
        }
      })();
    }

    const targetName = state.neighborhoods.find((n) => n.id === neighborhoodId)?.name ?? '';
    pushNotification({
      kind: 'info',
      title: 'Neighborhood Updated',
      detail: `Your verified reductions now contribute to ${targetName}.`,
    });
  };

  const getAutoReviewer = () => {
    const candidates = state.residents.filter((r) => r.id !== currentUser.id);
    const preferred = candidates.find((r) => !r.isSimulatedDemo) ?? candidates[0];
    if (preferred) {
      return { id: preferred.id, name: preferred.name };
    }
    const fallbackId = currentUser.id === 'res-maya' ? 'res-aarav' : 'res-maya';
    const fallbackName = currentUser.id === 'res-maya' ? 'Aarav Sharma' : 'Maya Lin';
    return { id: fallbackId, name: fallbackName };
  };

  const switchLocalProfileId = (residentId: string) => {
    if (firebaseUser) {
      pushNotification({
        kind: 'info',
        title: 'Cloud Account Active',
        detail: 'Sign in with another Google account to act as a separate cloud user ID.',
      });
      return;
    }
    const target = state.residents.find((r) => r.id === residentId);
    if (!target) return;
    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      activeResidentId: target.id,
      userRoleOverride: target.role,
    }));
    pushNotification({
      kind: 'info',
      title: `Switched Active User ID`,
      detail: `Now viewing as ${target.name} (ID: ${target.id}).`,
    });
  };

  const incomingPendingRequests = useMemo(() => {
    return state.approvalRequests.filter(
      (req) =>
        req.status === 'Pending' &&
        (req.reviewerId === currentUser.id ||
          (isFirebaseAdmin && req.requesterId !== currentUser.id))
    );
  }, [state.approvalRequests, currentUser.id, isFirebaseAdmin]);

  const submitEvidence = (payload: SubmitEvidencePayload) => {
    if (
      hasDuplicatePeriod(state.submissions, currentUser.id, payload.evidenceType, payload.periodKey)
    ) {
      return {
        ok: false,
        error: `An active or verified submission already exists for period "${payload.periodKey}". Double-counting is blocked.`,
      };
    }

    const reductionKg = round1(Math.max(0, payload.baselineEmissionsKg - payload.actualEmissionsKg));
    if (reductionKg <= 0) {
      return {
        ok: false,
        error: 'Actual emissions must be lower than baseline emissions to claim a reduction.',
      };
    }

    const autoReviewer = getAutoReviewer();
    const reviewerId = (payload.targetReviewerId?.trim() || autoReviewer.id).slice(0, 128);
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(reviewerId)) {
      return {
        ok: false,
        error: 'Recipient User ID must contain only letters, numbers, underscores, or hyphens.',
      };
    }
    if (reviewerId === currentUser.id) {
      return {
        ok: false,
        error: 'You cannot send an approval request to your own User ID. Pick another User ID.',
      };
    }

    const matchedResident = state.residents.find((r) => r.id === reviewerId);
    const reviewerName = (
      payload.targetReviewerName?.trim() ||
      matchedResident?.name ||
      (reviewerId === autoReviewer.id ? autoReviewer.name : `Peer (${reviewerId.slice(0, 10)})`)
    ).slice(0, 80);

    const nowTs = Date.now();
    const subId = `gp-${nowTs}`;
    const reqId = `apr-${nowTs}`;
    const timestamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const safeTier: EvidenceTier =
      payload.evidenceTier === 'moderator_verified' ? 'document_supported' : payload.evidenceTier;

    const newSubmission: GreenProofSubmission = {
      id: subId,
      residentId: currentUser.id,
      residentName: currentUser.name.slice(0, 80),
      neighborhoodId: currentUser.neighborhoodId,
      title: payload.title.trim().slice(0, 140),
      evidenceType: payload.evidenceType,
      evidenceTier: safeTier,
      periodKey: payload.periodKey.trim().slice(0, 64),
      activitySummary: payload.activitySummary.trim().slice(0, 500),
      baselineEmissionsKg: round1(payload.baselineEmissionsKg),
      actualEmissionsKg: round1(payload.actualEmissionsKg),
      estimatedReductionKg: reductionKg,
      creditsAwarded: 0,
      status: 'Pending',
      submittedAt: timestamp,
      attachmentName: payload.attachmentName?.slice(0, 160),
      attachmentUrl: payload.attachmentUrl?.slice(0, 300),
      attachmentMimeType: payload.attachmentMimeType?.slice(0, 120),
      attachmentMediaKind: payload.attachmentMediaKind,
      attachmentSizeBytes: payload.attachmentSizeBytes,
      assignedReviewerId: reviewerId,
      assignedReviewerName: reviewerName,
      approvalRequestId: reqId,
      isSimulatedDemo: !firebaseUser,
    };

    const newApprovalRequest: ApprovalRequest = {
      id: reqId,
      submissionId: subId,
      requesterId: currentUser.id,
      requesterName: newSubmission.residentName,
      reviewerId,
      reviewerName,
      neighborhoodId: newSubmission.neighborhoodId,
      title: newSubmission.title,
      evidenceType: newSubmission.evidenceType,
      activitySummary: newSubmission.activitySummary,
      estimatedReductionKg: reductionKg,
      attachmentName: newSubmission.attachmentName,
      attachmentUrl: newSubmission.attachmentUrl,
      attachmentMimeType: newSubmission.attachmentMimeType,
      attachmentMediaKind: newSubmission.attachmentMediaKind,
      attachmentSizeBytes: newSubmission.attachmentSizeBytes,
      status: 'Pending',
      createdAt: timestamp,
    };

    setState((prev) => ({
      ...prev,
      submissions: [newSubmission, ...prev.submissions],
      approvalRequests: [newApprovalRequest, ...prev.approvalRequests],
      neighborhoods: prev.neighborhoods.map((n) =>
        n.id === currentUser.neighborhoodId
          ? { ...n, submittedPendingKg: round1(n.submittedPendingKg + reductionKg) }
          : n
      ),
    }));

    if (firebaseUser) {
      void (async () => {
        try {
          const hoodRef = doc(db, 'neighborhoods', newSubmission.neighborhoodId);
          const hoodSnap = await getDoc(hoodRef);
          if (hoodSnap.exists()) {
            const batch = writeBatch(db);
            const subData: Record<string, unknown> = {
              id: newSubmission.id,
              residentId: firebaseUser.uid,
              residentName: newSubmission.residentName,
              neighborhoodId: newSubmission.neighborhoodId,
              title: newSubmission.title,
              evidenceType: newSubmission.evidenceType,
              evidenceTier: newSubmission.evidenceTier,
              periodKey: newSubmission.periodKey,
              activitySummary: newSubmission.activitySummary,
              baselineEmissionsKg: newSubmission.baselineEmissionsKg,
              actualEmissionsKg: newSubmission.actualEmissionsKg,
              estimatedReductionKg: newSubmission.estimatedReductionKg,
              creditsAwarded: 0,
              status: 'Pending',
              assignedReviewerId: reviewerId,
              assignedReviewerName: reviewerName,
              approvalRequestId: reqId,
              submittedAt: newSubmission.submittedAt,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            const reqData: Record<string, unknown> = {
              id: reqId,
              submissionId: subId,
              requesterId: firebaseUser.uid,
              requesterName: newSubmission.residentName,
              reviewerId,
              reviewerName,
              neighborhoodId: newSubmission.neighborhoodId,
              title: newSubmission.title,
              evidenceType: newSubmission.evidenceType,
              activitySummary: newSubmission.activitySummary,
              estimatedReductionKg: newSubmission.estimatedReductionKg,
              status: 'Pending',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            if (newSubmission.attachmentName) {
              subData.attachmentName = newSubmission.attachmentName;
              reqData.attachmentName = newSubmission.attachmentName;
            }
            if (newSubmission.attachmentUrl) {
              subData.attachmentUrl = newSubmission.attachmentUrl;
              reqData.attachmentUrl = newSubmission.attachmentUrl;
            }
            if (newSubmission.attachmentMimeType) {
              subData.attachmentMimeType = newSubmission.attachmentMimeType;
              reqData.attachmentMimeType = newSubmission.attachmentMimeType;
            }
            if (newSubmission.attachmentMediaKind) {
              subData.attachmentMediaKind = newSubmission.attachmentMediaKind;
              reqData.attachmentMediaKind = newSubmission.attachmentMediaKind;
            }
            if (typeof newSubmission.attachmentSizeBytes === 'number') {
              subData.attachmentSizeBytes = newSubmission.attachmentSizeBytes;
              reqData.attachmentSizeBytes = newSubmission.attachmentSizeBytes;
            }

            batch.set(doc(db, 'submissions', subId), subData);
            batch.set(doc(db, 'approval_requests', reqId), reqData);
            batch.update(hoodRef, {
              submittedPendingKg: round1(
                Number(hoodSnap.data().submittedPendingKg ?? 0) + reductionKg
              ),
              updatedAt: serverTimestamp(),
            });
            await batch.commit();
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `submissions/${subId}`);
        }
      })();
    }

    pushNotification({
      kind: 'info',
      title: 'Approval Request Sent Automatically',
      detail: `${reductionKg} kg CO2e proof sent to ${reviewerName} (User ID: ${reviewerId}) for approval.`,
    });

    return { ok: true, submission: newSubmission, request: newApprovalRequest };
  };

  const reviewSubmission = (
    submissionId: string,
    decision: 'Verified' | 'Rejected',
    reviewNote: string
  ) => {
    const target = state.submissions.find((s) => s.id === submissionId);
    if (!target || target.status !== 'Pending') return;

    const isSelfSubmission = target.residentId === currentUser.id;
    const allowedInLocalDemo = !firebaseUser && state.userRoleOverride === 'moderator';
    if (isSelfSubmission && !isFirebaseAdmin && !allowedInLocalDemo) {
      pushNotification({
        kind: 'warning',
        title: 'Self-Approval Blocked',
        detail: `Only another User ID (${target.assignedReviewerId || 'assigned peer reviewer'}) can approve or reject your own proof.`,
      });
      return;
    }

    const timestamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const creditsToAward =
      decision === 'Verified' ? Math.max(1, Math.round(target.estimatedReductionKg)) : 0;
    const cleanNote = (
      reviewNote.trim() ||
      (decision === 'Verified'
        ? 'Proof file reviewed and verified against baseline.'
        : 'Insufficient supporting evidence.')
    ).slice(0, 300);

    let newlyUnlockedNeighborhood: Neighborhood | null = null;
    let dividendBonusForActiveUser = 0;

    setState((prev) => {
      const updatedSubmissions = prev.submissions.map((s) =>
        s.id === submissionId
          ? {
              ...s,
              status: decision,
              evidenceTier:
                decision === 'Verified' ? ('moderator_verified' as const) : s.evidenceTier,
              creditsAwarded: creditsToAward,
              reviewedAt: timestamp,
              reviewedBy: `${currentUser.name} (${target.assignedReviewerId === currentUser.id ? 'Peer Verifier' : 'Moderator'})`,
              reviewNote: cleanNote,
            }
          : s
      );

      const updatedApprovalRequests = prev.approvalRequests.map((req) =>
        req.submissionId === submissionId || req.id === target.approvalRequestId
          ? {
              ...req,
              status: decision,
              reviewNote: cleanNote,
              respondedAt: timestamp,
            }
          : req
      );

      const updatedNeighborhoods = prev.neighborhoods.map((n) => {
        if (n.id !== target.neighborhoodId) return n;
        const nextPending = Math.max(0, round1(n.submittedPendingKg - target.estimatedReductionKg));
        if (decision === 'Rejected') {
          return { ...n, submittedPendingKg: nextPending };
        }
        const nextVerified = round1(n.verifiedCo2SavedKg + target.estimatedReductionKg);
        const updatedMilestones = n.milestones.map((m) => {
          if (!m.unlocked && nextVerified >= m.targetKg) {
            if (m.targetKg >= n.monthlyTargetKg) {
              newlyUnlockedNeighborhood = {
                ...n,
                verifiedCo2SavedKg: nextVerified,
                submittedPendingKg: nextPending,
              };
              dividendBonusForActiveUser = Math.round(m.rewardPoolCredits / n.activeParticipants);
            }
            return { ...m, unlocked: true };
          }
          return m;
        });
        return {
          ...n,
          submittedPendingKg: nextPending,
          verifiedCo2SavedKg: nextVerified,
          milestones: updatedMilestones,
        };
      });

      const newTransactions: CreditTransaction[] = [...prev.transactions];
      if (decision === 'Verified') {
        newTransactions.unshift({
          id: `tx-${Date.now()}`,
          residentId: target.residentId,
          title: `${target.title} Verified`,
          type: 'earned',
          creditsDelta: creditsToAward,
          co2VerifiedKg: target.estimatedReductionKg,
          submissionId: target.id,
          timestamp,
          note: `Verified by ${currentUser.name} (${currentUser.id})`,
        });
        if (dividendBonusForActiveUser > 0) {
          newTransactions.unshift({
            id: `tx-div-${Date.now()}`,
            residentId: prev.activeResidentId,
            title: 'Community Carbon Dividend Unlocked',
            type: 'dividend_bonus',
            creditsDelta: dividendBonusForActiveUser,
            co2VerifiedKg: 0,
            timestamp,
            note: 'Collective neighborhood 100% milestone dividend share (Demo Credit)',
          });
        }
      }

      const updatedResidents = prev.residents.map((r) => {
        let nextCredits = r.greenCredits;
        let nextSaved = r.verifiedCo2SavedKg;
        let nextPoints = r.ecoPoints;
        let nextBadges = r.badges;

        if (decision === 'Verified' && r.id === target.residentId) {
          nextCredits += creditsToAward;
          nextSaved = round1(nextSaved + target.estimatedReductionKg);
          nextPoints += creditsToAward * 3;
          if (!nextBadges.includes('Bill Verifier') && target.evidenceType === 'electricity_bill') {
            nextBadges = [...nextBadges, 'Bill Verifier'];
          }
        }
        if (dividendBonusForActiveUser > 0 && r.neighborhoodId === target.neighborhoodId) {
          nextCredits += dividendBonusForActiveUser;
          nextPoints += 150;
          if (!nextBadges.includes('Dividend Unlocker')) {
            nextBadges = [...nextBadges, 'Dividend Unlocker'];
          }
        }
        return {
          ...r,
          greenCredits: nextCredits,
          verifiedCo2SavedKg: nextSaved,
          ecoPoints: nextPoints,
          badges: nextBadges,
        };
      });

      const updatedWeeklyTrend =
        decision === 'Verified' && target.residentId === prev.activeResidentId
          ? prev.weeklyTrend.map((pt, idx) =>
              idx === prev.weeklyTrend.length - 1
                ? {
                    ...pt,
                    verifiedSavedKg: round1(pt.verifiedSavedKg + target.estimatedReductionKg),
                    footprintKg: Math.max(
                      40,
                      round1(pt.footprintKg - target.estimatedReductionKg * 0.35)
                    ),
                  }
                : pt
            )
          : prev.weeklyTrend;

      return {
        ...prev,
        submissions: updatedSubmissions,
        approvalRequests: updatedApprovalRequests,
        neighborhoods: updatedNeighborhoods,
        transactions: newTransactions,
        residents: updatedResidents,
        weeklyTrend: updatedWeeklyTrend,
      };
    });

    // Persist verification to Cloud Firestore if signed in as Admin OR the assigned peer reviewer User ID
    const isAssignedCloudReviewer = Boolean(
      firebaseUser &&
        target.assignedReviewerId === firebaseUser.uid &&
        target.residentId !== firebaseUser.uid
    );
    if (firebaseUser && (isFirebaseAdmin || isAssignedCloudReviewer)) {
      void (async () => {
        try {
          const subRef = doc(db, 'submissions', submissionId);
          const subSnap = await getDoc(subRef);
          if (!subSnap.exists()) return;

          const batch = writeBatch(db);
          batch.update(subRef, {
            status: decision,
            evidenceTier: decision === 'Verified' ? 'moderator_verified' : target.evidenceTier,
            creditsAwarded: creditsToAward,
            reviewedAt: timestamp,
            reviewedBy: `${currentUser.name} (${isAssignedCloudReviewer ? 'Peer ID' : 'Admin'})`.slice(
              0,
              100
            ),
            reviewNote: cleanNote,
            updatedAt: serverTimestamp(),
          });

          const reqIdToUpdate =
            target.approvalRequestId ||
            state.approvalRequests.find((r) => r.submissionId === submissionId)?.id;
          if (reqIdToUpdate) {
            const reqRef = doc(db, 'approval_requests', reqIdToUpdate);
            const reqSnap = await getDoc(reqRef);
            if (reqSnap.exists()) {
              batch.update(reqRef, {
                status: decision,
                reviewNote: cleanNote,
                respondedAt: timestamp,
                updatedAt: serverTimestamp(),
              });
            }
          }

          if (isFirebaseAdmin) {
            const hoodRef = doc(db, 'neighborhoods', target.neighborhoodId);
            const hoodSnap = await getDoc(hoodRef);
            if (hoodSnap.exists()) {
              const hd = hoodSnap.data();
              const nextPending = Math.max(
                0,
                round1(Number(hd.submittedPendingKg ?? 0) - target.estimatedReductionKg)
              );
              const nextVerified =
                decision === 'Verified'
                  ? round1(Number(hd.verifiedCo2SavedKg ?? 0) + target.estimatedReductionKg)
                  : Number(hd.verifiedCo2SavedKg ?? 0);
              batch.update(hoodRef, {
                submittedPendingKg: nextPending,
                verifiedCo2SavedKg: nextVerified,
                updatedAt: serverTimestamp(),
              });
            }
          }

          if (decision === 'Verified') {
            const txId = `tx-${Date.now()}`;
            batch.set(doc(db, 'transactions', txId), {
              id: txId,
              residentId: target.residentId,
              title: `${target.title} Verified`.slice(0, 140),
              type: 'earned',
              creditsDelta: creditsToAward,
              co2VerifiedKg: target.estimatedReductionKg,
              submissionId: target.id,
              timestamp,
              note: `Verified by ${currentUser.name} (${firebaseUser.uid})`.slice(0, 240),
              createdAt: serverTimestamp(),
            });

            if (isFirebaseAdmin) {
              const resRef = doc(db, 'users', target.residentId);
              const resSnap = await getDoc(resRef);
              if (resSnap.exists()) {
                const rd = resSnap.data();
                batch.update(resRef, {
                  greenCredits: Number(rd.greenCredits ?? 0) + creditsToAward,
                  verifiedCo2SavedKg: round1(
                    Number(rd.verifiedCo2SavedKg ?? 0) + target.estimatedReductionKg
                  ),
                  ecoPoints: Number(rd.ecoPoints ?? 0) + creditsToAward * 3,
                  updatedAt: serverTimestamp(),
                });
              }
            }
          }

          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `submissions/${submissionId}`);
        }
      })();
    }

    if (decision === 'Verified') {
      pushNotification({
        kind: 'success',
        title: `Verified +${creditsToAward} Green Credits`,
        detail: `${target.estimatedReductionKg} kg CO2e approved by ${currentUser.name} (${currentUser.id}).`,
      });
      if (newlyUnlockedNeighborhood) {
        setUnlockedDividendModal(newlyUnlockedNeighborhood);
        pushNotification({
          kind: 'milestone',
          title: 'Community Carbon Dividend Unlocked!',
          detail: `${(newlyUnlockedNeighborhood as Neighborhood).name} crossed 100% of its monthly target!`,
        });
      }
    } else {
      pushNotification({
        kind: 'warning',
        title: 'Submission Rejected',
        detail: `Removed ${target.estimatedReductionKg} kg from pending pool. Zero credits awarded.`,
      });
    }
  };

  const joinChallenge = (challengeId: string) => {
    setState((prev) => ({
      ...prev,
      challenges: prev.challenges.map((c) =>
        c.id === challengeId && !c.joined
          ? { ...c, joined: true, participantsCount: c.participantsCount + 1 }
          : c
      ),
    }));

    if (firebaseUser) {
      void (async () => {
        try {
          const chRef = doc(db, 'challenges', challengeId);
          const chSnap = await getDoc(chRef);
          if (chSnap.exists()) {
            await updateDoc(chRef, {
              participantsCount: Number(chSnap.data().participantsCount ?? 0) + 1,
              updatedAt: serverTimestamp(),
            });
            await setDoc(doc(db, 'users', firebaseUser.uid, 'challengeProgress', challengeId), {
              challengeId,
              uid: firebaseUser.uid,
              joined: true,
              currentProgress: 0,
              completed: false,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `challenges/${challengeId}`);
        }
      })();
    }

    const ch = state.challenges.find((c) => c.id === challengeId);
    if (ch) {
      pushNotification({
        kind: 'info',
        title: 'Challenge Joined',
        detail: `You joined "${ch.title}". Log verified progress to earn +${ch.rewardPoints} EcoPoints.`,
      });
    }
  };

  const logChallengeProgress = (challengeId: string, step = 1) => {
    let completedTitle: string | null = null;
    let rewardCredits = 0;
    let rewardPoints = 0;
    let nextProgVal = 0;
    let isNowComplete = false;

    setState((prev) => {
      const updatedChallenges = prev.challenges.map((c) => {
        if (c.id !== challengeId || c.completed) return c;
        const nextProgress = Math.min(c.targetValue, c.currentProgress + step);
        nextProgVal = nextProgress;
        const nowComplete = nextProgress >= c.targetValue;
        isNowComplete = nowComplete;
        if (nowComplete) {
          completedTitle = c.title;
          rewardCredits = c.rewardCredits;
          rewardPoints = c.rewardPoints;
        }
        return {
          ...c,
          joined: true,
          currentProgress: nextProgress,
          completed: nowComplete,
        };
      });

      const updatedResidents = completedTitle
        ? prev.residents.map((r) =>
            r.id === prev.activeResidentId
              ? {
                  ...r,
                  greenCredits: r.greenCredits + rewardCredits,
                  ecoPoints: r.ecoPoints + rewardPoints,
                  streakDays: r.streakDays + 1,
                }
              : r
          )
        : prev.residents;

      const updatedTx = completedTitle
        ? [
            {
              id: `tx-ch-${Date.now()}`,
              residentId: prev.activeResidentId,
              title: `${completedTitle} Completed`,
              type: 'challenge_bonus' as const,
              creditsDelta: rewardCredits,
              co2VerifiedKg: 0,
              timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
              note: `Challenge milestone bonus (+${rewardPoints} EcoPoints, Demo Credit)`,
            },
            ...prev.transactions,
          ]
        : prev.transactions;

      return {
        ...prev,
        challenges: updatedChallenges,
        residents: updatedResidents,
        transactions: updatedTx,
      };
    });

    if (firebaseUser) {
      void (async () => {
        try {
          const chSnap = await getDoc(doc(db, 'challenges', challengeId));
          if (chSnap.exists()) {
            await setDoc(doc(db, 'users', firebaseUser.uid, 'challengeProgress', challengeId), {
              challengeId,
              uid: firebaseUser.uid,
              joined: true,
              currentProgress: nextProgVal,
              completed: isNowComplete,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.WRITE,
            `users/${firebaseUser.uid}/challengeProgress/${challengeId}`
          );
        }
      })();
    }

    if (completedTitle) {
      pushNotification({
        kind: 'milestone',
        title: `Badge & Challenge Unlocked!`,
        detail: `Completed "${completedTitle}" (+${rewardCredits} demo credits, +${rewardPoints} EcoPoints).`,
      });
    } else {
      pushNotification({
        kind: 'success',
        title: 'Challenge Progress Logged',
        detail: 'Keep your streak going to unlock the reward pool.',
      });
    }
  };

  const createCommunityChallenge = (payload: {
    title: string;
    category: Challenge['category'];
    cadence: Challenge['cadence'];
    description: string;
    targetMetricLabel: string;
    targetValue: number;
    rewardCredits: number;
    rewardPoints: number;
  }) => {
    const chId = `ch-${Date.now()}`;
    const created: Challenge = {
      id: chId,
      ...payload,
      currentProgress: 0,
      participantsCount: 1,
      joined: true,
      completed: false,
      endsInLabel: '14 days left',
    };
    setState((prev) => ({
      ...prev,
      challenges: [created, ...prev.challenges],
    }));

    if (firebaseUser && isFirebaseAdmin) {
      void (async () => {
        try {
          await setDoc(doc(db, 'challenges', chId), {
            id: chId,
            title: payload.title.slice(0, 120),
            category: payload.category,
            cadence: payload.cadence,
            description: payload.description.slice(0, 400),
            targetMetricLabel: payload.targetMetricLabel.slice(0, 60),
            targetValue: Math.round(payload.targetValue),
            rewardCredits: Math.round(payload.rewardCredits),
            rewardPoints: Math.round(payload.rewardPoints),
            participantsCount: 1,
            endsInLabel: '14 days left',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `challenges/${chId}`);
        }
      })();
    }

    pushNotification({
      kind: 'success',
      title: 'Community Challenge Published',
      detail: `"${payload.title}" is now live for neighborhood residents.`,
    });
  };

  const updateNeighborhoodTarget = (
    neighborhoodId: string,
    newTargetKg: number,
    newRewardPool: number
  ) => {
    setState((prev) => ({
      ...prev,
      neighborhoods: prev.neighborhoods.map((n) =>
        n.id === neighborhoodId
          ? {
              ...n,
              monthlyTargetKg: Math.max(500, newTargetKg),
              rewardPoolCredits: Math.max(200, newRewardPool),
            }
          : n
      ),
    }));

    if (firebaseUser && isFirebaseAdmin) {
      void (async () => {
        try {
          const hoodRef = doc(db, 'neighborhoods', neighborhoodId);
          const snap = await getDoc(hoodRef);
          if (snap.exists()) {
            await updateDoc(hoodRef, {
              monthlyTargetKg: Math.max(500, newTargetKg),
              rewardPoolCredits: Math.max(200, newRewardPool),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `neighborhoods/${neighborhoodId}`);
        }
      })();
    }

    pushNotification({
      kind: 'info',
      title: 'Neighborhood Target Updated',
      detail: `Adjusted collective goal to ${newTargetKg} kg CO2e and pool to ${newRewardPool} credits.`,
    });
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    const fresh = createDemoPersistedState();
    setState({
      ...fresh,
      isAuthenticated: true,
      viewMode: 'dashboard',
      activeResidentId: firebaseUser?.uid ?? 'res-aarav',
    });
    setExtractedBill(null);
    setExtractedBillFileName(null);
    setGuidedStepState(null);
    setUnlockedDividendModal(null);
    pushNotification({
      kind: 'info',
      title: 'Demo Data Reset',
      detail: 'Restored initial simulated neighborhoods, residents, and GreenProof queues.',
    });
  };

  const setGuidedStep = (step: number | null) => {
    setGuidedStepState(step);
    if (step === null) return;
    const stepTabs: Record<number, DashboardTab> = {
      1: 'overview',
      2: 'footprint',
      3: 'ecotwin',
      4: 'ecotwin',
      5: 'greenproof',
      6: 'community',
      7: 'greenproof',
      8: 'community',
      9: 'community',
    };
    const nextTab = stepTabs[step] ?? 'overview';
    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      viewMode: 'dashboard',
      activeTab: nextTab,
      userRoleOverride: step === 6 ? 'moderator' : prev.userRoleOverride,
    }));
  };

  const startGuidedDemo = () => {
    const fresh = createDemoPersistedState();
    setState({
      ...fresh,
      isAuthenticated: true,
      viewMode: 'dashboard',
      activeTab: 'overview',
      activeResidentId: 'res-maya',
    });
    setExtractedBill(null);
    setExtractedBillFileName(null);
    setUnlockedDividendModal(null);
    setGuidedStepState(1);
    pushNotification({
      kind: 'info',
      title: 'Guided Hackathon Demo Started',
      detail: 'Follow Steps 1 to 9 along the bottom bar to experience the full ECOTWIN loop.',
    });
  };

  const exitGuidedDemo = () => {
    setGuidedStepState(null);
  };

  // --- Upgrade Ecosystem Computed Values & Actions ---
  const todayKey = new Date().toISOString().slice(0, 10);
  const currentTierDef =
    catalogMemberships.find((t) => t.id === state.membershipTier) ?? catalogMemberships[0];
  const dailyGiftLimit = currentTierDef.monthlyGiftLimit;
  const giftedToday = state.dailyGiftedDateKey === todayKey ? state.dailyGiftedTotal : 0;
  const dailyGiftedRemaining = Math.max(0, dailyGiftLimit - giftedToday);

  const equippedTheme =
    COSMETIC_UPGRADES.find((c) => c.id === state.equippedThemeId && c.slot === 'theme') ?? null;
  const equippedFrame =
    COSMETIC_UPGRADES.find((c) => c.id === state.equippedFrameId && c.slot === 'frame') ?? null;

  const mysteryBoxEarnedSlots =
    (currentUser.streakDays >= 10 ? 1 : 0) +
    (currentUser.streakDays >= 30 ? 1 : 0) +
    (state.mysteryBoxEventUnlocked ? 1 : 0);
  const mysteryBoxAvailableCount = Math.max(0, mysteryBoxEarnedSlots - state.mysteryBoxClaimsUsed);

  const longestStreak = Math.max(state.longestStreak, currentUser.streakDays);

  const activeWeekendMult = ECO_MULTIPLIER_EVENTS.find((m) => m.id === 'mult-weekend' && m.active);
  const activeQuizMultiplier = Number(
    ((activeWeekendMult?.multiplier ?? 1) * (1 + currentTierDef.pointsBonusPct / 100)).toFixed(2)
  );

  const redeemReward = (rewardId: string) => {
    const item = catalogRewards.find((r) => r.id === rewardId);
    if (!item) return { ok: false, error: 'Reward item not found.' };
    const remaining = state.rewardStockMap[rewardId] ?? item.stock;
    if (remaining <= 0) {
      return { ok: false, error: 'This demo reward is currently out of stock.' };
    }
    if (currentUser.ecoPoints < item.pointsCost) {
      return {
        ok: false,
        error: `You need ${item.pointsCost - currentUser.ecoPoints} more EcoPoints to redeem "${item.name}".`,
      };
    }

    const code = `ECO-${item.category.slice(0, 3).toUpperCase()}-${Math.random()
      .toString(36)
      .slice(2, 7)
      .toUpperCase()}`;
    const record: RedemptionRecord = {
      id: `rdm-${Date.now()}`,
      residentId: currentUser.id,
      rewardId: item.id,
      rewardName: item.name,
      category: item.category,
      pointsSpent: item.pointsCost,
      claimCode: code,
      status:
        item.category === 'Physical'
          ? 'Queued for Pickup (Demo)'
          : 'Confirmed (Demo Voucher)',
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
      fundingSource: item.fundingSource,
    };

    setState((prev) => ({
      ...prev,
      localPointsDelta: prev.localPointsDelta - item.pointsCost,
      rewardStockMap: {
        ...prev.rewardStockMap,
        [rewardId]: Math.max(0, (prev.rewardStockMap[rewardId] ?? item.stock) - 1),
      },
      redemptions: [record, ...prev.redemptions],
    }));

    pushNotification({
      kind: 'success',
      title: 'Demo Reward Redeemed!',
      detail: `${item.name} confirmed (${item.pointsCost} EcoPoints). Claim code: ${code}.`,
    });
    return { ok: true, record };
  };

  const enterLuckyDraw = (drawId: string) => {
    const campaign = LUCKY_DRAW_CAMPAIGNS.find((d) => d.id === drawId);
    if (!campaign) return { ok: false, error: 'Campaign not found.' };
    const used = state.lotteryEntries[drawId] ?? 0;
    const bonusSlot = state.membershipTier !== 'starter' ? 1 : 0;
    const cap = campaign.maxFreeEntries + bonusSlot;
    if (used >= cap) {
      return {
        ok: false,
        error: `You have claimed all ${cap} free promotional entries for "${campaign.title}".`,
      };
    }

    setState((prev) => ({
      ...prev,
      lotteryEntries: {
        ...prev.lotteryEntries,
        [drawId]: used + 1,
      },
    }));

    pushNotification({
      kind: 'success',
      title: 'Free Lucky Draw Entry Recorded',
      detail: `Ticket #${used + 1} entered for "${campaign.title}" — zero points spent!`,
    });
    return { ok: true };
  };

  const unlockCosmetic = (cosmeticId: string) => {
    const item = COSMETIC_UPGRADES.find((c) => c.id === cosmeticId);
    if (!item) return { ok: false, error: 'Cosmetic upgrade not found.' };
    if (state.unlockedCosmeticIds.includes(cosmeticId)) {
      return { ok: false, error: 'Already unlocked!' };
    }
    if (currentUser.ecoPoints < item.pointsCost) {
      return {
        ok: false,
        error: `Need ${item.pointsCost - currentUser.ecoPoints} more EcoPoints for "${item.name}".`,
      };
    }

    setState((prev) => ({
      ...prev,
      localPointsDelta: prev.localPointsDelta - item.pointsCost,
      unlockedCosmeticIds: [...prev.unlockedCosmeticIds, cosmeticId],
      equippedThemeId: item.slot === 'theme' ? cosmeticId : prev.equippedThemeId,
      equippedFrameId: item.slot === 'frame' ? cosmeticId : prev.equippedFrameId,
      residents:
        item.slot === 'badge'
          ? prev.residents.map((r) =>
              r.id === prev.activeResidentId && !r.badges.includes(item.name)
                ? { ...r, badges: [...r.badges, item.name] }
                : r
            )
          : prev.residents,
    }));

    pushNotification({
      kind: 'success',
      title: 'Cosmetic Upgrade Unlocked',
      detail: `Equipped "${item.name}" (${item.pointsCost} EcoPoints). Core app features remain open to all.`,
    });
    return { ok: true };
  };

  const equipCosmetic = (cosmeticId: string | null, slot: 'theme' | 'frame') => {
    if (cosmeticId && !state.unlockedCosmeticIds.includes(cosmeticId)) return;
    setState((prev) => ({
      ...prev,
      equippedThemeId: slot === 'theme' ? cosmeticId : prev.equippedThemeId,
      equippedFrameId: slot === 'frame' ? cosmeticId : prev.equippedFrameId,
    }));
  };

  const giftEcoPoints = (recipientId: string, amount: number, note: string) => {
    const cleanAmount = Math.floor(amount);
    if (!Number.isFinite(cleanAmount) || cleanAmount < 10) {
      return { ok: false, error: 'Minimum gift amount is 10 EcoPoints.' };
    }
    if (recipientId === currentUser.id) {
      return { ok: false, error: 'You cannot gift EcoPoints to yourself.' };
    }
    const recipient = state.residents.find((r) => r.id === recipientId);
    if (!recipient) {
      return { ok: false, error: 'Selected neighbor could not be found.' };
    }
    if (cleanAmount > currentUser.ecoPoints) {
      return { ok: false, error: 'Gift amount exceeds your available EcoPoints balance.' };
    }
    if (cleanAmount > dailyGiftedRemaining) {
      return {
        ok: false,
        error: `Daily gifting allowance exceeded. You can gift up to ${dailyGiftedRemaining} more pts today.`,
      };
    }

    const record: PointGiftRecord = {
      id: `gift-${Date.now()}`,
      senderId: currentUser.id,
      senderName: currentUser.name,
      recipientId: recipient.id,
      recipientName: recipient.name,
      amount: cleanAmount,
      note: (note.trim() || 'Thanks for powering our neighborhood carbon goal!').slice(0, 140),
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };

    setState((prev) => {
      const priorToday = prev.dailyGiftedDateKey === todayKey ? prev.dailyGiftedTotal : 0;
      return {
        ...prev,
        localPointsDelta: prev.localPointsDelta - cleanAmount,
        dailyGiftedDateKey: todayKey,
        dailyGiftedTotal: priorToday + cleanAmount,
        giftHistory: [record, ...prev.giftHistory],
        residents: prev.residents.map((r) =>
          r.id === recipient.id ? { ...r, ecoPoints: r.ecoPoints + cleanAmount } : r
        ),
      };
    });

    pushNotification({
      kind: 'success',
      title: `Gifted ${cleanAmount} EcoPoints`,
      detail: `Sent to ${recipient.name}. Daily remaining gift limit: ${dailyGiftedRemaining - cleanAmount} pts.`,
    });
    return { ok: true };
  };

  const donateEcoPoints = (causeId: string, amount: number) => {
    const cleanAmount = Math.floor(amount);
    const cause = DONATION_CAUSES.find((c) => c.id === causeId);
    if (!cause) return { ok: false, error: 'Donation cause not found.' };
    if (!Number.isFinite(cleanAmount) || cleanAmount < 25) {
      return { ok: false, error: 'Minimum demo cause donation is 25 EcoPoints.' };
    }
    if (cleanAmount > currentUser.ecoPoints) {
      return { ok: false, error: 'Donation exceeds your available EcoPoints balance.' };
    }

    const units = Math.max(1, Math.round((cleanAmount / cause.pointsPerImpactUnit) * 10) / 10);
    const record: DonationRecord = {
      id: `don-${Date.now()}`,
      residentId: currentUser.id,
      causeId: cause.id,
      causeTitle: cause.title,
      pointsDonated: cleanAmount,
      impactAchievedLabel: `~${units} ${cause.impactUnitLabel} (Demo Allocation)`,
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };

    setState((prev) => ({
      ...prev,
      localPointsDelta: prev.localPointsDelta - cleanAmount,
      causeRaisedBonus: {
        ...prev.causeRaisedBonus,
        [cause.id]: (prev.causeRaisedBonus[cause.id] ?? 0) + cleanAmount,
      },
      donationRecords: [record, ...prev.donationRecords],
    }));

    pushNotification({
      kind: 'success',
      title: 'Green Donation Recorded',
      detail: `Contributed ${cleanAmount} demo EcoPoints toward "${cause.title}".`,
    });
    return { ok: true, record };
  };

  const unlockEventMysteryBox = () => {
    if (state.mysteryBoxEventUnlocked) return;
    setState((prev) => ({ ...prev, mysteryBoxEventUnlocked: true }));
    pushNotification({
      kind: 'milestone',
      title: 'Special Event Mystery Box Unlocked!',
      detail: 'Earth Awareness Bonus Condition met — your complimentary Mystery Green Box is ready.',
    });
  };

  const openMysteryBox = () => {
    if (mysteryBoxAvailableCount <= 0) {
      return {
        ok: false,
        error:
          'Mystery Green Box is locked. Complete a 10-day eco-streak or claim the Special Eco-Event condition to unlock it.',
      };
    }

    const roll = Math.random();
    const reward =
      roll < 0.45
        ? MYSTERY_BOX_POOL[0]
        : roll < 0.7
          ? MYSTERY_BOX_POOL[1]
          : roll < 0.9
            ? MYSTERY_BOX_POOL[2]
            : MYSTERY_BOX_POOL[3];

    const unlockedVia =
      currentUser.streakDays >= 10 && state.mysteryBoxClaimsUsed === 0
        ? '10-Day Continuous Eco-Streak'
        : state.mysteryBoxEventUnlocked
          ? 'Earth Awareness Special Eco-Event'
          : '30-Day Streak Milestone';

    const claim: MysteryBoxClaimRecord = {
      id: `mbox-${Date.now()}`,
      residentId: currentUser.id,
      unlockedVia,
      rewardLabel: reward.label,
      rewardType: reward.type,
      pointsBonus: reward.pointsBonus ?? 0,
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };

    setState((prev) => ({
      ...prev,
      mysteryBoxClaimsUsed: prev.mysteryBoxClaimsUsed + 1,
      localPointsDelta: prev.localPointsDelta + (reward.pointsBonus ?? 0),
      mysteryBoxHistory: [claim, ...prev.mysteryBoxHistory],
      residents: reward.badgeName
        ? prev.residents.map((r) =>
            r.id === prev.activeResidentId && !r.badges.includes(reward.badgeName!)
              ? { ...r, badges: [...r.badges, reward.badgeName!] }
              : r
          )
        : prev.residents,
    }));

    pushNotification({
      kind: 'milestone',
      title: 'Mystery Green Box Opened!',
      detail: `Unlocked via ${unlockedVia}: ${reward.label}`,
    });
    return { ok: true, claim };
  };

  const recordQuizSubmission = (result: QuizSubmissionResult) => {
    const attempt: QuizAttemptRecord = {
      id: `qa-${Date.now()}`,
      quizId: result.quizId,
      quizTitle: result.quizTitle,
      frequency: result.frequency,
      scorePct: result.scorePct,
      correctCount: result.correctCount,
      totalQuestions: result.totalQuestions,
      pointsAwarded: result.pointsAwarded,
      certificateEarned: result.certificateEarned,
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };

    setState((prev) => ({
      ...prev,
      localPointsDelta: prev.localPointsDelta + result.pointsAwarded,
      quizAttempts: [attempt, ...prev.quizAttempts],
      claimedQuizIds: prev.claimedQuizIds.includes(result.quizId)
        ? prev.claimedQuizIds
        : [...prev.claimedQuizIds, result.quizId],
      residents: result.certificateEarned
        ? prev.residents.map((r) =>
            r.id === prev.activeResidentId && !r.badges.includes('Annual Quiz Champion')
              ? { ...r, badges: [...r.badges, 'Annual Quiz Champion'] }
              : r
          )
        : prev.residents,
    }));

    pushNotification({
      kind: result.pointsAwarded > 0 ? 'success' : 'info',
      title: `Quiz Completed · ${result.scorePct}%`,
      detail:
        result.pointsAwarded > 0
          ? `Server verified ${result.correctCount}/${result.totalQuestions} correct and awarded +${result.pointsAwarded} EcoPoints.`
          : `Practice retry recorded (${result.correctCount}/${result.totalQuestions} correct). Points already claimed earlier.`,
    });
  };

  const upgradeMembership = (
    tierId: MembershipTierId,
    method: 'earned' | 'demo_preview'
  ) => {
    const targetTier = catalogMemberships.find((t) => t.id === tierId);
    if (!targetTier) return { ok: false, error: 'Membership tier not found.' };
    if (state.membershipTier === tierId) {
      return { ok: false, error: `You are already on ${targetTier.name}.` };
    }

    if (method === 'earned') {
      if (
        currentUser.verifiedCo2SavedKg < targetTier.verifiedKgRequired ||
        currentUser.streakDays < targetTier.streakRequired
      ) {
        return {
          ok: false,
          error: `Requires ${targetTier.verifiedKgRequired} kg verified CO2e and ${targetTier.streakRequired}-day streak to earn ${targetTier.name} free.`,
        };
      }
    }

    const record: MembershipHistoryRecord = {
      id: `mem-${Date.now()}`,
      tierId,
      tierName: targetTier.name,
      method:
        method === 'earned' ? 'Earned via Sustainability Activity' : 'Demo Upgrade Preview',
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
      renewalNote:
        method === 'earned'
          ? 'Earned Tier · Valid 90 days with active streak'
          : 'Simulated Demo Preview · No real billing charged',
    };

    setState((prev) => ({
      ...prev,
      membershipTier: tierId,
      membershipHistory: [record, ...prev.membershipHistory],
    }));

    pushNotification({
      kind: 'milestone',
      title: `Membership Updated: ${targetTier.name}`,
      detail:
        method === 'earned'
          ? `Earned free through verified sustainability impact (+${targetTier.pointsBonusPct}% bonus quiz multiplier)!`
          : `Activated simulated ${targetTier.name} preview (no real payment processed).`,
    });
    return { ok: true };
  };

  const logDailyStreakActivity = (activityLabel: string) => {
    const todayIdx = state.streakCalendar.length - 1;
    if (todayIdx < 0) return { ok: false, error: 'Streak calendar unavailable.' };
    if (state.streakCalendar[todayIdx].completed) {
      return { ok: false, error: "Today's eco-activity is already logged on your streak calendar." };
    }

    const bonusPoints = Math.round(25 * activeQuizMultiplier);
    setState((prev) => ({
      ...prev,
      localStreakBonus: prev.localStreakBonus + 1,
      localPointsDelta: prev.localPointsDelta + bonusPoints,
      longestStreak: Math.max(prev.longestStreak, currentUser.streakDays + 1),
      streakCalendar: prev.streakCalendar.map((day, idx) =>
        idx === todayIdx
          ? { ...day, completed: true, activitySummary: activityLabel.trim() || 'Daily eco action logged' }
          : day
      ),
    }));

    pushNotification({
      kind: 'success',
      title: `Streak Extended · Day ${currentUser.streakDays + 1}`,
      detail: `Logged "${activityLabel}" and earned +${bonusPoints} EcoPoints!`,
    });
    return { ok: true };
  };

  const recoverMissedStreak = () => {
    const missedIdx = state.streakCalendar
      .slice(0, -1)
      .map((d, idx) => ({ d, idx }))
      .reverse()
      .find(({ d }) => !d.completed)?.idx;

    if (missedIdx === undefined) {
      return { ok: false, error: 'No recent missed day found in your 28-day window.' };
    }
    if (state.streakShieldsRemaining <= 0) {
      return { ok: false, error: 'No Streak Recovery Shields remaining this month.' };
    }

    setState((prev) => ({
      ...prev,
      streakShieldsRemaining: prev.streakShieldsRemaining - 1,
      localStreakBonus: prev.localStreakBonus + 1,
      streakCalendar: prev.streakCalendar.map((day, idx) =>
        idx === missedIdx
          ? { ...day, completed: true, activitySummary: 'Recovered via Eco-Streak Shield + Bonus Challenge' }
          : day
      ),
    }));

    pushNotification({
      kind: 'info',
      title: 'Streak Gap Recovered!',
      detail: 'Used 1 Streak Recovery Shield to restore continuity on your calendar.',
    });
    return { ok: true };
  };

  return (
    <EcoTwinContext.Provider
      value={{
        authReady,
        firebaseUser,
        isCloudSynced,
        isFirebaseAdmin,
        isAuthenticated: state.isAuthenticated,
        viewMode: state.viewMode,
        activeTab: state.activeTab,
        setActiveTab,
        setViewMode,
        authModalOpen,
        setAuthModalOpen,
        currentUser,
        currentNeighborhood,
        userRole: state.userRoleOverride,
        setUserRole,
        ecoLevel,
        carbonProfile: state.carbonProfile,
        updateCarbonProfile,
        emissionFactors: state.emissionFactors,
        updateEmissionFactors,
        resetEmissionFactors,
        carbonBreakdown,
        scenario: state.scenario,
        updateScenario,
        simulationResult,
        neighborhoods: state.neighborhoods,
        residents: state.residents,
        submissions: state.submissions,
        approvalRequests: state.approvalRequests,
        incomingPendingRequests,
        transactions: state.transactions,
        challenges: state.challenges,
        weeklyTrend: state.weeklyTrend,
        extractedBill,
        extractedBillFileName,
        setExtractedBillResult,
        applyExtractedBillToFootprint,
        signInWithGoogle,
        seedCloudDemoData,
        loginDemo,
        loginFreshZero,
        logout,
        switchNeighborhood,
        selectGlobalLocation,
        resetAccountToZero,
        getAutoReviewer,
        switchLocalProfileId,
        submitEvidence,
        reviewSubmission,
        joinChallenge,
        logChallengeProgress,
        createCommunityChallenge,
        updateNeighborhoodTarget,
        resetDemoData,
        notifications,
        pushNotification,
        dismissNotification,
        guidedStep,
        startGuidedDemo,
        setGuidedStep,
        exitGuidedDemo,
        unlockedDividendModal,
        dismissDividendModal: () => setUnlockedDividendModal(null),
        rewardStockMap: state.rewardStockMap,
        redemptions: state.redemptions,
        redeemReward,
        lotteryEntries: state.lotteryEntries,
        lotteryWinners: state.lotteryWinners,
        enterLuckyDraw,
        unlockedCosmeticIds: state.unlockedCosmeticIds,
        equippedThemeId: state.equippedThemeId,
        equippedFrameId: state.equippedFrameId,
        equippedTheme,
        equippedFrame,
        unlockCosmetic,
        equipCosmetic,
        giftHistory: state.giftHistory,
        dailyGiftedRemaining,
        giftEcoPoints,
        donationRecords: state.donationRecords,
        causeRaisedBonus: state.causeRaisedBonus,
        donateEcoPoints,
        mysteryBoxAvailableCount,
        mysteryBoxEventUnlocked: state.mysteryBoxEventUnlocked,
        mysteryBoxHistory: state.mysteryBoxHistory,
        unlockEventMysteryBox,
        openMysteryBox,
        quizAttempts: state.quizAttempts,
        claimedQuizIds: state.claimedQuizIds,
        recordQuizSubmission,
        membershipTier: state.membershipTier,
        membershipHistory: state.membershipHistory,
        upgradeMembership,
        longestStreak,
        streakShieldsRemaining: state.streakShieldsRemaining,
        streakCalendar: state.streakCalendar,
        logDailyStreakActivity,
        recoverMissedStreak,
        activeQuizMultiplier,
        catalogRewards,
        catalogMemberships,
        catalogQuizzes,
        catalogEmissionFactors,
        aiKnowledgeBase,
        seedingDemoData,
        lastSeedReport,
        runLoadDemoData,
        locationPromptOpen,
        setLocationPromptOpen,
        locationPromptStatus,
        detectedGlobalLocation,
        locationError,
        requestBrowserLocation,
      }}
    >
      {children}
    </EcoTwinContext.Provider>
  );
}

export function useEcoTwin(): EcoTwinContextValue {
  const ctx = useContext(EcoTwinContext);
  if (!ctx) {
    throw new Error('useEcoTwin must be used inside EcoTwinProvider');
  }
  return ctx;
}
