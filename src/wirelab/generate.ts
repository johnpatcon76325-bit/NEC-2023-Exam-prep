import { BRANCH_LOADS, gecForElectrodes, table250_66Copper, table250_122Copper } from './nec.ts'
import { chance, createRng, pick, shuffle, type Rng } from './rng.ts'
import type {
  LoadSlot,
  Scenario,
  ScenarioKind,
  SceneMark,
  Side,
  Target,
  Terminal,
  TrayItem,
  WireLabSession,
} from './types.ts'

const KINDS: ScenarioKind[] = ['ats200', 'service400', 'threeWay', 'gaugeMatch', 'meterGround']

export function generateSession(seed: number): WireLabSession {
  const rng = createRng(seed)
  const order = shuffle(rng, KINDS)
  return {
    seed,
    scenarios: order.map((kind, index) => generateScenario(kind, rng, `${seed}-${index}-${kind}`)),
  }
}

export function generateScenario(kind: ScenarioKind, rng: Rng, id: string): Scenario {
  if (kind === 'ats200') return generateAts200(rng, id)
  if (kind === 'service400') return generateService400(rng, id)
  if (kind === 'threeWay') return generateThreeWay(rng, id)
  if (kind === 'gaugeMatch') return generateGaugeMatch(rng, id)
  return generateMeterGround(rng, id)
}

