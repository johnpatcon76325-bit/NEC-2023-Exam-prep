import { connected, find, unionFind, wiresOf } from './graph.ts'
import type { DrawnWire, PlacementState, Scenario } from './types.ts'

export type OutletTester = 'dead' | 'correct' | 'open-ground' | 'hot-neu-rev' | 'hot-gnd-rev' | 'open-hot' | 'open-neutral'

export interface CircuitSnapshot {
  lightOn: boolean
  outletLive: boolean
  outletTester: OutletTester
  atsSource: 'utility' | 'generator' | 'none' | 'parallel'
  panelLive: boolean
  shorted: boolean
  bondedNeutralGround: boolean
  downstreamBond: boolean
  appliancesLive: Record<string, boolean>
  energized: string[]
  notes: string[]
}

export interface ThreeWayTruthRow {
  sw1: boolean
  sw2: boolean
  lightOn: boolean
  outletLive: boolean
}

const HOT_COLORS = ['black', 'red'] as const

export function simulateCircuit(scenario: Scenario, play: PlacementState): CircuitSnapshot {
  if (scenario.kind === 'threeWay') return simulateThreeWay(play)
  if (scenario.kind === 'gaugeMatch') return simulateGauge(scenario, play)
  if (scenario.kind === 'meterGround') return simulateMeter(scenario, play)
  if (scenario.kind === 'service400') return simulate400(scenario, play)
  return simulateAts200(scenario, play)
}

export function threeWayTruthTable(play: PlacementState): ThreeWayTruthRow[] {
  const rows: ThreeWayTruthRow[] = []
  for (const sw1 of [false, true]) {
    for (const sw2 of [false, true]) {
      const snap = simulateThreeWay({ ...play, switchOn: { sw1, sw2 } })
      rows.push({ sw1, sw2, lightOn: snap.lightOn, outletLive: snap.outletLive })
    }
  }
  return rows
}

export function threeWayOperates(play: PlacementState): boolean {
  const rows = threeWayTruthTable(play)
  const lit = rows.filter((row) => row.lightOn).length
  if (lit !== 2) return false
  if (!rows.every((row) => row.outletLive)) return false
  const flipSw1 = rows[0]!.lightOn !== rows[2]!.lightOn && rows[1]!.lightOn !== rows[3]!.lightOn
  const flipSw2 = rows[0]!.lightOn !== rows[1]!.lightOn && rows[2]!.lightOn !== rows[3]!.lightOn
  return flipSw1 && flipSw2
}

function simulateThreeWay(play: PlacementState): CircuitSnapshot {
  const ids = [
    'pwr-hot',
    'pwr-neu',
    'pwr-gnd',
    'sw1-com',
    'sw1-t1',
    'sw1-t2',
    'sw1-neu',
    'sw1-gnd',
    'sw2-com',
    'sw2-t1',
    'sw2-t2',
    'sw2-neu',
    'sw2-gnd',
    'lt-hot',
    'lt-neu',
    'lt-gnd',
    'out-hot',
    'out-neu',
    'out-gnd',
  ]
  const links = [
    ...wiresOf(play.wires),
    { a: 'sw1-com', b: play.switchOn.sw1 ? 'sw1-t1' : 'sw1-t2' },
    { a: 'sw2-com', b: play.switchOn.sw2 ? 'sw2-t1' : 'sw2-t2' },
  ]
  const parent = unionFind(ids, links)
  const hot = find(parent, 'pwr-hot')
  const neu = find(parent, 'pwr-neu')
  const gnd = find(parent, 'pwr-gnd')
  const shorted = hot === neu || hot === gnd
  const lightOn = !shorted && find(parent, 'lt-hot') === hot && find(parent, 'lt-neu') === neu
  const outletHot = find(parent, 'out-hot') === hot
  const outletNeu = find(parent, 'out-neu') === neu
  const outletGnd = find(parent, 'out-gnd') === gnd
  const outletLive = !shorted && outletHot && outletNeu
  return {
    lightOn,
    outletLive,
    outletTester: tester(outletHot, outletNeu, outletGnd, find(parent, 'out-hot') === neu, find(parent, 'out-neu') === hot),
    atsSource: 'none',
    panelLive: outletLive,
    shorted,
    bondedNeutralGround: neu === gnd,
    downstreamBond: false,
    appliancesLive: {},
    energized: ids.filter((id) => find(parent, id) === hot || find(parent, id) === neu),
    notes: shorted ? ['Hot is shorted to neutral or ground.'] : [],
  }
}

