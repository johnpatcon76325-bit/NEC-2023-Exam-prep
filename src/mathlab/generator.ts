import { createRng, freshSeed, pick, shuffle, type Rng } from '../wirelab/rng.ts'
import type { MathCategory, MathLabStats, MathProblem } from './types.ts'

export const MATH_BATCH_SIZE = 50
export const MATH_SET_SIZE = 3

const STD_OCPD = [15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 110, 125, 150, 175, 200, 225, 250, 300, 350, 400]

const CH9_TABLE8: Array<{ awg: string; cmil: number }> = [
  { awg: '14 AWG', cmil: 4110 },
  { awg: '12 AWG', cmil: 6530 },
  { awg: '10 AWG', cmil: 10380 },
  { awg: '8 AWG', cmil: 16510 },
  { awg: '6 AWG', cmil: 26240 },
  { awg: '4 AWG', cmil: 41740 },
  { awg: '3 AWG', cmil: 52620 },
  { awg: '2 AWG', cmil: 66360 },
  { awg: '1 AWG', cmil: 83690 },
  { awg: '1/0 AWG', cmil: 105600 },
  { awg: '2/0 AWG', cmil: 133100 },
  { awg: '3/0 AWG', cmil: 167800 },
  { awg: '4/0 AWG', cmil: 211600 },
]

const TABLE_310_16_CU: Array<{ awg: string; c60: number; c75: number; c90: number }> = [
  { awg: '12 AWG', c60: 20, c75: 25, c90: 30 },
  { awg: '10 AWG', c60: 30, c75: 35, c90: 40 },
  { awg: '8 AWG', c60: 40, c75: 50, c90: 55 },
  { awg: '6 AWG', c60: 55, c75: 65, c90: 75 },
  { awg: '4 AWG', c60: 70, c75: 85, c90: 95 },
  { awg: '3 AWG', c60: 85, c75: 100, c90: 115 },
  { awg: '2 AWG', c60: 95, c75: 115, c90: 130 },
  { awg: '1 AWG', c60: 110, c75: 130, c90: 145 },
  { awg: '1/0 AWG', c60: 125, c75: 150, c90: 170 },
]

const TABLE_430_250: Array<{ hp: string; v230: number; v460: number }> = [
  { hp: '3 hp', v230: 9.6, v460: 4.8 },
  { hp: '5 hp', v230: 15.2, v460: 7.6 },
  { hp: '7.5 hp', v230: 22, v460: 11 },
  { hp: '10 hp', v230: 28, v460: 14 },
  { hp: '15 hp', v230: 42, v460: 21 },
  { hp: '20 hp', v230: 54, v460: 27 },
  { hp: '25 hp', v230: 68, v460: 34 },
  { hp: '30 hp', v230: 80, v460: 40 },
  { hp: '40 hp', v230: 104, v460: 52 },
]

const DRYER_FACTORS: Record<number, number> = {
  4: 1.0,
  5: 0.85,
  6: 0.75,
  7: 0.65,
  8: 0.6,
  9: 0.55,
  10: 0.5,
}

const RANGE_COL_C: Record<number, number> = {
  1: 8,
  2: 11,
  3: 14,
  4: 17,
  5: 20,
  6: 21,
  7: 22,
  8: 23,
}

export function generateMathBatch(seed: number): MathProblem[] {
  const rng = createRng(seed)
  const items: MathProblem[] = []

  // 10 Ohm's Law, Power & Continuous Load problems
  items.push(
    makeOhmsCurrent(rng, `ml-${seed}-op-0`, 0),
    makeOhmsCurrent(rng, `ml-${seed}-op-1`, 1),
    makeThreePhaseCurrent(rng, `ml-${seed}-op-2`, 0),
    makeThreePhaseCurrent(rng, `ml-${seed}-op-3`, 1),
    makeContinuousOcpd(rng, `ml-${seed}-op-4`, 0),
    makeContinuousOcpd(rng, `ml-${seed}-op-5`, 1),
    makeContinuousOcpd(rng, `ml-${seed}-op-6`, 2),
    makeWaterHeater(rng, `ml-${seed}-op-7`, 0),
    makeWaterHeater(rng, `ml-${seed}-op-8`, 1),
    makePowerLoss(rng, `ml-${seed}-op-9`),
  )

  // 10 Voltage Drop & Wire Sizing problems
  items.push(
    makeVdSinglePhase(rng, `ml-${seed}-vd-0`, 0),
    makeVdSinglePhase(rng, `ml-${seed}-vd-1`, 1),
    makeVdSinglePhase(rng, `ml-${seed}-vd-2`, 2),
    makeVdThreePhase(rng, `ml-${seed}-vd-3`, 0),
    makeVdThreePhase(rng, `ml-${seed}-vd-4`, 1),
    makeVdThreePhase(rng, `ml-${seed}-vd-5`, 2),
    makeVdWireSize(rng, `ml-${seed}-vd-6`, false, 0),
    makeVdWireSize(rng, `ml-${seed}-vd-7`, false, 1),
    makeVdWireSize(rng, `ml-${seed}-vd-8`, true, 0),
    makeVdWireSize(rng, `ml-${seed}-vd-9`, true, 1),
  )

  // 10 Box Fill & Ampacity Derating problems
  items.push(
    makeBoxFillVolume(rng, `ml-${seed}-ba-0`, 0),
    makeBoxFillVolume(rng, `ml-${seed}-ba-1`, 1),
    makeBoxFillRemaining(rng, `ml-${seed}-ba-2`, 0),
    makeBoxFillRemaining(rng, `ml-${seed}-ba-3`, 1),
    makeAmpacityAdjustment(rng, `ml-${seed}-ba-4`, 0),
    makeAmpacityAdjustment(rng, `ml-${seed}-ba-5`, 1),
    makeAmbientAndAdj(rng, `ml-${seed}-ba-6`, 0),
    makeAmbientAndAdj(rng, `ml-${seed}-ba-7`, 1),
    makeNmBundled(rng, `ml-${seed}-ba-8`, 0),
    makeNmBundled(rng, `ml-${seed}-ba-9`, 1),
  )

  // 10 Dwelling & Feeder Demand problems
  items.push(
    makeDwellingLighting(rng, `ml-${seed}-dd-0`, 0),
    makeDwellingLighting(rng, `ml-${seed}-dd-1`, 1),
    makeRangeOver12(rng, `ml-${seed}-dd-2`, 0),
    makeRangeOver12(rng, `ml-${seed}-dd-3`, 1),
    makeMultiRanges(rng, `ml-${seed}-dd-4`),
    makeDryerDemand(rng, `ml-${seed}-dd-5`, 0),
    makeDryerDemand(rng, `ml-${seed}-dd-6`, 1),
    makeApplianceDemand(rng, `ml-${seed}-dd-7`),
    makeEvseLoad(rng, `ml-${seed}-dd-8`),
    makeRangeNeutral(rng, `ml-${seed}-dd-9`),
  )

  // 10 Motors & Transformers problems
  items.push(
    makeSingleMotorWire(rng, `ml-${seed}-mt-0`, 0),
    makeSingleMotorWire(rng, `ml-${seed}-mt-1`, 1),
    makeMotorBreaker(rng, `ml-${seed}-mt-2`, 0),
    makeMotorBreaker(rng, `ml-${seed}-mt-3`, 1),
    makeSeveralMotors(rng, `ml-${seed}-mt-4`, 0),
    makeSeveralMotors(rng, `ml-${seed}-mt-5`, 1),
    makeMotorOverload(rng, `ml-${seed}-mt-6`, 0),
    makeMotorOverload(rng, `ml-${seed}-mt-7`, 1),
    makeTransformerOcpd(rng, `ml-${seed}-mt-8`, false),
    makeTransformerOcpd(rng, `ml-${seed}-mt-9`, true),
  )

  return shuffle(rng, items)
}

export interface DrawnMathSet {
  problems: MathProblem[]
  nextStats: MathLabStats
  cycledFreshBatch: boolean
}

export function drawMathSet(
  stats: MathLabStats,
  category?: MathCategory,
  nextBatchSeed = freshSeed(),
): DrawnMathSet {
  if (category) {
    const topicBatch = generateMathBatch(nextBatchSeed).filter((item) => item.category === category)
    return {
      problems: topicBatch.slice(0, MATH_SET_SIZE),
      nextStats: stats,
      cycledFreshBatch: false,
    }
  }

  let currentSeed = stats.batchSeed
  let batch = generateMathBatch(currentSeed)
  let byId = new Map(batch.map((item) => [item.id, item]))
  let queue = stats.queue.filter((id) => byId.has(id))
  let completedInCycle = stats.completedInCycle
  let cyclesCompleted = stats.cyclesCompleted
  let cycledFreshBatch = false

  if (queue.length === 0) {
    queue = batch.map((item) => item.id)
    completedInCycle = 0
  }

  const chosen: MathProblem[] = []
  while (chosen.length < MATH_SET_SIZE) {
    if (queue.length === 0) {
      cyclesCompleted += 1
      currentSeed = nextBatchSeed === currentSeed ? currentSeed + 1 : nextBatchSeed
      batch = generateMathBatch(currentSeed)
      byId = new Map(batch.map((item) => [item.id, item]))
      queue = batch.map((item) => item.id)
      completedInCycle = 0
      cycledFreshBatch = true
    }
    const id = queue.shift()
    if (!id) break
    const problem = byId.get(id)
    if (problem && !chosen.some((entry) => entry.id === problem.id)) {
      chosen.push(problem)
      completedInCycle += 1
    }
  }

  return {
    problems: chosen,
    cycledFreshBatch,
    nextStats: {
      ...stats,
      batchSeed: currentSeed,
      queue,
      completedInCycle,
      cyclesCompleted,
    },
  }
}