function generateAts200(rng: Rng, id: string): Scenario {
  const meterSide: Side = chance(rng) ? 'left' : 'right'
  const panelSide: Side = chance(rng) ? 'left' : 'right'
  const stacked = meterSide === panelSide
  const material = chance(rng) ? '2/0 AWG Cu' : '4/0 AWG Al'
  const electrodes = pick(rng, ['rods', 'ufer', 'both'] as const)
  const panelPlace = chance(rng) ? 'interior' : 'exterior'
  const gec = gecForElectrodes(table250_66Copper(material), electrodes)
  const egc = table250_122Copper(200)

  const meter = mark('meter', 'meter', 'Meter', meterSide === 'left' ? 12 : 198, 24, 150, 88)
  const panel = mark('panel', 'panel200', '200A panel', panelSide === 'left' ? 12 : 198, 278, 150, 88)
  const atsBay = stacked
    ? target('bay-ats', 'ATS bay', meterSide === 'left' ? 12 : 188, 128, 160, 64, 1)
    : target('bay-ats', 'ATS bay', 100, 128, 160, 64, 1)
  const decoyBay = stacked
    ? target('bay-decoy', 'Wrong bay', meterSide === 'left' ? 188 : 12, 128, 160, 64, 1)
    : target('bay-decoy', 'Wrong bay', meterSide === 'left' ? 12 : 188, 210, 160, 56, 1)
  const generator = mark(
    'gen',
    'generator',
    'Generator',
    stacked ? (meterSide === 'left' ? 188 : 12) : meterSide === 'left' ? 188 : 12,
    210,
    160,
    70,
  )

  const marks: SceneMark[] = [
    mark('wall', 'wall', panelPlace, 0, 0, 360, 400),
    meter,
    panel,
    generator,
    electrodes !== 'ufer' ? mark('rods', 'rods', 'Ground rods', 16, 372, 90, 24) : mark('ufer', 'ufer', 'Ufer', 16, 372, 90, 24),
  ]
  if (electrodes === 'both') marks.push(mark('ufer', 'ufer', 'Ufer', 250, 372, 94, 24))

  const targets: Target[] = [
    atsBay,
    decoyBay,
    target('pvc-meter-ats', 'PVC meter → ATS', 16, 118, 328, 44, 2),
    target('pvc-ats-panel', 'PVC ATS → panel', 16, 170, 328, 44, 2),
    target('pvc-ats-gen', 'PVC ATS → generator', 16, 222, 328, 44, 2),
    target('pvc-wrong', 'Spare PVC path', 16, 274, 328, 44, 2),
    target('lug-l1', 'L1 lug', 16, 118, 156, 44, 3),
    target('lug-l2', 'L2 lug', 188, 118, 156, 44, 3),
    target('lug-n', 'Neutral lug', 16, 170, 156, 44, 3),
    target('lug-egc', 'EGC lug', 188, 170, 156, 44, 3),
    target('lug-gec', 'GEC lug', 16, 222, 156, 44, 3),
    target('bond-ats', 'ATS bond', 188, 222, 156, 44, 3),
    target('bond-panel', 'Panel bond', 16, 274, 156, 44, 3),
    target('panel-n-bar', 'Panel N bar', 188, 274, 156, 44, 3),
    target('panel-g-bar', 'Panel G bar', 16, 326, 328, 44, 3),
  ]

  const tray: TrayItem[] = [
    item('ats-se-200', '200A SE ATS', 'Service-rated', 'equipment', '#f0a202'),
    item('ats-nonse', '200A ATS', 'Not SE-rated', 'equipment', '#93a4b8'),
    item('ats-100', '100A SE ATS', 'Too small', 'equipment', '#6d8094'),
    item('pvc-sch80', 'Sch 80 PVC', 'Service raceway', 'pvc', '#9aa3ad'),
    item('pvc-sch40', 'Sch 40 PVC', 'Not for damage', 'pvc', '#c5ced6'),
    item('wire-l1', 'L1', material, 'wire', '#1b1406'),
    item('wire-l2', 'L2', material, 'wire', '#ef5b5b'),
    item('wire-n', 'Neutral', material, 'wire', '#eef3f8'),
    item('wire-egc', 'EGC', egc, 'wire', '#1fbf75'),
    item('wire-gec', 'GEC', gec.required, 'wire', '#1fbf75'),
    item('wire-gec-small', 'GEC', '8 AWG Cu', 'wire', '#6d8094'),
    item('mbj', 'Main bond', 'MBJ jumper', 'bond', '#f0a202'),
    item('iso-n', 'Isolate N', 'No panel bond', 'bond', '#eef3f8'),
    item('bond-n-g', 'Bond N-G', 'Wrong here', 'bond', '#ef5b5b'),
  ]

  return {
    id,
    kind: 'ats200',
    title: '200A service + ATS',
    prompt: `Meter on the ${meterSide}, 200A panel ${panelPlace} on the ${panelSide}. Place the SE-rated ATS between them, run the PVC, then land ${material} service conductors. The main bonding jumper belongs only in the SE-rated ATS. Separate neutrals and grounds in the downstream panel.`,
    mode: 'place',
    layout: {
      meterSide,
      panelSide,
      stacked: stacked ? 'yes' : 'no',
      material,
      electrodes,
      panelPlace,
    },
    marks,
    tray,
    targets,
    terminals: [],
    loads: [],
    stages: ['Place the ATS', 'Place PVC runs', 'Land wires and bonds'],
    checks: [
      {
        kind: 'place',
        id: 'ats-bay',
        targetId: 'bay-ats',
        accept: ['ats-se-200'],
        title: 'SE-rated ATS in the service bay',
        citation: '702.5(A)',
        heading: 'Transfer Equipment',
        explanation:
          'Optional standby systems need listed transfer equipment that cannot parallel the utility and the generator. When the ATS is the service disconnect, it must be listed for use as service equipment.',
      },
      {
        kind: 'place',
        id: 'pvc-1',
        targetId: 'pvc-meter-ats',
        accept: ['pvc-sch80'],
        title: 'Schedule 80 PVC from meter to ATS',
        citation: '230.50(B)',
        heading: 'Protection of Service Cables and Raceways',
        explanation:
          'Service raceways exposed to physical damage need the protection required by 230.50. Schedule 80 PVC is the usual above-grade choice for that service nipple.',
      },
      {
        kind: 'place',
        id: 'pvc-2',
        targetId: 'pvc-ats-panel',
        accept: ['pvc-sch80', 'pvc-sch40'],
        title: 'PVC from ATS to the 200A panel',
        citation: '352.10',
        heading: 'PVC Conduit Uses Permitted',
        explanation:
          'After the service disconnect, the feeder to the indoor panel may run in PVC. Keep the raceway continuous from enclosure to enclosure.',
      },
      {
        kind: 'place',
        id: 'pvc-3',
        targetId: 'pvc-ats-gen',
        accept: ['pvc-sch80', 'pvc-sch40'],
        title: 'PVC from ATS to the generator',
        citation: '702.5(A)',
        heading: 'Transfer Equipment',
        explanation:
          'The generator conductors land in the transfer switch, not in the meter. Run a dedicated raceway from the ATS to the generator.',
      },
      {
        kind: 'place',
        id: 'l1',
        targetId: 'lug-l1',
        accept: ['wire-l1'],
        title: `Land L1 (${material})`,
        citation: 'Table 310.12',
        heading: 'Dwelling Service Conductors',
        explanation: `A 200-ampere dwelling service that carries the entire load may use ${material} under Table 310.12.`,
      },
      {
        kind: 'place',
        id: 'l2',
        targetId: 'lug-l2',
        accept: ['wire-l2'],
        title: `Land L2 (${material})`,
        citation: 'Table 310.12',
        heading: 'Dwelling Service Conductors',
        explanation: `L2 is the same size as L1 on this 120/240-volt dwelling service: ${material}.`,
      },
      {
        kind: 'place',
        id: 'neutral',
        targetId: 'lug-n',
        accept: ['wire-n'],
        title: 'Land the grounded service conductor',
        citation: '250.24(D)',
        heading: 'Grounded Conductor Brought to Service Equipment',
        explanation:
          'The grounded service conductor is routed with the ungrounded conductors to the service disconnect and landed on the neutral terminal.',
      },
      {
        kind: 'place',
        id: 'egc',
        targetId: 'lug-egc',
        accept: ['wire-egc'],
        title: `Land the ${egc} feeder EGC`,
        citation: 'Table 250.122',
        heading: 'Equipment Grounding Conductor Size',
        explanation:
          'The feeder on the load side of the ATS is not a service conductor. A 200-ampere overcurrent device takes a 6 AWG copper equipment grounding conductor from Table 250.122.',
      },
      {
        kind: 'place',
        id: 'gec',
        targetId: 'lug-gec',
        accept: ['wire-gec'],
        title: `Land the ${gec.required} GEC`,
        citation: gec.citation,
        heading: gec.heading,
        explanation: gec.explanation,
      },
      {
        kind: 'bond',
        id: 'mbj-ats',
        targetId: 'bond-ats',
        accept: ['mbj'],
        title: 'Main bonding jumper only at the SE-rated ATS',
        citation: '250.24(C)',
        heading: 'Main Bonding Jumper',
        explanation:
          'The main bonding jumper connects the grounded conductor to the enclosure and equipment grounding conductors inside each service disconnect. Here that disconnect is the SE-rated ATS.',
      },
      {
        kind: 'bond',
        id: 'panel-isolated',
        targetId: 'bond-panel',
        accept: ['iso-n'],
        title: 'No main bonding jumper in the 200A panel',
        citation: '250.24(B)',
        heading: 'Load-Side Grounding Connections',
        explanation:
          '2023 NEC 250.24(B) — formerly 250.24(A)(5) in the 2020 edition — forbids reconnecting the grounded conductor to the enclosure or equipment grounding conductors on the load side of the service disconnect.',
      },
      {
        kind: 'place',
        id: 'panel-n',
        targetId: 'panel-n-bar',
        accept: ['wire-n'],
        title: 'Panel neutrals on the isolated neutral bar',
        citation: '250.142(B)',
        heading: 'Load-Side Equipment',
        explanation:
          'On the load side of the service disconnect, the grounded conductor is not used to ground equipment. Land feeder and branch neutrals on the isolated neutral bar.',
      },
      {
        kind: 'place',
        id: 'panel-g',
        targetId: 'panel-g-bar',
        accept: ['wire-egc'],
        title: 'Panel grounds on the equipment grounding bar',
        citation: '408.40',
        heading: 'Equipment Grounding Conductor Bus',
        explanation:
          'Equipment grounding conductors land on a terminal bar bonded to the panel enclosure, not on the isolated neutral bar.',
      },
    ],
  }
}

