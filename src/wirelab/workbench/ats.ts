import { chance, createRng } from '../rng.ts'
import { connectedToAny, sameNet, unionFind, type GraphEdge } from './graph.ts'
import type {
  AtsScenario,
  DrawnWire,
  EquipmentBox,
  Lug,
  PowerSource,
  SimCheck,
  SimReport,
  WorkbenchPlay,
} from './types.ts'

export function generateAtsWorkbench(seed: number): AtsScenario {
  const rng = createRng(seed)
  const meterSide = chance(rng) ? 'left' : 'right'
  const panelSide = chance(rng) ? 'left' : 'right'
  const material = chance(rng) ? '2/0 AWG Cu' : '4/0 AWG Al'
  const meterX = meterSide === 'left' ? 10 : 210
  const panelX = panelSide === 'left' ? 10 : 210
  const genX = meterSide === 'left' ? 210 : 10
  const atsBay = { x: 16, y: 150, w: 358, h: 176 }

  const boxes: EquipmentBox[] = [
    { id: 'meter', kind: 'meter', label: 'Meter base', x: meterX, y: 8, w: 170, h: 116 },
    { id: 'generator', kind: 'generator', label: 'Generator', x: genX, y: 8, w: 170, h: 116 },
    { id: 'bay', kind: 'bay', label: 'ATS bay', x: atsBay.x, y: atsBay.y, w: atsBay.w, h: atsBay.h },
    { id: 'panel', kind: 'panel', label: '200A panel', x: panelX, y: 348, w: 170, h: 156 },
    { id: 'rods', kind: 'rods', label: 'Ground rods', x: panelSide === 'left' ? 220 : 18, y: 456, w: 150, h: 56 },
  ]

  const meter = boxes[0]!
  const generator = boxes[1]!
  const panel = boxes[3]!
  const rods = boxes[4]!

  const lugs: Lug[] = [
    ...meterLugs(meter),
    ...atsLugs(atsBay),
    ...panelLugs(panel),
    ...generatorLugs(generator),
    lug('rod-clamp', 'Rod clamp', rods.x + 70, rods.y + 20, 'green', 'ground'),
  ]

  return {
    kind: 'ats200',
    seed,
    title: '200A Service + SE-Rated ATS',
    prompt: `Meter on the ${meterSide}, 200A panel on the ${panelSide}. Place the SE-rated ATS, snap Schedule 40 PVC, then land lug-to-lug conductors. Bond only at the ATS. Keep panel neutrals and grounds apart (250.24(B)). Service conductors: ${material}.`,
    meterSide,
    panelSide,
    material,
    boxes,
    lugs,
    gauges: ['2/0 Cu', '4/0 Al', '6 AWG Cu', '4 AWG Cu'],
    atsBay,
    canvas: { w: 390, h: 522 },
  }
}

export function simulateAts(scenario: AtsScenario, play: WorkbenchPlay): SimReport {
  const utility = liveAts(scenario, play, 'utility')
  const generator = liveAts(scenario, play, 'generator')
  const current = play.source === 'generator' ? generator : utility
  const checks = gradeAts(scenario, play, utility, generator)
  const score = checks.filter((check) => check.ok).length
  return {
    passed: checks.every((check) => check.ok),
    score,
    total: checks.length,
    shorted: current.shorted,
    lightOn: false,
    outletLive: false,
    panelLive: current.panelLive,
    transfer: current.transfer,
    checks,
    lamps: [],
    energizedLugs: current.energized,
  }
}

