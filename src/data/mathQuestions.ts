import { q } from './buildQuestion.ts'
import type { Question } from '../domain/types.ts'

/** Original calculation items. Numeric results are audited in mathAudit.test.ts. */
export const mathQuestions: Question[] = [
  q({
    id: 'm-ohm',
    type: 'math',
    article: '220',
    topic: 'Ohm’s law',
    prompt:
      'A 240-volt heater has a resistance of 12 ohms. What current does it draw? Use the nominal voltage rules in 220.5(A) and Ohm’s law.',
    choices: ['10 A', '20 A', '24 A', '28.8 A'],
    correctIndex: 1,
    chapter: '2',
    section: '220.5(A)',
    heading: 'Calculation Voltages',
    lookupTip:
      'Article 220 opens Chapter 2. Section 220.5(A) lists the nominal voltages used for load calculations. The current itself is Ohm’s law at that voltage.',
    explanation:
      'At the 240-volt nominal system voltage, current is voltage divided by resistance. 240 / 12 is 20 amperes. The 24-ampere and 28.8-ampere traps come from treating the load as continuous or from using 120 volts by mistake.',
    formula: 'I = E / R',
    steps: [
      'Nominal voltage E = 240 V (220.5(A)). Resistance R = 12 ohms.',
      'I = 240 / 12 = 20 A.',
      'Check: P = E × I = 240 × 20 = 4,800 W.',
    ],
  }),
  q({
    id: 'm-power',
    type: 'math',
    article: '220',
    topic: 'Power',
    prompt:
      'A 120-volt small-appliance branch circuit is carrying 12.5 amperes. What is the power of that load?',
    choices: ['1,200 W', '1,500 W', '1,800 W', '3,000 W'],
    correctIndex: 1,
    chapter: '2',
    section: '220.5(A)',
    heading: 'Calculation Voltages',
    lookupTip:
      'Stay in Article 220 at 220.5(A) for the 120-volt nominal value, then apply P = E × I. 1,500 VA is also the fixed load assigned to each small-appliance circuit in 220.52(A).',
    explanation:
      'Power is voltage times current. 120 × 12.5 = 1,500 watts. That is the same 1,500 VA the code assigns to each required small-appliance circuit, which is why this current shows up so often on exams.',
    formula: 'P = E × I',
    steps: ['E = 120 V and I = 12.5 A.', 'P = 120 × 12.5 = 1,500 W.'],
  }),
  q({
    id: 'm-vd-1',
    type: 'math',
    article: '210',
    topic: 'Voltage drop',
    prompt:
      'A 120-volt, single-phase branch circuit feeds a 16-ampere load 75 feet one way with 12 AWG copper (6,530 circular mils). Using K = 12.9, what is the voltage drop?',
    choices: ['2.37 V', '4.74 V', '6.32 V', '9.48 V'],
    correctIndex: 1,
    chapter: '2',
    section: '210.19(A) Informational Note No. 4',
    heading: 'Branch-Circuit Voltage Drop',
    lookupTip:
      'Article 210, conductor sizing at 210.19(A). The 3% / 5% figures are in Informational Note No. 4, not a mandatory rule. Circular mils are in Chapter 9, Table 8 (12 AWG = 6,530 cmil).',
    explanation:
      'Single-phase voltage drop uses the round trip, so the multiplier is 2. VD = 2 × 12.9 × 16 × 75 / 6,530 = 4.74 V, about 3.95% of 120 V. That is over the 3% branch-circuit recommendation in the informational note. The 2.37 V trap drops the round-trip 2.',
    formula: 'VD = 2 × K × I × D / cmil',
    steps: [
      'K = 12.9 for copper, I = 16 A, D = 75 ft one way, cmil = 6,530.',
      'Numerator = 2 × 12.9 × 16 × 75 = 30,960.',
      'VD = 30,960 / 6,530 = 4.74 V.',
      'Percent = 4.74 / 120 × 100 = 3.95%, which is above the 3% informational-note recommendation.',
    ],
  }),
  q({
    id: 'm-vd-3',
    type: 'math',
    article: '215',
    topic: '3-phase voltage drop',
    prompt:
      'A 208-volt, three-phase feeder carries 50 amperes for 100 feet one way on 4 AWG copper (41,740 circular mils). Using K = 12.9, what is the voltage drop?',
    choices: ['2.68 V', '3.09 V', '4.64 V', '5.35 V'],
    correctIndex: 0,
    chapter: '2',
    section: '215.2(A)(1) Informational Note No. 2',
    heading: 'Feeder Voltage Drop',
    lookupTip:
      'Article 215 feeder sizing. Informational Note No. 2 repeats the 3% feeder / 5% total recommendation. Chapter 9, Table 8 gives 4 AWG as 41,740 circular mils. Use 1.732, not 2, for three-phase.',
    explanation:
      'Three-phase drop replaces the single-phase 2 with 1.732. VD = 1.732 × 12.9 × 50 × 100 / 41,740 = 2.68 V, about 1.3% of 208 V. The 3.09 V choice is the single-phase formula (the 2× multiplier) used by mistake.',
    formula: 'VD = 1.732 × K × I × D / cmil',
    steps: [
      'K = 12.9, I = 50 A, D = 100 ft, cmil = 41,740.',
      'Numerator = 1.732 × 12.9 × 50 × 100 = 111,714.',
      'VD = 111,714 / 41,740 = 2.68 V.',
    ],
  }),
  q({
    id: 'm-box',
    type: 'math',
    article: '314',
    topic: 'Box fill',
    prompt:
      'A device box contains four 12 AWG circuit conductors, two 12 AWG equipment grounds, one internal cable clamp, and one duplex receptacle. What minimum box volume does 314.16(B) require?',
    choices: ['13.5 in³', '15.75 in³', '18.0 in³', '20.25 in³'],
    correctIndex: 2,
    chapter: '3',
    section: '314.16(B)',
    heading: 'Box Fill Calculations',
    lookupTip:
      'Article 314, then 314.16. Table 314.16(B) gives 2.25 in³ for 12 AWG. Count grounds once (B)(5), the clamp once (B)(2), and the yoke twice (B)(4).',
    explanation:
      'Four circuit conductors, one allowance for all the equipment grounds, one for the clamp, and two for the receptacle yoke is 8 volume allowances. 8 × 2.25 in³ = 18.0 in³. 15.75 in³ is the trap that counts the device only once.',
    formula: 'Volume = (conductors + grounds + clamps + device allowances) × Table 314.16(B)',
    steps: [
      'Circuit conductors: 4. All equipment grounds count as 1. Clamp counts as 1. A yoke counts as 2.',
      'Allowances = 4 + 1 + 1 + 2 = 8.',
      '12 AWG allowance = 2.25 in³ (Table 314.16(B)).',
      '8 × 2.25 = 18.0 in³.',
    ],
  }),
  q({
    id: 'm-box-add',
    type: 'math',
    article: '314',
    topic: 'Box fill',
    prompt:
      'A 4 × 1-1/2 inch square box has 21.0 in³ of volume. It already holds four 14 AWG circuit conductors, one 14 AWG equipment-ground allowance, one cable clamp, and one receptacle yoke. How many additional 14 AWG conductors may be added?',
    choices: ['1', '2', '3', '4'],
    correctIndex: 1,
    chapter: '3',
    section: '314.16(B)',
    heading: 'Box Fill Calculations',
    lookupTip:
      'Table 314.16(A) lists the 4 × 1-1/2 square box at 21.0 in³. Table 314.16(B) allows 2.00 in³ per 14 AWG. Do not exceed the box volume.',
    explanation:
      'The existing count is 4 conductors + 1 ground + 1 clamp + 2 for the yoke = 8 allowances, or 16.0 in³. That leaves 5.0 in³, and each new 14 AWG needs 2.00 in³, so only 2 more conductors fit. A third would need 6.0 in³.',
    formula: 'Additional = floor( (box volume − used volume) / 2.00 in³ )',
    steps: [
      'Allowances already used = 4 + 1 + 1 + 2 = 8.',
      'Used volume = 8 × 2.00 = 16.0 in³.',
      'Remaining = 21.0 − 16.0 = 5.0 in³.',
      '5.0 / 2.00 = 2.5, so 2 additional 14 AWG conductors.',
    ],
  }),
  q({
    id: 'm-derate',
    type: 'math',
    article: '310',
    topic: 'Ampacity adjustment',
    prompt:
      'Four current-carrying 6 AWG THHN copper conductors are in one raceway at 30°C. Terminations are rated 75°C. What is the allowable ampacity after adjustment?',
    choices: ['55 A', '60 A', '65 A', '75 A'],
    correctIndex: 1,
    chapter: '3',
    section: 'Table 310.15(C)(1)',
    heading: 'Adjustment Factors',
    lookupTip:
      'Article 310. Start from the 90°C column of Table 310.16 because THHN is 90°C insulation, then apply Table 310.15(C)(1). The result cannot exceed the 75°C column when the terminals are 75°C (110.14(C)).',
    explanation:
      '6 AWG copper is 75 A in the 90°C column. Four through six current-carrying conductors use an 80% adjustment: 75 × 0.80 = 60 A. The 75°C column is 65 A, so 60 A governs. 55 A is the 60°C value, and 75 A forgets the adjustment.',
    formula: 'Allowable = Table 310.16 90°C ampacity × Table 310.15(C)(1) factor',
    steps: [
      'Table 310.16, 6 AWG copper, 90°C column = 75 A.',
      'Table 310.15(C)(1): 4 through 6 current-carrying conductors = 80%.',
      '75 × 0.80 = 60 A.',
      '75°C termination limit for 6 AWG is 65 A, which is higher than 60 A, so 60 A is the allowable ampacity.',
    ],
  }),
  q({
    id: 'm-ambient',
    type: 'math',
    article: '310',
    topic: 'Ambient correction',
    prompt:
      'Six current-carrying 8 AWG THHN copper conductors run through a 40°C attic. Terminals are 75°C. What is the corrected ampacity?',
    choices: ['40 A', '44 A', '50 A', '55 A'],
    correctIndex: 0,
    chapter: '3',
    section: 'Table 310.15(B)(1)',
    heading: 'Ambient Temperature Correction',
    lookupTip:
      'Table 310.15(B)(1) is the ambient correction table (90°C column, 36–40°C is 0.91). Also apply Table 310.15(C)(1) and start from Table 310.16.',
    explanation:
      '8 AWG THHN starts at 55 A in the 90°C column. Six current-carrying conductors are adjusted to 80%, and a 40°C ambient multiplies by 0.91. 55 × 0.80 × 0.91 = 40.04 A, taken as 40 A. Stopping after the 80% factor leaves the 44 A trap.',
    formula: 'Ampacity = 90°C table value × adjustment × ambient factor',
    steps: [
      'Table 310.16, 8 AWG copper, 90°C = 55 A.',
      'Six current-carrying conductors: Table 310.15(C)(1) = 80%.',
      '40°C is in the 36–40°C row. 90°C column of Table 310.15(B)(1) = 0.91.',
      '55 × 0.80 × 0.91 = 40.04 A, which is a 40 A allowable ampacity.',
      'The 75°C column for 8 AWG is 50 A, so the corrected 40 A still governs.',
    ],
  }),
  q({
    id: 'm-nm',
    type: 'math',
    article: '334',
    topic: 'NM ampacity',
    prompt:
      'Three 12/2 NM cables are bundled together, touching, and in contact with thermal insulation. Each cable has two current-carrying conductors. What is the final allowable ampacity of each 12 AWG conductor?',
    choices: ['15 A', '20 A', '24 A', '30 A'],
    correctIndex: 1,
    chapter: '3',
    section: '334.80',
    heading: 'Ampacity of NM Cable',
    lookupTip:
      'Article 334, section 334.80. The 90°C column of Table 310.16 is only the starting point for adjustment. The final value cannot exceed the 60°C column. Adjustment factors are Table 310.15(C)(1).',
    explanation:
      'More than two NM cables bundled in insulation are adjusted from the 90°C column. Three cables × two current-carrying conductors is six, which is an 80% factor: 30 A × 0.80 = 24 A. NM still cannot exceed the 60°C ampacity of 12 AWG, which is 20 A. 24 A is the number you get if you skip that ceiling.',
    formula: 'Final NM ampacity = min(90°C ampacity × adjustment, 60°C column)',
    steps: [
      '12 AWG copper, 90°C column of Table 310.16 = 30 A. This is the derating start for NM.',
      'Six current-carrying conductors: Table 310.15(C)(1) = 80%.',
      '30 × 0.80 = 24 A.',
      '334.80 caps the result at the 60°C column: 12 AWG = 20 A.',
      'Final allowable ampacity = 20 A. 240.4(D) also limits the overcurrent device on 12 AWG copper to 20 A.',
    ],
  }),
  q({
    id: 'm-dwelling',
    type: 'math',
    article: '220',
    topic: 'Dwelling load',
    prompt:
      'A dwelling has 2,000 square feet of floor area calculated under 2023 NEC 220.5(C). It has the two required small-appliance circuits and the required laundry circuit, and no other load in this step. What is the general lighting, small-appliance, and laundry demand after Table 220.45?',
    choices: ['4,500 VA', '5,625 VA', '7,875 VA', '10,500 VA'],
    correctIndex: 1,
    chapter: '2',
    section: 'Table 220.45',
    heading: 'General Lighting Demand Factors',
    lookupTip:
      'Do not stop at the old Table 220.42. In the 2023 book the dwelling demand factors are Table 220.45. The 3 VA unit load is 220.41, and the 1,500 VA circuits are 220.52. Floor area rules are 220.5(C).',
    explanation:
      'General lighting is 2,000 × 3 VA = 6,000 VA. Two small-appliance circuits and one laundry circuit add 4,500 VA, for 10,500 VA connected. Table 220.45 takes the first 3,000 VA at 100% and the rest at 35%: 3,000 + 7,500 × 0.35 = 5,625 VA. 10,500 VA forgets the demand factor.',
    formula: 'Demand = 3,000 + 0.35 × (lighting + small appliance + laundry − 3,000)',
    steps: [
      '220.41: 2,000 ft² × 3 VA = 6,000 VA.',
      '220.52(A): 2 × 1,500 VA = 3,000 VA. 220.52(B): laundry = 1,500 VA.',
      'Connected general load = 6,000 + 3,000 + 1,500 = 10,500 VA.',
      'Table 220.45: first 3,000 VA at 100% = 3,000 VA.',
      'Remainder 7,500 VA at 35% = 2,625 VA.',
      'Demand = 3,000 + 2,625 = 5,625 VA.',
    ],
  }),
  q({
    id: 'm-range-14',
    type: 'math',
    article: '220',
    topic: 'Range demand',
    prompt:
      'A dwelling has one household electric range rated 14 kW. Using Table 220.55, what demand load is used for the feeder calculation?',
    choices: ['8 kW', '8.8 kW', '12 kW', '14 kW'],
    correctIndex: 1,
    chapter: '2',
    section: 'Table 220.55',
    heading: 'Household Cooking Demand',
    lookupTip:
      'Article 220, Table 220.55, Column C, and Note 1. Column C for one appliance not over 12 kW is 8 kW. Note 1 adds 5% for each kW above 12, through 27 kW.',
    explanation:
      'One range not over 12 kW is 8 kW in Column C. This range is 2 kW over 12, and Note 1 increases Column C by 5% per kW: 8 × 1.10 = 8.8 kW. Using the full 14 kW nameplate is the optional-method idea, not Table 220.55.',
    formula: 'Demand = 8 kW × (1 + 0.05 × kW over 12)',
    steps: [
      'Table 220.55, Column C, one range not over 12 kW = 8 kW.',
      '14 − 12 = 2 kW over 12.',
      'Note 1: 2 × 5% = 10% increase.',
      '8 × 1.10 = 8.8 kW.',
    ],
  }),
  q({
    id: 'm-ranges',
    type: 'math',
    article: '220',
    topic: 'Range demand',
    prompt:
      'Five household ranges in a multifamily calculation are each rated 12 kW. What is the Table 220.55 demand?',
    choices: ['15 kW', '17 kW', '20 kW', '40 kW'],
    correctIndex: 2,
    chapter: '2',
    section: 'Table 220.55',
    heading: 'Household Cooking Demand',
    lookupTip:
      'Table 220.55, Column C, row for 5 appliances. The column tops out at 12 kW before Note 1. Memorize 1 = 8, 2 = 11, 3 = 14, 4 = 17, 5 = 20 kW.',
    explanation:
      'Column C for five appliances not over 12 kW is 20 kW. Note 1 does not apply because none of the ranges exceed 12 kW. 40 kW would be five times 8 kW, which double-counts the diversity the table already built in.',
    formula: 'Table 220.55, Column C, 5 appliances not over 12 kW = 20 kW',
    steps: [
      'All five ranges are 12 kW, so use Column C without the Note 1 increase.',
      'Column C: 1 → 8, 2 → 11, 3 → 14, 4 → 17, 5 → 20 kW.',
      'Demand = 20 kW.',
    ],
  }),
  q({
    id: 'm-wh',
    type: 'math',
    article: '422',
    topic: 'Water heater',
    prompt:
      'A storage water heater is rated 4,500 W at 240 V and holds less than 120 gallons. What is the minimum branch-circuit ampacity?',
    choices: ['18.8 A', '20 A', '23.4 A', '30 A'],
    correctIndex: 2,
    chapter: '4',
    section: '422.13',
    heading: 'Storage-Type Water Heaters',
    lookupTip:
      'Article 422, section 422.13, treats a storage heater of 120 gallons or less as a continuous load. Then apply 210.19(A)(1) and 210.20(A): size conductors and the overcurrent device at 125%. Standard device sizes are Table 240.6(A).',
    explanation:
      'Current is 4,500 / 240 = 18.75 A. Because 422.13 makes this a continuous load, the branch circuit is sized at 125%: 18.75 × 1.25 = 23.4 A. A 20 A circuit is too small. The smallest standard breaker not less than 23.4 A is 25 A, and 12 AWG copper cannot be protected above 20 A, so the practical conductor is 10 AWG.',
    formula: 'Minimum ampacity = (watts / volts) × 1.25',
    steps: [
      'I = 4,500 W / 240 V = 18.75 A.',
      '422.13: 120 gallons or less is a continuous load.',
      '210.19(A)(1): minimum ampacity = 18.75 × 1.25 = 23.4375 A, or 23.4 A.',
      'The smallest standard overcurrent device not below that value is 25 A (Table 240.6(A)).',
    ],
  }),
  q({
    id: 'm-motor-amp',
    type: 'math',
    article: '430',
    topic: 'Motor conductors',
    prompt:
      'A 10 hp, 230-volt, three-phase motor has a Table 430.250 full-load current of 28 A. What is the minimum ampacity of the branch-circuit conductors?',
    choices: ['28 A', '32 A', '35 A', '70 A'],
    correctIndex: 2,
    chapter: '4',
    section: '430.22',
    heading: 'Single Motor Conductor Ampacity',
    lookupTip:
      'Article 430. Get the full-load current from Table 430.250, not the nameplate (430.6(A)(1)). Then 430.22 requires 125% for a single continuous-duty motor.',
    explanation:
      'Conductors for one continuous-duty motor are 125% of the table full-load current. 28 × 1.25 = 35 A. The nameplate is for overload protection, not for this conductor size. 70 A is the maximum inverse-time breaker from Table 430.52, not the conductor ampacity.',
    formula: 'Conductor ampacity = 1.25 × Table 430.250 FLC',
    steps: [
      'Table 430.250: 10 hp, 230 V, three-phase = 28 A.',
      '430.6(A)(1): use the table value, not the nameplate, for conductors.',
      '430.22: 28 × 1.25 = 35 A minimum conductor ampacity.',
    ],
  }),
  q({
    id: 'm-motor-ocpd',
    type: 'math',
    article: '430',
    topic: 'Motor short-circuit protection',
    prompt:
      'The same 10 hp, 230-volt, three-phase motor has a table full-load current of 28 A. It is not a Design B energy-efficient motor. What is the maximum inverse-time circuit breaker for short-circuit and ground-fault protection?',
    choices: ['35 A', '40 A', '70 A', '80 A'],
    correctIndex: 2,
    chapter: '4',
    section: 'Table 430.52',
    heading: 'Motor Branch-Circuit Protective Device',
    lookupTip:
      'Table 430.52 is in Article 430, near 430.52. Inverse-time breaker column for a squirrel-cage motor is 250% of full-load current. Instantaneous-trip percentages are a different column.',
    explanation:
      'Table 430.52 permits an inverse-time breaker at 250% of motor full-load current. 28 × 2.50 = 70 A, which is already a standard size, so no next-size-up step is required. 35 A is only the conductor sizing value from 430.22.',
    formula: 'Max inverse-time breaker = 2.50 × Table FLC',
    steps: [
      'Table 430.250 FLC = 28 A.',
      'Table 430.52, inverse-time breaker, squirrel cage = 250%.',
      '28 × 2.50 = 70 A.',
      '70 A is a standard rating, so the maximum inverse-time breaker is 70 A.',
    ],
  }),
  q({
    id: 'm-overload',
    type: 'math',
    article: '430',
    topic: 'Motor overload',
    prompt:
      'A motor nameplate full-load current is 26 A and the marked service factor is 1.15. What is the maximum setting of a separate overload device?',
    choices: ['26 A', '29.9 A', '32.5 A', '35 A'],
    correctIndex: 2,
    chapter: '4',
    section: '430.32(A)(1)',
    heading: 'Separate Overload Device',
    lookupTip:
      'Article 430.32(A)(1). Use the nameplate full-load current here, not Table 430.250. Service factor 1.15 or greater, or a 40°C temperature rise, allows 125%. Other motors are limited to 115%.',
    explanation:
      'Overload protection is based on the nameplate. A service factor of 1.15 or more permits 125%: 26 × 1.25 = 32.5 A. 29.9 A is the 115% figure used for motors that do not have that service factor or temperature rise.',
    formula: 'Max overload = nameplate FLA × 1.25 (service factor 1.15 or greater)',
    steps: [
      'Use the nameplate current, 26 A, not the table full-load current (430.6(A)(2)).',
      'Service factor 1.15 qualifies for 125% under 430.32(A)(1).',
      '26 × 1.25 = 32.5 A maximum separate overload setting.',
    ],
  }),
  q({
    id: 'm-feeder',
    type: 'math',
    article: '430',
    topic: 'Several motors',
    prompt:
      'A 230-volt, three-phase feeder supplies three motors with Table 430.250 currents of 28 A (10 hp), 15.2 A (5 hp), and 9.6 A (3 hp). What minimum conductor ampacity does 430.24 require?',
    choices: ['52.8 A', '59.8 A', '66.0 A', '70.0 A'],
    correctIndex: 1,
    chapter: '4',
    section: '430.24',
    heading: 'Several Motors',
    lookupTip:
      'Section 430.24. Take 125% of the largest motor full-load current and 100% of the other motor currents. Table 430.250 supplies the currents: 10 hp = 28 A, 5 hp = 15.2 A, 3 hp = 9.6 A at 230 V three-phase.',
    explanation:
      'Only the largest motor gets the extra 25%. 1.25 × 28 + 15.2 + 9.6 = 59.8 A. Applying 125% to every motor is the 66 A trap.',
    formula: 'Ampacity = 1.25 × largest FLC + other FLCs',
    steps: [
      'Largest motor = 28 A. 28 × 1.25 = 35 A.',
      'Add the other table currents at 100%: 15.2 + 9.6 = 24.8 A.',
      '35 + 24.8 = 59.8 A minimum conductor ampacity.',
    ],
  }),
  q({
    id: 'm-xfmr-ocpd',
    type: 'math',
    article: '450',
    topic: 'Transformer OCPD',
    prompt:
      'A single-phase 25 kVA transformer has a 480-volt primary and primary current of 9 A or more. Only primary protection is provided. What is the maximum standard-size primary overcurrent device Table 450.3(B) permits?',
    choices: ['50 A', '60 A', '70 A', '80 A'],
    correctIndex: 2,
    chapter: '4',
    section: 'Table 450.3(B)',
    heading: 'Transformer Protection, 1000 Volts and Less',
    lookupTip:
      'Article 450, Table 450.3(B), primary-only column for currents of 9 A or more: 125%. Note 1 allows the next higher standard size when 125% does not land on a standard rating. Standard sizes are Table 240.6(A).',
    explanation:
      'Primary current is 25,000 / 480 = 52.08 A. Primary-only protection is limited to 125%, which is 65.1 A. That is not a standard rating, so Note 1 permits the next higher standard device, 70 A. A 60 A device does not exceed 125%, but it is not the maximum the table allows.',
    formula: 'I = VA / V; max OCPD = next standard size at or above 1.25 × I',
    steps: [
      'Primary current = 25,000 VA / 480 V = 52.08 A.',
      'Table 450.3(B), primary only, 9 A or more: 125%.',
      '52.08 × 1.25 = 65.1 A.',
      '65.1 A is not a standard size. Note 1 permits the next higher standard rating.',
      'Next standard size above 65.1 A is 70 A.',
    ],
  }),
  q({
    id: 'm-xfmr-flc',
    type: 'math',
    article: '450',
    topic: 'Transformer FLC',
    prompt:
      'A 45 kVA, three-phase transformer has a 208-volt secondary. What is the secondary full-load current? Use 1.732.',
    choices: ['54.1 A', '124.9 A', '187.5 A', '216.3 A'],
    correctIndex: 1,
    chapter: '4',
    section: '450.3(B)',
    heading: 'Transformer Full-Load Current',
    lookupTip:
      'Article 450, Table 450.3(B). The table percentages apply to the calculated primary and secondary currents. Three-phase current is VA / (volts × 1.732). 54.1 A is the primary current if the primary is 480 V.',
    explanation:
      'Secondary current is 45,000 / (208 × 1.732) = 124.9 A. 216.3 A forgets the square root of 3. 54.1 A is the 480-volt primary current of this same transformer, a common swap.',
    formula: 'I (3-phase) = VA / (E × 1.732)',
    steps: [
      'Secondary VA = 45,000. Secondary voltage = 208 V.',
      '208 × 1.732 = 360.256.',
      'I = 45,000 / 360.256 = 124.9 A.',
    ],
  }),
  q({
    id: 'm-dryers',
    type: 'math',
    article: '220',
    topic: 'Dryer demand',
    prompt:
      'Five household electric dryers are each 5,000 VA. What feeder demand does Table 220.54 require?',
    choices: ['15,000 VA', '20,000 VA', '21,250 VA', '25,000 VA'],
    correctIndex: 2,
    chapter: '2',
    section: 'Table 220.54',
    heading: 'Household Electric Clothes Dryers',
    lookupTip:
      'Article 220, section 220.54 and Table 220.54. Use 5,000 VA or the nameplate, whichever is larger, then the demand factor. Five dryers is 85%. One through four dryers stay at 100%.',
    explanation:
      'Each dryer is counted at 5,000 VA. Five dryers use an 85% demand factor: 25,000 × 0.85 = 21,250 VA. Four or fewer would have stayed at 100%, which is the 25,000 VA trap.',
    formula: 'Demand = number × 5,000 VA × Table 220.54 factor',
    steps: [
      '220.54: 5,000 VA each, since the nameplate is not larger.',
      'Connected load = 5 × 5,000 = 25,000 VA.',
      'Table 220.54: 5 dryers = 85%.',
      '25,000 × 0.85 = 21,250 VA.',
    ],
  }),
  q({
    id: 'm-appl',
    type: 'math',
    article: '220',
    topic: 'Appliance demand',
    prompt:
      'A dwelling feeder supplies four fastened-in-place appliances at 1,200 VA, 1,400 VA, 900 VA, and 1,100 VA. None is a range, dryer, space heater, or air conditioner. What demand does 220.53 allow?',
    choices: ['3,450 VA', '4,600 VA', '3,000 VA', '5,750 VA'],
    correctIndex: 0,
    chapter: '2',
    section: '220.53',
    heading: 'Appliance Load, Dwelling Unit',
    lookupTip:
      'Article 220.53. Four or more fastened-in-place appliances may take a 75% demand. Leave out ranges, dryers, space heating, and air conditioning; those have their own sections.',
    explanation:
      'The four nameplates add to 4,600 VA. With four or more appliances, 220.53 permits 75%: 4,600 × 0.75 = 3,450 VA. The full 4,600 VA is correct only when there are fewer than four appliances.',
    formula: 'Demand = 0.75 × sum of fastened-in-place nameplates',
    steps: [
      'Nameplates: 1,200 + 1,400 + 900 + 1,100 = 4,600 VA.',
      'Four appliances qualify for 220.53.',
      '4,600 × 0.75 = 3,450 VA.',
    ],
  }),
  q({
    id: 'm-evse',
    type: 'math',
    article: '220',
    topic: 'EVSE load',
    prompt:
      'An electric-vehicle charger has a nameplate of 5,000 VA. What load is used in the 2023 NEC service calculation?',
    choices: ['5,000 VA', '6,250 VA', '7,200 VA', '9,600 VA'],
    correctIndex: 2,
    chapter: '2',
    section: '220.57',
    heading: 'Electric Vehicle Supply Equipment Load',
    lookupTip:
      'New in the 2023 book: Article 220.57, in the feeder and service load part of Article 220. Use 7,200 VA or the nameplate, whichever is larger. EVSE is also a continuous load under 625.42.',
    explanation:
      'Section 220.57 sets a floor of 7,200 VA. The 5,000 VA nameplate is smaller, so the calculation uses 7,200 VA. A nameplate above 7,200 VA would be used instead. 6,250 VA is 125% of the nameplate and is not the 220.57 rule.',
    formula: 'EVSE load = the larger of 7,200 VA or the nameplate',
    steps: [
      'Nameplate = 5,000 VA.',
      '220.57 minimum = 7,200 VA.',
      '7,200 is larger than 5,000, so the load is 7,200 VA.',
    ],
  }),
  q({
    id: 'm-neutral',
    type: 'math',
    article: '220',
    topic: 'Range neutral',
    prompt:
      'One 12 kW household range has a Table 220.55 demand of 8 kW. What neutral load does 220.61(B) permit for that range?',
    choices: ['5,600 VA', '7,000 VA', '8,000 VA', '12,000 VA'],
    correctIndex: 0,
    chapter: '2',
    section: '220.61(B)',
    heading: 'Neutral Load, Cooking Equipment',
    lookupTip:
      'Article 220.61(B) is the further demand factor for the feeder neutral of ranges, ovens, counter cooking units, and dryers. Apply 70% to the Table 220.55 demand, not to the raw nameplate, for a range.',
    explanation:
      'The unbalanced neutral may be reduced to 70% of the range demand from Table 220.55. 8,000 × 0.70 = 5,600 VA. Using 70% of the 12 kW nameplate (8,400 VA) skips the table, and 8,000 VA skips the neutral reduction.',
    formula: 'Neutral = Table 220.55 demand × 0.70',
    steps: [
      'Table 220.55 demand for one 12 kW range = 8 kW = 8,000 VA.',
      '220.61(B) further demand factor = 70%.',
      '8,000 × 0.70 = 5,600 VA neutral load.',
    ],
  }),
  q({
    id: 'm-continuous',
    type: 'math',
    article: '210',
    topic: 'Continuous load',
    prompt:
      'A lighting branch circuit supplies a continuous load of 16 amperes and no noncontinuous load. What is the minimum rating of the branch-circuit overcurrent device?',
    choices: ['15 A', '16 A', '20 A', '25 A'],
    correctIndex: 2,
    chapter: '2',
    section: '210.20(A)',
    heading: 'Continuous and Noncontinuous Loads',
    lookupTip:
      'Article 210.20(A) for the overcurrent device and 210.19(A)(1) for the conductors. Continuous is defined in Article 100 as a load expected to run for 3 hours or more. Multiply that portion by 1.25.',
    explanation:
      'The overcurrent device must be at least 125% of the continuous load. 16 × 1.25 = 20 A, which is a standard size. A 15 A breaker is below both the load and the 125% rule.',
    formula: 'OCPD = 1.25 × continuous load + noncontinuous load',
    steps: [
      'Continuous load = 16 A. Noncontinuous load = 0.',
      '210.20(A): 16 × 1.25 = 20 A.',
      '20 A is a standard rating, so the minimum overcurrent device is 20 A.',
    ],
  }),
]