export function recordMathSession(stats: MathLabStats, score: number, total: number): MathLabStats {
  return {
    ...stats,
    sessionsCompleted: stats.sessionsCompleted + 1,
    totalAnswered: stats.totalAnswered + total,
    totalCorrect: stats.totalCorrect + score,
    lastScore: score,
    lastTotal: total,
  }
}

// ---------------------------------------------------------------------------
// Category 1: Ohm's Law, Power & Continuous Loads
// ---------------------------------------------------------------------------

function makeOhmsCurrent(rng: Rng, id: string, variant: number): MathProblem {
  const configs = [
    { volts: 240, ohms: 12 },
    { volts: 240, ohms: 16 },
    { volts: 240, ohms: 15 },
    { volts: 208, ohms: 13 },
    { volts: 277, ohms: 20 },
    { volts: 480, ohms: 24 },
  ]
  const base = configs[(variant * 3 + Math.floor(rng() * 3)) % configs.length]!
  const amps = round(base.volts / base.ohms, 2)
  const watts = round(base.volts * amps, 0)
  const { choices, correctIndex } = makeChoices(
    fmtUnit(amps, 'A'),
    [
      fmtUnit(round(amps * 1.25, 2), 'A'),
      fmtUnit(round(amps / 2, 2), 'A'),
      fmtUnit(round(amps * 1.5, 2), 'A'),
      fmtUnit(round(amps + 4, 2), 'A'),
    ],
    rng,
  )

  return {
    id,
    category: 'ohms-power',
    articleLabel: 'Article 220',
    topic: 'Ohm’s law',
    prompt: `A ${base.volts}-volt resistive heating element measures ${base.ohms} ohms. What actual current does it draw at nominal voltage?`,
    choices,
    correctIndex,
    citation: {
      chapter: '2',
      article: '220',
      section: '220.5(A)',
      heading: 'Calculation Voltages',
      lookupTip: 'Section 220.5(A) sets nominal system voltages (120, 208, 240, 277, 480 V). Use I = E / R for actual operating current.',
    },
    formula: 'I = E / R',
    steps: [
      `Nominal voltage E = ${base.volts} V (220.5(A)); resistance R = ${base.ohms} Ω.`,
      `I = ${base.volts} / ${base.ohms} = ${fmtNum(amps)} A.`,
      `Power check: P = ${base.volts} × ${fmtNum(amps)} = ${watts.toLocaleString('en-US')} W.`,
    ],
    explanation: `Current equals voltage divided by resistance: ${base.volts} ÷ ${base.ohms} = ${fmtNum(amps)} A. Do not apply a 125% breaker sizing factor when asked only for actual load current.`,
    examTrap: 'Applying the 125% continuous-load multiplier when the question only asks for actual load current.',
  }
}

function makeThreePhaseCurrent(rng: Rng, id: string, variant: number): MathProblem {
  const voltages = variant === 0 ? [208, 480] : [480, 208]
  const volts = pick(rng, voltages)
  const kva = pick(rng, [18, 24, 30, 36, 45, 60, 75])
  const va = kva * 1000
  const amps = round(va / (volts * 1.732), 1)
  const singlePhaseTrap = round(va / volts, 1)
  const wrongVolt = volts === 208 ? 480 : 208
  const wrongVoltTrap = round(va / (wrongVolt * 1.732), 1)
  const { choices, correctIndex } = makeChoices(
    fmtUnit(amps, 'A'),
    [
      fmtUnit(singlePhaseTrap, 'A'),
      fmtUnit(wrongVoltTrap, 'A'),
      fmtUnit(round(amps * 1.25, 1), 'A'),
      fmtUnit(round(amps * 0.8, 1), 'A'),
    ],
    rng,
  )

  return {
    id,
    category: 'ohms-power',
    articleLabel: 'Article 220',
    topic: '3-phase current',
    prompt: `A balanced ${kva} kVA, three-phase feeder operates at ${volts} volts line-to-line. What is the full-load line current? (Use √3 = 1.732.)`,
    choices,
    correctIndex,
    citation: {
      chapter: '2',
      article: '220',
      section: '220.5(A)',
      heading: 'Three-Phase Line Current',
      lookupTip: 'On 3-phase systems (208V or 480V), divide total volt-amperes by (E × 1.732) to find line current.',
    },
    formula: 'I (3Φ) = VA / (E × 1.732)',
    steps: [
      `Convert kVA to VA: ${kva} kVA × 1,000 = ${va.toLocaleString('en-US')} VA.`,
      `Denominator: ${volts} × 1.732 = ${round(volts * 1.732, 2)}.`,
      `I = ${va.toLocaleString('en-US')} / ${round(volts * 1.732, 2)} = ${fmtNum(amps)} A.`,
    ],
    explanation: `Three-phase line current is VA ÷ (E × 1.732) = ${fmtNum(amps)} A. Forgetting √3 gives the single-phase trap of ${fmtNum(singlePhaseTrap)} A.`,
    examTrap: 'Dividing VA by voltage alone and forgetting the √3 (1.732) three-phase factor.',
  }
}

function makeContinuousOcpd(rng: Rng, id: string, variant: number): MathProblem {
  const contPool = [12, 14, 16, 18, 22, 26, 30, 34]
  const nonContPool = [0, 4, 6, 8, 10]
  const cont = contPool[(variant * 2 + Math.floor(rng() * 4)) % contPool.length]!
  const nonCont = pick(rng, nonContPool)
  const required = round(cont * 1.25 + nonCont, 2)
  const breaker = nextStandardOcpd(required)
  const all125Trap = nextStandardOcpd((cont + nonCont) * 1.25)
  const rawSumBreaker = nextStandardOcpd(cont + nonCont)
  const idx = STD_OCPD.indexOf(breaker)
  const lower = STD_OCPD[Math.max(0, idx - 1)]!
  const higher = STD_OCPD[Math.min(STD_OCPD.length - 1, idx + 1)]!

  const { choices, correctIndex } = makeChoices(
    `${breaker} A`,
    [`${rawSumBreaker} A`, `${all125Trap} A`, `${lower} A`, `${higher} A`],
    rng,
  )

  return {
    id,
    category: 'ohms-power',
    articleLabel: 'Article 210',
    topic: 'Continuous load OCPD',
    prompt:
      nonCont === 0
        ? `A commercial lighting branch circuit supplies a continuous load of ${cont} A (and no noncontinuous load). What is the minimum standard overcurrent device rating under 210.20(A)?`
        : `A branch circuit carries ${cont} A of continuous lighting load plus ${nonCont} A of noncontinuous load. What is the minimum standard overcurrent device rating under 210.20(A)?`,
    choices,
    correctIndex,
    citation: {
      chapter: '2',
      article: '210',
      section: '210.20(A)',
      heading: 'Continuous and Noncontinuous Loads',
      lookupTip: '210.20(A): Size the OCPD for 125% of continuous load + 100% of noncontinuous load, then pick the smallest standard rating from Table 240.6(A).',
    },
    formula: 'Min OCPD = 1.25 × Continuous + 1.00 × Noncontinuous → Table 240.6(A)',
    steps: [
      `Continuous portion: ${cont} A × 1.25 = ${round(cont * 1.25, 2)} A.`,
      `Add noncontinuous portion: ${round(cont * 1.25, 2)} + ${nonCont} = ${fmtNum(required)} A.`,
      `Smallest standard OCPD in Table 240.6(A) ≥ ${fmtNum(required)} A is ${breaker} A.`,
    ],
    explanation: `Under 210.20(A), the overcurrent device must be at least 125% of the continuous load plus 100% of the noncontinuous load (${fmtNum(required)} A), giving a minimum standard rating of ${breaker} A.`,
    examTrap: 'Skipping the 125% multiplier or applying 125% to the noncontinuous portion as well.',
  }
}

function makeWaterHeater(rng: Rng, id: string, variant: number): MathProblem {
  const wattsPool = [3500, 4000, 4500, 5000, 5500, 6000]
  const watts = wattsPool[(variant * 3 + Math.floor(rng() * 3)) % wattsPool.length]!
  const volts = pick(rng, [240, 208])
  const baseAmps = round(watts / volts, 2)
  const minAmp = round((watts / volts) * 1.25, 1)
  const { choices, correctIndex } = makeChoices(
    fmtUnit(minAmp, 'A'),
    [
      fmtUnit(round(baseAmps, 1), 'A'),
      fmtUnit(round(minAmp * 1.25, 1), 'A'),
      fmtUnit(round(watts / 120, 1), 'A'),
      fmtUnit(nextStandardOcpd(minAmp), 'A'),
    ],
    rng,
  )

  return {
    id,
    category: 'ohms-power',
    articleLabel: 'Article 422',
    topic: 'Water heater ampacity',
    prompt: `An 80-gallon storage-type electric water heater is rated ${watts.toLocaleString('en-US')} W at ${volts} V. Under 422.13 and 210.19(A)(1), what is the minimum branch-circuit ampacity?`,
    choices,
    correctIndex,
    citation: {
      chapter: '4',
      article: '422',
      section: '422.13',
      heading: 'Storage-Type Water Heaters',
      lookupTip: 'Section 422.13 requires fixed storage water heaters with capacity of 120 gallons or less to be treated as continuous loads (125%).',
    },
    formula: 'Min Ampacity = (Watts / Volts) × 1.25',
    steps: [
      `Operating current: ${watts.toLocaleString('en-US')} W / ${volts} V = ${fmtNum(baseAmps)} A.`,
      'Capacity ≤ 120 gal → continuous load under 422.13.',
      `Minimum branch-circuit ampacity: ${fmtNum(baseAmps)} × 1.25 = ${fmtNum(minAmp)} A.`,
    ],
    explanation: `Because the tank is 120 gallons or less, 422.13 classifies it as a continuous load. (${watts.toLocaleString('en-US')} / ${volts}) × 1.25 = ${fmtNum(minAmp)} A.`,
    examTrap: 'Stopping at nameplate current (W / V) and forgetting the mandatory 125% rule in 422.13.',
  }
}

