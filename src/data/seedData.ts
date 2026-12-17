import {
  INITIAL_CHALLENGES,
  INITIAL_DEMO_RESIDENTS,
  INITIAL_NEIGHBORHOODS,
} from './demoData';
import { MEMBERSHIP_TIERS, REWARD_CATALOG } from './upgradeData';
import type { Challenge } from '../types/ecotwin';

export interface SeedFaqDoc {
  id: string;
  category: string;
  question: string;
  answer: string;
  tags: string[];
  isDemo: true;
}

export interface SeedPublicQuizQuestionDoc {
  id: string;
  quizId: string;
  topic: string;
  prompt: string;
  options: string[];
  orderIndex: number;
  isDemo: true;
}

export interface SeedPrivateQuizAnswerKeyDoc {
  id: string;
  quizId: string;
  correctIndex: number;
  explanation: string;
  isDemo: true;
}

export interface SeedQuizDoc {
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
  questionIds: string[];
  isDemo: true;
}

export interface SeedEmissionFactorDoc {
  id: string;
  factorKey: string;
  category: string;
  label: string;
  factorValue: number;
  unit: string;
  sourceNote: string;
  isDemo: true;
}

// 1. ai_knowledge_base: 22 structured FAQs about ECOTWIN
export const SEED_AI_KNOWLEDGE_BASE: SeedFaqDoc[] = [
  {
    id: 'faq-01',
    category: 'Platform Overview',
    question: 'What is ECOTWIN and how does the Community Carbon Dividend work?',
    answer:
      'ECOTWIN is a personal and neighborhood carbon reduction platform. Residents measure their monthly footprint, simulate reductions with EcoTwin AI, submit verifiable GreenProof evidence, and pool verified CO2e savings to unlock shared neighborhood dividend pools.',
    tags: ['overview', 'dividend', 'community'],
    isDemo: true,
  },
  {
    id: 'faq-02',
    category: 'Credits vs Points',
    question: 'What is the difference between Green Credits and EcoPoints?',
    answer:
      'Green Credits are minted strictly from moderator-verified CO2e reductions (roughly 1 credit per verified kg avoided) and measure community dividend impact. EcoPoints are gamified reward points earned across verified savings, EcoQuizzes, challenges, and streaks for use in the Green Rewards Hub.',
    tags: ['credits', 'ecopoints', 'rewards'],
    isDemo: true,
  },
  {
    id: 'faq-03',
    category: 'GreenProof Verification',
    question: 'Why do submitted bills or commute logs stay Pending instead of minting credits immediately?',
    answer:
      'ECOTWIN separates Self-Reported, Document-Supported, and Moderator-Verified submissions. Never minting credits on raw entry prevents inflation, duplicate period claims, and unverified estimates.',
    tags: ['greenproof', 'verification', 'pending'],
    isDemo: true,
  },
  {
    id: 'faq-04',
    category: 'Electricity Bills',
    question: 'How do I upload an electricity bill and analyze my kWh?',
    answer:
      'Open My Carbon Footprint, upload a PNG, JPEG, WebP, or PDF bill (or click Generate Sample Utility Bill), review the Gemini Smart Bill Analyzer extraction, and click Apply Extracted kWh to update your footprint or submit GreenProof evidence.',
    tags: ['bill', 'electricity', 'gemini'],
    isDemo: true,
  },
  {
    id: 'faq-05',
    category: 'Carbon Math',
    question: 'Which emission factors are used to calculate my monthly carbon footprint?',
    answer:
      'ECOTWIN uses transparent regional illustrative factors by default: 0.42 kg CO2e/kWh for mixed-grid electricity, 0.192 kg/km petrol car, 0.105 kg/km hybrid, 0.055 kg/km EV, 0.058 kg/km public transit, and 0.0 kg/km cycling/walking.',
    tags: ['math', 'factors', 'calculator'],
    isDemo: true,
  },
  {
    id: 'faq-06',
    category: 'EcoTwin AI',
    question: 'How does the EcoTwin Lifestyle Simulator work?',
    answer:
      'EcoTwin AI identifies your highest emission source and lets you test Before vs After adjustments—such as replacing short solo car errands with transit/cycling or cutting peak electricity kWh—while estimating monthly CO2e and utility/fuel savings.',
    tags: ['ecotwin', 'simulator', 'savings'],
    isDemo: true,
  },
  {
    id: 'faq-07',
    category: 'EcoBuddy AI',
    question: 'What can EcoBuddy AI help me do inside ECOTWIN?',
    answer:
      'EcoBuddy AI is Your Personal Green Guide. It reads your authorized EcoPoints balance, level, streak days, quiz schedule, and submission status to guide navigation, recommend affordable rewards, and explain features without ever spending points without your confirmation.',
    tags: ['ecobuddy', 'assistant', 'navigation'],
    isDemo: true,
  },
  {
    id: 'faq-08',
    category: 'Green Rewards Hub',
    question: 'Are the rewards in the Green Rewards Hub real money or physical store inventory?',
    answer:
      'All items, vouchers, tech gadgets, and gift perks in the ECOTWIN showcase represent simulated hackathon demo inventory funded by demo platform pools or demo sponsor partners—they carry no cash or financial instrument value.',
    tags: ['rewards', 'demo', 'disclosure'],
    isDemo: true,
  },
  {
    id: 'faq-09',
    category: 'Mystery Green Box',
    question: 'Can I buy the Mystery Green Box using regular EcoPoints?',
    answer:
      'No. The Mystery Green Box cannot be purchased with everyday points. It unlocks strictly by completing a continuous 10-day Eco-Streak or qualifying for a special ECOTWIN environmental event such as Earth Awareness Bonus Window.',
    tags: ['mystery-box', 'streak', 'unlock'],
    isDemo: true,
  },
  {
    id: 'faq-10',
    category: 'Green Lucky Draw',
    question: 'Does entering the Green Lucky Draw risk or deduct my EcoPoints?',
    answer:
      'Never. The Green Lucky Draw is 100% free promotional recognition. Earned green activities, quizzes, and streaks grant complimentary draw tickets—your EcoPoints balance is never staked or reduced.',
    tags: ['lottery', 'lucky-draw', 'free'],
    isDemo: true,
  },
  {
    id: 'faq-11',
    category: 'Level Unlocks',
    question: 'Do cosmetic Level Unlocks restrict any sustainability features?',
    answer:
      'No. Optional Level Unlocks only customize your sidebar theme, luminous avatar frame, or profile crest. Carbon tracking, AI bill extraction, GreenProof, and standard EcoQuizzes remain open to all residents.',
    tags: ['cosmetics', 'themes', 'unlocks'],
    isDemo: true,
  },
  {
    id: 'faq-12',
    category: 'Gift Eco-Points',
    question: 'Are there limits when gifting Eco-Points to neighbors?',
    answer:
      'Yes. Anti-fraud checks block gifting more EcoPoints than you own, block self-transfers, and enforce a daily gifting cap (300 pts/day on Starter, 600 pts/day on Plus, 1,200 pts/day on Elite).',
    tags: ['gift', 'limits', 'community'],
    isDemo: true,
  },
  {
    id: 'faq-13',
    category: 'Green Donations',
    question: 'How do Green Donations differ from real-world cash charity payments?',
    answer:
      'Green Donations allocate simulated ECOTWIN EcoPoints toward demo community environmental pools like Urban Canopy Reforestation or School Solar Microgrids, clearly distinct from cash financial donations.',
    tags: ['donations', 'causes', 'trees'],
    isDemo: true,
  },
  {
    id: 'faq-14',
    category: 'EcoQuiz Arena',
    question: 'How does EcoQuiz Arena prevent duplicate point farming?',
    answer:
      'Quizzes are graded securely on the backend against non-public answer keys, enforce per-quiz attempt limits, and award EcoPoints only on your initial qualifying attempt while letting you review explanations afterward.',
    tags: ['quiz', 'validation', 'points'],
    isDemo: true,
  },
  {
    id: 'faq-15',
    category: 'EcoQuiz Arena',
    question: 'How do I earn the Annual Sustainability Championship Certificate?',
    answer:
      'Take the 2026 ECOTWIN Sustainability Championship (Annual Mega quiz) for free and score 70% or higher on server-verified grading to unlock your Championship Certificate and badge.',
    tags: ['annual', 'certificate', 'quiz'],
    isDemo: true,
  },
  {
    id: 'faq-16',
    category: 'Membership',
    question: 'How can I upgrade from Green Starter to Green Plus or Green Elite?',
    answer:
      'You can earn Green Plus completely free by reaching 100 kg verified CO2e saved plus a 7-day streak, and earn Green Elite at 250 kg verified CO2e plus a 15-day streak—or test either tier via the simulated Demo Preview.',
    tags: ['membership', 'plus', 'elite'],
    isDemo: true,
  },
  {
    id: 'faq-17',
    category: 'Eco-Streaks',
    question: 'What happens if I miss a day on my Eco-Streak?',
    answer:
      'Visit Eco-Streaks to use a Streak Recovery Shield (1 granted monthly on Starter/Plus and refreshed on Elite) or complete an EcoQuiz + Challenge combo to restore continuity on your 28-day activity calendar.',
    tags: ['streak', 'recovery', 'shield'],
    isDemo: true,
  },
  {
    id: 'faq-18',
    category: 'Neighborhoods',
    question: 'Why are neighborhood rankings normalized per active participant?',
    answer:
      'Dividing verified CO2e saved by active resident count ensures a 34-home waterfront district competes fairly with a 58-home transit district based on real per-household impact.',
    tags: ['leaderboard', 'neighborhood', 'fairness'],
    isDemo: true,
  },
  {
    id: 'faq-19',
    category: 'Double Counting',
    question: 'How does ECOTWIN block duplicate electricity bill claims?',
    answer:
      'Each GreenProof submission uses a period key (e.g., 2026-11-electricity) tied to resident ID and evidence type. Pending or verified claims for an already-submitted period are automatically rejected.',
    tags: ['double-counting', 'greenproof', 'period'],
    isDemo: true,
  },
  {
    id: 'faq-20',
    category: 'Multipliers',
    question: 'How do Eco Reward Multipliers boost my points?',
    answer:
      'Active bonus events like Double Points Weekend (2x) and membership bonuses stack automatically on eligible EcoQuiz Arena submissions and daily streak check-ins.',
    tags: ['multipliers', 'weekend', 'bonus'],
    isDemo: true,
  },
  {
    id: 'faq-21',
    category: 'Privacy & Security',
    question: 'Is my email or electricity bill data exposed on the public leaderboard?',
    answer:
      'No. ECOTWIN splits public resident profiles (display name, initials, points, verified kg) from isolated private subcollections containing email addresses and detailed consumption inputs.',
    tags: ['privacy', 'firestore', 'security'],
    isDemo: true,
  },
  {
    id: 'faq-22',
    category: 'Developer Mode',
    question: 'Can admins seed demo collections cleanly without overwriting user records?',
    answer:
      'Yes. Signed-in administrators can click Load Demo Data in the Community Admin & Developer Console to populate demo collections in batches while automatically skipping any existing document IDs.',
    tags: ['admin', 'seed', 'demo'],
    isDemo: true,
  },
  {
    id: 'faq-23',
    category: 'India Regions',
    question: 'Does ECOTWIN support Indian cities, Indian electricity bills, and India grid factors?',
    answer:
      'Yes! ECOTWIN includes active Indian neighborhood pools—Indiranagar Eco-Ward (Bengaluru), Bandra West Coastal Hub (Mumbai), and Hauz Khas Solar Commons (New Delhi)—supports BESCOM/BSES/Tata Power/MSEDCL bills in INR (₹), and offers an India CEA grid preset (0.71 kg CO2e/kWh).',
    tags: ['india', 'bengaluru', 'mumbai', 'delhi', 'bescom'],
    isDemo: true,
  },
];