function generateService400(rng: Rng, id: string): Scenario {
  const variant = chance(rng) ? 'single-ats' : 'dual-ats'
  const leftBay: 'ats' | 'disconnect' | 'ats-b' = chance(rng) ? 'ats' : variant === 'dual-ats' ? 'ats-b' : 'disconnect'
  const material = chance(rng) ? '400 kcmil Cu' : '600 kcmil Al'
  const feeder = material.startsWith('400') ? '3/0 AWG Cu' : '250 kcmil Al'
  const electrodes = pick(rng, ['rods', 'ufer', 'both'] as const)
  const gec = gecForElectrodes(table250_66Copper(material), electrodes)
  const egc = table250_122Copper(200)
  const meterSide: Side = chance(rng) ? 'left' : 'right'

  const leftTarget = target('bay-left', 'Left bay', 16, 150, 150, 100, 1)
  const rightTarget = target('bay-right', 'Right bay', 194, 150, 150, 100, 1)
  const leftAccept = leftBay === 'ats' ? ['ats-200'] : leftBay === 'ats-b' ? ['ats-200-b'] : ['disc-200']
  const rightAccept =
    leftBay === 'ats'
      ? variant === 'dual-ats'
        ? ['ats-200-b']
        : ['disc-200']
      : ['ats-200']

  const marks: SceneMark[] = [
    mark('meter', 'meter320', '400A Class 320', meterSide === 'left' ? 16 : 196, 24, 148, 100, {
      lugs: 'dual',
    }),
    mark('gen', 'generator', 'Generator', 116, 268, 128, 80),
    electrodes !== 'ufer' ? mark('rods', 'rods', 'Ground rods', 16, 360, 90, 32) : mark('ufer', 'ufer', 'Ufer', 16, 360, 90, 32),
  ]

  return {
    id,
    kind: 'service400',
    title: '400A Class 320 service',
    prompt:
      variant === 'dual-ats'
        ? `Whole-home dual 200A ATS setup on a 400A Class 320 dual-lug meter. Service conductors are ${material}. Each 200A disconnect takes ${feeder} because it does not carry the entire dwelling load.`
        : `400A Class 320 meter feeding a 200A ATS for essential loads and a 200A main disconnect. Service conductors are ${material}. Each 200A set of conductors is ${feeder}.`,
    mode: 'place',
    layout: { variant, leftBay, material, feeder, electrodes, meterSide },
    marks,
    tray: [
      item('ats-200', '200A ATS', variant === 'dual-ats' ? 'ATS A' : 'Essential loads', 'equipment', '#f0a202'),
      item(
        variant === 'dual-ats' ? 'ats-200-b' : 'disc-200',
        variant === 'dual-ats' ? '200A ATS B' : '200A disconnect',
        variant === 'dual-ats' ? 'Whole home' : 'Non-ATS loads',
        'equipment',
        '#ffc14a',
      ),
      item('ats-100', '100A ATS', 'Too small', 'equipment', '#6d8094'),
      item('pvc-sch80', 'Sch 80 PVC', 'Meter lugs out', 'pvc', '#9aa3ad'),
      item('wire-svc', 'Service', material, 'wire', '#1b1406'),
      item('wire-feed', '200A feed', feeder, 'wire', '#ef5b5b'),
      item('wire-egc', 'EGC', egc, 'wire', '#1fbf75'),
      item('wire-gec', 'GEC', gec.required, 'wire', '#1fbf75'),
      item('mbj', 'Main bond', 'Each disconnect', 'bond', '#f0a202'),
    ],
    targets: [
      leftTarget,
      rightTarget,
      target('pvc-left', 'PVC left lug', 16, 128, 156, 44, 2),
      target('pvc-right', 'PVC right lug', 188, 128, 156, 44, 2),
      target('lug-line', 'Meter LINE', 16, 118, 328, 44, 3),
      target('lug-load-l', 'Load lug L', 16, 170, 156, 44, 3),
      target('lug-load-r', 'Load lug R', 188, 170, 156, 44, 3),
      target('lug-egc', 'Feeder EGC', 16, 222, 156, 44, 3),
      target('lug-gec', 'GEC lug', 188, 222, 156, 44, 3),
      target('bond-left', 'Left MBJ', 16, 274, 156, 44, 3),
      target('bond-right', 'Right MBJ', 188, 274, 156, 44, 3),
    ],
    terminals: [],
    loads: [],
    stages: ['Place the disconnects', 'Place PVC from the meter', 'Land conductors and bonds'],
    checks: [
      {
        kind: 'place',
        id: 'left-bay',
        targetId: 'bay-left',
        accept: leftAccept,
        title: 'Left enclosure in the randomized bay',
        citation: '230.71(B)',
        heading: 'Two to Six Service Disconnects',
        explanation:
          'A 400-ampere dwelling often uses two 200-ampere service disconnects. For new work, those disconnects are in separate enclosures, grouped at the service.',
      },
      {
        kind: 'place',
        id: 'right-bay',
        targetId: 'bay-right',
        accept: rightAccept,
        title: 'Right enclosure in the randomized bay',
        citation: '230.71(B)',
        heading: 'Two to Six Service Disconnects',
        explanation:
          'Keep the two service disconnects grouped. Do not put a 100-ampere transfer switch on a 200-ampere service disconnect.',
      },
      {
        kind: 'place',
        id: 'pvc-left',
        targetId: 'pvc-left',
        accept: ['pvc-sch80'],
        title: 'PVC from the left meter load lug',
        citation: '230.50(B)',
        heading: 'Protection of Service Raceways',
        explanation: 'The raceway leaving a Class 320 meter is a service raceway and needs physical-damage protection where it is exposed.',
      },
      {
        kind: 'place',
        id: 'pvc-right',
        targetId: 'pvc-right',
        accept: ['pvc-sch80'],
        title: 'PVC from the right meter load lug',
        citation: '230.43',
        heading: 'Wiring Methods for 1000 Volts or Less',
        explanation: 'Each set of service-entrance conductors from the dual-lug meter runs in its own permitted raceway to its disconnect.',
      },
      {
        kind: 'place',
        id: 'line',
        targetId: 'lug-line',
        accept: ['wire-svc'],
        title: `Land ${material} on the meter LINE lugs`,
        citation: 'Table 310.12',
        heading: 'Dwelling Service Conductors',
        explanation: `The conductors that supply the entire 400-ampere dwelling load may be ${material} under Table 310.12.`,
      },
      {
        kind: 'place',
        id: 'load-l',
        targetId: 'lug-load-l',
        accept: ['wire-feed'],
        title: `Land ${feeder} on the left load lugs`,
        citation: 'Table 310.16',
        heading: 'Conductor Ampacity',
        explanation:
          'Each 200-ampere disconnect on this 400-ampere service carries only part of the dwelling load, so Table 310.12 does not apply. Size those conductors from Table 310.16.',
      },
      {
        kind: 'place',
        id: 'load-r',
        targetId: 'lug-load-r',
        accept: ['wire-feed'],
        title: `Land ${feeder} on the right load lugs`,
        citation: 'Table 310.16',
        heading: 'Conductor Ampacity',
        explanation: `The second 200-ampere set is also ${feeder}, not the 2/0 copper or 4/0 aluminum used on a full 200-ampere dwelling service.`,
      },
      {
        kind: 'place',
        id: 'egc',
        targetId: 'lug-egc',
        accept: ['wire-egc'],
        title: `Land the ${egc} feeder EGC`,
        citation: 'Table 250.122',
        heading: 'Equipment Grounding Conductor Size',
        explanation:
          'On the load side of each 200-ampere service disconnect, the feeder equipment grounding conductor is 6 AWG copper from Table 250.122.',
      },
      {
        kind: 'place',
        id: 'gec',
        targetId: 'lug-gec',
        accept: ['wire-gec'],
        title: `Land the ${gec.required} GEC`,
        citation: gec.citation,
        heading: gec.heading,
        explanation: gec.explanation,
      },
      {
        kind: 'bond',
        id: 'mbj-left',
        targetId: 'bond-left',
        accept: ['mbj'],
        title: 'Main bonding jumper in the left service disconnect',
        citation: '250.24(C)',
        heading: 'Main Bonding Jumper',
        explanation: 'Each service disconnect enclosure gets an unspliced main bonding jumper from the grounded conductor to the enclosure.',
      },
      {
        kind: 'bond',
        id: 'mbj-right',
        targetId: 'bond-right',
        accept: ['mbj'],
        title: 'Main bonding jumper in the right service disconnect',
        citation: '250.24(C)',
        heading: 'Main Bonding Jumper',
        explanation: 'Two service disconnects in separate enclosures each need their own main bonding jumper. Downstream panels stay isolated.',
      },
    ],
  }
}