function makePowerLoss(rng: Rng, id: string): MathProblem {
  const amps = pick(rng, [15, 20, 25, 30, 40])
  const res = pick(rng, [0.25, 0.4, 0.5, 0.6, 0.8])
  const loss = round(amps * amps * res, 1)
  const { choices, correctIndex } = makeChoices(
    fmtUnit(loss, 'W'),
    [
      fmtUnit(round(amps * res, 1), 'W'),
      fmtUnit(round(loss * 2, 1), 'W'),
      fmtUnit(round(loss / 2, 1), 'W'),
      fmtUnit(round(amps * amps / res, 1), 'W'),
    ],
    rng,
  )

  return {
    id,
    category: 'ohms-power',
    articleLabel: 'Article 220',
    topic: 'Conductor power loss',
    prompt: `A branch circuit carries ${amps} A through conductors with a total round-trip resistance of ${res} ohms. How many watts of heat are lost in the conductors?`,
    choices,
    correctIndex,
    citation: {
      chapter: '2',
      article: '220',
      section: '220.5(A)',
      heading: 'Power Loss (I²R)',
      lookupTip: 'Conductor heat loss uses P = I² × R. Square the current first before multiplying by total resistance.',
    },
    formula: 'P = I² × R',
    steps: [
      `Square the current: ${amps}² = ${amps * amps}.`,
      `Multiply by total resistance: ${amps * amps} × ${res} = ${fmtNum(loss)} W.`,
    ],
    explanation: `Conductor heat loss equals I² × R = ${amps}² × ${res} = ${fmtNum(loss)} W. Multiplying I × R alone gives voltage drop (${round(amps * res, 1)} V), not watts.`,
    examTrap: 'Computing E = I × R instead of squaring current in P = I² × R.',
  }
}

// ---------------------------------------------------------------------------
// Category 2: Voltage Drop (1Φ & 3Φ) & Wire Sizing
// ---------------------------------------------------------------------------

function makeVdSinglePhase(rng: Rng, id: string, variant: number): MathProblem {
  const wirePool = [CH9_TABLE8[1]!, CH9_TABLE8[2]!, CH9_TABLE8[3]!, CH9_TABLE8[4]!] // #12, #10, #8, #6
  const wire = wirePool[(variant + Math.floor(rng() * 2)) % wirePool.length]!
  const isAl = variant === 2
  const K = isAl ? 21.2 : 12.9
  const mat = isAl ? 'aluminum' : 'copper'
  const volts = pick(rng, [120, 240])
  const amps = pick(rng, [16, 20, 24, 30, 35])
  const dist = pick(rng, [60, 75, 90, 110, 125, 150])
  const vd = round((2 * K * amps * dist) / wire.cmil, 2)
  const noTwoTrap = round((K * amps * dist) / wire.cmil, 2)
  const threePhaseTrap = round((1.732 * K * amps * dist) / wire.cmil, 2)
  const wrongKTrap = round((2 * (isAl ? 12.9 : 21.2) * amps * dist) / wire.cmil, 2)
  const pct = round((vd / volts) * 100, 2)

  const { choices, correctIndex } = makeChoices(
    fmtUnit(vd, 'V'),
    [fmtUnit(noTwoTrap, 'V'), fmtUnit(threePhaseTrap, 'V'), fmtUnit(wrongKTrap, 'V'), fmtUnit(round(vd * 1.5, 2), 'V')],
    rng,
  )

  return {
    id,
    category: 'voltage-drop',
    articleLabel: 'Article 210',
    topic: '1-phase voltage drop',
    prompt: `A ${volts}-volt, single-phase circuit carries ${amps} A for ${dist} feet one way on ${wire.awg} ${mat} (${wire.cmil.toLocaleString('en-US')} cmil, K = ${K}). What is the voltage drop?`,
    choices,
    correctIndex,
    citation: {
      chapter: '2',
      article: '210',
      section: '210.19(A) Informational Note No. 4',
      heading: 'Branch-Circuit Voltage Drop',
      lookupTip: '210.19(A) IN 4 recommends ≤3% branch-circuit drop. Use VD = 2 × K × I × D / cmil with circular mils from Chapter 9, Table 8.',
    },
    formula: 'VD = (2 × K × I × D) / cmil',
    steps: [
      `K = ${K} (${mat}), I = ${amps} A, D = ${dist} ft one way, cmil = ${wire.cmil.toLocaleString('en-US')}.`,
      `Numerator = 2 × ${K} × ${amps} × ${dist} = ${round(2 * K * amps * dist, 1).toLocaleString('en-US')}.`,
      `VD = ${round(2 * K * amps * dist, 1).toLocaleString('en-US')} / ${wire.cmil.toLocaleString('en-US')} = ${fmtNum(vd)} V (${pct}% of ${volts} V).`,
    ],
    explanation: `Single-phase voltage drop includes the return path (multiplier 2): VD = ${fmtNum(vd)} V (${pct}% of ${volts} V). Dropping the 2 cuts the answer in half (${fmtNum(noTwoTrap)} V).`,
    examTrap: 'Forgetting the round-trip factor of 2 or accidentally using 1.732 on a single-phase circuit.',
  }
}

function makeVdThreePhase(rng: Rng, id: string, variant: number): MathProblem {
  const wirePool = [CH9_TABLE8[4]!, CH9_TABLE8[5]!, CH9_TABLE8[6]!, CH9_TABLE8[7]!] // #6, #4, #3, #2
  const wire = wirePool[(variant + Math.floor(rng() * 2)) % wirePool.length]!
  const isAl = variant === 2
  const K = isAl ? 21.2 : 12.9
  const mat = isAl ? 'aluminum' : 'copper'
  const volts = pick(rng, [208, 480])
  const amps = pick(rng, [45, 55, 65, 80, 95])
  const dist = pick(rng, [100, 125, 150, 180, 200])
  const vd = round((1.732 * K * amps * dist) / wire.cmil, 2)
  const singlePhaseTrap = round((2 * K * amps * dist) / wire.cmil, 2)
  const noFactorTrap = round((K * amps * dist) / wire.cmil, 2)
  const wrongKTrap = round((1.732 * (isAl ? 12.9 : 21.2) * amps * dist) / wire.cmil, 2)
  const pct = round((vd / volts) * 100, 2)

  const { choices, correctIndex } = makeChoices(
    fmtUnit(vd, 'V'),
    [fmtUnit(singlePhaseTrap, 'V'), fmtUnit(noFactorTrap, 'V'), fmtUnit(wrongKTrap, 'V'), fmtUnit(round(vd * 2, 2), 'V')],
    rng,
  )

  return {
    id,
    category: 'voltage-drop',
    articleLabel: 'Article 215',
    topic: '3-phase voltage drop',
    prompt: `A ${volts}-volt, three-phase feeder carries ${amps} A for ${dist} feet one way on ${wire.awg} ${mat} (${wire.cmil.toLocaleString('en-US')} cmil, K = ${K}). What is the voltage drop?`,
    choices,
    correctIndex,
    citation: {
      chapter: '2',
      article: '215',
      section: '215.2(A)(1) Informational Note No. 2',
      heading: 'Feeder Voltage Drop',
      lookupTip: '215.2(A)(1) IN 2 recommends ≤3% feeder drop. Replace the single-phase 2 with 1.732 for three-phase circuits.',
    },
    formula: 'VD = (1.732 × K × I × D) / cmil',
    steps: [
      `K = ${K} (${mat}), I = ${amps} A, D = ${dist} ft, cmil = ${wire.cmil.toLocaleString('en-US')}.`,
      `Numerator = 1.732 × ${K} × ${amps} × ${dist} = ${round(1.732 * K * amps * dist, 1).toLocaleString('en-US')}.`,
      `VD = ${round(1.732 * K * amps * dist, 1).toLocaleString('en-US')} / ${wire.cmil.toLocaleString('en-US')} = ${fmtNum(vd)} V (${pct}% of ${volts} V).`,
    ],
    explanation: `Three-phase voltage drop uses 1.732 instead of 2, giving ${fmtNum(vd)} V (${pct}%). Using 2 produces the common single-phase trap (${fmtNum(singlePhaseTrap)} V).`,
    examTrap: 'Using the single-phase factor of 2 instead of √3 (1.732) on a three-phase feeder.',
  }
}