// 2. rewards: Exactly 15 sample rewards for Firestore catalog
export const SEED_REWARDS = REWARD_CATALOG.slice(0, 15).map((r) => {
  const docItem: {
    id: string;
    name: string;
    category: typeof r.category;
    subCategory: string;
    description: string;
    pointsCost: number;
    stock: number;
    eligibilityNote: string;
    fulfillmentInfo: string;
    fundingSource: typeof r.fundingSource;
    sponsorName?: string;
    featured?: boolean;
    isMilestonePrize?: boolean;
    isDemo: true;
  } = {
    id: r.id,
    name: r.name,
    category: r.category,
    subCategory: r.subCategory,
    description: r.description,
    pointsCost: r.pointsCost,
    stock: r.stock,
    eligibilityNote: r.eligibilityNote,
    fulfillmentInfo: r.fulfillmentInfo,
    fundingSource: r.fundingSource,
    isDemo: true,
  };
  if (r.sponsorName) docItem.sponsorName = r.sponsorName;
  if (typeof r.featured === 'boolean') docItem.featured = r.featured;
  if (typeof r.isMilestonePrize === 'boolean') docItem.isMilestonePrize = r.isMilestonePrize;
  return docItem;
});

// 3. quiz_questions (30 MCQs without answers) + quiz_answer_keys (admin-only private keys)
interface FullMcqSeed {
  id: string;
  quizId: string;
  topic: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  orderIndex: number;
}