function simulateAts200(scenario: Scenario, play: PlacementState): CircuitSnapshot {
  const atsId = placedAtsId(play, 'bay-ats')
  const ids = collectServiceIds(atsId, true)
  const links = [
    { a: 'meter-line-l1', b: 'meter-load-l1' },
    { a: 'meter-line-l2', b: 'meter-load-l2' },
    { a: 'meter-line-n', b: 'meter-load-n' },
    ...(atsId ? servicePassThrough(atsId, play) : []),
    ...wiresOf(play.wires),
    ...bondLinks(play, atsId ? [`${atsId}-mbj`, `${atsId}-n-bar`, `${atsId}-g-bar`] : []),
    ...bondLinks(play, ['panel-mbj', 'panel-n-bar', 'panel-g-bar']),
  ]
  const parent = unionFind(ids, links)
  const source = atsSource(play, atsId, parent)
  const hotL1 = source === 'generator' ? 'gen-l1' : 'meter-load-l1'
  const hotL2 = source === 'generator' ? 'gen-l2' : 'meter-load-l2'
  const neu = source === 'generator' ? 'gen-n' : 'meter-load-n'
  const panelLive =
    source !== 'none' &&
    source !== 'parallel' &&
    connected(parent, hotL1, 'panel-main-l1') &&
    connected(parent, hotL2, 'panel-main-l2') &&
    connected(parent, neu, 'panel-n-bar')
  const bonded = atsId ? connected(parent, `${atsId}-n-bar`, `${atsId}-g-bar`) || play.bonds[`${atsId}-mbj`] === 'mbj' : false
  const downstreamBond =
    play.bonds['panel-mbj'] === 'mbj' ||
    play.wires.some(
      (wire) =>
        (wire.a === 'panel-n-bar' && wire.b === 'panel-g-bar') ||
        (wire.a === 'panel-g-bar' && wire.b === 'panel-n-bar') ||
        wire.a === 'panel-mbj' ||
        wire.b === 'panel-mbj',
    )
  const shorted = source !== 'none' && (connected(parent, hotL1, neu) || connected(parent, hotL1, 'panel-g-bar'))
  void scenario
  return {
    lightOn: panelLive && !shorted,
    outletLive: panelLive && !shorted,
    outletTester: panelLive ? 'correct' : 'dead',
    atsSource: source,
    panelLive: panelLive && !shorted,
    shorted,
    bondedNeutralGround: bonded,
    downstreamBond,
    appliancesLive: {},
    energized: panelLive ? ['panel-main-l1', 'panel-main-l2', 'panel-n-bar'] : [],
    notes: source === 'generator' ? ['Utility is down. The ATS transferred to the generator.'] : [],
  }
}

function simulate400(scenario: Scenario, play: PlacementState): CircuitSnapshot {
  const leftId = placedAtsId(play, 'bay-left')
  const rightId = placedAtsId(play, 'bay-right')
  const ids = [
    'meter-load-l1',
    'meter-load-l2',
    'meter-load-n',
    'meter-load-b-l1',
    'meter-load-b-l2',
    'meter-load-b-n',
    'gen-l1',
    'gen-l2',
    'gen-n',
    ...(leftId ? atsIds(leftId) : []),
    ...(rightId ? atsIds(rightId) : []),
  ]
  const links = [
    ...wiresOf(play.wires),
    ...(leftId ? servicePassThrough(leftId, play) : []),
    ...(rightId ? servicePassThrough(rightId, play) : []),
    ...bondLinks(play, leftId ? [`${leftId}-mbj`, `${leftId}-n-bar`, `${leftId}-g-bar`] : []),
    ...bondLinks(play, rightId ? [`${rightId}-mbj`, `${rightId}-n-bar`, `${rightId}-g-bar`] : []),
  ]
  const parent = unionFind(ids, links)
  const leftLive = Boolean(leftId && connected(parent, 'meter-load-l1', `${leftId}-load-l1`) && play.utilityOn)
  const rightLive = Boolean(rightId && connected(parent, 'meter-load-b-l1', `${rightId}-load-l1`) && play.utilityOn)
  const genTransfer = Boolean(leftId && !play.utilityOn && connected(parent, 'gen-l1', `${leftId}-load-l1`))
  const bondedLeft = leftId ? play.bonds[`${leftId}-mbj`] === 'mbj' || connected(parent, `${leftId}-n-bar`, `${leftId}-g-bar`) : false
  const bondedRight = rightId ? play.bonds[`${rightId}-mbj`] === 'mbj' || connected(parent, `${rightId}-n-bar`, `${rightId}-g-bar`) : false
  void scenario
  return {
    lightOn: leftLive || genTransfer,
    outletLive: rightLive,
    outletTester: leftLive || rightLive ? 'correct' : 'dead',
    atsSource: genTransfer ? 'generator' : play.utilityOn ? 'utility' : 'none',
    panelLive: leftLive || rightLive || genTransfer,
    shorted: false,
    bondedNeutralGround: bondedLeft && bondedRight,
    downstreamBond: false,
    appliancesLive: {},
    energized: leftLive || rightLive ? ['meter-load-l1'] : [],
    notes: [],
  }
}

