import { chance, createRng, pick, shuffle } from '../rng.ts'
import { connectedToAny, sameNet, unionFind, type GraphEdge } from './graph.ts'
import type {
  DrawnWire,
  EquipmentBox,
  LampState,
  Lug,
  SimCheck,
  SimReport,
  SwitchPos,
  ThreeWayScenario,
  WorkbenchPlay,
} from './types.ts'

const BOX_W = 176
const BOX_H = 150
const SLOTS = [
  { x: 10, y: 42 },
  { x: 204, y: 42 },
  { x: 10, y: 198 },
  { x: 204, y: 198 },
]

export function generateThreeWayWorkbench(seed: number): ThreeWayScenario {
  const rng = createRng(seed)
  const feed = pick(rng, ['sw1', 'sw2', 'light'] as const)
  const order = shuffle(rng, ['sw1', 'sw2', 'light', 'outlet'] as const)
  const boxes: EquipmentBox[] = order.map((id, index) => {
    const slot = SLOTS[index] ?? SLOTS[0]!
    return {
      id,
      kind: id === 'light' ? 'light' : id === 'outlet' ? 'outlet' : 'switch',
      label: id === 'sw1' ? 'Switch 1' : id === 'sw2' ? 'Switch 2' : id === 'light' ? 'Light' : 'Outlet',
      x: slot.x,
      y: slot.y,
      w: BOX_W,
      h: BOX_H,
    }
  })

  const feedBox: EquipmentBox = {
    id: 'feed',
    kind: 'feed',
    label: `LINE · feed at ${feedLabel(feed)}`,
    x: chance(rng) ? 10 : 204,
    y: 4,
    w: 176,
    h: 34,
  }

  const lugs: Lug[] = [
    lug('pwr-hot', 'LINE hot', feedBox.x + 36, feedBox.y + 18, 'black', 'hot'),
    lug('pwr-neu', 'LINE neutral', feedBox.x + 88, feedBox.y + 18, 'silver', 'neutral'),
    lug('pwr-gnd', 'LINE ground', feedBox.x + 140, feedBox.y + 18, 'green', 'ground'),
    ...switchLugs('sw1', boxOf(boxes, 'sw1')),
    ...switchLugs('sw2', boxOf(boxes, 'sw2')),
    ...deviceLugs('lt', boxOf(boxes, 'light')),
    ...deviceLugs('out', boxOf(boxes, 'outlet')),
  ]

  return {
    kind: 'threeWay',
    seed,
    title: '3-Way Switch + Light + Constant-Hot Outlet',
    prompt: `Power enters at ${feedLabel(feed)}. Boxes run ${order.join(' → ')}. Tap lug to lug and draw the actual conductors. Neutrals stay in both switch boxes (404.2(C)). The outlet stays constant-hot.`,
    feed,
    order,
    boxes: [feedBox, ...boxes],
    lugs,
    gauges: ['14 AWG', '12 AWG'],
    canvas: { w: 390, h: 356 },
  }
}

export function simulateThreeWay(scenario: ThreeWayScenario, play: WorkbenchPlay): SimReport {
  void scenario
  const lamps: LampState[] = (['up', 'down'] as SwitchPos[]).flatMap((sw1) =>
    (['up', 'down'] as SwitchPos[]).map((sw2) => {
      const live = liveThreeWay(play.wires, sw1, sw2)
      return { sw1, sw2, lightOn: live.lightOn, outletLive: live.outletLive }
    }),
  )
  const current = liveThreeWay(play.wires, play.sw1, play.sw2)
  const shorted = (['up', 'down'] as SwitchPos[]).some((sw1) =>
    (['up', 'down'] as SwitchPos[]).some((sw2) => liveThreeWay(play.wires, sw1, sw2).shorted),
  )
  const checks = gradeThreeWay(play, lamps, shorted)
  const score = checks.filter((check) => check.ok).length
  return {
    passed: checks.every((check) => check.ok),
    score,
    total: checks.length,
    shorted,
    lightOn: current.lightOn,
    outletLive: current.outletLive,
    panelLive: false,
    transfer: 'none',
    checks,
    lamps,
    energizedLugs: current.energized,
  }
}

