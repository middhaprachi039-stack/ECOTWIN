import mysteryBoxImg from '../assets/images/mystery_green_box_1797528433482.jpg';
import ecoKitImg from '../assets/images/reward_eco_kit_1797528435832.jpg';
import headphonesImg from '../assets/images/reward_headphones_1797528435577.jpg';
import smartwatchImg from '../assets/images/reward_smartwatch_1797528434081.jpg';
import type {
  CosmeticUpgrade,
  DailyStreakDay,
  DonationCause,
  EcoMultiplierEvent,
  LuckyDrawCampaign,
  LuckyDrawWinner,
  MembershipTierDef,
  MysteryBoxPoolItem,
  RewardItem,
  StreakMilestone,
} from '../types/ecotwin';

export const MYSTERY_BOX_IMAGE_URL = mysteryBoxImg;

export const REWARD_CATALOG: RewardItem[] = [
  // Physical Rewards (Simulated Demo Inventory)
  {
    id: 'rw-headphones',
    name: 'AeroPure Recycled ANC Headphones',
    category: 'Physical',
    subCategory: 'Audio & Electronics',
    description:
      'Over-ear wireless active-noise-cancelling headphones crafted with 65% recycled aluminum and bio-leather cushions.',
    pointsCost: 1100,
    stock: 6,
    eligibilityNote: 'Open to Eco Builder (Lvl 2+) or 50+ kg verified CO2e saved',
    fulfillmentInfo: 'Demo Pickup: Indiranagar / Oakwood EcoHub Locker or carbon-neutral courier',
    fundingSource: 'Sponsored Reward (Demo)',
    sponsorName: 'SoundLoop Audio Partner',
    imageUrl: headphonesImg,
    featured: true,
  },
  {
    id: 'rw-smartwatch',
    name: 'PulseGreen Solar Fitness Smartwatch',
    category: 'Physical',
    subCategory: 'Wearables & Cycling',
    description:
      'GPS step & bike-commute tracker with solar-assisted trickle charging and recyclable fluoroelastomer band.',
    pointsCost: 1450,
    stock: 4,
    eligibilityNote: 'Requires 7-day active eco-streak or 80 kg verified savings',
    fulfillmentInfo: 'Demo Pickup or 5-day simulated regional dispatch',
    fundingSource: 'Sponsored Reward (Demo)',
    sponsorName: 'ChronoEarth Wearables',
    imageUrl: smartwatchImg,
    featured: true,
  },
  {
    id: 'rw-eco-kit',
    name: 'ECOTWIN Stainless Bottle & Bamboo Desk Kit',
    category: 'Physical',
    subCategory: 'Reusable Living',
    description:
      'Insulated matte forest-green stainless water bottle, bamboo wireless charging stand, and organic tote.',
    pointsCost: 420,
    stock: 18,
    eligibilityNote: 'Available immediately for all active residents',
    fulfillmentInfo: 'Neighborhood Hub pickup or carbon-neutral demo courier (3–5 days)',
    fundingSource: 'Platform-Funded (Demo)',
    imageUrl: ecoKitImg,
    featured: true,
  },
  {
    id: 'rw-earbuds',
    name: 'EcoBuds Wireless Commuter Earbuds',
    category: 'Physical',
    subCategory: 'Audio & Commute',
    description:
      'Compact recycled-polymer true wireless earbuds tuned for transit and walking commutes.',
    pointsCost: 680,
    stock: 9,
    eligibilityNote: 'Open to all verified transit & cycling participants',
    fulfillmentInfo: 'Simulated Demo Voucher · Neighborhood Hub Collection',
    fundingSource: 'Sponsored Reward (Demo)',
    sponsorName: 'SoundLoop Audio Partner',
  },
  {
    id: 'rw-solar-bank',
    name: '20,000 mAh Solar Trickle Power Bank',
    category: 'Physical',
    subCategory: 'Laptop & Mobile Accessories',
    description:
      'USB-C PD fast-charging power bank with fold-out solar cell panel for zero-grid phone top-ups.',
    pointsCost: 540,
    stock: 11,
    eligibilityNote: 'Available for all residents',
    fulfillmentInfo: 'Simulated Demo Dispatch · 3–7 days',
    fundingSource: 'Platform-Funded (Demo)',
  },
  {
    id: 'rw-laptop-stand',
    name: 'Reclaimed Birch Ergonomic Laptop Stand',
    category: 'Physical',
    subCategory: 'Laptop Accessories',
    description:
      'FSC-certified birch plywood foldable desk riser + braided USB-C cable sleeve for home energy savers.',
    pointsCost: 390,
    stock: 14,
    eligibilityNote: 'Available for all residents',
    fulfillmentInfo: 'Local Community Hub pickup (Demo)',
    fundingSource: 'Platform-Funded (Demo)',
  },
  {
    id: 'rw-speaker',
    name: 'Canopy Cork Bluetooth Mini Speaker',
    category: 'Physical',
    subCategory: 'Speakers',
    description:
      'Acoustic speaker wrapped in sustainably harvested cork and recycled ocean-bound textile.',
    pointsCost: 790,
    stock: 7,
    eligibilityNote: 'Lvl 2+ or 1+ verified GreenProof submission',
    fulfillmentInfo: 'Simulated Demo Dispatch',
    fundingSource: 'Sponsored Reward (Demo)',
    sponsorName: 'Canopy Design Collective',
  },
  {
    id: 'rw-laptop-milestone',
    name: 'Refurbished Pro Workstation Laptop (Grand Milestone)',
    category: 'Physical',
    subCategory: 'Grand Milestone Tech',
    description:
      'Certified enterprise-refurbished ultrabook (82% lower embodied carbon vs new) awarded for long-term verified district impact.',
    pointsCost: 8500,
    stock: 1,
    eligibilityNote: 'Requires Annual Milestone Eligibility + 500 kg verified CO2e',
    fulfillmentInfo: 'Annual Awards Ceremony Presentation (Simulated Milestone Prize)',
    fundingSource: 'Sponsored Reward (Demo)',
    sponsorName: 'GreenFuture Hardware Foundation',
    isMilestonePrize: true,
  },
  {
    id: 'rw-hoodie',
    name: 'ECOTWIN Organic Cotton Grid Steward Hoodie',
    category: 'Physical',
    subCategory: 'Branded Merchandise',
    description:
      'Heavyweight GOTS-certified organic fleece pullover with subtle emerald coordinate stitch.',
    pointsCost: 620,
    stock: 12,
    eligibilityNote: 'Available for all active residents',
    fulfillmentInfo: 'Demo Merch Dispatch (Select S–XL on simulated pickup slip)',
    fundingSource: 'Platform-Funded (Demo)',
  },

  // Entertainment
  {
    id: 'rw-cinema',
    name: '2x Indie & IMAX Cinema E-Tickets',
    category: 'Entertainment',
    subCategory: 'Movie Tickets',
    description:
      'Redeemable digital pass for two evening screenings at Metro Green Cinema.',
    pointsCost: 340,
    stock: 25,
    eligibilityNote: 'Instant demo voucher code generation',
    fulfillmentInfo: 'Instant Demo Digital Voucher',
    fundingSource: 'Sponsored Reward (Demo)',
    sponsorName: 'Metro Green Cinema',
  },
  {
    id: 'rw-ott',
    name: '3-Month Documentary & OTT Streaming Pass',
    category: 'Entertainment',
    subCategory: 'OTT & Music',
    description:
      'Covers 3 months of ad-free eco-documentary, film, and lossless music streaming.',
    pointsCost: 460,
    stock: 30,
    eligibilityNote: 'Instant demo voucher code generation',
    fulfillmentInfo: 'Instant Demo Digital Voucher',
    fundingSource: 'Sponsored Reward (Demo)',
    sponsorName: 'TerraStream Media',
  },
  {
    id: 'rw-event-pass',
    name: 'Weekend Botanical Night Market & Concert Pass',
    category: 'Entertainment',
    subCategory: 'Event Passes',
    description:
      'Priority admission for two to the zero-waste neighborhood evening concert series.',
    pointsCost: 520,
    stock: 15,
    eligibilityNote: 'Residents in Bengaluru, Mumbai, Delhi NCR, Portland, Austin, or Seattle',
    fulfillmentInfo: 'QR Demo Pass in Redemption History',
    fundingSource: 'Platform-Funded (Demo)',
  },

  // Student Rewards
  {
    id: 'rw-coding-pro',
    name: '6-Month EcoData & Coding Pro Learning Pass',
    category: 'Student',
    subCategory: 'Coding & Courses',
    description:
      'Full interactive access to Python climate modeling, React, and data engineering tracks.',
    pointsCost: 580,
    stock: 20,
    eligibilityNote: 'Open to all learners & residents',
    fulfillmentInfo: 'Instant Demo License Key',
    fundingSource: 'Sponsored Reward (Demo)',
    sponsorName: 'EcoCampus Learning Alliance',
  },
  {
    id: 'rw-bookstore',
    name: '$25 Independent Bookstore & Textbook Voucher',
    category: 'Student',
    subCategory: 'Study Tools & Books',
    description:
      'Redeem toward sustainability literature, academic textbooks, or recycled notebooks.',
    pointsCost: 410,
    stock: 22,
    eligibilityNote: 'Available for all residents',
    fulfillmentInfo: 'Instant Demo Digital Voucher',
    fundingSource: 'Sponsored Reward (Demo)',
    sponsorName: 'Canopy Leaf Books',
  },

  // Shopping & Local Offers
  {
    id: 'rw-organic-grocer',
    name: '₹500 / $20 Zero-Waste Kirana & Organic Refill Credit',
    category: 'Shopping',
    subCategory: 'Eco Shopping',
    description:
      'Package-free pantry refills, seasonal produce, and zero-waste kirana cooperative staples.',
    pointsCost: 360,
    stock: 28,
    eligibilityNote: 'Available across India & global partner hubs',
    fulfillmentInfo: 'Demo Store Code · Valid at Canopy & Indiranagar Refill Co-ops',
    fundingSource: 'Sponsored Reward (Demo)',
    sponsorName: 'Canopy & EcoKirana Co-op',
  },
  {
    id: 'rw-transit-discount',
    name: 'NCMC / Metro & Bike-Share Monthly Pass Credit',
    category: 'Shopping',
    subCategory: 'Commuter Offers',
    description:
      'Subsidized Namma Metro, DMRC Delhi, Mumbai Metro, or City Rail smartcard top-up for car-free trips.',
    pointsCost: 290,
    stock: 40,
    eligibilityNote: 'Available for all active residents',
    fulfillmentInfo: 'Instant Demo Transit Credit Code',
    fundingSource: 'Platform-Funded (Demo)',
  },

  // Environmental Impact
  {
    id: 'rw-tree-sponsor',
    name: 'Sponsor 3 Native Street Trees in Your District',
    category: 'Environmental',
    subCategory: 'Tree Plantation',
    description:
      'Funds planting & 12-month watering care for 3 native shade trees along local bike corridors.',
    pointsCost: 240,
    stock: 100,
    eligibilityNote: 'Open to all residents · Includes digital tree certificate',
    fulfillmentInfo: 'Instant Impact Certificate (Simulated District Allocation)',
    fundingSource: 'Platform-Funded (Demo)',
  },
  {
    id: 'rw-seed-kit',
    name: 'Urban Pollinator Balcony Seed & Compost Starter Kit',
    category: 'Environmental',
    subCategory: 'Gardening & Wildlife',
    description:
      'Heirloom bee-friendly wildflower seeds, peat-free coir pellets, and mini moisture gauge.',
    pointsCost: 220,
    stock: 35,
    eligibilityNote: 'Available for all residents',
    fulfillmentInfo: 'Neighborhood Hub pickup (Demo)',
    fundingSource: 'Platform-Funded (Demo)',
  },

  // Lifestyle Rewards
  {
    id: 'rw-cafe',
    name: '2x Fair-Trade Espresso & Oat Latte Reusable Cup Pass',
    category: 'Lifestyle',
    subCategory: 'Cafe Vouchers',
    description:
      'Enjoy two specialty drinks at Bean & Bike Roasters when bringing any reusable tumbler.',
    pointsCost: 190,
    stock: 45,
    eligibilityNote: 'Affordable starter reward · Zero wait',
    fulfillmentInfo: 'Instant Demo Café Pass Code',
    fundingSource: 'Sponsored Reward (Demo)',
    sponsorName: 'Bean & Bike Roasters',
  },
  {
    id: 'rw-fitness',
    name: '1-Month Community Rock Climbing & Yoga Pass',
    category: 'Lifestyle',
    subCategory: 'Fitness & Wellness',
    description:
      'Four studio drop-ins powered by 100% solar roof heat and rain-fed showers.',
    pointsCost: 590,
    stock: 10,
    eligibilityNote: 'Available for all residents',
    fulfillmentInfo: 'Demo Studio Pass Code',
    fundingSource: 'Sponsored Reward (Demo)',
    sponsorName: 'TerraFlow Studio',
  },

  // Exclusive Tier / Special
  {
    id: 'rw-exclusive-tuneup',
    name: 'VIP Annual E-Bike & Bicycle Full Mechanical Tune-Up',
    category: 'Exclusive',
    subCategory: 'VIP Eco Event',
    description:
      'Full brake, drivetrain, and wheel truing service plus priority ticket to the Annual Eco Gala.',
    pointsCost: 920,
    stock: 5,
    eligibilityNote: 'Green Plus / Elite or 10-day continuous eco-streak',
    fulfillmentInfo: 'Priority Demo Workshop Booking Slip',
    fundingSource: 'Platform-Funded (Demo)',
  },
];