function simulateMeter(scenario: Scenario, play: PlacementState): CircuitSnapshot {
  const combo = scenario.layout.style === 'combo'
  const ids = [
    'util-l1',
    'util-l2',
    'util-n',
    'meter-line-l1',
    'meter-line-l2',
    'meter-line-n',
    'meter-load-l1',
    'meter-load-l2',
    'meter-load-n',
    'meter-gnd',
    'meter-g-bar',
    'meter-mbj',
    'panel-main-l1',
    'panel-main-l2',
    'panel-main-n',
    'panel-n-bar',
    'panel-g-bar',
    'panel-mbj',
    'gec-rod',
    'gec-ufer',
  ]
  const links = [
    ...wiresOf(play.wires),
    { a: 'meter-line-l1', b: 'meter-load-l1' },
    { a: 'meter-line-l2', b: 'meter-load-l2' },
    { a: 'meter-line-n', b: 'meter-load-n' },
    ...bondLinks(play, combo ? ['meter-mbj', 'meter-load-n', 'meter-g-bar'] : ['panel-mbj', 'panel-n-bar', 'panel-g-bar']),
  ]
  const parent = unionFind(ids, links)
  const live =
    play.utilityOn &&
    connected(parent, 'util-l1', 'meter-line-l1') &&
    connected(parent, 'util-l2', 'meter-line-l2') &&
    connected(parent, 'util-n', 'meter-line-n') &&
    (combo || (connected(parent, 'meter-load-l1', 'panel-main-l1') && connected(parent, 'meter-load-n', 'panel-n-bar')))
  const bonded = combo
    ? play.bonds['meter-mbj'] === 'mbj' || connected(parent, 'meter-load-n', 'meter-g-bar')
    : play.bonds['panel-mbj'] === 'mbj' || connected(parent, 'panel-n-bar', 'panel-g-bar')
  return {
    lightOn: live,
    outletLive: live,
    outletTester: live ? 'correct' : 'dead',
    atsSource: play.utilityOn ? 'utility' : 'none',
    panelLive: live,
    shorted: false,
    bondedNeutralGround: bonded,
    downstreamBond: false,
    appliancesLive: {},
    energized: live ? ['meter-line-l1', 'meter-load-l1'] : [],
    notes: [],
  }
}

function simulateGauge(scenario: Scenario, play: PlacementState): CircuitSnapshot {
  const appliancesLive: Record<string, boolean> = {}
  for (const load of scenario.loads) {
    const assigned = play.assignments[load.id]
    const wired = play.wires.some(
      (wire) =>
        (wire.a === `brk-${load.id}` && wire.b === `app-${load.id}-hot`) ||
        (wire.b === `brk-${load.id}` && wire.a === `app-${load.id}-hot`),
    )
    const check = scenario.checks.find((entry) => entry.kind === 'assign' && entry.loadId === load.id)
    const gaugeOk = check && check.kind === 'assign' ? assigned?.gauge === check.gauge : false
    const breakerOk = check && check.kind === 'assign' ? assigned?.breaker === check.breaker : false
    appliancesLive[load.id] = Boolean(play.utilityOn && wired && gaugeOk && breakerOk)
  }
  const allLive = scenario.loads.every((load) => appliancesLive[load.id])
  return {
    lightOn: allLive,
    outletLive: allLive,
    outletTester: allLive ? 'correct' : 'dead',
    atsSource: 'utility',
    panelLive: play.utilityOn,
    shorted: false,
    bondedNeutralGround: true,
    downstreamBond: false,
    appliancesLive,
    energized: Object.entries(appliancesLive)
      .filter(([, live]) => live)
      .map(([id]) => id),
    notes: [],
  }
}

