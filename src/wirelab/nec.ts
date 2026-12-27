/** NEC 2023 lookup tables used by Wire Lab. Values are exam-book figures, not field guesses. */

export const TABLE_310_12_DWELLING = {
  200: { copper: '2/0 AWG Cu', aluminum: '4/0 AWG Al' },
  400: { copper: '400 kcmil Cu', aluminum: '600 kcmil Al' },
} as const

/** Table 310.16, 75°C copper, used when 310.12 does not apply. */
export const TABLE_310_16_75C_CU = {
  '8 AWG Cu': 50,
  '6 AWG Cu': 65,
  '3/0 AWG Cu': 200,
  '250 kcmil Cu': 255,
} as const

/** 240.4(D) small-conductor overcurrent limits for copper. */
export const SMALL_CONDUCTOR_OCPD = {
  '14 AWG Cu': 15,
  '12 AWG Cu': 20,
  '10 AWG Cu': 30,
} as const

/**
 * Table 250.66 copper GEC, before the rod and Ufer caps in 250.66(A) and (B).
 * 2/0 Cu or 4/0 Al service conductors → 4 AWG Cu.
 * 400 kcmil Cu or 600 kcmil Al → 1/0 AWG Cu.
 */
export function table250_66Copper(service: '2/0 AWG Cu' | '4/0 AWG Al' | '400 kcmil Cu' | '600 kcmil Al'): string {
  if (service === '2/0 AWG Cu' || service === '4/0 AWG Al') return '4 AWG Cu'
  return '1/0 AWG Cu'
}

/** 250.66(A): a GEC that is the sole connection to rod, pipe, or plate electrodes. */
export const ROD_GEC_CAP_CU = '6 AWG Cu'

/** 250.66(B): a GEC that is the sole connection to a concrete-encased electrode. */
export const UFER_GEC_CAP_CU = '4 AWG Cu'

/** Table 250.122 copper equipment grounding conductor. */
export function table250_122Copper(ocpdAmps: number): string {
  if (ocpdAmps <= 15) return '14 AWG Cu'
  if (ocpdAmps <= 20) return '12 AWG Cu'
  if (ocpdAmps <= 60) return '10 AWG Cu'
  if (ocpdAmps <= 100) return '8 AWG Cu'
  if (ocpdAmps <= 200) return '6 AWG Cu'
  if (ocpdAmps <= 300) return '4 AWG Cu'
  if (ocpdAmps <= 400) return '3 AWG Cu'
  throw new Error(`No Table 250.122 row for ${ocpdAmps} A`)
}

export function gecForElectrodes(
  tableSize: string,
  electrodes: 'rods' | 'ufer' | 'both',
): { required: string; citation: string; heading: string; explanation: string } {
  if (electrodes === 'rods') {
    return {
      required: ROD_GEC_CAP_CU,
      citation: '250.66(A)',
      heading: 'Connections to Rod, Pipe, or Plate Electrodes',
      explanation:
        'Table 250.66 may call for a larger grounding electrode conductor, but the conductor that is the sole connection to rod, pipe, or plate electrodes is not required to be larger than 6 AWG copper.',
    }
  }
  if (electrodes === 'ufer') {
    return {
      required: tableSize === '1/0 AWG Cu' ? UFER_GEC_CAP_CU : tableSize,
      citation: '250.66(B)',
      heading: 'Connections to Concrete-Encased Electrodes',
      explanation:
        'The grounding electrode conductor to a concrete-encased electrode is not required to be larger than 4 AWG copper. A 200-ampere dwelling already lands on 4 AWG from Table 250.66, so the Ufer cap does not shrink it further.',
    }
  }
  return {
    required: tableSize,
    citation: 'Table 250.66',
    heading: 'Grounding Electrode Conductor',
    explanation:
      'When the grounding electrode conductor ties the rod and the concrete-encased electrode together, size it from Table 250.66 for the service conductors. The rod and Ufer caps apply only to the conductor that is the sole connection to that electrode.',
  }
}

