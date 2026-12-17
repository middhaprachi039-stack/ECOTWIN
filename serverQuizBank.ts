export interface ServerQuizQuestion {
  id: string;
  topic: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ServerQuizDefinition {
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
  questions: ServerQuizQuestion[];
}

export const SERVER_QUIZ_BANK: ServerQuizDefinition[] = [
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
    questions: [
      {
        id: 'we-1',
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
      },
      {
        id: 'we-2',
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
      },
      {
        id: 'we-3',
        topic: 'Carbon Footprint',
        prompt: 'At 0.42 kg CO2e/kWh, how much carbon is avoided by cutting 100 kWh in a month?',
        options: ['4.2 kg CO2e', '42.0 kg CO2e', '100.0 kg CO2e', '238.0 kg CO2e'],
        correctIndex: 1,
        explanation: '100 kWh × 0.42 kg CO2e/kWh = 42.0 kg CO2e avoided.',
      },
      {
        id: 'we-4',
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
      },
      {
        id: 'we-5',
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
      },
    ],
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
    questions: [
      {
        id: 'wm-1',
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
      },
      {
        id: 'wm-2',
        topic: 'Carbon Footprint',
        prompt: 'At 0.192 kg/km petrol car vs 0.058 kg/km transit, shifting 100 km/month to transit avoids roughly:',
        options: ['5.8 kg CO2e', '13.4 kg CO2e', '19.2 kg CO2e', '25.0 kg CO2e'],
        correctIndex: 1,
        explanation: '(0.192 − 0.058) × 100 km = 13.4 kg CO2e saved.',
      },
      {
        id: 'wm-3',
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
      },
      {
        id: 'wm-4',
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
      },
      {
        id: 'wm-5',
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
      },
    ],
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
    questions: [
      {
        id: 'mc-1',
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
      },
      {
        id: 'mc-2',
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
      },
      {
        id: 'mc-3',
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
      },
      {
        id: 'mc-4',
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
      },
      {
        id: 'mc-5',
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
      },
      {
        id: 'mc-6',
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
      },
      {
        id: 'mc-7',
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
      },
      {
        id: 'mc-8',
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
      },
      {
        id: 'mc-9',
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
      },
      {
        id: 'mc-10',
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
      },
    ],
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
    questions: [
      {
        id: 'am-1',
        topic: 'Round 1 · Grid Decarbonization',
        prompt: 'Round 1: 40 homes each cut 90 kWh/month (0.42 kg/kWh). Total neighborhood CO2e avoided in a month is:',
        options: ['378 kg', '1,512 kg', '3,600 kg', '900 kg'],
        correctIndex: 1,
        explanation: '40 × 90 kWh × 0.42 kg/kWh = 1,512 kg CO2e.',
      },
      {
        id: 'am-2',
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
      },
      {
        id: 'am-3',
        topic: 'Round 2 · Mobility Math',
        prompt: 'Round 2: Swapping three 10 km weekly petrol errands (0.192 kg/km) to cycling saves roughly how much per 4.33-week month?',
        options: ['5.8 kg CO2e', '12.4 kg CO2e', '24.9 kg CO2e', '41.6 kg CO2e'],
        correctIndex: 2,
        explanation: '3 × 10 km × 4.33 weeks × 0.192 kg/km = 24.94 kg CO2e.',
      },
      {
        id: 'am-4',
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
      },
      {
        id: 'am-5',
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
      },
      {
        id: 'am-6',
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
      },
      {
        id: 'am-7',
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
      },
      {
        id: 'am-8',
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
      },
      {
        id: 'am-9',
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
      },
      {
        id: 'am-10',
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
      },
    ],
  },
];