export const LUCKY_DRAW_CAMPAIGNS: LuckyDrawCampaign[] = [
  {
    id: 'draw-headphones',
    title: 'December Verified Saver Lucky Draw',
    prizeName: 'AeroPure Recycled ANC Headphones + $50 Refill Voucher',
    description:
      'Zero-cost promotional sweepstakes for active residents. Earned activity grants free entries—never spend or risk your EcoPoints.',
    sponsorName: 'SoundLoop Audio Partner (Promotional Prize)',
    closingDate: 'Dec 31, 2026 · 23:59 UTC',
    eligibilityRule: 'Free entry · Up to 3 entries from verified savings, quizzes, or 7-day streak',
    maxFreeEntries: 3,
    totalPoolEntries: 148,
    imageUrl: headphonesImg,
  },
  {
    id: 'draw-smartwatch',
    title: 'Winter Transit & Cycling Draw',
    prizeName: 'PulseGreen Solar Smartwatch',
    description:
      'Celebrate car-free December commutes! Every resident gets complimentary draw tickets based on engagement.',
    sponsorName: 'ChronoEarth Wearables (Promotional Prize)',
    closingDate: 'Jan 05, 2027 · 23:59 UTC',
    eligibilityRule: 'Free entry · Requires 1+ verified activity or completed challenge',
    maxFreeEntries: 2,
    totalPoolEntries: 94,
    imageUrl: smartwatchImg,
  },
];