export function liveAts(
  scenario: AtsScenario,
  play: WorkbenchPlay,
  source: PowerSource,
): {
  panelLive: boolean
  shorted: boolean
  transfer: SimReport['transfer']
  energized: string[]
  parent: Map<string, string>
} {
  const ids = scenario.lugs.map((lug) => lug.id)
  const edges: GraphEdge[] = [
    ...play.wires.map((wire) => ({ a: wire.a, b: wire.b })),
    ...atsInternals(play, source),
  ]
  if (play.atsMbj) edges.push({ a: 'ats-n-bar', b: 'ats-g-bar' })
  if (play.panelBond) edges.push({ a: 'panel-n-bar', b: 'panel-g-bar' })

  const parent = unionFind(ids, edges)
  const l1 = source === 'utility' ? 'meter-l1' : 'gen-l1'
  const l2 = source === 'utility' ? 'meter-l2' : 'gen-l2'
  const neu = source === 'utility' ? 'meter-n' : 'gen-n'
  const otherL1 = source === 'utility' ? 'gen-l1' : 'meter-l1'
  const shorted =
    sameNet(parent, l1, neu) ||
    sameNet(parent, l2, neu) ||
    sameNet(parent, l1, 'ats-g-bar') ||
    sameNet(parent, 'panel-l1', 'panel-n-bar')
  const parallel = sameNet(parent, 'meter-l1', 'gen-l1') || sameNet(parent, 'meter-l2', 'gen-l2')
  const panelLive =
    play.atsPlaced &&
    !shorted &&
    !parallel &&
    sameNet(parent, 'panel-l1', l1) &&
    sameNet(parent, 'panel-l2', l2) &&
    sameNet(parent, 'panel-n-bar', neu) &&
    !sameNet(parent, 'panel-l1', otherL1)
  const transfer: SimReport['transfer'] = parallel ? 'parallel' : panelLive ? source : 'none'
  const sources = source === 'utility' ? ['meter-l1', 'meter-l2', 'meter-n'] : ['gen-l1', 'gen-l2', 'gen-n']
  const energized = ids.filter((id) => connectedToAny(parent, id, sources) || (play.atsMbj && connectedToAny(parent, id, ['ats-g-bar', 'rod-clamp'])))
  return { panelLive, shorted, transfer, energized, parent }
}

export function solveAts(scenario: AtsScenario): WorkbenchPlay {
  const service = scenario.material === '2/0 AWG Cu' ? '2/0 Cu' : '4/0 Al'
  const wires: Array<[string, string, DrawnWire['color'], string]> = [
    ['meter-l1', 'ats-util-l1', 'black', service],
    ['meter-l2', 'ats-util-l2', 'red', service],
    ['meter-n', 'ats-util-n', 'white', service],
    ['ats-load-l1', 'panel-l1', 'black', service],
    ['ats-load-l2', 'panel-l2', 'red', service],
    ['ats-load-n', 'panel-n-bar', 'white', service],
    ['ats-g-bar', 'panel-g-bar', 'green', '6 AWG Cu'],
    ['gen-l1', 'ats-gen-l1', 'black', service],
    ['gen-l2', 'ats-gen-l2', 'red', service],
    ['gen-n', 'ats-gen-n', 'white', service],
    ['gen-g', 'ats-g-bar', 'green', '6 AWG Cu'],
    ['ats-g-bar', 'rod-clamp', 'green', '4 AWG Cu'],
  ]
  return {
    tool: 'wire',
    color: 'black',
    gauge: service,
    pendingLugId: null,
    pendingEquipId: null,
    placeChoice: 'se-200',
    wires: wires.map((entry, index) => ({
      id: `sol-${index}`,
      a: entry[0],
      b: entry[1],
      color: entry[2],
      gauge: entry[3],
    })),
    atsPlaced: true,
    atsKind: 'se-200',
    pvc: ['meter-ats', 'ats-panel', 'ats-gen'],
    atsMbj: true,
    panelBond: false,
    sw1: 'up',
    sw2: 'up',
    source: 'utility',
    showSchematic: false,
    history: [],
  }
}