const RAW_30_MCQS: FullMcqSeed[] = [
  // Weekly Energy (5)
  {
    id: 'we-1',
    quizId: 'quiz-weekly-energy',
    topic: 'Electricity Conservation',
    prompt: 'Which household system typically consumes the largest share of annual electricity in a mixed-climate home?',
    options: [
      'LED ceiling lighting',
      'Heating, ventilation, and air conditioning (HVAC)',
      'Wi-Fi router and phone chargers',
      'Electric kettle',
    ],
    correctIndex: 1,
    explanation: 'HVAC systems typically account for 40%–50% of residential electricity demand.',
    orderIndex: 0,
  },
  {
    id: 'we-2',
    quizId: 'quiz-weekly-energy',
    topic: 'Renewable Energy',
    prompt: 'Why does shifting laundry or EV charging to sunny midday or off-peak hours reduce carbon emissions?',
    options: [
      'Power lines conduct twice as fast at night',
      'Utility meters stop counting decimals',
      'High-emission fossil peaking plants are less likely to be dispatched',
      'Appliances generate extra watts when cooled',
    ],
    correctIndex: 2,
    explanation: 'Shifting flexible loads avoids evening peak periods served by fossil peaker plants.',
    orderIndex: 1,
  },
  {
    id: 'we-3',
    quizId: 'quiz-weekly-energy',
    topic: 'Carbon Footprint',
    prompt: 'At 0.42 kg CO2e/kWh, how much carbon is avoided by cutting 100 kWh in a month?',
    options: ['4.2 kg CO2e', '42.0 kg CO2e', '100.0 kg CO2e', '238.0 kg CO2e'],
    correctIndex: 1,
    explanation: '100 kWh × 0.42 kg CO2e/kWh = 42.0 kg CO2e avoided.',
    orderIndex: 2,
  },
  {
    id: 'we-4',
    quizId: 'quiz-weekly-energy',
    topic: 'Electricity Conservation',
    prompt: 'What is "standby" or "vampire" power in household electronics?',
    options: [
      'Power lost during thunderstorms',
      'Electricity drawn continuously by plugged-in devices while idle or switched off',
      'Extra voltage sent by rooftop solar panels',
      'Power used exclusively by refrigerators',
    ],
    correctIndex: 1,
    explanation: 'Standby loads from TVs, consoles, and adapters can add 5%–10% to home bills.',
    orderIndex: 3,
  },
  {
    id: 'we-5',
    quizId: 'quiz-weekly-energy',
    topic: 'Water & Energy',
    prompt: 'Why does washing clothes in cold water save substantial household electricity?',
    options: [
      'Cold water spins the washer drum faster',
      'Roughly 75%–90% of a washing machine cycle’s energy goes into heating water',
      'Cold water dries clothes without air',
      'Cold water lowers grid voltage',
    ],
    correctIndex: 1,
    explanation: 'Water heating dominates washer energy usage; modern detergents work cleanly in cold cycles.',
    orderIndex: 4,
  },

  // Weekly Mobility (5)
  {
    id: 'wm-1',
    quizId: 'quiz-weekly-mobility',
    topic: 'Sustainable Transportation',
    prompt: 'Which trip type offers the easiest, highest-frequency opportunity to swap a petrol car for walking or cycling?',
    options: [
      'Short neighborhood errands under 3 km',
      'Cross-country highway travel over 600 km',
      'Regional freight hauling',
      'Overnight intercity rail routes',
    ],
    correctIndex: 0,
    explanation: 'Short car trips suffer cold-engine fuel inefficiency and are easy to replace with walking or biking.',
    orderIndex: 0,
  },
  {
    id: 'wm-2',
    quizId: 'quiz-weekly-mobility',
    topic: 'Carbon Footprint',
    prompt: 'At 0.192 kg/km petrol car vs 0.058 kg/km transit, shifting 100 km/month to transit avoids roughly:',
    options: ['5.8 kg CO2e', '13.4 kg CO2e', '19.2 kg CO2e', '25.0 kg CO2e'],
    correctIndex: 1,
    explanation: '(0.192 − 0.058) × 100 km = 13.4 kg CO2e saved.',
    orderIndex: 1,
  },
  {
    id: 'wm-3',
    quizId: 'quiz-weekly-mobility',
    topic: 'GreenProof Integrity',
    prompt: 'Under ECOTWIN GreenProof rules, when are Green Credits minted for a public transit claim?',
    options: [
      'Immediately when any estimate is typed',
      'Only after supporting evidence is reviewed and verified',
      'Every time a vehicle engine starts',
      'Automatically without any trip record',
    ],
    correctIndex: 1,
    explanation: 'Evidence stays Pending until reviewed so only credible reductions mint credits.',
    orderIndex: 2,
  },
  {
    id: 'wm-4',
    quizId: 'quiz-weekly-mobility',
    topic: 'Vehicle Efficiency',
    prompt: 'Which driving habit noticeably raises fuel burn per kilometer on city streets?',
    options: [
      'Keeping tires properly inflated',
      'Aggressive acceleration, hard braking, and prolonged idling',
      'Combining errands into one loop',
      'Steady pacing on open roads',
    ],
    correctIndex: 1,
    explanation: 'Rapid acceleration and idling waste fuel unnecessarily.',
    orderIndex: 3,
  },
  {
    id: 'wm-5',
    quizId: 'quiz-weekly-mobility',
    topic: 'Community Impact',
    prompt: 'Why does ECOTWIN compare neighborhoods by verified kg CO2e saved per active participant?',
    options: [
      'To obscure district totals',
      'So small and large neighborhoods compete fairly on per-resident impact',
      'Because meters count per city block',
      'To penalize bike lanes',
    ],
    correctIndex: 1,
    explanation: 'Per-participant normalization ensures fair comparisons across varying population sizes.',
    orderIndex: 4,
  },

  // Monthly Climate Deep-Dive (10)
  {
    id: 'mc-1',
    quizId: 'quiz-monthly-climate',
    topic: 'Climate Change',
    prompt: 'What does "CO2e" (carbon dioxide equivalent) measure?',
    options: [
      'Only tailpipe CO2 from diesel trucks',
      'The warming impact of multiple greenhouse gases expressed on a common CO2 scale',
      'The mass of coal burned in a turbine',
      'Oxygen output from parks',
    ],
    correctIndex: 1,
    explanation: 'CO2e standardizes gases like methane and nitrous oxide by their global warming potential.',
    orderIndex: 0,
  },
  {
    id: 'mc-2',
    quizId: 'quiz-monthly-climate',
    topic: 'Carbon Accounting',
    prompt: 'What do Scope 2 emissions represent for a home or organization?',
    options: [
      'Direct fuel burned inside a petrol vehicle',
      'Indirect emissions from purchased grid electricity, steam, heating, or cooling',
      'Emissions from recycling aluminum cans',
      'Natural ocean evaporation',
    ],
    correctIndex: 1,
    explanation: 'Scope 2 covers indirect upstream emissions from generating purchased electricity and heat.',
    orderIndex: 1,
  },
  {
    id: 'mc-3',
    quizId: 'quiz-monthly-climate',
    topic: 'Recycling & Waste',
    prompt: 'Why is aluminum recycling among the highest-energy-saving material loops?',
    options: [
      'It saves roughly 95% of the electricity required to smelt primary aluminum from bauxite ore',
      'Aluminum dissolves in rainwater quickly',
      'Recycled aluminum doubles in weight',
      'Aluminum can only be smelted once',
    ],
    correctIndex: 0,
    explanation: 'Secondary aluminum remelting avoids energy-intensive electrolytic primary refining.',
    orderIndex: 2,
  },
  {
    id: 'mc-4',
    quizId: 'quiz-monthly-climate',
    topic: 'Renewable Energy',
    prompt: 'Which storage technologies help balance daytime solar surpluses into evening peaks?',
    options: [
      'Incandescent floodlights',
      'Grid-scale lithium-iron-phosphate batteries and pumped hydro storage',
      'Single-use alkaline cells',
      'Unfiltered diesel heaters',
    ],
    correctIndex: 1,
    explanation: 'Battery banks and pumped hydro store clean midday generation for evening demand.',
    orderIndex: 3,
  },
  {
    id: 'mc-5',
    quizId: 'quiz-monthly-climate',
    topic: 'Food & Lifestyle',
    prompt: 'How does cutting household food waste reduce greenhouse gas emissions twice?',
    options: [
      'It avoids wasting upstream production energy and prevents anaerobic landfill methane',
      'Empty refrigerators run without electricity',
      'Compost turns into fossil coal',
      'Packaging evaporates spontaneously',
    ],
    correctIndex: 0,
    explanation: 'Preventing food waste avoids agricultural supply emissions and landfill methane.',
    orderIndex: 4,
  },
  {
    id: 'mc-6',
    quizId: 'quiz-monthly-climate',
    topic: 'Home Heating',
    prompt: 'How do air-source heat pumps deliver more than 1 unit of heat per 1 unit of electricity?',
    options: [
      'They create energy out of vacuum',
      'They move existing ambient thermal energy rather than generating heat via resistance coils',
      'They burn hidden propane',
      'They operate only at noon',
    ],
    correctIndex: 1,
    explanation: 'Heat pumps transfer thermal energy with a Coefficient of Performance typically between 2.5 and 4.0.',
    orderIndex: 5,
  },
  {
    id: 'mc-7',
    quizId: 'quiz-monthly-climate',
    topic: 'Circular Economy',
    prompt: 'Which waste hierarchy step preserves the greatest embodied manufacturing carbon?',
    options: [
      'Incineration',
      'Reduce and Reuse (repairing and extending product life)',
      'Landfill compaction',
      'Shredding plastics once',
    ],
    correctIndex: 1,
    explanation: 'Extending product lifespans avoids raw extraction and factory emissions altogether.',
    orderIndex: 6,
  },
  {
    id: 'mc-8',
    quizId: 'quiz-monthly-climate',
    topic: 'Digital Footprint',
    prompt: 'Extending a laptop or smartphone’s usable life from 2 years to 5 years matters because:',
    options: [
      'Over 70% of many personal electronics’ lifetime carbon stems from manufacturing',
      'Old batteries create net clean power',
      'Screens turn greener with age',
      'Software updates cool data centers',
    ],
    correctIndex: 0,
    explanation: 'Manufacturing minerals and semiconductor fabrication dominate personal hardware lifecycle emissions.',
    orderIndex: 7,
  },
  {
    id: 'mc-9',
    quizId: 'quiz-monthly-climate',
    topic: 'Environmental Science',
    prompt: 'Urban tree canopies trim summer neighborhood AC demand primarily via:',
    options: [
      'Blocking cellular signals',
      'Shading buildings/pavement and cooling air through evapotranspiration',
      'Heating asphalt surfaces',
      'Eliminating rainfall',
    ],
    correctIndex: 1,
    explanation: 'Shade and evapotranspiration counter the urban heat-island effect directly.',
    orderIndex: 8,
  },
  {
    id: 'mc-10',
    quizId: 'quiz-monthly-climate',
    topic: 'Climate Change',
    prompt: 'Why do methane (CH4) leak reductions slow near-term planetary warming rapidly?',
    options: [
      'Methane has a far higher 20-year global warming potency per ton than CO2',
      'Methane cools ocean currents',
      'Methane turns into liquid water immediately',
      'Methane blocks sunlight like ash',
    ],
    correctIndex: 0,
    explanation: 'Cutting short-lived, high-potency methane quickly reduces near-term radiative forcing.',
    orderIndex: 9,
  },

  // Annual Mega Championship (10)
  {
    id: 'am-1',
    quizId: 'quiz-annual-mega',
    topic: 'Round 1 · Grid Decarbonization',
    prompt: 'Round 1: 40 homes each cut 90 kWh/month (0.42 kg/kWh). Total neighborhood CO2e avoided in a month is:',
    options: ['378 kg', '1,512 kg', '3,600 kg', '900 kg'],
    correctIndex: 1,
    explanation: '40 × 90 kWh × 0.42 kg/kWh = 1,512 kg CO2e.',
    orderIndex: 0,
  },
  {
    id: 'am-2',
    quizId: 'quiz-annual-mega',
    topic: 'Round 1 · Grid Decarbonization',
    prompt: 'Round 1: What distinguishes a grid’s "marginal emissions factor" from its "average factor"?',
    options: [
      'Marginal captures whichever specific generator ramps up or down when you change demand at that hour',
      'Average is always zero during winter',
      'Marginal counts only wind power',
      'Both values never change',
    ],
    correctIndex: 0,
    explanation: 'Marginal intensity shows real-time displaced generation when shifting loads off-peak.',
    orderIndex: 1,
  },
  {
    id: 'am-3',
    quizId: 'quiz-annual-mega',
    topic: 'Round 2 · Mobility Math',
    prompt: 'Round 2: Swapping three 10 km weekly petrol errands (0.192 kg/km) to cycling saves roughly how much per 4.33-week month?',
    options: ['5.8 kg CO2e', '12.4 kg CO2e', '24.9 kg CO2e', '41.6 kg CO2e'],
    correctIndex: 2,
    explanation: '3 × 10 km × 4.33 weeks × 0.192 kg/km = 24.94 kg CO2e.',
    orderIndex: 2,
  },
  {
    id: 'am-4',
    quizId: 'quiz-annual-mega',
    topic: 'Round 2 · Mobility Math',
    prompt: 'Round 2: "Induced demand" in transport planning describes how:',
    options: [
      'Expanding highway lanes attracts more solo car trips until congestion fills the new capacity',
      'Bike paths slow commercial jets',
      'Trains empty metro stations',
      'Lower speed limits double fuel burn',
    ],
    correctIndex: 0,
    explanation: 'Extra road capacity encourages additional driving unless transit and active modes scale.',
    orderIndex: 3,
  },
  {
    id: 'am-5',
    quizId: 'quiz-annual-mega',
    topic: 'Round 3 · Circular Materials',
    prompt: 'Round 3: Which certified structural material stores biogenic carbon while displacing high-carbon concrete?',
    options: [
      'Cross-laminated mass timber from certified sustainable forestry',
      'Uninsulated aluminum cladding',
      'Virgin PVC panels',
      'Bitumen tar blocks',
    ],
    correctIndex: 0,
    explanation: 'Sustainably managed mass timber locks biogenic carbon and lowers structural embodied emissions.',
    orderIndex: 4,
  },
  {
    id: 'am-6',
    quizId: 'quiz-annual-mega',
    topic: 'Round 3 · Circular Materials',
    prompt: 'Round 3: How does "Right to Repair" policy meaningfully cut consumer e-waste emissions?',
    options: [
      'Adding extra disposable retail boxes',
      'Making batteries, spare parts, and repair manuals accessible so devices stay in use longer',
      'Blocking security patches',
      'Mandating annual phone upgrades',
    ],
    correctIndex: 1,
    explanation: 'Accessible parts and battery swaps extend hardware lifespans and avoid redundant production.',
    orderIndex: 5,
  },
  {
    id: 'am-7',
    quizId: 'quiz-annual-mega',
    topic: 'Round 4 · GreenProof Integrity',
    prompt: 'Round 4: Why must climate reward platforms separate Estimated, Pending, and Verified savings?',
    options: [
      'To lengthen menus',
      'To ensure unverified self-claims cannot inflate community targets or mint unearned credits',
      'Because PDF files expire hourly',
      'To hide neighborhood progress',
    ],
    correctIndex: 1,
    explanation: 'Verification boundaries protect reward integrity and community trust.',
    orderIndex: 6,
  },
  {
    id: 'am-8',
    quizId: 'quiz-annual-mega',
    topic: 'Round 4 · GreenProof Integrity',
    prompt: 'Round 4: How do you prevent double-counting when residents submit monthly electricity reductions?',
    options: [
      'Enforce unique resident + evidenceType + billingPeriod keys blocking overlapping submissions',
      'Allow infinite identical uploads',
      'Remove timestamps from bills',
      'Average scores across cities blindly',
    ],
    correctIndex: 0,
    explanation: 'Unique period keys prevent minting duplicate credits for the same billing period.',
    orderIndex: 7,
  },
  {
    id: 'am-9',
    quizId: 'quiz-annual-mega',
    topic: 'Round 5 · Climate Finance',
    prompt: 'Round 5: A Community Carbon Dividend sustains high resident engagement by:',
    options: [
      'Uniting verified personal reductions toward shared neighborhood milestones and collective reward pools',
      'Charging paid entry fees to log transit rides',
      'Deleting leaderboard history weekly',
      'Expiring points within 1 hour',
    ],
    correctIndex: 0,
    explanation: 'Collective goals turn isolated habits into shared visible neighborhood victories.',
    orderIndex: 8,
  },
  {
    id: 'am-10',
    quizId: 'quiz-annual-mega',
    topic: 'Round 5 · Climate Finance',
    prompt: 'Round 5: Which combination cuts urban apartment household emissions fastest in month one?',
    options: [
      'Replacing short solo car errands with transit/cycling and trimming peak HVAC/appliance kWh by 15%–20%',
      'Turning off phone lock-screen sounds only',
      'Printing paper utility copies daily',
      'Running an empty dryer hourly',
    ],
    correctIndex: 0,
    explanation: 'Addressing fossil car km and peak grid electricity targets the two biggest household emission drivers.',
    orderIndex: 9,
  },
];