function makeVdWireSize(rng: Rng, id: string, threePhase: boolean, variant: number): MathProblem {
  const volts = threePhase ? pick(rng, [208, 480]) : pick(rng, [120, 240])
  const maxVd = round(volts * 0.03, 2)
  const amps = threePhase ? pick(rng, [50, 65, 80, 100]) : pick(rng, [20, 30, 40, 50])
  const dist = threePhase ? pick(rng, [125, 160, 200, 240]) : pick(rng, [85, 110, 140, 175])
  const K = variant === 1 ? 21.2 : 12.9
  const mat = variant === 1 ? 'aluminum' : 'copper'
  const factor = threePhase ? 1.732 : 2
  const reqCmil = round((factor * K * amps * dist) / maxVd, 0)
  const pickedIdx = Math.max(
    1,
    Math.min(
      CH9_TABLE8.length - 2,
      CH9_TABLE8.findIndex((entry) => entry.cmil >= reqCmil),
    ),
  )
  const answer = CH9_TABLE8[pickedIdx]!
  const oneSmaller = CH9_TABLE8[Math.max(0, pickedIdx - 1)]!
  const oneLarger = CH9_TABLE8[Math.min(CH9_TABLE8.length - 1, pickedIdx + 1)]!
  const twoSmaller = CH9_TABLE8[Math.max(0, pickedIdx - 2)]!
  const twoLarger = CH9_TABLE8[Math.min(CH9_TABLE8.length - 1, pickedIdx + 2)]!

  const { choices, correctIndex } = makeChoices(
    answer.awg,
    [oneSmaller.awg, oneLarger.awg, twoSmaller.awg, twoLarger.awg],
    rng,
  )

  return {
    id,
    category: 'voltage-drop',
    articleLabel: 'Chapter 9',
    topic: threePhase ? '3-phase wire sizing (VD)' : '1-phase wire sizing (VD)',
    prompt: `A ${volts}-volt, ${threePhase ? 'three-phase' : 'single-phase'} circuit carries ${amps} A for ${dist} feet one way using ${mat} (K = ${K}). What is the smallest conductor from Chapter 9, Table 8 that keeps voltage drop at or below 3%?`,
    choices,
    correctIndex,
    citation: {
      chapter: '9',
      article: 'Table 8',
      section: 'Chapter 9, Table 8',
      heading: 'Conductor Properties (Circular Mils)',
      lookupTip: 'First find 3% of system voltage, solve cmil = (2 or 1.732) × K × I × D / VD, then move UP to the next available wire size in Chapter 9, Table 8.',
    },
    formula: threePhase ? 'cmil = (1.732 × K × I × D) / (0.03 × E)' : 'cmil = (2 × K × I × D) / (0.03 × E)',
    steps: [
      `Maximum 3% voltage drop: ${volts} V × 0.03 = ${fmtNum(maxVd)} V.`,
      `Required cmil = (${factor} × ${K} × ${amps} × ${dist}) / ${fmtNum(maxVd)} = ${reqCmil.toLocaleString('en-US')} cmil.`,
      `Chapter 9, Table 8: ${oneSmaller.awg} (${oneSmaller.cmil.toLocaleString('en-US')} cmil) is too small; next size up is ${answer.awg} (${answer.cmil.toLocaleString('en-US')} cmil).`,
    ],
    explanation: `Keeping voltage drop ≤ ${fmtNum(maxVd)} V requires at least ${reqCmil.toLocaleString('en-US')} cmil. Per Chapter 9, Table 8, ${answer.awg} (${answer.cmil.toLocaleString('en-US')} cmil) is the smallest conductor that qualifies.`,
    examTrap: 'Rounding DOWN to the closest wire size instead of stepping UP to a conductor with at least the calculated circular mils.',
  }
}

// ---------------------------------------------------------------------------
// Category 3: Box Fill & Ampacity Derating
// ---------------------------------------------------------------------------

function makeBoxFillVolume(rng: Rng, id: string, variant: number): MathProblem {
  const specs = [
    { awg: '14 AWG', vol: 2.0 },
    { awg: '12 AWG', vol: 2.25 },
    { awg: '10 AWG', vol: 2.5 },
  ]
  const spec = specs[(variant + Math.floor(rng() * 2)) % specs.length]!
  const conds = pick(rng, [4, 5, 6, 7])
  const egcs = pick(rng, [2, 3, 4])
  const clamps = pick(rng, [1, 2])
  const yokes = pick(rng, [1, 2])
  const allowances = conds + 1 + 1 + yokes * 2
  const minVol = round(allowances * spec.vol, 2)
  const yokeOnceTrap = round((conds + 1 + 1 + yokes) * spec.vol, 2)
  const allEgcTrap = round((conds + egcs + 1 + yokes * 2) * spec.vol, 2)
  const noClampTrap = round((conds + 1 + yokes * 2) * spec.vol, 2)

  const { choices, correctIndex } = makeChoices(
    `${minVol.toFixed(2)} in³`,
    [
      `${yokeOnceTrap.toFixed(2)} in³`,
      `${allEgcTrap.toFixed(2)} in³`,
      `${noClampTrap.toFixed(2)} in³`,
      `${round(minVol + spec.vol, 2).toFixed(2)} in³`,
    ],
    rng,
  )

  return {
    id,
    category: 'box-ampacity',
    articleLabel: 'Article 314',
    topic: 'Box fill volume',
    prompt: `A wall box contains ${conds} ${spec.awg} current-carrying conductors, ${egcs} ${spec.awg} equipment grounding conductors, ${clamps === 1 ? 'one internal cable clamp' : 'two internal cable clamps'}, and ${yokes === 1 ? 'one duplex receptacle' : 'two single-gang devices (a switch and a receptacle)'}. What minimum box volume does 314.16(B) require?`,
    choices,
    correctIndex,
    citation: {
      chapter: '3',
      article: '314',
      section: '314.16(B)',
      heading: 'Box Fill Calculations',
      lookupTip: 'Table 314.16(B): #14=2.00, #12=2.25, #10=2.50 in³. Count all clamps once (B)(2), each yoke twice (B)(4), and up to four EGCs once (B)(5).',
    },
    formula: `Volume = (Conductors + 1 EGC + 1 Clamp + 2 × Yokes) × ${spec.vol.toFixed(2)} in³`,
    steps: [
      `Circuit conductors: ${conds}.`,
      `All ${egcs} EGCs together count as 1 allowance (314.16(B)(5)).`,
      `All internal clamps together count as 1 allowance (314.16(B)(2)).`,
      `${yokes} device yoke(s) × 2 = ${yokes * 2} allowances (314.16(B)(4)).`,
      `Total = ${allowances} × ${spec.vol.toFixed(2)} in³ = ${minVol.toFixed(2)} in³.`,
    ],
    explanation: `${conds} conductors + 1 EGC allowance + 1 clamp allowance + ${yokes * 2} yoke allowances = ${allowances} allowances × ${spec.vol.toFixed(2)} in³ = ${minVol.toFixed(2)} in³.`,
    examTrap: 'Counting every equipment ground individually or counting each device yoke as 1 instead of 2.',
  }
}

function makeBoxFillRemaining(rng: Rng, id: string, variant: number): MathProblem {
  const boxes = [
    { name: '4 × 1-1/2 in. square box', vol: 21.0 },
    { name: '4 × 2-1/8 in. square box', vol: 30.3 },
    { name: '4-11/16 × 2-1/8 in. square box', vol: 42.0 },
  ]
  const box = boxes[(variant + Math.floor(rng() * 2)) % boxes.length]!
  const spec = variant === 0 ? { awg: '14 AWG', vol: 2.0 } : { awg: '12 AWG', vol: 2.25 }
  const existingConds = pick(rng, [4, 5, 6])
  const usedAllowances = existingConds + 1 + 1 + 2
  const usedVol = round(usedAllowances * spec.vol, 2)
  const remainingVol = round(box.vol - usedVol, 2)
  const additional = Math.max(1, Math.floor(remainingVol / spec.vol))

  const { choices, correctIndex } = makeChoices(
    `${additional}`,
    [`${additional + 1}`, `${additional + 2}`, `${Math.max(0, additional - 1)}`, `${additional + 3}`],
    rng,
  )

  return {
    id,
    category: 'box-ampacity',
    articleLabel: 'Article 314',
    topic: 'Additional box conductors',
    prompt: `A ${box.name} (${box.vol.toFixed(1)} in³ per Table 314.16(A)) already holds ${existingConds} ${spec.awg} circuit conductors, two ${spec.awg} equipment grounds, one internal clamp, and one receptacle yoke. How many additional ${spec.awg} conductors may be added?`,
    choices,
    correctIndex,
    citation: {
      chapter: '3',
      article: '314',
      section: '314.16(A) & (B)',
      heading: 'Standard Box Volumes & Fill',
      lookupTip: 'Subtract existing allowances × Table 314.16(B) from the box volume, divide by the conductor volume, and ALWAYS round down.',
    },
    formula: `Additional = floor((${box.vol.toFixed(1)} − Used Volume) / ${spec.vol.toFixed(2)})`,
    steps: [
      `Existing allowances = ${existingConds} + 1 (EGCs) + 1 (clamp) + 2 (yoke) = ${usedAllowances}.`,
      `Used volume = ${usedAllowances} × ${spec.vol.toFixed(2)} = ${usedVol.toFixed(2)} in³.`,
      `Remaining volume = ${box.vol.toFixed(1)} − ${usedVol.toFixed(2)} = ${remainingVol.toFixed(2)} in³.`,
      `${remainingVol.toFixed(2)} / ${spec.vol.toFixed(2)} = ${round(remainingVol / spec.vol, 2)} → ${additional} additional conductor(s) max.`,
    ],
    explanation: `There is ${remainingVol.toFixed(2)} in³ remaining. Dividing by ${spec.vol.toFixed(2)} in³ gives ${round(remainingVol / spec.vol, 2)}, so at most ${additional} additional ${spec.awg} conductors fit without exceeding box volume.`,
    examTrap: 'Rounding up a fractional conductor count (which exceeds the maximum box volume).',
  }
}

