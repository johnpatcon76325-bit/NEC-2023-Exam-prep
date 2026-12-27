import { createRng, pick, shuffle } from '../rng.ts'
import { sameNet, unionFind, type GraphEdge } from './graph.ts'
import type {
  DrawnWire,
  EquipmentBox,
  LampState,
  Lug,
  LugSide,
  LugVisual,
  SimCheck,
  SimReport,
  SwitchPos,
  ThreeWayScenario,
  WorkbenchPlay,
} from './types.ts'

const BOX_W = 172
const BOX_H = 154
const SLOTS = [
  { x: 12, y: 74 },
  { x: 206, y: 74 },
  { x: 109, y: 248 },
]

export function generateThreeWayWorkbench(seed: number): ThreeWayScenario {
  const rng = createRng(seed)
  const feed = pick(rng, ['sw1', 'sw2', 'light'] as const)
  const order = shuffle(rng, ['sw1', 'sw2', 'light'] as const)
  const boxes: EquipmentBox[] = order.map((id, index) => {
    const slot = SLOTS[index] ?? SLOTS[0]!
    return {
      id,
      kind: id === 'light' ? 'light' : 'switch',
      label: id === 'sw1' ? 'Switch 1' : id === 'sw2' ? 'Switch 2' : 'Light Fixture',
      x: slot.x,
      y: slot.y,
      w: BOX_W,
      h: BOX_H,
    }
  })

  const feedBox: EquipmentBox = {
    id: 'feed',
    kind: 'feed',
    label: `120V LINE FEED · enters at ${feedLabel(feed)}`,
    x: 18,
    y: 8,
    w: 354,
    h: 46,
  }

  const lugs: Lug[] = [
    lug('pwr-hot', 'LINE hot (black)', 'HOT', feedBox.x + 86, feedBox.y + 32, 'black', 'hot', 'bottom'),
    lug('pwr-neu', 'LINE neutral (white)', 'NEU', feedBox.x + 177, feedBox.y + 32, 'silver', 'neutral', 'bottom'),
    lug('pwr-gnd', 'LINE ground (green)', 'GND', feedBox.x + 268, feedBox.y + 32, 'green', 'ground', 'bottom'),
    ...switchLugs('sw1', boxOf(boxes, 'sw1')),
    ...switchLugs('sw2', boxOf(boxes, 'sw2')),
    ...lightLugs(boxOf(boxes, 'light')),
  ]

  return {
    kind: 'threeWay',
    seed,
    title: '3-Way Switch + Light',
    prompt: `Power enters at ${feedLabel(feed)}. Wire both 3-way switches and the light, tying white neutrals together at each switch box wire nut (404.2(C)). Hit SIMULATE, then flip either switch to watch current flow.`,
    feed,
    order,
    boxes: [feedBox, ...boxes],
    lugs,
    gauges: ['14 AWG', '12 AWG'],
    canvas: { w: 390, h: 410 },
  }
}

export function simulateThreeWay(scenario: ThreeWayScenario, play: WorkbenchPlay): SimReport {
  void scenario
  const lamps: LampState[] = (['up', 'down'] as SwitchPos[]).flatMap((sw1) =>
    (['up', 'down'] as SwitchPos[]).map((sw2) => {
      const live = liveThreeWay(play.wires, sw1, sw2)
      return { sw1, sw2, lightOn: live.lightOn }
    }),
  )
  const current = liveThreeWay(play.wires, play.sw1, play.sw2)
  const shorted = (['up', 'down'] as SwitchPos[]).some((sw1) =>
    (['up', 'down'] as SwitchPos[]).some((sw2) => liveThreeWay(play.wires, sw1, sw2).shorted),
  )
  const checks = gradeThreeWay(play, lamps, shorted)
  const score = checks.filter((item) => item.ok).length
  return {
    passed: checks.every((item) => item.ok),
    score,
    total: checks.length,
    shorted,
    lightOn: current.lightOn,
    panelLive: false,
    transfer: 'none',
    checks,
    lamps,
    energizedLugs: current.energized,
    hotLugs: current.hotLugs,
    returnLugs: current.returnLugs,
    faultLugs: current.faultLugs,
  }
}

