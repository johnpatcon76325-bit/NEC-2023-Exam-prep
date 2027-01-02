import type { EquationGroup, MathCategory, WalkthroughGuide } from './types.ts'

export const MATH_CATEGORY_LABEL: Record<MathCategory, string> = {
  'ohms-power': 'Ohm’s Law & Power',
  'voltage-drop': 'Voltage Drop',
  'box-ampacity': 'Box Fill & Derating',
  'dwelling-demand': 'Dwelling & Demand',
  'motors-transformers': 'Motors & Transformers',
}

export const QUICK_CONSTANTS = [
  'K = 12.9 (Cu) · 21.2 (Al)',
  '√3 = 1.732 (3-Phase)',
  'Continuous load = 125% (≥ 3 hrs)',
  'Box Fill 314.16(B): #14=2.00 · #12=2.25 · #10=2.50 · #8=3.00 in³',
  'Std OCPD 240.6(A): 15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 110, 125, 150, 175, 200 A',
]

export const EQUATION_GROUPS: EquationGroup[] = [
  {
    category: 'ohms-power',
    shortTitle: 'Ohm & Power',
    title: 'Ohm’s Law, Power & Continuous Loads',
    items: [
      { id: 'eq-ohm', label: 'Ohm’s Law', formula: 'E = I × R   |   I = E / R   |   R = E / I', note: 'Volts, Amps, Ohms', necRef: '220.5(A)' },
      { id: 'eq-p1', label: '1Φ Power', formula: 'P = E × I   |   P = I² × R   |   P = E² / R', note: 'Watts / VA (unity PF)', necRef: '220.5(A)' },
      { id: 'eq-p3', label: '3Φ Power & Amps', formula: 'VA = E × I × 1.732   |   I = VA / (E × 1.732)', note: 'Line-to-line voltage', necRef: '220.5(A)' },
      { id: 'eq-cont', label: 'Continuous Load OCPD', formula: 'Min OCPD = 1.25 × Cont + 1.00 × Non-Cont', note: 'Round up to Table 240.6(A)', necRef: '210.20(A)' },
      { id: 'eq-wh', label: 'Water Heater (≤120 gal)', formula: 'Min Ampacity = (W / E) × 1.25', note: 'Treated as continuous load', necRef: '422.13' },
    ],
  },
  {
    category: 'voltage-drop',
    shortTitle: 'Voltage Drop',
    title: 'Voltage Drop & Wire Sizing (1Φ & 3Φ)',
    items: [
      { id: 'eq-vd1', label: '1Φ Voltage Drop', formula: 'VD = (2 × K × I × D) / cmil', note: 'D = one-way feet; 2 = round trip', necRef: '210.19(A) IN 4' },
      { id: 'eq-vd3', label: '3Φ Voltage Drop', formula: 'VD = (1.732 × K × I × D) / cmil', note: 'Use 1.732 instead of 2', necRef: '215.2(A)(1) IN 2' },
      { id: 'eq-cmil1', label: 'Min cmil (1Φ)', formula: 'cmil = (2 × K × I × D) / VD_max', note: 'Match next size up in Ch. 9 Table 8', necRef: 'Ch. 9 Table 8' },
      { id: 'eq-cmil3', label: 'Min cmil (3Φ)', formula: 'cmil = (1.732 × K × I × D) / VD_max', note: 'Match next size up in Ch. 9 Table 8', necRef: 'Ch. 9 Table 8' },
      { id: 'eq-pctvd', label: 'Percent Drop', formula: '%VD = (VD / E) × 100', note: '3% branch/feeder · 5% total rec.', necRef: '210.19(A) IN 4' },
    ],
  },
  {
    category: 'box-ampacity',
    shortTitle: 'Box & Derating',
    title: 'Box Fill & Conductor Ampacity Derating',
    items: [
      { id: 'eq-box', label: 'Box Fill Volume', formula: 'Vol = (Cond + EGC + Clamp + 2×Yokes) × Vol/AWG', note: 'All EGCs = 1 (up to 4), clamps = 1', necRef: '314.16(B)' },
      { id: 'eq-derate', label: 'Ampacity Adjustment', formula: 'I_adj = I_90°C × Adj_Factor × Ambient_Factor', note: 'Start in 90°C col for THHN/NM', necRef: '310.15(B)&(C)' },
      { id: 'eq-term', label: 'Termination Cap', formula: 'Final I = min(I_adj, 75°C Table 310.16)', note: '110.14(C) limits 75°C lugs', necRef: '110.14(C)' },
      { id: 'eq-nm', label: 'NM Cable Cap', formula: 'Final NM = min(I_90°C × Adj, 60°C Table 310.16)', note: 'Never exceed 60°C col for NM-B', necRef: '334.80' },
    ],
  },
  {
    category: 'dwelling-demand',
    shortTitle: 'Demand Loads',
    title: 'Dwelling, Range, Dryer & Service Demand',
    items: [
      { id: 'eq-dwell', label: 'General Lighting Demand', formula: '3,000 + 0.35 × (3×ft² + 1,500×SA + 1,500 − 3,000)', note: '2023 NEC Table 220.45 (was 220.42)', necRef: 'Table 220.45' },
      { id: 'eq-range', label: 'Single Range >12 kW', formula: 'Demand = 8 kW × (1 + 0.05 × (kW − 12))', note: 'Col C = 8 kW + 5% per kW over 12', necRef: 'Table 220.55 N.1' },
      { id: 'eq-dryer', label: 'Dryer Feeder Demand', formula: 'Demand = N × max(5,000 VA, NP) × Table Factor', note: '1–4=100% · 5=85% · 6=75% · 7=65%', necRef: 'Table 220.54' },
      { id: 'eq-appl', label: 'Fastened Appliances', formula: 'Demand = 0.75 × Sum of Nameplates (when N ≥ 4)', note: 'Excludes ranges, dryers, HVAC', necRef: '220.53' },
      { id: 'eq-neu', label: 'Range Neutral & EVSE', formula: 'Range N = 0.70 × Demand  |  EVSE = max(7,200, NP)', note: '70% of Table 220.55 demand', necRef: '220.61(B) / 220.57' },
    ],
  },
  {
    category: 'motors-transformers',
    shortTitle: 'Motors & Xfmr',
    title: 'Motors & Transformers (Art. 430 & 450)',
    items: [
      { id: 'eq-mcond', label: 'Single Motor Wire', formula: 'Min Ampacity = 1.25 × Table 430.250 FLC', note: 'Use Table FLC, NOT nameplate', necRef: '430.22' },
      { id: 'eq-mfeed', label: 'Several Motors Feeder', formula: 'Min Ampacity = 1.25 × Largest FLC + Other FLCs', note: '125% applies to largest motor only', necRef: '430.24' },
      { id: 'eq-mocpd', label: 'Inverse-Time Breaker', formula: 'Max OCPD = 2.50 × Table FLC (next std size up)', note: '430.52(C)(1) Exc. 1 allows next size', necRef: 'Table 430.52' },
      { id: 'eq-movl', label: 'Motor Overload', formula: 'Max OVL = Nameplate FLA × 1.25 (SF≥1.15) or 1.15', note: 'Use NAMEPLATE FLA here!', necRef: '430.32(A)(1)' },
      { id: 'eq-xfmr', label: 'Transformer Primary OCPD', formula: 'I = VA / E (or ÷1.732)  →  Max = 1.25 × I (next std)', note: 'Primary-only, I ≥ 9 A (Note 1)', necRef: 'Table 450.3(B)' },
    ],
  },
]