function makeAmpacityAdjustment(rng: Rng, id: string, variant: number): MathProblem {
  const wire = TABLE_310_16_CU[2 + ((variant * 2 + Math.floor(rng() * 3)) % 5)]! // #8 to #2
  const countCases = [
    { count: 5, factor: 0.8, label: '4–6' },
    { count: 8, factor: 0.7, label: '7–9' },
    { count: 12, factor: 0.5, label: '10–20' },
  ]
  const cCase = pick(rng, countCases)
  const rawAdj = round(wire.c90 * cCase.factor, 1)
  const finalAmp = Math.min(rawAdj, wire.c75)
  const from75Trap = round(wire.c75 * cCase.factor, 1)

  const { choices, correctIndex } = makeChoices(
    fmtUnit(finalAmp, 'A'),
    [fmtUnit(from75Trap, 'A'), fmtUnit(wire.c75, 'A'), fmtUnit(wire.c90, 'A'), fmtUnit(wire.c60, 'A')],
    rng,
  )

  return {
    id,
    category: 'box-ampacity',
    articleLabel: 'Article 310',
    topic: 'Raceway ampacity adjustment',
    prompt: `${cCase.count} current-carrying ${wire.awg} THHN copper conductors are pulled in one EMT raceway at 30°C ambient. Terminations are rated 75°C. What is the allowable ampacity?`,
    choices,
    correctIndex,
    citation: {
      chapter: '3',
      article: '310',
      section: 'Table 310.15(C)(1)',
      heading: 'Conductor Adjustment Factors',
      lookupTip: 'Start from the 90°C column of Table 310.16 for THHN, multiply by Table 310.15(C)(1), and confirm it does not exceed the 75°C terminal limit (110.14(C)).',
    },
    formula: 'Allowable = min(90°C Table 310.16 × Table 310.15(C)(1), 75°C col)',
    steps: [
      `Table 310.16 (${wire.awg} Cu, 90°C column) = ${wire.c90} A.`,
      `Table 310.15(C)(1) (${cCase.label} conductors) = ${cCase.factor * 100}%.`,
      `${wire.c90} × ${cCase.factor.toFixed(2)} = ${fmtNum(rawAdj)} A.`,
      `Compare to 75°C termination cap (${wire.c75} A): min(${fmtNum(rawAdj)}, ${wire.c75}) = ${fmtNum(finalAmp)} A.`,
    ],
    explanation: `THHN starts at ${wire.c90} A (90°C column) × ${cCase.factor * 100}% = ${fmtNum(rawAdj)} A, capped by the 75°C column (${wire.c75} A) → ${fmtNum(finalAmp)} A.`,
    examTrap: 'Starting from the 75°C column instead of the 90°C insulation rating before applying Table 310.15(C)(1).',
  }
}

function makeAmbientAndAdj(rng: Rng, id: string, variant: number): MathProblem {
  const wire = TABLE_310_16_CU[2 + ((variant * 2 + Math.floor(rng() * 3)) % 5)]!
  const temps = [
    { temp: '40°C', range: '36–40°C', factor: 0.91 },
    { temp: '45°C', range: '41–45°C', factor: 0.87 },
    { temp: '50°C', range: '46–50°C', factor: 0.82 },
  ]
  const tCase = pick(rng, temps)
  const count = pick(rng, [6, 8])
  const adj = count <= 6 ? 0.8 : 0.7
  const corrected = round(Math.min(wire.c90 * adj * tCase.factor, wire.c75), 1)
  const adjOnlyTrap = round(wire.c90 * adj, 1)
  const tempOnlyTrap = round(wire.c90 * tCase.factor, 1)

  const { choices, correctIndex } = makeChoices(
    fmtUnit(corrected, 'A'),
    [fmtUnit(adjOnlyTrap, 'A'), fmtUnit(tempOnlyTrap, 'A'), fmtUnit(wire.c75, 'A'), fmtUnit(round(wire.c75 * adj * tCase.factor, 1), 'A')],
    rng,
  )

  return {
    id,
    category: 'box-ampacity',
    articleLabel: 'Article 310',
    topic: 'Ambient + raceway derating',
    prompt: `${count} current-carrying ${wire.awg} THHN copper conductors run through a ${tCase.temp} attic space. Equipment terminations are rated 75°C. What is the corrected ampacity?`,
    choices,
    correctIndex,
    citation: {
      chapter: '3',
      article: '310',
      section: 'Table 310.15(B)(1) & (C)(1)',
      heading: 'Combined Ambient & Adjustment Correction',
      lookupTip: 'Multiply the 90°C ampacity from Table 310.16 by BOTH the ambient factor (Table 310.15(B)(1), 90°C col) and the conductor count factor (Table 310.15(C)(1)).',
    },
    formula: 'Ampacity = 90°C Table 310.16 × Adj × Ambient (≤ 75°C cap)',
    steps: [
      `Table 310.16 (${wire.awg} Cu, 90°C) = ${wire.c90} A.`,
      `Table 310.15(C)(1) (${count} conductors) = ${adj * 100}%.`,
      `Table 310.15(B)(1) (${tCase.range}, 90°C col) = ${tCase.factor}.`,
      `${wire.c90} × ${adj.toFixed(2)} × ${tCase.factor} = ${fmtNum(corrected)} A (≤ ${wire.c75} A 75°C cap).`,
    ],
    explanation: `Both factors apply together to the 90°C base: ${wire.c90} × ${adj.toFixed(2)} × ${tCase.factor} = ${fmtNum(corrected)} A.`,
    examTrap: 'Applying only one of the two derating tables (forgetting either ambient temperature or conductor count).',
  }
}

function makeNmBundled(rng: Rng, id: string, variant: number): MathProblem {
  const wire = variant === 0 ? TABLE_310_16_CU[0]! : TABLE_310_16_CU[1]! // #12 or #10 NM-B
  const cables = pick(rng, [3, 4])
  const conductors = cables * 2
  const adj = conductors <= 6 ? 0.8 : 0.7
  const raw = round(wire.c90 * adj, 1)
  const finalAmp = Math.min(raw, wire.c60)

  const { choices, correctIndex } = makeChoices(
    fmtUnit(finalAmp, 'A'),
    [fmtUnit(raw, 'A'), fmtUnit(wire.c90, 'A'), fmtUnit(round(wire.c60 * adj, 1), 'A'), fmtUnit(wire.c75, 'A')],
    rng,
  )

  return {
    id,
    category: 'box-ampacity',
    articleLabel: 'Article 334',
    topic: 'Bundled NM-B ampacity',
    prompt: `${cables} ${wire.awg.replace(' AWG', '/2')} NM-B cables (${conductors} current-carrying conductors total) are bundled together in contact with thermal insulation. What is the final allowable ampacity of each ${wire.awg} conductor under 334.80?`,
    choices,
    correctIndex,
    citation: {
      chapter: '3',
      article: '334',
      section: '334.80',
      heading: 'Ampacity of Type NM Cable',
      lookupTip: '334.80 allows using the 90°C column of Table 310.16 for ampacity adjustment, provided the final value never exceeds the 60°C column.',
    },
    formula: 'Final NM Ampacity = min(90°C Table 310.16 × Adj, 60°C column)',
    steps: [
      `Start at 90°C column for ${wire.awg} Cu = ${wire.c90} A.`,
      `${conductors} current-carrying conductors → ${adj * 100}% (Table 310.15(C)(1)).`,
      `${wire.c90} × ${adj.toFixed(2)} = ${fmtNum(raw)} A.`,
      `334.80 ceiling (60°C column) = ${wire.c60} A → final = ${fmtNum(finalAmp)} A.`,
    ],
    explanation: `Adjusting from the 90°C column gives ${fmtNum(raw)} A, and 334.80 caps NM-B at the 60°C column (${wire.c60} A), resulting in ${fmtNum(finalAmp)} A.`,
    examTrap: 'Either ignoring the 60°C cap (leaving 24 A on 12 AWG) or wrongly starting the derate from the 60°C column.',
  }
}

// ---------------------------------------------------------------------------
// Category 4: Dwelling & Feeder Demand Loads
// ---------------------------------------------------------------------------

function makeDwellingLighting(rng: Rng, id: string, variant: number): MathProblem {
  const sqft = pick(rng, variant === 0 ? [1600, 2000, 2400] : [2200, 2600, 3000])
  const saCircuits = pick(rng, [2, 3])
  const connected = sqft * 3 + saCircuits * 1500 + 1500
  const demand = round(3000 + (connected - 3000) * 0.35, 0)
  const separateTrap = round(3000 + (sqft * 3 - 3000) * 0.35 + saCircuits * 1500 + 1500, 0)
  const flat35Trap = round(connected * 0.35, 0)

  const { choices, correctIndex } = makeChoices(
    `${demand.toLocaleString('en-US')} VA`,
    [
      `${connected.toLocaleString('en-US')} VA`,
      `${separateTrap.toLocaleString('en-US')} VA`,
      `${flat35Trap.toLocaleString('en-US')} VA`,
      `${(demand + 1500).toLocaleString('en-US')} VA`,
    ],
    rng,
  )

  return {
    id,
    category: 'dwelling-demand',
    articleLabel: 'Article 220',
    topic: 'Dwelling general load',
    prompt: `A ${sqft.toLocaleString('en-US')} sq ft dwelling has ${saCircuits} small-appliance circuits and 1 laundry circuit. What is the general lighting, small-appliance, and laundry demand after applying 2023 NEC Table 220.45?`,
    choices,
    correctIndex,
    citation: {
      chapter: '2',
      article: '220',
      section: 'Table 220.45',
      heading: 'General Lighting Demand Factors',
      lookupTip: 'Combine 3 VA/ft² (220.41) + 1,500 VA per small-appliance & laundry circuit (220.52) FIRST, then take first 3,000 VA @ 100% and the remainder @ 35% (Table 220.45).',
    },
    formula: 'Demand = 3,000 + 0.35 × (3×ft² + 1,500×SA + 1,500 − 3,000)',
    steps: [
      `General lighting: ${sqft.toLocaleString('en-US')} × 3 VA = ${(sqft * 3).toLocaleString('en-US')} VA.`,
      `Small appliance + laundry: (${saCircuits} + 1) × 1,500 VA = ${((saCircuits + 1) * 1500).toLocaleString('en-US')} VA.`,
      `Total connected = ${connected.toLocaleString('en-US')} VA.`,
      `Table 220.45: 3,000 + 0.35 × ${(connected - 3000).toLocaleString('en-US')} = ${demand.toLocaleString('en-US')} VA.`,
    ],
    explanation: `All general lighting, small-appliance, and laundry loads combine to ${connected.toLocaleString('en-US')} VA before Table 220.45 is applied: 3,000 + 35% of ${(connected - 3000).toLocaleString('en-US')} = ${demand.toLocaleString('en-US')} VA.`,
    examTrap: 'Adding the small-appliance and laundry circuits at 100% AFTER applying the 35% demand factor.',
  }
}