function tester(hot: boolean, neu: boolean, gnd: boolean, hotOnNeu: boolean, neuOnHot: boolean): OutletTester {
  if (hotOnNeu && neuOnHot) return 'hot-neu-rev'
  if (!hot && !neu) return 'dead'
  if (!hot) return 'open-hot'
  if (!neu) return 'open-neutral'
  if (!gnd) return 'open-ground'
  return 'correct'
}

function atsSource(
  play: PlacementState,
  atsId: string | null,
  parent: Map<string, string>,
): CircuitSnapshot['atsSource'] {
  if (!atsId) return 'none'
  const utilToLoad = connected(parent, `${atsId}-util-l1`, `${atsId}-load-l1`)
  const genToLoad = connected(parent, `${atsId}-gen-l1`, `${atsId}-load-l1`)
  if (play.utilityOn && utilToLoad && genToLoad && play.generatorOn) return 'parallel'
  if (play.utilityOn && utilToLoad) return 'utility'
  if (!play.utilityOn && genToLoad) return 'generator'
  return 'none'
}

function servicePassThrough(atsId: string, play: PlacementState): Array<{ a: string; b: string }> {
  if (play.utilityOn) {
    return [
      { a: `${atsId}-util-l1`, b: `${atsId}-load-l1` },
      { a: `${atsId}-util-l2`, b: `${atsId}-load-l2` },
      { a: `${atsId}-util-n`, b: `${atsId}-load-n` },
      { a: `${atsId}-util-n`, b: `${atsId}-n-bar` },
    ]
  }
  return [
    { a: `${atsId}-gen-l1`, b: `${atsId}-load-l1` },
    { a: `${atsId}-gen-l2`, b: `${atsId}-load-l2` },
    { a: `${atsId}-gen-n`, b: `${atsId}-load-n` },
    { a: `${atsId}-gen-n`, b: `${atsId}-n-bar` },
  ]
}

function bondLinks(play: PlacementState, ids: string[]): Array<{ a: string; b: string }> {
  if (ids.length < 3) return []
  const [mbj, neu, gnd] = ids
  if (play.bonds[mbj!] === 'mbj') return [{ a: neu!, b: gnd! }, { a: mbj!, b: neu! }]
  return []
}

function placedAtsId(play: PlacementState, zoneId: string): string | null {
  const item = play.placements[zoneId]
  if (!item) return null
  if (item === 'disc-200') return `disconnect-${zoneId}`
  return `ats-${zoneId}`
}

function atsIds(atsId: string): string[] {
  return [
    `${atsId}-util-l1`,
    `${atsId}-util-l2`,
    `${atsId}-util-n`,
    `${atsId}-gen-l1`,
    `${atsId}-gen-l2`,
    `${atsId}-gen-n`,
    `${atsId}-load-l1`,
    `${atsId}-load-l2`,
    `${atsId}-load-n`,
    `${atsId}-n-bar`,
    `${atsId}-g-bar`,
    `${atsId}-mbj`,
  ]
}

function collectServiceIds(atsId: string | null, withPanel: boolean): string[] {
  const ids = [
    'meter-line-l1',
    'meter-line-l2',
    'meter-line-n',
    'meter-load-l1',
    'meter-load-l2',
    'meter-load-n',
    'gen-l1',
    'gen-l2',
    'gen-n',
    'gen-g',
    'gec-rod',
    'gec-ufer',
  ]
  if (atsId) ids.push(...atsIds(atsId))
  if (withPanel) ids.push('panel-main-l1', 'panel-main-l2', 'panel-main-n', 'panel-n-bar', 'panel-g-bar', 'panel-mbj')
  return ids
}

export function hotColors(): readonly string[] {
  return HOT_COLORS
}

export function wireBetween(wires: DrawnWire[], a: string, b: string): DrawnWire | undefined {
  return wires.find((wire) => (wire.a === a && wire.b === b) || (wire.a === b && wire.b === a))
}