type ThreeWayFeed = 'sw1' | 'sw2' | 'light'

function generateThreeWay(rng: Rng, id: string): Scenario {
  const feed = pick(rng, ['sw1', 'sw2', 'light'] as const)
  const order = shuffle(rng, ['sw1', 'light', 'sw2', 'outlet'] as const)
  const brass = chance(rng) ? 'silver' : 'brass'
  const positions = order.map((name, index) => ({ name, x: 8 + (index % 2) * 176, y: 8 + Math.floor(index / 2) * 168 }))
  const pos = {
    sw1: positions.find((entry) => entry.name === 'sw1') ?? { x: 16, y: 36 },
    sw2: positions.find((entry) => entry.name === 'sw2') ?? { x: 188, y: 36 },
    light: positions.find((entry) => entry.name === 'light') ?? { x: 16, y: 186 },
    outlet: positions.find((entry) => entry.name === 'outlet') ?? { x: 188, y: 186 },
  }

  const marks: SceneMark[] = [
    mark('sw1', 'switch', 'Switch 1', pos.sw1.x, pos.sw1.y, 168, 160, { role: '3-way' }),
    mark('sw2', 'switch', 'Switch 2', pos.sw2.x, pos.sw2.y, 168, 160, { role: '3-way' }),
    mark('light', 'light', 'Light', pos.light.x, pos.light.y, 168, 160, { finish: brass }),
    mark('outlet', 'outlet', 'Outlet', pos.outlet.x, pos.outlet.y, 168, 160),
  ]

  const terminals: Terminal[] = [
    ...switchTerminals('sw1', pos.sw1.x, pos.sw1.y),
    ...switchTerminals('sw2', pos.sw2.x, pos.sw2.y),
    term('lt-hot', 'Light brass', pos.light.x + 40, pos.light.y + 118, 'brass'),
    term('lt-neu', 'Light silver', pos.light.x + 128, pos.light.y + 118, 'silver'),
    term('lt-gnd', 'Light ground', pos.light.x + 84, pos.light.y + 148, 'green'),
    term('out-hot', 'Outlet brass', pos.outlet.x + 40, pos.outlet.y + 118, 'brass'),
    term('out-neu', 'Outlet silver', pos.outlet.x + 128, pos.outlet.y + 118, 'silver'),
    term('out-gnd', 'Outlet ground', pos.outlet.x + 84, pos.outlet.y + 148, 'green'),
    term('pwr-hot', 'Power hot', 48, 372, 'black'),
    term('pwr-neu', 'Power neutral', 180, 372, 'silver'),
    term('pwr-gnd', 'Power ground', 312, 372, 'green'),
  ]

  const hotCommon = feed === 'sw2' ? 'sw2-com' : 'sw1-com'
  const switchedCommon = feed === 'sw2' ? 'sw1-com' : 'sw2-com'
  const hotTerminals = feed === 'light' ? ['pwr-hot', 'sw1-com'] : ['pwr-hot', hotCommon]

  return {
    id,
    kind: 'threeWay',
    title: '3-way switch + constant-hot outlet',
    prompt: `Power enters at ${feedLabel(feed)}. Boxes run ${order.join(' → ')}. Land the hot feed on a 3-way Common (black screw), travelers on the brass screws, switched hot from the other Common to the light brass screw. Neutrals stay unswitched. The outlet stays constant-hot.`,
    mode: 'connect',
    layout: { feed, order: order.join('-'), finish: brass },
    marks,
    tray: [
      item('hot', 'Hot feed', 'Black / Common', 'wire', '#1b1406'),
      item('traveler', 'Traveler', 'Brass screws', 'wire', '#c98404'),
      item('switched', 'Switched hot', 'To light brass', 'wire', '#ef5b5b'),
      item('neutral', 'Neutral', 'Never switched', 'wire', '#eef3f8'),
      item('const-hot', 'Constant hot', 'Outlet brass', 'wire', '#f0a202'),
      item('ground', 'Ground', 'Green screws', 'wire', '#1fbf75'),
    ],
    targets: [],
    terminals,
    loads: [],
    stages: ['Tap a conductor, then two terminals'],
    checks: [
      {
        kind: 'connect',
        id: 'feed-to-common',
        conductorId: 'hot',
        terminals: hotTerminals,
        title: 'Hot feed lands on a 3-way Common (black screw)',
        citation: '404.15',
        heading: 'Switch Marking',
        explanation:
          'The incoming unswitched hot lands on a 3-way Common, the black screw. If power enters at the light, carry that hot to Switch 1 Common.',
      },
      {
        kind: 'connect',
        id: 'travelers',
        conductorId: 'traveler',
        terminals: ['sw1-t1', 'sw1-t2', 'sw2-t1', 'sw2-t2'],
        unordered: true,
        title: 'Two travelers between the brass screws',
        citation: '404.2(A)',
        heading: 'Three-Way and Four-Way Switches',
        explanation:
          'The two brass traveler screws on Switch 1 connect to the two brass traveler screws on Switch 2. Either pairing works as long as both travelers are landed.',
      },
      {
        kind: 'connect',
        id: 'switched-hot',
        conductorId: 'switched',
        terminals: [switchedCommon, 'lt-hot'],
        title: 'Switched hot from the far Common to the light brass screw',
        citation: '404.2(A)',
        heading: 'Three-Way and Four-Way Switches',
        explanation:
          'The Common on the switch that is not the feed switch becomes the switched hot and lands on the light’s brass terminal.',
      },
      {
        kind: 'connect',
        id: 'neutrals',
        conductorId: 'neutral',
        terminals: ['pwr-neu', 'lt-neu', 'out-neu', 'sw1-neu', 'sw2-neu'],
        title: 'Unswitched neutrals to the light, outlet, and both switch boxes',
        citation: '404.2(B)',
        heading: 'Grounded Conductors',
        explanation:
          'Switches shall not disconnect the grounded conductor. 404.2(C) also requires the grounded conductor at the lighting switch locations so an electronic switch can be installed later.',
      },
      {
        kind: 'connect',
        id: 'constant-hot',
        conductorId: 'const-hot',
        terminals: ['pwr-hot', 'out-hot'],
        title: 'Constant hot to the outlet brass screw',
        citation: '200.10(B)',
        heading: 'Receptacle Identification',
        explanation:
          'The duplex outlet is not switched. The ungrounded conductor lands on the brass terminal, and the grounded conductor lands on silver.',
      },
      {
        kind: 'connect',
        id: 'grounds',
        conductorId: 'ground',
        terminals: ['pwr-gnd', 'sw1-gnd', 'sw2-gnd', 'lt-gnd', 'out-gnd'],
        title: 'Equipment ground to every green screw',
        citation: '404.9(B)',
        heading: 'Grounding of Snap Switches',
        explanation:
          'Metal yokes and boxes are grounded. Land the equipment grounding conductor on the green screw at both switches, the light, and the outlet.',
      },
    ],
  }
}

