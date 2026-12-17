export type DashboardTab =
  | 'overview'
  | 'footprint'
  | 'ecotwin'
  | 'greenproof'
  | 'rewards'
  | 'quiz'
  | 'membership'
  | 'streaks'
  | 'community'
  | 'challenges'
  | 'leaderboard'
  | 'profile';

export type UserRole = 'resident' | 'moderator';

export type VehicleType = 'petrol' | 'hybrid' | 'ev' | 'none';

export interface EmissionFactors {
  electricityKgPerKwh: number;
  petrolCarKgPerKm: number;
  hybridCarKgPerKm: number;
  evCarKgPerKm: number;
  fuelKgPerLiter: number;
  transitKgPerKm: number;
  cyclingWalkingKgPerKm: number;
}

export interface CarbonProfileInput {
  electricityKwhPerMonth: number;
  baselineElectricityKwh: number;
  vehicleType: VehicleType;
  carKmPerWeek: number;
  fuelLitersPerMonth: number;
  useFuelOverride: boolean;
  transitKmPerWeek: number;
  cyclingWalkingKmPerWeek: number;
  lifestyleMonthlyKg: number;
}

export interface CarbonBreakdown {
  electricityKg: number;
  carKg: number;
  transitKg: number;
  transportTotalKg: number;
  lifestyleKg: number;
  totalMonthlyKg: number;
  annualizedTonnes: number;
  biggestSource:
    | 'Electricity'
    | 'Personal Vehicle'
    | 'Public Transit'
    | 'Lifestyle Baseline'
    | 'No Data Yet';
  baselineMonthlyKg: number;
  estimatedAvoidedVsBaselineKg: number;
}

export type EvidenceType =
  | 'electricity_bill'
  | 'public_transport'
  | 'cycling_walking'
  | 'home_efficiency';

export type EvidenceTier =
  | 'self_reported'
  | 'document_supported'
  | 'moderator_verified';

export type VerificationStatus = 'Pending' | 'Verified' | 'Rejected';

export type ProofMediaKind = 'image' | 'video' | 'document';

export interface GreenProofSubmission {
  id: string;
  residentId: string;
  residentName: string;
  neighborhoodId: string;
  title: string;
  evidenceType: EvidenceType;
  evidenceTier: EvidenceTier;
  periodKey: string;
  activitySummary: string;
  baselineEmissionsKg: number;
  actualEmissionsKg: number;
  estimatedReductionKg: number;
  creditsAwarded: number;
  status: VerificationStatus;
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewNote?: string;
  attachmentName?: string;
  attachmentUrl?: string;
  attachmentMimeType?: string;
  attachmentMediaKind?: ProofMediaKind;
  attachmentSizeBytes?: number;
  assignedReviewerId?: string;
  assignedReviewerName?: string;
  approvalRequestId?: string;
  isSimulatedDemo: boolean;
}

export interface ApprovalRequest {
  id: string;
  submissionId: string;
  requesterId: string;
  requesterName: string;
  reviewerId: string;
  reviewerName: string;
  neighborhoodId: string;
  title: string;
  evidenceType: EvidenceType;
  activitySummary: string;
  estimatedReductionKg: number;
  attachmentName?: string;
  attachmentUrl?: string;
  attachmentMimeType?: string;
  attachmentMediaKind?: ProofMediaKind;
  attachmentSizeBytes?: number;
  status: VerificationStatus;
  reviewNote?: string;
  createdAt: string;
  respondedAt?: string;
}

export interface CreditTransaction {
  id: string;
  residentId: string;
  title: string;
  type: 'earned' | 'dividend_bonus' | 'challenge_bonus';
  creditsDelta: number;
  co2VerifiedKg: number;
  submissionId?: string;
  timestamp: string;
  note: string;
}

export interface NeighborhoodMilestone {
  id: string;
  title: string;
  targetKg: number;
  rewardPoolCredits: number;
  unlocked: boolean;
  description: string;
}