export const BRANCH_LOADS = [
  {
    id: 'lighting-15',
    name: 'Bedroom lighting',
    amps: 15,
    gauge: '14 AWG Cu',
    breaker: '15A',
    citation: '240.4(D)',
    heading: 'Small Conductors',
    explanation:
      'A 15-ampere lighting circuit uses 14 AWG copper. Table 310.16 shows a higher ampacity, but 240.4(D) still caps the overcurrent device at 15 amperes.',
  },
  {
    id: 'kitchen-20',
    name: 'Kitchen GFCI',
    amps: 20,
    gauge: '12 AWG Cu',
    breaker: '20A',
    citation: '210.11(C)(1)',
    heading: 'Small-Appliance Branch Circuits',
    explanation:
      'Kitchen counter receptacles are on 20-ampere small-appliance circuits. 12 AWG copper is the 240.4(D) match for a 20-ampere breaker.',
  },
  {
    id: 'bath-20',
    name: 'Bathroom GFCI',
    amps: 20,
    gauge: '12 AWG Cu',
    breaker: '20A',
    citation: '210.11(C)(3)',
    heading: 'Bathroom Branch Circuits',
    explanation:
      'Bathroom receptacles need a 20-ampere circuit. Protect 12 AWG copper at 20 amperes under 240.4(D).',
  },
  {
    id: 'dryer-30',
    name: 'Electric dryer',
    amps: 30,
    gauge: '10 AWG Cu',
    breaker: '30A',
    citation: '240.4(D)',
    heading: 'Small Conductors',
    explanation:
      'A 30-ampere dryer circuit uses 10 AWG copper. 240.4(D) limits 10 AWG copper to a 30-ampere overcurrent device.',
  },
  {
    id: 'heater-30',
    name: 'Water heater',
    amps: 30,
    gauge: '10 AWG Cu',
    breaker: '30A',
    citation: '422.13',
    heading: 'Storage-Type Water Heaters',
    explanation:
      'A storage water heater is a continuous load. The usual dwelling circuit is 30 amperes on 10 AWG copper, with 240.4(D) still capping 10 AWG at 30 amperes.',
  },
  {
    id: 'range-40',
    name: 'Household range',
    amps: 40,
    gauge: '8 AWG Cu',
    breaker: '40A',
    citation: '210.19(A)',
    heading: 'Branch-Circuit Conductors',
    explanation:
      'An 8 AWG copper conductor is 50 amperes in the 75°C column of Table 310.16, so it is the minimum match for a 40-ampere range circuit. 6 AWG copper is larger than required, but this lab grades the minimum listed match.',
  },
  {
    id: 'ev-50',
    name: 'EV charger',
    amps: 50,
    gauge: '8 AWG Cu',
    breaker: '50A',
    citation: 'Table 310.16',
    heading: 'Conductor Ampacity',
    explanation:
      '8 AWG copper is 50 amperes at 75°C, so it is the Table 310.16 minimum for a 50-ampere EV circuit with 75°C terminations. 240.4(D) does not apply above 10 AWG.',
  },
  {
    id: 'service-200-cu',
    name: '200A dwelling service',
    amps: 200,
    gauge: '2/0 AWG Cu',
    breaker: '200A',
    citation: 'Table 310.12',
    heading: 'Dwelling Service Conductors',
    explanation:
      'A 120/240-volt single-phase 200-ampere dwelling service that carries the entire dwelling load may use 2/0 AWG copper under Table 310.12.',
  },
  {
    id: 'service-200-al',
    name: '200A dwelling service',
    amps: 200,
    gauge: '4/0 AWG Al',
    breaker: '200A',
    citation: 'Table 310.12',
    heading: 'Dwelling Service Conductors',
    explanation:
      'A 120/240-volt single-phase 200-ampere dwelling service that carries the entire dwelling load may use 4/0 AWG aluminum under Table 310.12.',
  },
] as const

export type BranchLoad = (typeof BRANCH_LOADS)[number]