export const INITIAL_LUCKY_DRAW_WINNERS: LuckyDrawWinner[] = [
  {
    id: 'win-1',
    drawTitle: 'November Clean Grid Lucky Draw',
    winnerName: 'Diya Verma',
    neighborhood: 'Hauz Khas Solar Commons (New Delhi)',
    prizeName: 'AeroPure ANC Headphones',
    drawDate: 'Nov 30, 2026',
  },
  {
    id: 'win-2',
    drawTitle: 'November Clean Grid Lucky Draw',
    winnerName: 'Aarav Sharma',
    neighborhood: 'Indiranagar Eco-Ward (Bengaluru)',
    prizeName: 'ECOTWIN Stainless Eco Kit',
    drawDate: 'Nov 30, 2026',
  },
  {
    id: 'win-3',
    drawTitle: 'October Autumn Commute Draw',
    winnerName: 'Clara Lindqvist',
    neighborhood: 'Cedarbrook Heights (Austin)',
    prizeName: 'PulseGreen Solar Smartwatch',
    drawDate: 'Oct 31, 2026',
  },
];

export const COSMETIC_UPGRADES: CosmeticUpgrade[] = [
  {
    id: 'cos-theme-aurora',
    name: 'Emerald Aurora Dashboard Accent',
    slot: 'theme',
    description:
      'Purely cosmetic glowing mint-aurora sidebar frame and accent trim. Does not lock any core features.',
    pointsCost: 150,
    previewAccentHex: '#34D399',
    previewSurfaceClass: 'ring-1 ring-emerald-400/50 bg-emerald-950/35',
  },
  {
    id: 'cos-theme-solar',
    name: 'Solar Flare Gold Dashboard Accent',
    slot: 'theme',
    description:
      'Warm solar-gold profile trim inspired by neighborhood rooftop solar arrays.',
    pointsCost: 220,
    previewAccentHex: '#FBBF24',
    previewSurfaceClass: 'ring-1 ring-amber-400/50 bg-amber-950/25',
  },
  {
    id: 'cos-frame-canopy',
    name: 'Canopy Guardian Avatar Frame',
    slot: 'frame',
    description:
      'Distinctive luminous lime avatar border shown beside your name in leaderboard and workspace views.',
    pointsCost: 120,
    previewAccentHex: '#A3E635',
    previewSurfaceClass: 'ring-2 ring-[#A3E635] shadow-[0_0_15px_rgba(163,230,53,0.3)]',
  },
  {
    id: 'cos-badge-pioneer',
    name: 'Zero-Carbon Pioneer Profile Crest',
    slot: 'badge',
    description:
      'Special collectible profile crest celebrating your district climate dividend leadership.',
    pointsCost: 180,
    previewAccentHex: '#2DD4BF',
    previewSurfaceClass: 'border-teal-400/60 bg-teal-950/30',
  },
];