function generateGaugeMatch(rng: Rng, id: string): Scenario {
  const pool = shuffle(rng, BRANCH_LOADS.filter((load) => load.id !== 'service-200-al' && load.id !== 'service-200-cu'))
  const service = chance(rng) ? BRANCH_LOADS.find((load) => load.id === 'service-200-cu') : BRANCH_LOADS.find((load) => load.id === 'service-200-al')
  const chosen = [...pool.slice(0, 4), service!].slice(0, 5)
  const loads: LoadSlot[] = chosen.map((load) => ({
    id: load.id,
    name: load.name,
    amps: load.amps,
    art: artFor(load.id),
  }))
  const gauges = unique([
    ...chosen.map((load) => load.gauge),
    '14 AWG Cu',
    '12 AWG Cu',
    '10 AWG Cu',
    '8 AWG Cu',
    '6 AWG Cu',
  ])
  const breakers = unique([...chosen.map((load) => load.breaker), '15A', '20A', '30A', '40A', '50A', '200A'])

  return {
    id,
    kind: 'gaugeMatch',
    title: 'Wire gauge and breaker match',
    prompt: 'Tap a cartoon load, then tap the matching wire gauge and breaker. Small conductors still follow 240.4(D). The 200A dwelling service follows Table 310.12.',
    mode: 'assign',
    layout: { loads: loads.map((load) => load.id).join(','), service: service!.gauge },
    marks: [],
    tray: [
      ...gauges.map((gauge) => item(`g-${gauge}`, gauge, 'Conductor', 'gauge', '#f0a202')),
      ...breakers.map((breaker) => item(`b-${breaker}`, breaker, 'Breaker', 'breaker', '#ef5b5b')),
    ],
    targets: [],
    terminals: [],
    loads,
    stages: ['Match each load'],
    checks: chosen.map((load) => ({
      kind: 'assign' as const,
      id: `assign-${load.id}`,
      loadId: load.id,
      gauge: load.gauge,
      breaker: load.breaker,
      title: `${load.name}: ${load.gauge} on ${load.breaker}`,
      citation: load.citation,
      heading: load.heading,
      explanation: load.explanation,
    })),
  }
}