export function liveThreeWay(
  wires: DrawnWire[],
  sw1: SwitchPos,
  sw2: SwitchPos,
): { lightOn: boolean; outletLive: boolean; shorted: boolean; energized: string[]; parent: Map<string, string> } {
  const ids = threeWayIds()
  const edges: GraphEdge[] = [
    ...wires.map((wire) => ({ a: wire.a, b: wire.b })),
    ...switchEdges('sw1', sw1),
    ...switchEdges('sw2', sw2),
  ]
  const parent = unionFind(ids, edges)
  const shorted =
    sameNet(parent, 'pwr-hot', 'pwr-neu') ||
    sameNet(parent, 'pwr-hot', 'pwr-gnd') ||
    sameNet(parent, 'pwr-neu', 'pwr-gnd')
  const hotLive = !shorted && connectedToAny(parent, 'pwr-hot', ['pwr-hot'])
  const lightOn =
    hotLive && sameNet(parent, 'lt-hot', 'pwr-hot') && sameNet(parent, 'lt-neu', 'pwr-neu') && !sameNet(parent, 'lt-hot', 'lt-neu')
  const outletLive =
    hotLive &&
    sameNet(parent, 'out-hot', 'pwr-hot') &&
    sameNet(parent, 'out-neu', 'pwr-neu') &&
    !sameNet(parent, 'out-hot', 'out-neu')
  const energized = ids.filter(
    (id) => sameNet(parent, id, 'pwr-hot') || sameNet(parent, id, 'pwr-neu') || sameNet(parent, id, 'pwr-gnd'),
  )
  return { lightOn, outletLive, shorted, energized, parent }
}

export function solveThreeWay(scenario: ThreeWayScenario): WorkbenchPlay {
  const feedCommon = scenario.feed === 'sw2' ? 'sw2-com' : 'sw1-com'
  const switchedCommon = scenario.feed === 'sw2' ? 'sw1-com' : 'sw2-com'
  const wires: Array<[string, string, DrawnWire['color'], string]> = [
    ['pwr-hot', feedCommon, 'black', '14 AWG'],
    ['sw1-t1', 'sw2-t1', 'red', '14 AWG'],
    ['sw1-t2', 'sw2-t2', 'red', '14 AWG'],
    [switchedCommon, 'lt-hot', 'black', '14 AWG'],
    ['pwr-neu', 'lt-neu', 'white', '14 AWG'],
    ['lt-neu', 'out-neu', 'white', '14 AWG'],
    ['out-neu', 'sw1-neu', 'white', '14 AWG'],
    ['sw1-neu', 'sw2-neu', 'white', '14 AWG'],
    ['pwr-hot', 'out-hot', 'black', '14 AWG'],
    ['pwr-gnd', 'sw1-gnd', 'green', '14 AWG'],
    ['sw1-gnd', 'sw2-gnd', 'green', '14 AWG'],
    ['sw2-gnd', 'lt-gnd', 'green', '14 AWG'],
    ['lt-gnd', 'out-gnd', 'green', '14 AWG'],
  ]
  if (scenario.feed === 'light') {
    wires[0] = ['pwr-hot', 'sw1-com', 'black', '14 AWG']
  }
  return {
    tool: 'wire',
    color: 'black',
    gauge: '14 AWG',
    pendingLugId: null,
    pendingEquipId: null,
    placeChoice: null,
    wires: wires.map((entry, index) => ({
      id: `sol-${index}`,
      a: entry[0],
      b: entry[1],
      color: entry[2],
      gauge: entry[3],
    })),
    atsPlaced: false,
    atsKind: null,
    pvc: [],
    atsMbj: false,
    panelBond: false,
    sw1: 'up',
    sw2: 'up',
    source: 'utility',
    showSchematic: false,
    history: [],
  }
}