export const DONATION_CAUSES: DonationCause[] = [
  {
    id: 'cause-canopy',
    title: 'Bengaluru Lakes & Urban Canopy Reforestation',
    organization: 'Namma Canopy Trust (Demo Partner)',
    description:
      'Converts resident demo EcoPoints into native shade tree planting & lake buffer restoration across Indiranagar and global partner districts.',
    goalPoints: 25000,
    communityPointsRaised: 16420,
    impactUnitLabel: 'trees allocated',
    pointsPerImpactUnit: 100,
    recentUpdate: '78 native neem, honge, and canopy saplings planted this month.',
  },
  {
    id: 'cause-river',
    title: 'Mumbai & Harborview Coastal Mangrove Cleanup',
    organization: 'CleanWaters Civic Collective (Demo Partner)',
    description:
      'Supports Bandra West & Harborview volunteer shoreline plastic sweeps and solar water-quality sensors.',
    goalPoints: 18000,
    communityPointsRaised: 11850,
    impactUnitLabel: 'kg plastic cleared',
    pointsPerImpactUnit: 50,
    recentUpdate: '312 kg coastal plastic cleared by Bandra & Harborview volunteers.',
  },
  {
    id: 'cause-microgrid',
    title: 'Delhi NCR & Community School Solar Microgrids',
    organization: 'SuryaSchools Alliance (Demo Partner)',
    description:
      'Contributes points toward live classroom solar telemetry displays and clean air student STEM kits.',
    goalPoints: 30000,
    communityPointsRaised: 19200,
    impactUnitLabel: 'student STEM kits',
    pointsPerImpactUnit: 150,
    recentUpdate: '140 solar STEM kits distributed across New Delhi and Bengaluru schools.',
  },
];