function makeRangeOver12(rng: Rng, id: string, variant: number): MathProblem {
  const kw = pick(rng, variant === 0 ? [14, 15, 16] : [17, 18, 20])
  const over = kw - 12
  const demand = round(8 * (1 + 0.05 * over), 2)

  const { choices, correctIndex } = makeChoices(
    `${fmtNum(demand)} kW`,
    ['8 kW', `${kw} kW`, `${fmtNum(round(8 + over, 1))} kW`, `${fmtNum(round(kw * 0.8, 1))} kW`],
    rng,
  )

  return {
    id,
    category: 'dwelling-demand',
    articleLabel: 'Article 220',
    topic: 'Range demand (>12 kW)',
    prompt: `A dwelling unit has one household electric range rated ${kw} kW. Using Table 220.55 and Note 1, what feeder demand load applies?`,
    choices,
    correctIndex,
    citation: {
      chapter: '2',
      article: '220',
      section: 'Table 220.55, Note 1',
      heading: 'Household Electric Ranges Over 12 kW',
      lookupTip: 'Column C for 1 range ≤12 kW is 8 kW. Note 1 increases Column C by 5% for each kW (or major fraction) above 12 kW.',
    },
    formula: 'Demand = 8 kW × (1 + 0.05 × (kW − 12))',
    steps: [
      'Table 220.55 Column C (1 range ≤ 12 kW) = 8 kW.',
      `Excess above 12 kW: ${kw} − 12 = ${over} kW.`,
      `Note 1 increase: ${over} × 5% = ${over * 5}%.`,
      `Demand = 8 kW × ${(1 + 0.05 * over).toFixed(2)} = ${fmtNum(demand)} kW.`,
    ],
    explanation: `Each kW over 12 adds 5% to the 8 kW Column C value: 8 × ${(1 + 0.05 * over).toFixed(2)} = ${fmtNum(demand)} kW.`,
    examTrap: 'Adding 1 kW directly per kW over 12 instead of multiplying 8 kW by 5% per kW over 12.',
  }
}

function makeMultiRanges(rng: Rng, id: string): MathProblem {
  const count = pick(rng, [3, 4, 5, 6, 7, 8])
  const demand = RANGE_COL_C[count]!
  const { choices, correctIndex } = makeChoices(
    `${demand} kW`,
    [`${count * 8} kW`, `${count * 12} kW`, `${demand + 3} kW`, `${Math.max(8, demand - 3)} kW`],
    rng,
  )

  return {
    id,
    category: 'dwelling-demand',
    articleLabel: 'Article 220',
    topic: 'Multifamily ranges',
    prompt: `A multifamily feeder supplies ${count} household electric ranges, each rated 12 kW. What is the total demand under Table 220.55, Column C?`,
    choices,
    correctIndex,
    citation: {
      chapter: '2',
      article: '220',
      section: 'Table 220.55',
      heading: 'Demand Factors for Household Ranges',
      lookupTip: 'Column C for ≤12 kW ranges: 1=8, 2=11, 3=14, 4=17, 5=20, 6=21, 7=22, 8=23 kW. Never multiply 8 kW by the number of ranges.',
    },
    formula: `Table 220.55, Column C (${count} ranges ≤ 12 kW) = ${demand} kW`,
    steps: [
      `All ${count} ranges are 12 kW (not over 12 kW), so Note 1 does not apply.`,
      `Read Table 220.55 Column C directly at row ${count} → ${demand} kW.`,
    ],
    explanation: `Table 220.55 Column C already builds in diversity across multiple ranges. For ${count} ranges at 12 kW, the demand is ${demand} kW (not ${count} × 8 = ${count * 8} kW).`,
    examTrap: 'Multiplying the single-range 8 kW value by the number of units instead of reading the Column C row directly.',
  }
}

function makeDryerDemand(rng: Rng, id: string, variant: number): MathProblem {
  const count = pick(rng, variant === 0 ? [5, 6, 7] : [8, 9, 10])
  const nameplate = pick(rng, [4500, 5000, 5500])
  const unitVa = Math.max(5000, nameplate)
  const factor = DRYER_FACTORS[count]!
  const demand = round(count * unitVa * factor, 0)
  const noFloorTrap = round(count * nameplate * factor, 0)
  const noFactorTrap = count * unitVa

  const { choices, correctIndex } = makeChoices(
    `${demand.toLocaleString('en-US')} VA`,
    [
      `${noFactorTrap.toLocaleString('en-US')} VA`,
      `${noFloorTrap.toLocaleString('en-US')} VA`,
      `${round(demand * 0.85, 0).toLocaleString('en-US')} VA`,
      `${round(demand * 1.15, 0).toLocaleString('en-US')} VA`,
    ],
    rng,
  )

  return {
    id,
    category: 'dwelling-demand',
    articleLabel: 'Article 220',
    topic: 'Dryer feeder demand',
    prompt: `A multifamily building has ${count} household electric clothes dryers, each with a ${nameplate.toLocaleString('en-US')} VA nameplate. What feeder demand is required by 220.54 and Table 220.54?`,
    choices,
    correctIndex,
    citation: {
      chapter: '2',
      article: '220',
      section: 'Table 220.54',
      heading: 'Household Electric Clothes Dryers',
      lookupTip: '220.54 uses the larger of 5,000 VA or nameplate per dryer, then applies Table 220.54 (5=85%, 6=75%, 7=65%, 8=60%, 9=55%, 10=50%).',
    },
    formula: 'Demand = Count × max(5,000 VA, Nameplate) × Table 220.54 Factor',
    steps: [
      `Per dryer load: max(5,000 VA, ${nameplate.toLocaleString('en-US')} VA) = ${unitVa.toLocaleString('en-US')} VA.`,
      `Connected load = ${count} × ${unitVa.toLocaleString('en-US')} = ${noFactorTrap.toLocaleString('en-US')} VA.`,
      `Table 220.54 for ${count} dryers = ${factor * 100}%.`,
      `Demand = ${noFactorTrap.toLocaleString('en-US')} × ${factor.toFixed(2)} = ${demand.toLocaleString('en-US')} VA.`,
    ],
    explanation: `Each dryer counts at ${unitVa.toLocaleString('en-US')} VA (5,000 VA floor), and ${count} dryers take a ${factor * 100}% factor → ${demand.toLocaleString('en-US')} VA.`,
    examTrap: 'Using a 4,500 VA nameplate below the 5,000 VA minimum, or forgetting Table 220.54.',
  }
}

function makeApplianceDemand(rng: Rng, id: string): MathProblem {
  const count = pick(rng, [4, 5])
  const baseLoads = count === 4 ? [1200, 1400, 900, 1100] : [1200, 1000, 1500, 800, 1100]
  const bump = pick(rng, [0, 200, 400])
  const loads = baseLoads.map((v, i) => (i === 0 ? v + bump : v))
  const total = loads.reduce((sum, val) => sum + val, 0)
  const demand = round(total * 0.75, 0)

  const { choices, correctIndex } = makeChoices(
    `${demand.toLocaleString('en-US')} VA`,
    [
      `${total.toLocaleString('en-US')} VA`,
      `${round(total * 0.7, 0).toLocaleString('en-US')} VA`,
      `${round(total * 0.8, 0).toLocaleString('en-US')} VA`,
      `${round(total * 1.25, 0).toLocaleString('en-US')} VA`,
    ],
    rng,
  )

  return {
    id,
    category: 'dwelling-demand',
    articleLabel: 'Article 220',
    topic: 'Fastened appliance demand',
    prompt: `A dwelling feeder serves ${count} fastened-in-place appliances (${loads.map((v) => `${v.toLocaleString('en-US')} VA`).join(', ')}). None is a range, dryer, or HVAC unit. What demand does 220.53 allow?`,
    choices,
    correctIndex,
    citation: {
      chapter: '2',
      article: '220',
      section: '220.53',
      heading: 'Appliance Load — Dwelling Unit',
      lookupTip: '220.53 permits a 75% demand factor whenever 4 or more fastened-in-place appliances (excluding cooking, dryers, and HVAC) are on the same feeder.',
    },
    formula: 'Demand = 0.75 × Sum of Nameplates (when 4+ appliances)',
    steps: [
      `Sum of nameplates = ${total.toLocaleString('en-US')} VA.`,
      `${count} appliances ≥ 4 → 75% demand applies under 220.53.`,
      `${total.toLocaleString('en-US')} × 0.75 = ${demand.toLocaleString('en-US')} VA.`,
    ],
    explanation: `With ${count} qualifying appliances, 220.53 permits a 75% demand factor: ${total.toLocaleString('en-US')} × 0.75 = ${demand.toLocaleString('en-US')} VA.`,
    examTrap: 'Forgetting the 75% reduction or using the 70% neutral factor by mistake.',
  }
}