function gradeThreeWay(play: WorkbenchPlay, lamps: LampState[], shorted: boolean): SimCheck[] {
  const parent = unionFind(
    threeWayIds(),
    play.wires.map((wire) => ({ a: wire.a, b: wire.b })),
  )
  const onCount = lamps.filter((lamp) => lamp.lightOn).length
  const outletAlways = lamps.every((lamp) => lamp.outletLive)
  const sw1Toggles = paddleToggles(lamps, 'sw1')
  const sw2Toggles = paddleToggles(lamps, 'sw2')

  const neutralsAtSwitches = sameNet(parent, 'sw1-neu', 'pwr-neu') && sameNet(parent, 'sw2-neu', 'pwr-neu')
  const lightNeutral = sameNet(parent, 'lt-neu', 'pwr-neu')
  const outletNeutral = sameNet(parent, 'out-neu', 'pwr-neu')
  const grounds =
    sameNet(parent, 'sw1-gnd', 'pwr-gnd') &&
    sameNet(parent, 'sw2-gnd', 'pwr-gnd') &&
    sameNet(parent, 'lt-gnd', 'pwr-gnd') &&
    sameNet(parent, 'out-gnd', 'pwr-gnd')
  const outletHotAlways = sameNet(parent, 'out-hot', 'pwr-hot')
  const colorsOk = play.wires.every((wire) => colorFits(wire))
  const gaugeOk = play.wires.every((wire) => wire.gauge === '14 AWG' || wire.gauge === '12 AWG')

  return [
    check(
      'no-short',
      !shorted,
      'No hot-to-neutral or hot-to-ground short',
      '110.7',
      'A short ties the ungrounded conductor to the grounded conductor or to ground. The simulator opens the circuit and the bulb stays dark.',
      shorted ? 'Hot, neutral, or ground share a net.' : 'Hot, neutral, and ground stay on separate nets.',
    ),
    check(
      'three-way-truth',
      onCount === 2 && sw1Toggles && sw2Toggles,
      '3-way truth table: either paddle toggles the lamp',
      '404.2(A)',
      'A pair of 3-way switches must reverse the lamp with either paddle. Two of the four paddle combinations light the lamp; the other two leave it dark.',
      `Lamp ON in ${onCount} of 4 combinations. Switch 1 ${sw1Toggles ? 'toggles' : 'does not toggle'}; Switch 2 ${sw2Toggles ? 'toggles' : 'does not toggle'}.`,
    ),
    check(
      'outlet-constant',
      outletAlways && outletHotAlways && outletNeutral,
      'Outlet tester stays live in every paddle position',
      '200.10(B)',
      'The duplex is constant-hot. Brass lands on the ungrounded conductor, silver on the grounded conductor, and neither switch may open that hot.',
      outletAlways ? 'Tester LED stays lit through all four combinations.' : 'Outlet lost power in at least one switch combination.',
    ),
    check(
      'neutral-at-switches',
      neutralsAtSwitches && lightNeutral,
      'Grounded conductor present at both lighting switch boxes',
      '404.2(C)',
      '2023 NEC 404.2(C) requires the grounded conductor at lighting switch locations so an electronic switch can use line-to-neutral voltage. Neutrals are never switched.',
      neutralsAtSwitches ? 'Both switch boxes have the grounded conductor.' : 'A switch box is missing the 404.2(C) neutral.',
    ),
    check(
      'grounds',
      grounds,
      'Equipment ground to every device yoke',
      '404.9(B)',
      'Metal yokes and boxes are grounded. Land the equipment grounding conductor on the green screw at both switches, the light, and the outlet.',
      grounds ? 'Every green screw is on the grounding net.' : 'A green screw is open.',
    ),
    check(
      'colors-gauges',
      colorsOk && gaugeOk && play.wires.length > 0,
      'Identified conductors and branch-circuit gauge',
      '200.6',
      'White or gray identifies the grounded conductor, green or bare identifies equipment ground, and 14 AWG or 12 AWG copper is the lighting-circuit range under 240.4(D).',
      colorsOk && gaugeOk ? 'Colors and gauges match the branch circuit.' : 'A conductor color or gauge does not match its job.',
    ),
  ]
}