function generateMeterGround(rng: Rng, id: string): Scenario {
  const supply = chance(rng) ? 'overhead' : 'underground'
  const style = chance(rng) ? 'combo' : 'standalone'
  const side: Side = chance(rng) ? 'left' : 'right'
  const material = chance(rng) ? '2/0 AWG Cu' : '4/0 AWG Al'
  const electrodes = pick(rng, ['rods', 'ufer', 'both'] as const)
  const gec = gecForElectrodes(table250_66Copper(material), electrodes)
  const pvc = supply === 'overhead' ? 'pvc-sch80' : 'pvc-sch40'
  const x = side === 'left' ? 20 : 196

  const marks: SceneMark[] = [
    supply === 'overhead' ? mark('mast', 'mast', 'Mast', x + 40, 8, 48, 70) : mark('lat', 'lateral', 'Lateral', x, 300, 148, 36),
    mark('meter', style === 'combo' ? 'meterMain' : 'meter', style === 'combo' ? 'Meter-main' : 'Meter', x, 86, 148, 110),
    style === 'standalone' ? mark('panel', 'panel200', 'Indoor panel', side === 'left' ? 196 : 20, 210, 144, 110) : mark('house', 'house', 'House', 120, 220, 120, 70),
    electrodes !== 'ufer' ? mark('rods', 'rods', 'Ground rods', 20, 356, 100, 32) : mark('ufer', 'ufer', 'Ufer', 20, 356, 100, 32),
  ]
  if (electrodes === 'both') marks.push(mark('ufer', 'ufer', 'Ufer', 230, 356, 110, 32))

  return {
    id,
    kind: 'meterGround',
    title: 'Meter, service, and grounding',
    prompt: `${supply === 'overhead' ? 'Overhead mast' : 'Underground lateral'} on the ${side} side, ${style === 'combo' ? 'meter-main combo' : 'standalone meter plus indoor panel'}. Land LINE and LOAD, place the ${supply === 'overhead' ? 'Schedule 80 riser' : 'Schedule 40 lateral'}, and bond the grounding electrodes.`,
    mode: 'place',
    layout: { supply, style, side, material, electrodes },
    marks,
    tray: [
      item('pvc-sch80', 'Sch 80 PVC', 'Above-grade riser', 'pvc', '#9aa3ad'),
      item('pvc-sch40', 'Sch 40 PVC', 'Underground', 'pvc', '#c5ced6'),
      item('wire-line', 'LINE', material, 'wire', '#1b1406'),
      item('wire-load', 'LOAD', material, 'wire', '#ef5b5b'),
      item('wire-n', 'Neutral', material, 'wire', '#eef3f8'),
      item('wire-gec', 'GEC', gec.required, 'wire', '#1fbf75'),
      item('wire-gec-small', 'GEC', '8 AWG Cu', 'wire', '#6d8094'),
      item('mbj', 'Main bond', style === 'combo' ? 'At meter-main' : 'At panel main', 'bond', '#f0a202'),
      item('bond-meter', 'Meter bond', 'Supply side', 'bond', '#93a4b8'),
      item('iso-n', 'Isolate N', 'No downstream bond', 'bond', '#eef3f8'),
    ],
    targets: [
      target('pvc-run', supply === 'overhead' ? 'PVC riser' : 'PVC lateral', 16, 318, 328, 48, 1),
      target('lug-line', 'LINE lugs', 16, 118, 156, 48, 2),
      target('lug-load', 'LOAD lugs', 188, 118, 156, 48, 2),
      target('lug-n', 'Neutral lug', 16, 178, 328, 48, 2),
      target('lug-gec', 'GEC lug', 16, 118, 328, 48, 3),
      target('bond-service', 'Service bond', 16, 178, 328, 48, 3),
      target('bond-down', style === 'combo' ? 'House panel' : 'Indoor panel', 16, 238, 328, 48, 3),
      target('electrode', electrodes === 'ufer' ? 'Ufer clamp' : 'Rod clamp', 16, 298, 328, 48, 3),
    ],
    terminals: [],
    loads: [],
    stages: ['Place the PVC', 'Land LINE and LOAD', 'Ground and bond'],
    checks: [
      {
        kind: 'place',
        id: 'pvc',
        targetId: 'pvc-run',
        accept: [pvc],
        title: supply === 'overhead' ? 'Schedule 80 PVC mast/riser' : 'Schedule 40 PVC lateral',
        citation: supply === 'overhead' ? '230.50(B)' : '300.5',
        heading: supply === 'overhead' ? 'Protection of Service Raceways' : 'Underground Installations',
        explanation:
          supply === 'overhead'
            ? 'The above-grade service riser is exposed to physical damage, so Schedule 80 PVC is the usual raceway.'
            : 'An underground service lateral in PVC may use Schedule 40 where it is not subject to physical damage, with cover as required by Table 300.5.',
      },
      {
        kind: 'place',
        id: 'line',
        targetId: 'lug-line',
        accept: ['wire-line'],
        title: 'Utility conductors on the LINE lugs',
        citation: '230.42',
        heading: 'Size and Rating of Service Conductors',
        explanation: `The utility LINE conductors for this 200-ampere dwelling service are ${material} under Table 310.12, landed on the meter LINE lugs.`,
      },
      {
        kind: 'place',
        id: 'load',
        targetId: 'lug-load',
        accept: ['wire-load'],
        title: 'Customer conductors on the LOAD lugs',
        citation: '230.42',
        heading: 'Size and Rating of Service Conductors',
        explanation: 'LOAD lugs leave the meter toward the service disconnect. Do not reverse LINE and LOAD.',
      },
      {
        kind: 'place',
        id: 'neutral',
        targetId: 'lug-n',
        accept: ['wire-n'],
        title: 'Grounded conductor through the meter',
        citation: '250.24(D)',
        heading: 'Grounded Conductor Brought to Service Equipment',
        explanation: 'The grounded service conductor is run with the ungrounded conductors to the service disconnect.',
      },
      {
        kind: 'place',
        id: 'gec',
        targetId: 'lug-gec',
        accept: ['wire-gec'],
        title: `GEC ${gec.required} from the service`,
        citation: gec.citation,
        heading: gec.heading,
        explanation: gec.explanation,
      },
      {
        kind: 'place',
        id: 'electrode',
        targetId: 'electrode',
        accept: ['wire-gec'],
        title: 'GEC bonded to the electrode system',
        citation: '250.50',
        heading: 'Grounding Electrode System',
        explanation:
          'All grounding electrodes that are present — rods, Ufer, metal water pipe, and the others in 250.52(A) — are bonded together to form the grounding electrode system. 250.53 covers rod installation.',
      },
      {
        kind: 'bond',
        id: 'mbj',
        targetId: 'bond-service',
        accept: ['mbj'],
        title: style === 'combo' ? 'Main bonding jumper in the meter-main' : 'Main bonding jumper in the indoor service panel',
        citation: '250.24(C)',
        heading: 'Main Bonding Jumper',
        explanation:
          style === 'combo'
            ? 'The meter-main contains the service disconnect, so the main bonding jumper is installed there. The indoor panel is a feeder panel with isolated neutral.'
            : 'With a standalone meter, the indoor panel main is the service disconnect, so the main bonding jumper is installed in that panel.',
      },
      {
        kind: 'bond',
        id: 'downstream',
        targetId: 'bond-down',
        accept: style === 'combo' ? ['iso-n'] : ['bond-meter'],
        title: style === 'combo' ? 'Indoor panel neutral isolated' : 'Meter enclosure bonded on the supply side',
        citation: style === 'combo' ? '250.24(B)' : '250.142(A)',
        heading: style === 'combo' ? 'Load-Side Grounding Connections' : 'Supply-Side Equipment',
        explanation:
          style === 'combo'
            ? 'The indoor panel is on the load side of the meter-main disconnect, so neutrals and equipment grounds stay separated.'
            : 'A meter enclosure on the supply side of the service disconnect may be bonded to the grounded service conductor under 250.142(A).',
      },
    ],
  }
}