// Public questions NEVER contain correctIndex or explanation
export const SEED_QUIZ_QUESTIONS: SeedPublicQuizQuestionDoc[] = RAW_30_MCQS.map((q) => ({
  id: q.id,
  quizId: q.quizId,
  topic: q.topic,
  prompt: q.prompt,
  options: q.options,
  orderIndex: q.orderIndex,
  isDemo: true,
}));

// Private answer keys stored strictly in admin-only collection /quiz_answer_keys
export const SEED_QUIZ_ANSWER_KEYS: SeedPrivateQuizAnswerKeyDoc[] = RAW_30_MCQS.map((q) => ({
  id: q.id,
  quizId: q.quizId,
  correctIndex: q.correctIndex,
  explanation: q.explanation,
  isDemo: true,
}));

// 4. quizzes: Weekly, Monthly, and Annual Mega quizzes referencing questionIds
export const SEED_QUIZZES: SeedQuizDoc[] = [
  {
    id: 'quiz-weekly-energy',
    title: 'Home Energy & Peak Grid Mastery',
    frequency: 'Weekly',
    description:
      'Five practical questions on home kilowatt-hour conservation, standby loads, and off-peak grid carbon intensity.',
    durationSeconds: 180,
    rewardPoints: 60,
    maxAttempts: 2,
    sponsorLabel: 'Sponsored by SunPeak Clean Grid Co.',
    scheduleLabel: 'Open This Week · Resets Monday',
    prizeNote: 'Up to 60 EcoPoints (+active multiplier) & Lucky Draw entry',
    questionIds: RAW_30_MCQS.filter((q) => q.quizId === 'quiz-weekly-energy').map((q) => q.id),
    isDemo: true,
  },
  {
    id: 'quiz-weekly-mobility',
    title: 'Low-Carbon Commute & Urban Mobility',
    frequency: 'Weekly',
    description:
      'Five fast questions comparing tailpipe emissions across solo cars, buses, light rail, and cycling.',
    durationSeconds: 150,
    rewardPoints: 50,
    maxAttempts: 2,
    scheduleLabel: 'Open This Week · Resets Thursday',
    prizeNote: 'Up to 50 EcoPoints & Green Commute Streak Credit',
    questionIds: RAW_30_MCQS.filter((q) => q.quizId === 'quiz-weekly-mobility').map((q) => q.id),
    isDemo: true,
  },
  {
    id: 'quiz-monthly-climate',
    title: 'Climate Science & Circular Living Deep-Dive',
    frequency: 'Monthly',
    description:
      'Ten intermediate-to-advanced questions on carbon accounting, circular economy, heat pumps, renewables, and waste.',
    durationSeconds: 360,
    rewardPoints: 180,
    maxAttempts: 2,
    sponsorLabel: 'Sponsored by EcoCampus Learning Alliance',
    scheduleLabel: 'December Monthly Challenge · Closes Dec 31',
    prizeNote: 'Up to 180 EcoPoints + Monthly Leaderboard & Student Kit Draw Entry',
    questionIds: RAW_30_MCQS.filter((q) => q.quizId === 'quiz-monthly-climate').map((q) => q.id),
    isDemo: true,
  },
  {
    id: 'quiz-annual-mega',
    title: '2026 ECOTWIN Sustainability Championship',
    frequency: 'Annual Mega',
    description:
      'Multi-round championship testing grid decarbonization, mobility math, circular systems, GreenProof integrity, and climate finance.',
    durationSeconds: 420,
    rewardPoints: 400,
    maxAttempts: 1,
    sponsorLabel: 'Sponsored by GreenFuture Foundation',
    scheduleLabel: '2026 Annual Mega Event · 1 Attempt Limit',
    prizeNote: '400 EcoPoints + Championship Certificate & Mega Prize Draw Eligibility',
    questionIds: RAW_30_MCQS.filter((q) => q.quizId === 'quiz-annual-mega').map((q) => q.id),
    isDemo: true,
  },
];