export interface Neighborhood {
  id: string;
  name: string;
  districtCode: string;
  cityArea: string;
  activeParticipants: number;
  verifiedCo2SavedKg: number;
  submittedPendingKg: number;
  monthlyTargetKg: number;
  rewardPoolCredits: number;
  milestones: NeighborhoodMilestone[];
}

export interface DemoResident {
  id: string;
  name: string;
  email: string;
  neighborhoodId: string;
  avatarInitials: string;
  role: UserRole;
  ecoPoints: number;
  greenCredits: number;
  verifiedCo2SavedKg: number;
  monthlyFootprintKg: number;
  streakDays: number;
  badges: string[];
  isSimulatedDemo: boolean;
}

export interface Challenge {
  id: string;
  title: string;
  category: 'Mobility' | 'Energy' | 'Community' | 'Habit';
  cadence: 'Daily' | 'Weekly' | 'Community';
  description: string;
  targetMetricLabel: string;
  targetValue: number;
  currentProgress: number;
  rewardCredits: number;
  rewardPoints: number;
  participantsCount: number;
  joined: boolean;
  completed: boolean;
  endsInLabel: string;
}

export interface ExtractedBillData {
  isElectricityBill: boolean;
  utilityProvider?: string;
  billingPeriodStart?: string;
  billingPeriodEnd?: string;
  billingPeriodLabel?: string;
  kwhConsumed?: number;
  unitLabel?: string;
  totalAmount?: number;
  currency?: string;
  peakKwh?: number;
  meterNumber?: string;
  confidenceNotes: string;
}

export interface SimulationScenario {
  carTripsReplacedPerWeek: number;
  avgTripDistanceKm: number;
  replacementMode: 'transit' | 'cycling';
  electricityReductionPct: number;
  offPeakShiftPct: number;
}

export interface WeeklyTrendPoint {
  week: string;
  footprintKg: number;
  verifiedSavedKg: number;
  targetKg: number;
}

export interface EcoTwinBriefing {
  headlineInsight: string;
  topSource: string;
  recommendations: Array<{
    title: string;
    actionDetail: string;
    estimatedMonthlyCo2Kg: number;
    estimatedMonthlySavingsUsd: number;
    difficulty: string;
  }>;
}

export interface AppNotification {
  id: string;
  title: string;
  detail: string;
  kind: 'success' | 'info' | 'warning' | 'milestone';
  timestamp: string;
}

export type RewardCategory =
  | 'Physical'
  | 'Entertainment'
  | 'Student'
  | 'Shopping'
  | 'Environmental'
  | 'Lifestyle'
  | 'Exclusive';

export interface RewardItem {
  id: string;
  name: string;
  category: RewardCategory;
  subCategory: string;
  description: string;
  pointsCost: number;
  stock: number;
  eligibilityNote: string;
  fulfillmentInfo: string;
  fundingSource: 'Platform-Funded (Demo)' | 'Sponsored Reward (Demo)';
  sponsorName?: string;
  imageUrl?: string;
  featured?: boolean;
  isMilestonePrize?: boolean;
}

export interface RedemptionRecord {
  id: string;
  residentId: string;
  rewardId: string;
  rewardName: string;
  category: RewardCategory;
  pointsSpent: number;
  claimCode: string;
  status: 'Confirmed (Demo Voucher)' | 'Queued for Pickup (Demo)';
  timestamp: string;
  fundingSource: string;
}

export interface LuckyDrawCampaign {
  id: string;
  title: string;
  prizeName: string;
  description: string;
  sponsorName: string;
  closingDate: string;
  eligibilityRule: string;
  maxFreeEntries: number;
  totalPoolEntries: number;
  imageUrl?: string;
}

export interface LuckyDrawWinner {
  id: string;
  drawTitle: string;
  winnerName: string;
  neighborhood: string;
  prizeName: string;
  drawDate: string;
}