function gradeAts(
  scenario: AtsScenario,
  play: WorkbenchPlay,
  utility: ReturnType<typeof liveAts>,
  generator: ReturnType<typeof liveAts>,
): SimCheck[] {
  const parent = unionFind(
    scenario.lugs.map((lug) => lug.id),
    [
      ...play.wires.map((wire) => ({ a: wire.a, b: wire.b })),
      ...(play.atsMbj ? [{ a: 'ats-n-bar', b: 'ats-g-bar' }] : []),
      ...(play.panelBond ? [{ a: 'panel-n-bar', b: 'panel-g-bar' }] : []),
    ],
  )
  const serviceGauge = scenario.material === '2/0 AWG Cu' ? '2/0 Cu' : '4/0 Al'
  const serviceWires = play.wires.filter((wire) => isServicePair(wire))
  const gec = play.wires.find((wire) => wire.a === 'rod-clamp' || wire.b === 'rod-clamp')
  const egc = play.wires.find(
    (wire) =>
      (wire.a === 'ats-g-bar' && wire.b === 'panel-g-bar') || (wire.b === 'ats-g-bar' && wire.a === 'panel-g-bar'),
  )
  const panelSeparated = !sameNet(parent, 'panel-n-bar', 'panel-g-bar') && !play.panelBond
  const atsBonded = play.atsMbj || sameNet(parent, 'ats-n-bar', 'ats-g-bar')
  const gecLanded = sameNet(parent, 'rod-clamp', 'ats-g-bar') || sameNet(parent, 'rod-clamp', 'ats-n-bar')
  const pvcOk = play.pvc.includes('meter-ats') && play.pvc.includes('ats-panel') && play.pvc.includes('ats-gen')

  return [
    check(
      'ats-se',
      play.atsPlaced && play.atsKind === 'se-200',
      '200A SE-rated ATS is the service disconnect',
      '702.5(A)',
      'Optional standby transfer equipment must be listed and must not parallel utility and generator. When the ATS is the service disconnect it must be listed for use as service equipment, and 702.4 requires it to match the 200A service.',
      play.atsKind === 'se-200' ? 'SE-rated 200A ATS is on the wall.' : 'Place the 200A SE-rated ATS in the bay.',
    ),
    check(
      'pvc',
      pvcOk,
      'Schedule 40 PVC from meter to ATS to panel and generator',
      '352.10',
      'Snap continuous PVC raceways Meter → ATS → Panel and ATS → Generator so the conductors stay in a wiring method.',
      pvcOk ? 'All three PVC runs are snapped.' : 'A PVC run is missing.',
    ),
    check(
      'utility-transfer',
      utility.panelLive && utility.transfer === 'utility',
      'Utility ON feeds the 200A panel through the ATS',
      '702.5(A)',
      'With utility present, the ATS connects the meter load lugs to the panel mains and keeps the generator isolated.',
      utility.panelLive ? 'Panel is live from the utility.' : 'Panel is dark on utility power.',
    ),
    check(
      'gen-transfer',
      generator.panelLive && generator.transfer === 'generator',
      'Generator outage transfer restores the panel',
      '702.4',
      'When the utility drops, the ATS must carry the optional standby load from the generator without paralleling the two sources.',
      generator.panelLive ? 'Panel transferred to the generator.' : 'Panel did not pick up the generator.',
    ),
    check(
      'mbj-ats',
      atsBonded,
      'Main bonding jumper only at the SE-rated ATS',
      '250.24(C)',
      'The main bonding jumper connects the grounded conductor to the enclosure and equipment grounding conductors in the service disconnect. Here that disconnect is the SE-rated ATS.',
      atsBonded ? 'ATS neutral and ground are bonded.' : 'Tap the ATS MBJ screw to install the main bonding jumper.',
    ),
    check(
      'panel-isolated',
      panelSeparated,
      'Panel neutrals and grounds stay separated',
      '250.24(B)',
      '2023 NEC 250.24(B) forbids reconnecting the grounded conductor to the enclosure or equipment grounding conductors on the load side of the service disconnect. Leave the panel MBJ screw open.',
      panelSeparated ? 'Downstream neutral bar is isolated from the ground bar.' : 'Panel neutral and ground are bonded — a 250.24(B) violation.',
    ),
    check(
      'service-size',
      serviceWires.length >= 6 && serviceWires.every((wire) => wire.gauge === serviceGauge),
      `Service and feeder conductors sized ${scenario.material}`,
      '310.12',
      `A 200-ampere dwelling service that carries the entire load may use ${scenario.material} under Table 310.12. Use that same size from the meter through the ATS to the panel mains.`,
      serviceWires.every((wire) => wire.gauge === serviceGauge)
        ? `Landed ${serviceGauge} on the service and feeder hots and neutrals.`
        : `Need ${serviceGauge} on the 200A service and feeder.`,
    ),
    check(
      'gec',
      gecLanded && gec?.gauge === '4 AWG Cu' && gec.color === 'green',
      '4 AWG copper GEC to the ground rods',
      '250.66',
      'Table 250.66 sizes the grounding electrode conductor for 2/0 copper or 4/0 aluminum service conductors at 4 AWG copper. Land it from the ATS grounding point to the rod clamp.',
      gecLanded ? 'GEC reaches the rod clamp.' : 'GEC is not landed on the rods.',
    ),
    check(
      'egc',
      Boolean(egc && egc.color === 'green' && (egc.gauge === '6 AWG Cu' || egc.gauge === '4 AWG Cu')),
      'Feeder equipment grounding conductor to the panel ground bar',
      '250.122',
      'The feeder on the load side of the ATS is not a service conductor. Table 250.122 calls for 6 AWG copper with a 200-ampere overcurrent device. Land it on the panel equipment grounding bar, not the isolated neutral bar.',
      egc ? 'Feeder EGC lands on the panel ground bar.' : 'Panel ground bar is open.',
    ),
  ]
}