function colorFits(wire: DrawnWire): boolean {
  const ends = [wire.a, wire.b]
  const touchesNeutral = ends.some((id) => id.endsWith('-neu') || id === 'pwr-neu')
  const touchesGround = ends.some((id) => id.endsWith('-gnd') || id === 'pwr-gnd')
  if (touchesGround) return wire.color === 'green' && !touchesNeutral
  if (touchesNeutral) return wire.color === 'white'
  if (wire.color === 'white' || wire.color === 'green') return false
  const traveler = ends.every((id) => id.includes('-t'))
  if (traveler) return wire.color === 'red' || wire.color === 'black'
  return wire.color === 'black' || wire.color === 'red'
}

function switchEdges(prefix: string, pos: SwitchPos): GraphEdge[] {
  return pos === 'up' ? [{ a: `${prefix}-com`, b: `${prefix}-t1` }] : [{ a: `${prefix}-com`, b: `${prefix}-t2` }]
}

function threeWayIds(): string[] {
  return [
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
}

function switchLugs(prefix: string, box: EquipmentBox): Lug[] {
  return [
    lug(`${prefix}-com`, `${box.label} Common`, box.x + box.w / 2, box.y + 74, 'black', 'common'),
    lug(`${prefix}-neu`, `${box.label} neutral`, box.x + 36, box.y + 74, 'silver', 'neutral'),
    lug(`${prefix}-t1`, `${box.label} traveler`, box.x + 40, box.y + 112, 'brass', 'traveler'),
    lug(`${prefix}-t2`, `${box.label} traveler`, box.x + box.w - 40, box.y + 112, 'brass', 'traveler'),
    lug(`${prefix}-gnd`, `${box.label} ground`, box.x + box.w / 2, box.y + 134, 'green', 'ground'),
  ]
}

function deviceLugs(prefix: 'lt' | 'out', box: EquipmentBox): Lug[] {
  return [
    lug(`${prefix}-hot`, `${box.label} hot`, box.x + 44, box.y + 112, 'brass', 'hot'),
    lug(`${prefix}-neu`, `${box.label} neutral`, box.x + box.w - 44, box.y + 112, 'silver', 'neutral'),
    lug(`${prefix}-gnd`, `${box.label} ground`, box.x + box.w / 2, box.y + 134, 'green', 'ground'),
  ]
}

function boxOf(boxes: EquipmentBox[], id: string): EquipmentBox {
  const box = boxes.find((entry) => entry.id === id)
  if (!box) throw new Error(`Missing box ${id}`)
  return box
}

function lug(id: string, label: string, x: number, y: number, screw: Lug['screw'], role: Lug['role']): Lug {
  return { id, label, x, y, screw, role }
}

function feedLabel(feed: ThreeWayScenario['feed']): string {
  if (feed === 'sw1') return 'Switch 1'
  if (feed === 'sw2') return 'Switch 2'
  return 'the light'
}

function paddleToggles(lamps: LampState[], which: 'sw1' | 'sw2'): boolean {
  const held: SwitchPos[] = ['up', 'down']
  return held.every((hold) => {
    const pair = lamps.filter((lamp) => (which === 'sw1' ? lamp.sw2 : lamp.sw1) === hold)
    return pair.length === 2 && pair[0]?.lightOn !== pair[1]?.lightOn
  })
}

function check(
  id: string,
  ok: boolean,
  title: string,
  citation: string,
  explanation: string,
  detail: string,
): SimCheck {
  return { id, ok, title, citation, explanation, detail }
}