// 5. challenges: 10 eco-friendly challenges
const EXTRA_CHALLENGES: Challenge[] = [
  {
    id: 'ch-peak-shifter',
    title: 'Off-Peak Appliance Shifter',
    category: 'Energy',
    cadence: 'Weekly',
    description: 'Run dishwasher and laundry after 9 PM or during sunny midday hours 4 times this week.',
    targetMetricLabel: 'off-peak loads',
    targetValue: 4,
    currentProgress: 1,
    rewardCredits: 18,
    rewardPoints: 110,
    participantsCount: 72,
    joined: false,
    completed: false,
    endsInLabel: '6 days left',
  },
  {
    id: 'ch-transit-50',
    title: '50 km Public Transit Sprint',
    category: 'Mobility',
    cadence: 'Weekly',
    description: 'Log 50 km via metro, tram, or electric bus instead of single-occupancy driving.',
    targetMetricLabel: 'transit km logged',
    targetValue: 50,
    currentProgress: 0,
    rewardCredits: 22,
    rewardPoints: 135,
    participantsCount: 83,
    joined: false,
    completed: false,
    endsInLabel: '7 days left',
  },
  {
    id: 'ch-phantom-purge',
    title: 'Vampire Standby Power Purge',
    category: 'Habit',
    cadence: 'Daily',
    description: 'Unplug or smart-strip overnight TVs, monitors, and chargers for 5 nights.',
    targetMetricLabel: 'zero-standby nights',
    targetValue: 5,
    currentProgress: 0,
    rewardCredits: 14,
    rewardPoints: 85,
    participantsCount: 47,
    joined: false,
    completed: false,
    endsInLabel: '5 days left',
  },
  {
    id: 'ch-zero-waste-refill',
    title: 'Zero-Plastic Pantry Refill',
    category: 'Habit',
    cadence: 'Community',
    description: 'Complete 3 zero-packaging refill trips using reusable jars or totes.',
    targetMetricLabel: 'refill trips',
    targetValue: 3,
    currentProgress: 0,
    rewardCredits: 16,
    rewardPoints: 95,
    participantsCount: 59,
    joined: false,
    completed: false,
    endsInLabel: '10 days left',
  },
  {
    id: 'ch-repair-cafe',
    title: 'Neighborhood Repair & Mend',
    category: 'Community',
    cadence: 'Community',
    description: 'Repair a household item or swap clothes at the district Repair Café instead of buying new.',
    targetMetricLabel: 'items repaired',
    targetValue: 2,
    currentProgress: 0,
    rewardCredits: 28,
    rewardPoints: 165,
    participantsCount: 41,
    joined: false,
    completed: false,
    endsInLabel: '14 days left',
  },
  {
    id: 'ch-bike-rain-or-shine',
    title: '100 km Active Bike Corridor',
    category: 'Mobility',
    cadence: 'Community',
    description: 'Reach 100 cumulative km cycling across district greenways this month.',
    targetMetricLabel: 'cycling km',
    targetValue: 100,
    currentProgress: 0,
    rewardCredits: 40,
    rewardPoints: 220,
    participantsCount: 68,
    joined: false,
    completed: false,
    endsInLabel: '16 days left',
  },
];