function mark(
  id: string,
  kind: SceneMark['kind'],
  label: string,
  x: number,
  y: number,
  w: number,
  h: number,
  meta?: Record<string, string>,
): SceneMark {
  return { id, kind, label, x, y, w, h, meta }
}

function target(id: string, label: string, x: number, y: number, w: number, h: number, stage: number): Target {
  return { id, label, x, y, w, h, stage }
}

function item(id: string, label: string, sublabel: string, group: TrayItem['group'], swatch: string): TrayItem {
  return { id, label, sublabel, group, swatch }
}

function term(id: string, label: string, x: number, y: number, screw: Terminal['screw']): Terminal {
  return { id, label, x, y, screw }
}

function switchTerminals(prefix: string, x: number, y: number): Terminal[] {
  return [
    term(`${prefix}-com`, `${prefix} Common`, x + 84, y + 78, 'black'),
    term(`${prefix}-t1`, `${prefix} traveler`, x + 36, y + 122, 'brass'),
    term(`${prefix}-t2`, `${prefix} traveler`, x + 132, y + 122, 'brass'),
    term(`${prefix}-gnd`, `${prefix} ground`, x + 84, y + 148, 'green'),
    term(`${prefix}-neu`, `${prefix} neutral`, x + 36, y + 78, 'silver'),
  ]
}

function feedLabel(feed: ThreeWayFeed): string {
  if (feed === 'sw1') return 'Switch 1'
  if (feed === 'sw2') return 'Switch 2'
  return 'the light'
}

function artFor(id: string): LoadSlot['art'] {
  if (id.startsWith('lighting')) return 'lamp'
  if (id.includes('20')) return 'gfci'
  if (id.startsWith('dryer')) return 'dryer'
  if (id.startsWith('heater')) return 'heater'
  if (id.startsWith('range')) return 'range'
  if (id.startsWith('ev')) return 'ev'
  return 'meter'
}

function unique(values: string[]): string[] {
  return [...new Set(values)]
}