export const WALKTHROUGH_GUIDES: WalkthroughGuide[] = [
  {
    category: 'ohms-power',
    title: 'Ohm’s Law, Power & Continuous Loads',
    subtitle: 'Nominal voltages, single/3-phase current, continuous load 125% rule, and water heaters.',
    necRefs: ['220.5(A)', '210.20(A)', 'Table 240.6(A)', '422.13'],
    equations: [
      { label: 'Ohm’s Law', formula: 'I = E / R   and   P = E × I', meaning: 'E = nominal voltage (V), I = current (A), R = resistance (Ω), P = power (W or VA).' },
      { label: '3-Phase Current', formula: 'I = VA / (E × 1.732)', meaning: 'Always divide by E × √3 (1.732) on 208V or 480V 3-phase systems.' },
      { label: 'Continuous Load OCPD', formula: 'OCPD ≥ (1.25 × Continuous) + Noncontinuous', meaning: 'Any load running ≥ 3 hours (including ≤120 gal water heaters under 422.13) gets 125%.' },
    ],
    keyConstants: [
      'Nominal voltages (220.5(A)): 120V, 208V, 240V, 277V, 480V',
      'Standard breaker sizes (Table 240.6(A)): 15, 20, 25, 30, 35, 40, 45, 50, 60, 70 A',
    ],
    commonTraps: [
      'Multiplying the noncontinuous load by 125% too (only the continuous portion gets 125%).',
      'Forgetting √3 (1.732) when finding 3-phase current.',
      'Forgetting that a storage water heater ≤120 gallons is ALWAYS treated as continuous under 422.13.',
    ],
    workedExample: {
      title: 'Walkthrough: Mixed Continuous + Noncontinuous OCPD',
      prompt: 'A 120V branch circuit serves 14 A continuous lighting plus 5 A noncontinuous load. Minimum standard breaker?',
      steps: [
        '1. Multiply continuous load by 125%: 14 A × 1.25 = 17.5 A.',
        '2. Add noncontinuous load at 100%: 17.5 A + 5 A = 22.5 A.',
        '3. Check Table 240.6(A) for the smallest standard breaker ≥ 22.5 A → 25 A.',
      ],
      answer: '25 A standard breaker (210.20(A))',
    },
  },
  {
    category: 'voltage-drop',
    title: 'Voltage Drop & Conductor Sizing (1Φ & 3Φ)',
    subtitle: 'Calculating voltage drop in volts and picking the minimum circular mil wire size.',
    necRefs: ['210.19(A) IN 4', '215.2(A)(1) IN 2', 'Chapter 9, Table 8'],
    equations: [
      { label: 'Single-Phase VD', formula: 'VD = (2 × K × I × D) / cmil', meaning: '2 = round-trip wire length, K = 12.9 (Cu) or 21.2 (Al), I = amps, D = one-way feet.' },
      { label: 'Three-Phase VD', formula: 'VD = (1.732 × K × I × D) / cmil', meaning: 'Replace the 2 with √3 (1.732) for balanced 3-phase circuits.' },
      { label: 'Minimum Wire Size', formula: 'cmil = (2 or 1.732) × K × I × D / VD_max', meaning: 'For a 3% limit, VD_max = 0.03 × E. Always pick the NEXT LARGER AWG in Ch. 9 Table 8.' },
    ],
    keyConstants: [
      'Copper K = 12.9 Ω·cmil/ft · Aluminum K = 21.2 Ω·cmil/ft',
      'Ch. 9 Table 8: #12=6,530 · #10=10,380 · #8=16,510 · #6=26,240 · #4=41,740 · #3=52,620 · #2=66,360 cmil',
    ],
    commonTraps: [
      'Using 2 instead of 1.732 on a 3-phase feeder (gives a result 15.5% too high).',
      'Dropping the 2 on single-phase (forgetting the return conductor cuts VD in half).',
      'Using copper K = 12.9 when the problem specifies aluminum (K = 21.2).',
    ],
    workedExample: {
      title: 'Walkthrough: 1Φ Minimum Wire Size for 3% Drop',
      prompt: '240V 1Φ feeder, 40 A, 120 ft one way, copper (K=12.9). Minimum AWG to stay within 3% VD?',
      steps: [
        '1. Max allowed voltage drop: 240 V × 0.03 = 7.2 V.',
        '2. Required circular mils: (2 × 12.9 × 40 × 120) / 7.2 = 123,840 / 7.2 = 17,200 cmil.',
        '3. Check Chapter 9, Table 8: 8 AWG is 16,510 cmil (too small), so step up to 6 AWG (26,240 cmil).',
      ],
      answer: '6 AWG copper (26,240 cmil)',
    },
  },
  {
    category: 'box-ampacity',
    title: 'Box Fill & Conductor Ampacity Derating',
    subtitle: 'Counting 314.16(B) allowances and applying 310.15 adjustment & ambient factors.',
    necRefs: ['314.16(B)', 'Table 310.16', 'Table 310.15(B)(1)', 'Table 310.15(C)(1)', '334.80'],
    equations: [
      { label: 'Box Fill Volume', formula: 'Volume = (Conductors + EGCs + Clamps + 2×Yokes) × Table 314.16(B)', meaning: '1 per wire entering box, 1 total for up to 4 EGCs, 1 total for all internal clamps, 2 per device yoke.' },
      { label: 'Derated Ampacity', formula: 'I_final = min(I_90°C × Adj × Ambient, Terminal_Col)', meaning: 'Start from 90°C col for THHN/NM, multiply by 310.15 factors, then cap at 75°C lugs (or 60°C for NM).' },
    ],
    keyConstants: [
      'Table 314.16(B): #14 = 2.00 · #12 = 2.25 · #10 = 2.50 · #8 = 3.00 in³',
      'Table 310.15(C)(1): 4–6 wires = 80% · 7–9 wires = 70% · 10–20 wires = 50%',
      'Table 310.15(B)(1) (90°C col): 36–40°C = 0.91 · 41–45°C = 0.87 · 46–50°C = 0.82',
    ],
    commonTraps: [
      'Counting each equipment ground individually (up to 4 EGCs count as 1 total allowance under 314.16(B)(5)).',
      'Counting a switch or receptacle yoke as 1 instead of 2 allowances.',
      'Derating THHN from the 75°C column instead of starting in the 90°C column, or forgetting to cap NM cable at 60°C (334.80).',
    ],
    workedExample: {
      title: 'Walkthrough: Combined Raceway + Attic Temperature Derating',
      prompt: 'Eight 6 AWG THHN Cu current-carrying conductors in a 40°C attic, 75°C terminals. Final ampacity?',
      steps: [
        '1. Start at Table 310.16, 6 AWG Cu, 90°C column = 75 A.',
        '2. Apply 310.15(C)(1) for 7–9 conductors = 70% (0.70).',
        '3. Apply 310.15(B)(1) for 36–40°C (90°C col) = 0.91.',
        '4. Multiply: 75 × 0.70 × 0.91 = 47.78 A (well below the 65 A 75°C terminal cap).',
      ],
      answer: '47.8 A (48 A) allowable ampacity',
    },
  },
  {
    category: 'dwelling-demand',
    title: 'Dwelling, Range, Dryer & Service Demand',
    subtitle: '2023 NEC Article 220 demand factors for lighting, cooking, dryers, appliances, and EVSE.',
    necRefs: ['Table 220.45', 'Table 220.55', 'Table 220.54', '220.53', '220.57', '220.61(B)'],
    equations: [
      { label: 'General Lighting (2023)', formula: '3,000 + 0.35 × (3×ft² + 1,500×SA + 1,500 − 3,000)', meaning: 'Combine 3 VA/ft² + small appliance + laundry FIRST, then apply Table 220.45.' },
      { label: 'Range >12 kW (Col C)', formula: 'Demand = 8 kW × (1 + 0.05 × (kW − 12))', meaning: 'Add 5% to the 8 kW Column C base for every kW (or major fraction) above 12 kW.' },
      { label: 'Range Neutral / EVSE', formula: 'Neutral = 0.70 × Table 220.55  |  EVSE = max(7,200 VA, NP)', meaning: 'Apply 70% to the table demand (not nameplate). EVSE floor is 7,200 VA.' },
    ],
    keyConstants: [
      '2023 NEC renumbering: General lighting demand is now Table 220.45 (not 220.42)',
      'Table 220.54 Dryers: 1–4 = 100% · 5 = 85% · 6 = 75% · 7 = 65% · 8 = 60% · 9 = 55% · 10 = 50%',
      '220.53 Fastened appliances: 4 or more = 75%; 3 or fewer = 100%',
    ],
    commonTraps: [
      'Applying Table 220.45 to general lighting alone and adding small-appliance/laundry circuits AFTER (they combine BEFORE the 35% step!).',
      'Taking 70% of the range nameplate instead of 70% of the Table 220.55 demand for the neutral.',
      'Forgetting the 2023 NEC 220.57 minimum of 7,200 VA for EVSE.',
    ],
    workedExample: {
      title: 'Walkthrough: 16 kW Household Electric Range Demand',
      prompt: 'One 16 kW household range on a dwelling feeder. What is the Table 220.55 demand and 220.61(B) neutral?',
      steps: [
        '1. Base for one range ≤12 kW in Table 220.55 Column C = 8 kW.',
        '2. Excess over 12 kW = 16 − 12 = 4 kW → Note 1 adds 4 × 5% = 20%.',
        '3. Feeder demand = 8 kW × 1.20 = 9.6 kW (9,600 VA).',
        '4. Neutral under 220.61(B) = 9,600 VA × 0.70 = 6,720 VA.',
      ],
      answer: '9.6 kW demand (6,720 VA neutral)',
    },
  },
  {
    category: 'motors-transformers',
    title: 'Motors & Transformers (Art. 430 & 450)',
    subtitle: 'Knowing when to use Table 430.250 FLC vs. Nameplate FLA, plus transformer OCPD sizing.',
    necRefs: ['430.22', '430.24', 'Table 430.52', '430.32(A)(1)', 'Table 430.250', 'Table 450.3(B)'],
    equations: [
      { label: 'Motor Conductors', formula: 'Single = 1.25 × FLC  |  Feeder = 1.25 × Largest + Others', meaning: 'Always use Table 430.250 full-load current (430.6(A)(1)), NEVER the motor nameplate.' },
      { label: 'Motor Breaker & Overload', formula: 'Breaker = 2.50 × Table FLC  |  Overload = 1.25 or 1.15 × Nameplate', meaning: 'Overload (430.32) is the ONE place you MUST use the nameplate FLA.' },
      { label: 'Transformer Primary OCPD', formula: 'I_pri = VA / E (or ÷1.732)  →  Max = 1.25 × I_pri (next std up)', meaning: 'Primary-only protection for ≥9 A allows 125%, rounding up to next Table 240.6(A) size.' },
    ],
    keyConstants: [
      'Table 430.250 (230V 3Φ): 5hp=15.2A · 7.5hp=22A · 10hp=28A · 15hp=42A · 20hp=54A · 25hp=68A',
      'Table 430.250 (460V 3Φ): 5hp=7.6A · 7.5hp=11A · 10hp=14A · 15hp=21A · 20hp=27A · 25hp=34A · 30hp=40A',
    ],
    commonTraps: [
      'Using the nameplate current for motor conductors or breaker sizing instead of Table 430.250.',
      'Multiplying ALL motors on a feeder by 125% instead of ONLY the largest motor.',
      'Stopping at the standard breaker BELOW 125% on a transformer primary when Note 1 permits the NEXT HIGHER standard size.',
    ],
    workedExample: {
      title: 'Walkthrough: 3-Phase Transformer Primary-Only OCPD',
      prompt: '75 kVA, 480V primary 3-phase transformer, primary-only protection. Max standard breaker?',
      steps: [
        '1. Primary full-load current: 75,000 / (480 × 1.732) = 75,000 / 831.36 = 90.21 A.',
        '2. Table 450.3(B) (≥9 A, primary only): 90.21 × 1.25 = 112.77 A.',
        '3. Note 1 permits the next higher standard size from Table 240.6(A) → 125 A.',
      ],
      answer: '125 A max primary OCPD (Table 450.3(B) Note 1)',
    },
  },
]