export const MYSTERY_BOX_POOL: MysteryBoxPoolItem[] = [
  {
    id: 'mb-pts-150',
    label: '+150 Bonus EcoPoints Drop',
    type: 'EcoPoints Bonus',
    rarity: 'Common',
    oddsLabel: '45%',
    pointsBonus: 150,
  },
  {
    id: 'mb-pts-300',
    label: '+300 Surge EcoPoints Cache',
    type: 'EcoPoints Bonus',
    rarity: 'Rare',
    oddsLabel: '25%',
    pointsBonus: 300,
  },
  {
    id: 'mb-badge-streak',
    label: '"10-Day Solar Flame" Digital Badge + 100 pts',
    type: 'Digital Badge',
    rarity: 'Rare',
    oddsLabel: '20%',
    pointsBonus: 100,
    badgeName: '10-Day Solar Flame',
  },
  {
    id: 'mb-coupon-cafe',
    label: 'Partner Zero-Waste Refill + Café Surprise Voucher (Demo) + 120 pts',
    type: 'Eco Coupon',
    rarity: 'Special',
    oddsLabel: '10%',
    pointsBonus: 120,
    badgeName: 'Mystery Voucher Winner',
  },
];

export const ECO_MULTIPLIER_EVENTS: EcoMultiplierEvent[] = [
  {
    id: 'mult-weekend',
    title: 'Double Points Quiz & Streak Weekend',
    multiplier: 2,
    eligibleScope: 'All EcoQuiz Arena submissions & Streak Check-ins',
    durationLabel: 'Active Now · Ends Sunday 23:59',
    active: true,
    description:
      'Earn 2x EcoPoints automatically when you submit Weekly/Monthly quizzes or extend your streak this weekend.',
  },
  {
    id: 'mult-challenge',
    title: 'Community Challenge Boost Week',
    multiplier: 1.5,
    eligibleScope: 'Neighborhood Mobility & Electricity Challenges',
    durationLabel: 'Active Now · 6 days left',
    active: true,
    description:
      'Bonus multiplier applied to completed Green Commute and Electricity Saving milestones.',
  },
  {
    id: 'mult-earth',
    title: 'Earth Awareness Special Mystery Event',
    multiplier: 1.25,
    eligibleScope: 'Unlocks Bonus Mystery Green Box Eligibility',
    durationLabel: 'Special Event Window Open',
    active: true,
    description:
      'Completing any 10-day streak or triggering your Eco-Event Milestone unlocks a complimentary Mystery Green Box.',
  },
];