function makeEvseLoad(rng: Rng, id: string): MathProblem {
  const np = pick(rng, [4800, 5000, 6200, 9600, 11520])
  const load = Math.max(7200, np)
  const { choices, correctIndex } = makeChoices(
    `${load.toLocaleString('en-US')} VA`,
    [
      `${(np === load ? 7200 : np).toLocaleString('en-US')} VA`,
      `${round(np * 1.25, 0).toLocaleString('en-US')} VA`,
      `${round(7200 * 1.25, 0).toLocaleString('en-US')} VA`,
      `${round(load * 0.75, 0).toLocaleString('en-US')} VA`,
    ],
    rng,
  )

  return {
    id,
    category: 'dwelling-demand',
    articleLabel: 'Article 220',
    topic: 'EVSE service load (2023)',
    prompt: `A residential electric-vehicle charger has a nameplate rating of ${np.toLocaleString('en-US')} VA. What load must be included in the 2023 NEC service calculation under 220.57?`,
    choices,
    correctIndex,
    citation: {
      chapter: '2',
      article: '220',
      section: '220.57',
      heading: 'Electric Vehicle Supply Equipment (EVSE) Load',
      lookupTip: '2023 NEC 220.57 requires EVSE service/feeder load to be calculated at either 7,200 VA or the nameplate rating, whichever is LARGER.',
    },
    formula: 'EVSE Service Load = max(7,200 VA, Nameplate)',
    steps: [
      `Nameplate = ${np.toLocaleString('en-US')} VA.`,
      '2023 NEC 220.57 floor = 7,200 VA.',
      `Use the larger value → ${load.toLocaleString('en-US')} VA.`,
    ],
    explanation: `Under 2023 NEC 220.57, EVSE load is the larger of 7,200 VA or the nameplate (${np.toLocaleString('en-US')} VA) = ${load.toLocaleString('en-US')} VA.`,
    examTrap: 'Taking a nameplate smaller than 7,200 VA, or multiplying 7,200 VA by 125% inside the 220.57 service step.',
  }
}

function makeRangeNeutral(rng: Rng, id: string): MathProblem {
  const kw = pick(rng, [12, 14, 16])
  const demandKw = kw <= 12 ? 8 : round(8 * (1 + 0.05 * (kw - 12)), 2)
  const demandVa = round(demandKw * 1000, 0)
  const neutralVa = round(demandVa * 0.7, 0)
  const npTrap = round(kw * 1000 * 0.7, 0)

  const { choices, correctIndex } = makeChoices(
    `${neutralVa.toLocaleString('en-US')} VA`,
    [
      `${demandVa.toLocaleString('en-US')} VA`,
      `${npTrap.toLocaleString('en-US')} VA`,
      `${(kw * 1000).toLocaleString('en-US')} VA`,
      `${round(demandVa * 0.75, 0).toLocaleString('en-US')} VA`,
    ],
    rng,
  )

  return {
    id,
    category: 'dwelling-demand',
    articleLabel: 'Article 220',
    topic: 'Range feeder neutral',
    prompt: `A single ${kw} kW household electric range has a Table 220.55 feeder demand of ${fmtNum(demandKw)} kW. What neutral load does 220.61(B) permit for this range?`,
    choices,
    correctIndex,
    citation: {
      chapter: '2',
      article: '220',
      section: '220.61(B)',
      heading: 'Feeder or Service Neutral Load (Cooking)',
      lookupTip: '220.61(B) permits a 70% further demand factor on the Table 220.55 range demand (NOT on the raw nameplate).',
    },
    formula: 'Range Neutral = 0.70 × Table 220.55 Demand',
    steps: [
      `Table 220.55 demand = ${fmtNum(demandKw)} kW = ${demandVa.toLocaleString('en-US')} VA.`,
      `Apply 70% per 220.61(B): ${demandVa.toLocaleString('en-US')} × 0.70 = ${neutralVa.toLocaleString('en-US')} VA.`,
    ],
    explanation: `Multiply the Table 220.55 demand (${demandVa.toLocaleString('en-US')} VA) by 70% to get ${neutralVa.toLocaleString('en-US')} VA. Applying 70% to the raw ${kw} kW nameplate (${npTrap.toLocaleString('en-US')} VA) skips Table 220.55.`,
    examTrap: 'Taking 70% of the raw kW nameplate instead of 70% of the Table 220.55 demand.',
  }
}

// ---------------------------------------------------------------------------
// Category 5: Motors & Transformers
// ---------------------------------------------------------------------------

function makeSingleMotorWire(rng: Rng, id: string, variant: number): MathProblem {
  const motor = TABLE_430_250[2 + ((variant * 3 + Math.floor(rng() * 3)) % 6)]!
  const is460 = variant === 1
  const volts = is460 ? 460 : 230
  const flc = is460 ? motor.v460 : motor.v230
  const nameplate = round(flc - (is460 ? 1.2 : 2.0), 1)
  const minAmp = round(flc * 1.25, 1)
  const npTrap = round(nameplate * 1.25, 1)
  const breakerTrap = round(flc * 2.5, 1)

  const { choices, correctIndex } = makeChoices(
    fmtUnit(minAmp, 'A'),
    [fmtUnit(flc, 'A'), fmtUnit(npTrap, 'A'), fmtUnit(breakerTrap, 'A'), fmtUnit(round(flc * 1.15, 1), 'A')],
    rng,
  )

  return {
    id,
    category: 'motors-transformers',
    articleLabel: 'Article 430',
    topic: 'Single motor conductors',
    prompt: `A ${motor.hp}, ${volts}-volt, three-phase continuous-duty motor has a nameplate FLA of ${fmtNum(nameplate)} A and a Table 430.250 FLC of ${fmtNum(flc)} A. What is the minimum branch-circuit conductor ampacity under 430.22?`,
    choices,
    correctIndex,
    citation: {
      chapter: '4',
      article: '430',
      section: '430.22 & 430.6(A)(1)',
      heading: 'Single Motor Conductor Ampacity',
      lookupTip: '430.6(A)(1) mandates using Table 430.250 FLC (NOT the nameplate) for conductors and short-circuit protection. Multiply by 125% per 430.22.',
    },
    formula: 'Min Conductor Ampacity = 1.25 × Table 430.250 FLC',
    steps: [
      `Ignore nameplate FLA (${fmtNum(nameplate)} A) for conductor sizing (430.6(A)(1)).`,
      `Use Table 430.250 FLC = ${fmtNum(flc)} A.`,
      `430.22: ${fmtNum(flc)} × 1.25 = ${fmtNum(minAmp)} A minimum ampacity.`,
    ],
    explanation: `Conductor ampacity is 125% of Table 430.250 FLC: ${fmtNum(flc)} × 1.25 = ${fmtNum(minAmp)} A. Using the nameplate gives the ${fmtNum(npTrap)} A trap.`,
    examTrap: 'Using the motor nameplate FLA instead of Table 430.250 FLC when sizing conductors.',
  }
}

function makeMotorBreaker(rng: Rng, id: string, variant: number): MathProblem {
  const motor = TABLE_430_250[1 + ((variant * 3 + Math.floor(rng() * 3)) % 6)]!
  const is460 = variant === 1
  const volts = is460 ? 460 : 230
  const flc = is460 ? motor.v460 : motor.v230
  const raw250 = round(flc * 2.5, 2)
  const maxBreaker = nextStandardOcpd(raw250)
  const idx = STD_OCPD.indexOf(maxBreaker)
  const lower = STD_OCPD[Math.max(0, idx - 1)]!
  const higher = STD_OCPD[Math.min(STD_OCPD.length - 1, idx + 1)]!
  const condTrap = nextStandardOcpd(flc * 1.25)

  const { choices, correctIndex } = makeChoices(
    `${maxBreaker} A`,
    [`${lower} A`, `${higher} A`, `${condTrap} A`, `${STD_OCPD[Math.max(0, idx - 2)]!} A`],
    rng,
  )

  return {
    id,
    category: 'motors-transformers',
    articleLabel: 'Article 430',
    topic: 'Motor inverse-time breaker',
    prompt: `A ${motor.hp}, ${volts}-volt, three-phase squirrel-cage motor (Table 430.250 FLC = ${fmtNum(flc)} A) uses an inverse-time circuit breaker for short-circuit and ground-fault protection. What is the maximum standard breaker permitted by Table 430.52 and 430.52(C)(1) Exc. 1?`,
    choices,
    correctIndex,
    citation: {
      chapter: '4',
      article: '430',
      section: 'Table 430.52',
      heading: 'Maximum Motor Branch-Circuit OCPD',
      lookupTip: 'Table 430.52 allows 250% of Table FLC for an inverse-time breaker. When 250% is not a standard size, 430.52(C)(1) Exc. 1 allows the NEXT HIGHER standard rating.',
    },
    formula: 'Max Inverse-Time Breaker = 2.50 × Table FLC (next std size up)',
    steps: [
      `Table 430.250 FLC = ${fmtNum(flc)} A.`,
      `Table 430.52 (inverse-time breaker) = 250% → ${fmtNum(flc)} × 2.50 = ${fmtNum(raw250)} A.`,
      `Standard size at or above ${fmtNum(raw250)} A (430.52(C)(1) Exc. 1) = ${maxBreaker} A.`,
    ],
    explanation: `250% of ${fmtNum(flc)} A is ${fmtNum(raw250)} A. Under 430.52(C)(1) Exception No. 1, the maximum standard inverse-time breaker is ${maxBreaker} A.`,
    examTrap: 'Rounding down instead of up under 430.52(C)(1) Exc. 1, or confusing the 125% wire rule with the 250% breaker rule.',
  }
}