export function liveThreeWay(
  wires: DrawnWire[],
  sw1: SwitchPos,
  sw2: SwitchPos,
): {
  lightOn: boolean
  shorted: boolean
  energized: string[]
  hotLugs: string[]
  returnLugs: string[]
  faultLugs: string[]
  parent: Map<string, string>
} {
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
  const lightOn =
    !shorted &&
    sameNet(parent, 'lt-hot', 'pwr-hot') &&
    sameNet(parent, 'lt-neu', 'pwr-neu') &&
    !sameNet(parent, 'lt-hot', 'lt-neu')

  const hotLugs = shorted ? [] : ids.filter((id) => sameNet(parent, id, 'pwr-hot'))
  const returnLugs =
    !shorted && lightOn ? ids.filter((id) => sameNet(parent, id, 'pwr-neu')) : []
  const faultLugs = shorted
    ? ids.filter((id) => sameNet(parent, id, 'pwr-hot') || sameNet(parent, id, 'pwr-neu'))
    : []
  const energized = [...new Set([...hotLugs, ...returnLugs])]

  return { lightOn, shorted, energized, hotLugs, returnLugs, faultLugs, parent }
}

export function solveThreeWay(scenario: ThreeWayScenario): WorkbenchPlay {
  const feedCommon = scenario.feed === 'sw2' ? 'sw2-com' : 'sw1-com'
  const switchedCommon = scenario.feed === 'sw2' ? 'sw1-com' : 'sw2-com'

  const neutralChain: Array<[string, string]> =
    scenario.feed === 'sw2'
      ? [
          ['pwr-neu', 'sw2-neu'],
          ['sw2-neu', 'sw1-neu'],
          ['sw1-neu', 'lt-neu'],
        ]
      : scenario.feed === 'light'
        ? [
            ['pwr-neu', 'lt-neu'],
            ['lt-neu', 'sw1-neu'],
            ['sw1-neu', 'sw2-neu'],
          ]
        : [
            ['pwr-neu', 'sw1-neu'],
            ['sw1-neu', 'sw2-neu'],
            ['sw2-neu', 'lt-neu'],
          ]

  const groundChain: Array<[string, string]> =
    scenario.feed === 'sw2'
      ? [
          ['pwr-gnd', 'sw2-gnd'],
          ['sw2-gnd', 'sw1-gnd'],
          ['sw1-gnd', 'lt-gnd'],
        ]
      : scenario.feed === 'light'
        ? [
            ['pwr-gnd', 'lt-gnd'],
            ['lt-gnd', 'sw1-gnd'],
            ['sw1-gnd', 'sw2-gnd'],
          ]
        : [
            ['pwr-gnd', 'sw1-gnd'],
            ['sw1-gnd', 'sw2-gnd'],
            ['sw2-gnd', 'lt-gnd'],
          ]

  const wires: Array<[string, string, DrawnWire['color'], string]> = [
    ['pwr-hot', feedCommon, 'black', '14 AWG'],
    ['sw1-t1', 'sw2-t1', 'red', '14 AWG'],
    ['sw1-t2', 'sw2-t2', 'red', '14 AWG'],
    [switchedCommon, 'lt-hot', 'black', '14 AWG'],
    ...neutralChain.map(([a, b]): [string, string, DrawnWire['color'], string] => [a, b, 'white', '14 AWG']),
    ...groundChain.map(([a, b]): [string, string, DrawnWire['color'], string] => [a, b, 'green', '14 AWG']),
  ]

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
  const sw1Toggles = paddleToggles(lamps, 'sw1')
  const sw2Toggles = paddleToggles(lamps, 'sw2')

  const neutralsAtSwitches = sameNet(parent, 'sw1-neu', 'pwr-neu') && sameNet(parent, 'sw2-neu', 'pwr-neu')
  const lightNeutral = sameNet(parent, 'lt-neu', 'pwr-neu')
  const grounds =
    sameNet(parent, 'sw1-gnd', 'pwr-gnd') &&
    sameNet(parent, 'sw2-gnd', 'pwr-gnd') &&
    sameNet(parent, 'lt-gnd', 'pwr-gnd')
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
      'neutral-at-switches',
      neutralsAtSwitches && lightNeutral,
      'Neutrals tied through both switch boxes and to the light',
      '404.2(C)',
      '2023 NEC 404.2(C) requires the grounded conductor at lighting switch locations. Tie incoming and outgoing white neutrals at each box wire nut without switching the neutral.',
      neutralsAtSwitches && lightNeutral
        ? 'Neutrals are tied at both switch boxes and reach the light.'
        : 'A switch box wire nut or the light silver screw is missing neutral.',
    ),
    check(
      'grounds',
      grounds,
      'Equipment ground to both switch yokes and the light',
      '404.9(B)',
      'Metal yokes and fixture frames must be grounded. Land the equipment grounding conductor on the green screw at both 3-way switches and the light fixture.',
      grounds ? 'Every green ground screw is bonded to LINE ground.' : 'A green ground screw is open.',
    ),
    check(
      'colors-gauges',
      colorsOk && gaugeOk && play.wires.length > 0,
      'Identified conductors and branch-circuit gauge',
      '200.6',
      'White or gray identifies the grounded conductor, green or bare identifies equipment ground, and 14 AWG or 12 AWG copper fits lighting circuits under 240.4(D).',
      colorsOk && gaugeOk ? 'Colors and gauges match the lighting circuit.' : 'A conductor color or gauge does not match its job.',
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
  ]
}