export const SEED_CHALLENGES = [...INITIAL_CHALLENGES, ...EXTRA_CHALLENGES].map((c) => ({
  id: c.id,
  title: c.title,
  category: c.category,
  cadence: c.cadence,
  description: c.description,
  targetMetricLabel: c.targetMetricLabel,
  targetValue: Math.round(c.targetValue),
  rewardCredits: Math.round(c.rewardCredits),
  rewardPoints: Math.round(c.rewardPoints),
  participantsCount: Math.round(c.participantsCount),
  endsInLabel: c.endsInLabel,
  isDemo: true as const,
}));

// 6. memberships: Starter, Plus, Elite
export const SEED_MEMBERSHIPS = MEMBERSHIP_TIERS.map((m) => ({
  id: m.id,
  name: m.name,
  tagline: m.tagline,
  earnCriteriaLabel: m.earnCriteriaLabel,
  verifiedKgRequired: m.verifiedKgRequired,
  streakRequired: Math.round(m.streakRequired),
  demoPreviewCostLabel: m.demoPreviewCostLabel,
  pointsBonusPct: Math.round(m.pointsBonusPct),
  monthlyGiftLimit: Math.round(m.monthlyGiftLimit),
  benefits: m.benefits.slice(0, 10).map((b) => b.slice(0, 160)),
  isDemo: true as const,
}));