function atsInternals(play: WorkbenchPlay, source: PowerSource): GraphEdge[] {
  if (!play.atsPlaced) return []
  const edges: GraphEdge[] = [
    { a: 'ats-util-n', b: 'ats-n-bar' },
    { a: 'ats-gen-n', b: 'ats-n-bar' },
    { a: 'ats-load-n', b: 'ats-n-bar' },
  ]
  if (source === 'utility') {
    edges.push({ a: 'ats-util-l1', b: 'ats-load-l1' }, { a: 'ats-util-l2', b: 'ats-load-l2' })
  } else {
    edges.push({ a: 'ats-gen-l1', b: 'ats-load-l1' }, { a: 'ats-gen-l2', b: 'ats-load-l2' })
  }
  return edges
}

function isServicePair(wire: DrawnWire): boolean {
  const ends = [wire.a, wire.b]
  const serviceIds = [
    'meter-l1',
    'meter-l2',
    'meter-n',
    'ats-util-l1',
    'ats-util-l2',
    'ats-util-n',
    'ats-load-l1',
    'ats-load-l2',
    'ats-load-n',
    'panel-l1',
    'panel-l2',
    'panel-n-bar',
    'gen-l1',
    'gen-l2',
    'gen-n',
    'ats-gen-l1',
    'ats-gen-l2',
    'ats-gen-n',
  ]
  return ends.every((id) => serviceIds.includes(id))
}

function meterLugs(box: EquipmentBox): Lug[] {
  return [
    lug('meter-l1', 'Meter L1', box.x + 40, box.y + 96, 'lug', 'hot'),
    lug('meter-l2', 'Meter L2', box.x + 84, box.y + 96, 'lug', 'hot'),
    lug('meter-n', 'Meter N', box.x + 128, box.y + 96, 'lug', 'neutral'),
  ]
}

function atsLugs(bay: { x: number; y: number; w: number; h: number }): Lug[] {
  return [
    lug('ats-util-l1', 'ATS util L1', bay.x + 40, bay.y + 40, 'lug', 'hot'),
    lug('ats-util-l2', 'ATS util L2', bay.x + 84, bay.y + 40, 'lug', 'hot'),
    lug('ats-util-n', 'ATS util N', bay.x + 128, bay.y + 40, 'lug', 'neutral'),
    lug('ats-gen-l1', 'ATS gen L1', bay.x + bay.w - 128, bay.y + 40, 'lug', 'hot'),
    lug('ats-gen-l2', 'ATS gen L2', bay.x + bay.w - 84, bay.y + 40, 'lug', 'hot'),
    lug('ats-gen-n', 'ATS gen N', bay.x + bay.w - 40, bay.y + 40, 'lug', 'neutral'),
    lug('ats-load-l1', 'ATS load L1', bay.x + 40, bay.y + 140, 'lug', 'hot'),
    lug('ats-load-l2', 'ATS load L2', bay.x + 84, bay.y + 140, 'lug', 'hot'),
    lug('ats-load-n', 'ATS load N', bay.x + 128, bay.y + 140, 'lug', 'neutral'),
    lug('ats-n-bar', 'ATS neutral bar', bay.x + 200, bay.y + 140, 'silver', 'neutral'),
    lug('ats-g-bar', 'ATS ground bar', bay.x + 248, bay.y + 140, 'green', 'ground'),
    lug('ats-mbj', 'ATS MBJ screw', bay.x + 300, bay.y + 140, 'green', 'mbj'),
  ]
}

function panelLugs(box: EquipmentBox): Lug[] {
  return [
    lug('panel-l1', 'Panel main L1', box.x + 44, box.y + 36, 'lug', 'hot'),
    lug('panel-l2', 'Panel main L2', box.x + 124, box.y + 36, 'lug', 'hot'),
    lug('panel-n-bar', 'Panel neutral bar', box.x + 40, box.y + 124, 'silver', 'neutral'),
    lug('panel-g-bar', 'Panel ground bar', box.x + 128, box.y + 124, 'green', 'ground'),
    lug('panel-mbj', 'Panel MBJ screw', box.x + 84, box.y + 124, 'green', 'bond'),
  ]
}

function generatorLugs(box: EquipmentBox): Lug[] {
  return [
    lug('gen-l1', 'Gen L1', box.x + 32, box.y + 100, 'lug', 'hot'),
    lug('gen-l2', 'Gen L2', box.x + 68, box.y + 100, 'lug', 'hot'),
    lug('gen-n', 'Gen N', box.x + 104, box.y + 100, 'lug', 'neutral'),
    lug('gen-g', 'Gen G', box.x + 140, box.y + 100, 'green', 'ground'),
  ]
}

function lug(id: string, label: string, x: number, y: number, screw: Lug['screw'], role: Lug['role']): Lug {
  return { id, label, x, y, screw, role }
}

function check(id: string, ok: boolean, title: string, citation: string, explanation: string, detail: string): SimCheck {
  return { id, ok, title, citation, explanation, detail }
}