function switchLugs(prefix: string, box: EquipmentBox): Lug[] {
  return [
    lug(`${prefix}-com`, `${box.label} Common (black screw)`, 'COM', box.x + 42, box.y + 58, 'black', 'common', 'left'),
    lug(`${prefix}-gnd`, `${box.label} Ground (green screw)`, 'GND', box.x + 42, box.y + 102, 'green', 'ground', 'left'),
    lug(`${prefix}-t1`, `${box.label} Traveler 1 (brass screw)`, 'T1', box.x + 130, box.y + 58, 'brass', 'traveler', 'right'),
    lug(`${prefix}-t2`, `${box.label} Traveler 2 (brass screw)`, 'T2', box.x + 130, box.y + 102, 'brass', 'traveler', 'right'),
    lug(
      `${prefix}-neu`,
      `${box.label} Neutral Wire Nut (tie neutrals)`,
      'N TIE',
      box.x + 86,
      box.y + 136,
      'silver',
      'neutral',
      'bottom',
      'wirenut',
    ),
  ]
}

function lightLugs(box: EquipmentBox): Lug[] {
  return [
    lug('lt-hot', `${box.label} Hot (brass screw)`, 'HOT', box.x + 34, box.y + 78, 'brass', 'hot', 'left'),
    lug('lt-neu', `${box.label} Neutral (silver screw)`, 'NEU', box.x + 138, box.y + 78, 'silver', 'neutral', 'right'),
    lug('lt-gnd', `${box.label} Ground (green screw)`, 'GND', box.x + 86, box.y + 136, 'green', 'ground', 'bottom'),
  ]
}

function boxOf(boxes: EquipmentBox[], id: string): EquipmentBox {
  const box = boxes.find((entry) => entry.id === id)
  if (!box) throw new Error(`Missing box ${id}`)
  return box
}

function lug(
  id: string,
  label: string,
  shortLabel: string,
  x: number,
  y: number,
  screw: Lug['screw'],
  role: Lug['role'],
  side: LugSide,
  visual: LugVisual = 'screw',
): Lug {
  return { id, label, shortLabel, x, y, screw, role, side, visual }
}

function feedLabel(feed: ThreeWayScenario['feed']): string {
  if (feed === 'sw1') return 'Switch 1'
  if (feed === 'sw2') return 'Switch 2'
  return 'the Light'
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