// 7. neighborhoods: 3 demo communities
export const SEED_NEIGHBORHOODS = INITIAL_NEIGHBORHOODS.map((n) => ({
  id: n.id,
  name: n.name,
  districtCode: n.districtCode,
  cityArea: n.cityArea,
  activeParticipants: Math.round(n.activeParticipants),
  verifiedCo2SavedKg: n.verifiedCo2SavedKg,
  submittedPendingKg: n.submittedPendingKg,
  monthlyTargetKg: n.monthlyTargetKg,
  rewardPoolCredits: Math.round(n.rewardPoolCredits),
  isDemo: true as const,
}));

// 8. users: 10 demo users (balanced India + Global leaderboard-safe public documents; NO email/PII)
const CURATED_SEED_USER_IDS = new Set([
  'res-aarav',
  'res-ananya',
  'res-rohan',
  'res-diya',
  'res-kabir',
  'res-meera',
  'res-maya',
  'res-marcus',
  'res-clara',
  'res-tariq',
]);

export const SEED_USERS = INITIAL_DEMO_RESIDENTS.filter((u) => CURATED_SEED_USER_IDS.has(u.id)).map((u) => ({
  uid: u.id,
  name: u.name.slice(0, 80),
  avatarInitials: u.avatarInitials.slice(0, 4),
  neighborhoodId: u.neighborhoodId,
  ecoPoints: Math.round(u.ecoPoints),
  greenCredits: Math.round(u.greenCredits),
  verifiedCo2SavedKg: u.verifiedCo2SavedKg,
  monthlyFootprintKg: u.monthlyFootprintKg,
  streakDays: Math.round(u.streakDays),
  badges: u.badges.slice(0, 12).map((b) => b.slice(0, 40)),
  isDemo: true as const,
}));