function makeSeveralMotors(rng: Rng, id: string, variant: number): MathProblem {
  const is460 = variant === 1
  const volts = is460 ? 460 : 230
  const picks = shuffle(rng, TABLE_430_250.slice(0, 7)).slice(0, 3)
  const flcs = picks.map((m) => ({ hp: m.hp, flc: is460 ? m.v460 : m.v230 })).sort((a, b) => b.flc - a.flc)
  const largest = flcs[0]!
  const othersSum = round(flcs[1]!.flc + flcs[2]!.flc, 1)
  const minAmp = round(largest.flc * 1.25 + othersSum, 1)
  const all125Trap = round((largest.flc + othersSum) * 1.25, 1)
  const no125Trap = round(largest.flc + othersSum, 1)

  const { choices, correctIndex } = makeChoices(
    fmtUnit(minAmp, 'A'),
    [fmtUnit(all125Trap, 'A'), fmtUnit(no125Trap, 'A'), fmtUnit(round(minAmp + 6, 1), 'A'), fmtUnit(round(largest.flc * 2.5 + othersSum, 1), 'A')],
    rng,
  )

  return {
    id,
    category: 'motors-transformers',
    articleLabel: 'Article 430',
    topic: 'Several motors feeder',
    prompt: `A ${volts}-volt, three-phase feeder supplies three continuous-duty motors with Table 430.250 FLCs of ${fmtNum(flcs[0]!.flc)} A (${flcs[0]!.hp}), ${fmtNum(flcs[1]!.flc)} A (${flcs[1]!.hp}), and ${fmtNum(flcs[2]!.flc)} A (${flcs[2]!.hp}). What minimum feeder conductor ampacity does 430.24 require?`,
    choices,
    correctIndex,
    citation: {
      chapter: '4',
      article: '430',
      section: '430.24',
      heading: 'Conductors Supplying Several Motors',
      lookupTip: 'Section 430.24: Take 125% of ONLY the highest-rated motor FLC, then add 100% of all remaining motor FLCs.',
    },
    formula: 'Feeder Ampacity = 1.25 × Largest FLC + Sum of Other FLCs',
    steps: [
      `Largest motor FLC = ${fmtNum(largest.flc)} A → ${fmtNum(largest.flc)} × 1.25 = ${round(largest.flc * 1.25, 2)} A.`,
      `Other motors at 100%: ${fmtNum(flcs[1]!.flc)} + ${fmtNum(flcs[2]!.flc)} = ${fmtNum(othersSum)} A.`,
      `Minimum feeder ampacity = ${round(largest.flc * 1.25, 2)} + ${fmtNum(othersSum)} = ${fmtNum(minAmp)} A.`,
    ],
    explanation: `Only the largest motor gets the extra 25%: 1.25 × ${fmtNum(largest.flc)} + ${fmtNum(flcs[1]!.flc)} + ${fmtNum(flcs[2]!.flc)} = ${fmtNum(minAmp)} A. Multiplying all three by 125% gives the ${fmtNum(all125Trap)} A trap.`,
    examTrap: 'Applying 125% to every motor on the feeder instead of only the largest motor.',
  }
}

function makeMotorOverload(rng: Rng, id: string, variant: number): MathProblem {
  const highSf = variant === 0
  const fla = pick(rng, [18, 22, 26, 32, 38, 46])
  const tableFlc = fla + pick(rng, [2, 3])
  const mult = highSf ? 1.25 : 1.15
  const maxOvl = round(fla * mult, 1)
  const wrongMultTrap = round(fla * (highSf ? 1.15 : 1.25), 1)
  const tableTrap = round(tableFlc * mult, 1)

  const { choices, correctIndex } = makeChoices(
    fmtUnit(maxOvl, 'A'),
    [fmtUnit(wrongMultTrap, 'A'), fmtUnit(tableTrap, 'A'), fmtUnit(fla, 'A'), fmtUnit(round(fla * 1.4, 1), 'A')],
    rng,
  )

  return {
    id,
    category: 'motors-transformers',
    articleLabel: 'Article 430',
    topic: 'Motor overload protection',
    prompt: `A motor has a nameplate FLA of ${fla} A (Table 430.250 FLC = ${tableFlc} A) and a marked service factor of ${highSf ? '1.15' : '1.0 (temperature rise not marked)'}. What is the maximum setting of a separate overload device under 430.32(A)(1)?`,
    choices,
    correctIndex,
    citation: {
      chapter: '4',
      article: '430',
      section: '430.32(A)(1)',
      heading: 'Separate Overload Device',
      lookupTip: '430.6(A)(2): Overloads ALWAYS use the motor NAMEPLATE FLA (not Table 430.250). Use 125% for SF ≥ 1.15 or 40°C rise, and 115% for all other motors.',
    },
    formula: `Max Overload = Nameplate FLA × ${mult.toFixed(2)} (${highSf ? 'SF ≥ 1.15' : 'all other motors'})`,
    steps: [
      `Use NAMEPLATE FLA (${fla} A), not Table 430.250 (${tableFlc} A), per 430.6(A)(2).`,
      `${highSf ? 'Service factor 1.15 qualifies for 125%' : 'Service factor 1.0 uses 115%'} under 430.32(A)(1).`,
      `${fla} × ${mult.toFixed(2)} = ${fmtNum(maxOvl)} A.`,
    ],
    explanation: `Motor overload sizing always uses the nameplate FLA: ${fla} × ${mult * 100}% = ${fmtNum(maxOvl)} A.`,
    examTrap: 'Using Table 430.250 FLC instead of nameplate FLA, or mixing up 115% and 125%.',
  }
}

function makeTransformerOcpd(rng: Rng, id: string, threePhase: boolean): MathProblem {
  const kva = threePhase ? pick(rng, [30, 45, 75, 112.5]) : pick(rng, [15, 25, 37.5, 50])
  const volts = 480
  const va = kva * 1000
  const priAmps = threePhase ? round(va / (volts * 1.732), 2) : round(va / volts, 2)
  const raw125 = round(priAmps * 1.25, 2)
  const maxBreaker = nextStandardOcpd(raw125)
  const idx = STD_OCPD.indexOf(maxBreaker)
  const lower = STD_OCPD[Math.max(0, idx - 1)]!
  const higher = STD_OCPD[Math.min(STD_OCPD.length - 1, idx + 1)]!
  const no125Breaker = nextStandardOcpd(priAmps)

  const { choices, correctIndex } = makeChoices(
    `${maxBreaker} A`,
    [`${lower} A`, `${higher} A`, `${no125Breaker} A`, `${STD_OCPD[Math.min(STD_OCPD.length - 1, idx + 2)]!} A`],
    rng,
  )

  return {
    id,
    category: 'motors-transformers',
    articleLabel: 'Article 450',
    topic: threePhase ? '3-phase transformer OCPD' : '1-phase transformer OCPD',
    prompt: `A ${threePhase ? 'three-phase' : 'single-phase'} ${kva} kVA transformer has a ${volts}-volt primary and primary-only overcurrent protection. What is the maximum standard primary OCPD permitted by Table 450.3(B) and Note 1?`,
    choices,
    correctIndex,
    citation: {
      chapter: '4',
      article: '450',
      section: 'Table 450.3(B)',
      heading: 'Overcurrent Protection for Transformers (≤1000 V)',
      lookupTip: 'Primary-only protection for primary current ≥ 9 A is 125%. Note 1 allows stepping UP to the next higher standard rating in Table 240.6(A).',
    },
    formula: threePhase
      ? 'I = VA / (E × 1.732); Max OCPD = next std size ≥ 1.25 × I'
      : 'I = VA / E; Max OCPD = next std size ≥ 1.25 × I',
    steps: [
      threePhase
        ? `Primary FLC = ${va.toLocaleString('en-US')} / (480 × 1.732) = ${fmtNum(priAmps)} A.`
        : `Primary FLC = ${va.toLocaleString('en-US')} / 480 = ${fmtNum(priAmps)} A.`,
      `Table 450.3(B) (primary only, ≥ 9 A): ${fmtNum(priAmps)} × 1.25 = ${fmtNum(raw125)} A.`,
      `Note 1 permits the next higher standard size from Table 240.6(A) → ${maxBreaker} A.`,
    ],
    explanation: `Primary current is ${fmtNum(priAmps)} A, and 125% is ${fmtNum(raw125)} A. Table 450.3(B) Note 1 allows the next standard size up: ${maxBreaker} A.`,
    examTrap: 'Stopping at the standard size BELOW 125% instead of using Note 1 to step up to the next standard rating.',
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function nextStandardOcpd(amps: number): number {
  for (const size of STD_OCPD) {
    if (size >= amps - 1e-9) return size
  }
  return STD_OCPD[STD_OCPD.length - 1]!
}

function round(value: number, places: number): number {
  const factor = 10 ** places
  return Math.round(value * factor) / factor
}

function fmtNum(value: number): string {
  return Number.isInteger(value) ? value.toLocaleString('en-US') : value.toString()
}

function fmtUnit(value: number, unit: string): string {
  return `${fmtNum(value)} ${unit}`
}

function makeChoices(
  correct: string,
  candidates: string[],
  rng: Rng,
): { choices: [string, string, string, string]; correctIndex: 0 | 1 | 2 | 3 } {
  const distractors: string[] = []
  for (const cand of candidates) {
    if (cand && cand !== correct && !distractors.includes(cand)) {
      distractors.push(cand)
    }
    if (distractors.length === 3) break
  }
  let bump = 1
  while (distractors.length < 3) {
    const fallback = tweakFallback(correct, bump)
    bump += 1
    if (fallback !== correct && !distractors.includes(fallback)) {
      distractors.push(fallback)
    }
  }
  const mixed = shuffle(rng, [correct, ...distractors])
  const idx = mixed.indexOf(correct)
  return {
    choices: [mixed[0]!, mixed[1]!, mixed[2]!, mixed[3]!],
    correctIndex: idx as 0 | 1 | 2 | 3,
  }
}

function tweakFallback(value: string, step: number): string {
  const match = value.match(/^([\d,.]+)(.*)$/)
  if (!match) return `${value} (${step})`
  const num = Number(match[1]!.replace(/,/g, ''))
  const suffix = match[2] ?? ''
  if (Number.isNaN(num)) return `${value} +${step}`
  const adjusted = round(num + step * (num >= 100 ? 15 : num >= 10 ? 2.5 : 0.5), num >= 100 ? 0 : 1)
  return `${fmtNum(adjusted)}${suffix}`
}