export const MEMBERSHIP_TIERS: MembershipTierDef[] = [
  {
    id: 'starter',
    name: 'GREEN STARTER',
    tagline: 'Essential Carbon Intelligence & Neighborhood Dividend Access',
    earnCriteriaLabel: 'Free forever for every resident',
    verifiedKgRequired: 0,
    streakRequired: 0,
    demoPreviewCostLabel: 'Free ($0 / mo)',
    pointsBonusPct: 0,
    monthlyGiftLimit: 300,
    benefits: [
      'Full Carbon Footprint Calculator & Gemini Smart Bill Analyzer',
      'EcoTwin AI Before/After Simulator',
      'Standard Weekly, Monthly & Annual EcoQuizzes',
      'GreenProof submission & Community Carbon Dividend access',
      'Redeem physical, student, lifestyle & environmental rewards',
    ],
  },
  {
    id: 'plus',
    name: 'GREEN PLUS',
    tagline: 'Sustained Saver Recognition & Bonus Multiplier Perks',
    earnCriteriaLabel: 'Earn via 100 kg verified CO2e + 7-day streak (or Demo Preview)',
    verifiedKgRequired: 100,
    streakRequired: 7,
    demoPreviewCostLabel: 'Earn Free or $4.99/mo Demo Preview',
    pointsBonusPct: 15,
    monthlyGiftLimit: 600,
    benefits: [
      'Everything in Green Starter (core tracking is never locked)',
      '+15% bonus EcoPoints on quizzes and daily challenge completions',
      'Priority Green Lucky Draw bonus entry (+1 complimentary ticket)',
      'Expanded 600 pts/day peer Eco-Point gifting allowance',
      'Early notification on limited partner reward drops',
    ],
  },
  {
    id: 'elite',
    name: 'GREEN ELITE',
    tagline: 'District Climate Champion Tier & Maximum Impact Perks',
    earnCriteriaLabel: 'Earn via 250 kg verified CO2e + 15-day streak (or Demo Preview)',
    verifiedKgRequired: 250,
    streakRequired: 15,
    demoPreviewCostLabel: 'Earn Free or $9.99/mo Demo Preview',
    pointsBonusPct: 30,
    monthlyGiftLimit: 1200,
    benefits: [
      'Everything in Green Plus + exclusive Elite recognition crest',
      '+30% bonus EcoPoints on quizzes and streak milestones',
      'Access to VIP Exclusive Rewards (E-Bike Tune-up & Gala passes)',
      '1 Streak Grace Recovery Shield per month (automatic streak protection)',
      'Annual Sustainability Leadership Certificate endorsement',
    ],
  },
];