// 9. emission_factors: Illustrative carbon emission factors
export const SEED_EMISSION_FACTORS: SeedEmissionFactorDoc[] = [
  {
    id: 'ef-electricity-grid',
    factorKey: 'electricityKgPerKwh',
    category: 'Electricity',
    label: 'Global Mixed Electricity Grid Baseline',
    factorValue: 0.42,
    unit: 'kg CO2e / kWh',
    sourceNote: 'Illustrative mixed thermal + renewable municipal utility emission factor.',
    isDemo: true,
  },
  {
    id: 'ef-india-cea-grid',
    factorKey: 'indiaElectricityKgPerKwh',
    category: 'Electricity (India)',
    label: 'India National Grid Average (CEA Illustrative)',
    factorValue: 0.71,
    unit: 'kg CO2e / kWh',
    sourceNote: 'Illustrative Central Electricity Authority (CEA) weighted Indian grid reference factor.',
    isDemo: true,
  },
  {
    id: 'ef-petrol-car',
    factorKey: 'petrolCarKgPerKm',
    category: 'Personal Vehicle',
    label: 'Average Petrol Passenger Car',
    factorValue: 0.192,
    unit: 'kg CO2e / km',
    sourceNote: 'Illustrative medium combustion passenger car tailpipe + fuel cycle average.',
    isDemo: true,
  },
  {
    id: 'ef-hybrid-car',
    factorKey: 'hybridCarKgPerKm',
    category: 'Personal Vehicle',
    label: 'Self-Charging Hybrid Passenger Car',
    factorValue: 0.105,
    unit: 'kg CO2e / km',
    sourceNote: 'Illustrative regenerative hybrid sedan urban/mixed factor.',
    isDemo: true,
  },
  {
    id: 'ef-ev-car',
    factorKey: 'evCarKgPerKm',
    category: 'Personal Vehicle',
    label: 'Battery Electric Vehicle (Grid-Charged)',
    factorValue: 0.055,
    unit: 'kg CO2e / km',
    sourceNote: 'Zero tailpipe operational factor reflecting upstream regional grid charge.',
    isDemo: true,
  },
  {
    id: 'ef-petrol-liter',
    factorKey: 'fuelKgPerLiter',
    category: 'Fuel Direct',
    label: 'Gasoline / Petrol Combustion',
    factorValue: 2.31,
    unit: 'kg CO2e / liter',
    sourceNote: 'Standard direct tank-to-wheel petrol combustion coefficient.',
    isDemo: true,
  },
  {
    id: 'ef-public-transit',
    factorKey: 'transitKgPerKm',
    category: 'Public Transport',
    label: 'Urban Metro Rail & Bus Weighted Average',
    factorValue: 0.058,
    unit: 'kg CO2e / passenger-km',
    sourceNote: 'Weighted per-passenger factor across light rail and electric/hybrid buses.',
    isDemo: true,
  },
  {
    id: 'ef-active-mobility',
    factorKey: 'cyclingWalkingKgPerKm',
    category: 'Active Mobility',
    label: 'Cycling & Walking',
    factorValue: 0.0,
    unit: 'kg CO2e / km',
    sourceNote: 'Zero operational fossil emissions for human-powered commuting.',
    isDemo: true,
  },
];