export interface CosmeticUpgrade {
  id: string;
  name: string;
  slot: 'theme' | 'frame' | 'badge';
  description: string;
  pointsCost: number;
  previewAccentHex: string;
  previewSurfaceClass: string;
}

export interface PointGiftRecord {
  id: string;
  senderId: string;
  senderName: string;
  recipientId: string;
  recipientName: string;
  amount: number;
  note: string;
  timestamp: string;
}

export interface DonationCause {
  id: string;
  title: string;
  organization: string;
  description: string;
  goalPoints: number;
  communityPointsRaised: number;
  impactUnitLabel: string;
  pointsPerImpactUnit: number;
  recentUpdate: string;
}

export interface DonationRecord {
  id: string;
  residentId: string;
  causeId: string;
  causeTitle: string;
  pointsDonated: number;
  impactAchievedLabel: string;
  timestamp: string;
}

export interface MysteryBoxPoolItem {
  id: string;
  label: string;
  type: 'EcoPoints Bonus' | 'Digital Badge' | 'Eco Coupon' | 'Collectible Cosmetic';
  rarity: 'Common' | 'Rare' | 'Special';
  oddsLabel: string;
  pointsBonus?: number;
  badgeName?: string;
}

export interface MysteryBoxClaimRecord {
  id: string;
  residentId: string;
  unlockedVia: string;
  rewardLabel: string;
  rewardType: string;
  pointsBonus: number;
  timestamp: string;
}

export interface EcoMultiplierEvent {
  id: string;
  title: string;
  multiplier: number;
  eligibleScope: string;
  durationLabel: string;
  active: boolean;
  description: string;
}

export interface SanitizedQuizQuestion {
  id: string;
  topic: string;
  prompt: string;
  options: string[];
}

export interface SanitizedQuiz {
  id: string;
  title: string;
  frequency: 'Weekly' | 'Monthly' | 'Annual Mega';
  description: string;
  durationSeconds: number;
  rewardPoints: number;
  maxAttempts: number;
  sponsorLabel?: string;
  scheduleLabel: string;
  prizeNote: string;
  questions: SanitizedQuizQuestion[];
}

export interface QuizQuestionReview {
  questionId: string;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
}

export interface QuizSubmissionResult {
  quizId: string;
  quizTitle: string;
  frequency: 'Weekly' | 'Monthly' | 'Annual Mega';
  correctCount: number;
  totalQuestions: number;
  scorePct: number;
  pointsAwarded: number;
  alreadyRewarded: boolean;
  attemptsUsed: number;
  maxAttempts: number;
  certificateEarned: boolean;
  review: QuizQuestionReview[];
}

export interface QuizAttemptRecord {
  id: string;
  quizId: string;
  quizTitle: string;
  frequency: 'Weekly' | 'Monthly' | 'Annual Mega';
  scorePct: number;
  correctCount: number;
  totalQuestions: number;
  pointsAwarded: number;
  certificateEarned: boolean;
  timestamp: string;
}

export type MembershipTierId = 'starter' | 'plus' | 'elite';

export interface MembershipTierDef {
  id: MembershipTierId;
  name: string;
  tagline: string;
  earnCriteriaLabel: string;
  verifiedKgRequired: number;
  streakRequired: number;
  demoPreviewCostLabel: string;
  pointsBonusPct: number;
  monthlyGiftLimit: number;
  benefits: string[];
}

export interface MembershipHistoryRecord {
  id: string;
  tierId: MembershipTierId;
  tierName: string;
  method: 'Default Free Tier' | 'Earned via Sustainability Activity' | 'Demo Upgrade Preview';
  timestamp: string;
  renewalNote: string;
}

export interface StreakMilestone {
  days: number;
  title: string;
  rewardSummary: string;
  unlocksMysteryBox?: boolean;
}

export interface DailyStreakDay {
  dateKey: string;
  label: string;
  completed: boolean;
  activitySummary?: string;
}