export const STREAK_MILESTONES: StreakMilestone[] = [
  {
    days: 3,
    title: '3-Day Spark Starter',
    rewardSummary: '+35 Bonus EcoPoints starter boost',
  },
  {
    days: 7,
    title: '7-Day Eco Rhythm',
    rewardSummary: 'Unlocks "7-Day Eco Rhythm" Special Profile Badge + 75 pts',
  },
  {
    days: 10,
    title: '10-Day Mystery Box Key',
    rewardSummary: 'Unlocks Mystery Green Box Opening + 120 pts',
    unlocksMysteryBox: true,
  },
  {
    days: 15,
    title: '15-Day Carbon Cutter',
    rewardSummary: '+180 Bonus EcoPoints & Green Plus streak qualification',
  },
  {
    days: 30,
    title: '30-Day Habit Architect',
    rewardSummary: 'Exclusive Eco-Voucher Bonus + 350 pts',
  },
  {
    days: 60,
    title: '60-Day Neighborhood Catalyst',
    rewardSummary: 'Premium Achievement Crest + 650 pts',
  },
  {
    days: 100,
    title: '100-Day Green Champion',
    rewardSummary: 'Permanent Green Champion District Status + 1,200 pts',
  },
];

export function createInitialStreakCalendar(streakDays: number): DailyStreakDay[] {
  const days: DailyStreakDay[] = [];
  const sampleActivities = [
    'Car-free metro commute logged',
    'Off-peak dishwasher & laundry run',
    'Submitted GreenProof cycling log',
    'EcoQuiz weekly mastery check-in',
    'Thermostat set -2°C off-peak',
    'Zero short car trips today',
    'Reusable cup & zero-waste refill',
  ];

  // 28-day rolling calendar window ending "Today"
  for (let i = 27; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateKey = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    // Keep last `streakDays - 1` before today completed so user can either see an active streak or log Today
    const completed = i > 0 && i <= Math.min(27, streakDays);
    days.push({
      dateKey,
      label,
      completed,
      activitySummary: completed ? sampleActivities[i % sampleActivities.length] : undefined,
    });
  }
  return days;
}
