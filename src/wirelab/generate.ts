import { emptyPlay } from './grade.ts'
import { layoutScenario } from './layout.ts'
import { BRANCH_LOADS, gecForElectrodes, table250_66Copper, table250_122Copper } from './nec.ts'
import { chance, createRng, pick, shuffle, type Rng } from './rng.ts'
import type {
  ConnectCheck,
  LoadSlot,
  PvcCheck,
  Scenario,
  ScenarioKind,
  Side,
  TrayItem,
  WireColor,
  WireLabSession,
} from './types.ts'

const KINDS: ScenarioKind[] = ['ats200', 'service400', 'threeWay', 'gaugeMatch', 'meterGround']

const BRANCH_GAUGES = ['14 AWG Cu', '12 AWG Cu', '10 AWG Cu', '8 AWG Cu', '6 AWG Cu']
const SERVICE_GAUGES = ['2/0 AWG Cu', '4/0 AWG Al', '3/0 AWG Cu', '250 kcmil Al', '400 kcmil Cu', '600 kcmil Al', '4 AWG Cu', '6 AWG Cu', '1/0 AWG Cu']

export function generateSession(seed: number): WireLabSession {
  const rng = createRng(seed)
  const order = shuffle(rng, KINDS)
  return {
    seed,
    scenarios: order.map((kind, index) => hydrateScenario(generateScenario(kind, rng, `${seed}-${index}-${kind}`))),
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
  const gecTerminal = electrodes === 'ufer' ? 'gec-ufer' : 'gec-rod'

  return baseScenario({
    id,
    kind: 'ats200',
    title: '200A service + ATS',
    prompt: `Meter on the ${meterSide}, 200A panel ${panelPlace} on the ${panelSide}. Mount the SE-rated ATS on the wall, snap the PVC, then land ${material} from lug to lug. Bond only at the SE-rated ATS.`,
    mode: 'place',
    layout: {
      meterSide,
      panelSide,
      stacked: stacked ? 'yes' : 'no',
      material,
      electrodes,
      panelPlace,
    },
    tray: [
      item('ats-se-200', '200A SE ATS', 'Service-rated', 'equipment', '#f0a202'),
      item('ats-nonse', '200A ATS', 'Not SE-rated', 'equipment', '#93a4b8'),
      item('ats-100', '100A SE ATS', 'Too small', 'equipment', '#6d8094'),
      item('pvc-sch80', 'Sch 80 PVC', 'Service raceway', 'pvc', '#9aa3ad'),
      item('pvc-sch40', 'Sch 40 PVC', 'Feeder / branch', 'pvc', '#c5ced6'),
      item('mbj', 'MBJ jumper', 'N to enclosure', 'bond', '#f0a202'),
    ],
    stages: ['Mount the ATS on the wall', 'Snap PVC between boxes', 'Land wires lug to lug'],
    gauges: unique([material, egc, gec.required, '8 AWG Cu', '6 AWG Cu', '4 AWG Cu']),
    defaultGauge: material,
    needsPlace: true,
    needsPvc: true,
    checks: [
      place('ats-bay', 'bay-ats', ['ats-se-200'], 'SE-rated ATS in the service bay', '702.5(A)', 'Transfer Equipment', 'Optional standby systems need listed transfer equipment that cannot parallel the utility and the generator. When the ATS is the service disconnect, it must be listed for use as service equipment.'),
      pvcCheck('pvc-1', 'meter', 'ats', ['pvc-sch80'], 'Schedule 80 PVC from meter to ATS', '230.50(B)', 'Protection of Service Cables and Raceways', 'Service raceways exposed to physical damage need the protection required by 230.50. Schedule 80 PVC is the usual above-grade choice for that service nipple.'),
      pvcCheck('pvc-2', 'ats', 'panel', ['pvc-sch80', 'pvc-sch40'], 'PVC from ATS to the 200A panel', '352.10', 'PVC Conduit Uses Permitted', 'After the service disconnect, the feeder to the indoor panel may run in PVC. Keep the raceway continuous from enclosure to enclosure.'),
      pvcCheck('pvc-3', 'ats', 'gen', ['pvc-sch80', 'pvc-sch40'], 'PVC from ATS to the generator', '702.5(A)', 'Transfer Equipment', 'The generator conductors land in the transfer switch, not in the meter. Run a dedicated raceway from the ATS to the generator.'),
      connect('l1-meter', ['meter-load-l1', 'ats-bay-ats-util-l1'], 'Land L1 from meter LOAD to ATS Utility', 'Table 310.12', 'Dwelling Service Conductors', `A 200-ampere dwelling service that carries the entire load may use ${material} under Table 310.12.`, ['black'], [material]),
      connect('l2-meter', ['meter-load-l2', 'ats-bay-ats-util-l2'], 'Land L2 from meter LOAD to ATS Utility', 'Table 310.12', 'Dwelling Service Conductors', `L2 is the same size as L1 on this 120/240-volt dwelling service: ${material}.`, ['red', 'black'], [material]),
      connect('n-meter', ['meter-load-n', 'ats-bay-ats-util-n', 'ats-bay-ats-n-bar'], 'Land the grounded service conductor', '250.24(D)', 'Grounded Conductor Brought to Service Equipment', 'The grounded service conductor is routed with the ungrounded conductors to the service disconnect and landed on the neutral terminal.', ['white'], [material]),
      connect('l1-panel', ['ats-bay-ats-load-l1', 'panel-main-l1'], 'ATS Load L1 to the panel main', 'Table 310.12', 'Dwelling Service Conductors', `The feeder leaving the ATS still carries the dwelling load, so ${material} remains the Table 310.12 size.`, ['black'], [material]),
      connect('l2-panel', ['ats-bay-ats-load-l2', 'panel-main-l2'], 'ATS Load L2 to the panel main', 'Table 310.12', 'Dwelling Service Conductors', `L2 on the feeder is the same size as L1: ${material}.`, ['red', 'black'], [material]),
      connect('n-panel', ['ats-bay-ats-n-bar', 'panel-n-bar'], 'Panel neutrals on the isolated neutral bar', '250.142(B)', 'Load-Side Equipment', 'On the load side of the service disconnect, the grounded conductor is not used to ground equipment. Land feeder and branch neutrals on the isolated neutral bar.', ['white'], [material]),
      connect('egc', ['ats-bay-ats-g-bar', 'panel-g-bar'], `Land the ${egc} feeder EGC`, 'Table 250.122', 'Equipment Grounding Conductor Size', 'The feeder on the load side of the ATS is not a service conductor. A 200-ampere overcurrent device takes a 6 AWG copper equipment grounding conductor from Table 250.122.', ['green', 'bare'], [egc]),
      connect('gec', ['ats-bay-ats-g-bar', gecTerminal], `Land the ${gec.required} GEC`, gec.citation, gec.heading, gec.explanation, ['green', 'bare'], [gec.required]),
      connect('gen-l1', ['gen-l1', 'ats-bay-ats-gen-l1'], 'Generator L1 to ATS Generator lug', '702.5(A)', 'Transfer Equipment', 'Generator ungrounded conductors land on the ATS generator terminals.', ['black'], [material]),
      connect('gen-l2', ['gen-l2', 'ats-bay-ats-gen-l2'], 'Generator L2 to ATS Generator lug', '702.5(A)', 'Transfer Equipment', 'The second generator ungrounded conductor lands on the matching ATS generator lug.', ['red', 'black'], [material]),
      connect('gen-n', ['gen-n', 'ats-bay-ats-gen-n'], 'Generator neutral to ATS', '250.30', 'Separately Derived Systems', 'Land the generator grounded conductor on the ATS generator neutral terminal.', ['white'], [material]),
      bond('mbj-ats', 'ats-bay-ats-mbj', ['mbj'], 'Main bonding jumper only at the SE-rated ATS', '250.24(C)', 'Main Bonding Jumper', 'The main bonding jumper connects the grounded conductor to the enclosure and equipment grounding conductors inside each service disconnect. Here that disconnect is the SE-rated ATS.'),
      bond('panel-isolated', 'panel-mbj', [], 'No main bonding jumper in the 200A panel', '250.24(B)', 'Load-Side Grounding Connections', '2023 NEC 250.24(B) — formerly 250.24(A)(5) in the 2020 edition — forbids reconnecting the grounded conductor to the enclosure or equipment grounding conductors on the load side of the service disconnect.'),
    ],
  })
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
  const leftAccept = leftBay === 'ats' ? ['ats-200'] : leftBay === 'ats-b' ? ['ats-200-b'] : ['disc-200']
  const rightAccept = leftBay === 'ats' ? (variant === 'dual-ats' ? ['ats-200-b'] : ['disc-200']) : ['ats-200']
  const leftId = leftBay === 'disconnect' ? 'disconnect-bay-left' : 'ats-bay-left'
  const rightKind = rightAccept[0] === 'disc-200' ? 'disconnect' : 'ats'
  const rightId = `${rightKind}-bay-right`
  const gecTerminal = electrodes === 'ufer' ? 'gec-ufer' : 'gec-rod'

  return baseScenario({
    id,
    kind: 'service400',
    title: '400A Class 320 service',
    prompt:
      variant === 'dual-ats'
        ? `Whole-home dual 200A ATS setup on a 400A Class 320 dual-lug meter. Mount both transfer switches, snap PVC from each meter lug set, and land ${feeder} on each 200A disconnect.`
        : `400A Class 320 meter feeding a 200A ATS for essential loads and a 200A main disconnect. Mount both enclosures, snap PVC, and land ${feeder} on each 200A set.`,
    mode: 'place',
    layout: { variant, leftBay, material, feeder, electrodes, meterSide },
    tray: [
      item('ats-200', '200A ATS', variant === 'dual-ats' ? 'ATS A' : 'Essential loads', 'equipment', '#f0a202'),
      item(variant === 'dual-ats' ? 'ats-200-b' : 'disc-200', variant === 'dual-ats' ? '200A ATS B' : '200A disconnect', variant === 'dual-ats' ? 'Whole home' : 'Non-ATS loads', 'equipment', '#ffc14a'),
      item('ats-100', '100A ATS', 'Too small', 'equipment', '#6d8094'),
      item('pvc-sch80', 'Sch 80 PVC', 'Meter lugs out', 'pvc', '#9aa3ad'),
      item('mbj', 'MBJ jumper', 'Each disconnect', 'bond', '#f0a202'),
    ],
    stages: ['Mount both enclosures', 'Snap PVC from the meter', 'Land conductors and bonds'],
    gauges: unique([material, feeder, egc, gec.required, '6 AWG Cu', '4 AWG Cu', '1/0 AWG Cu']),
    defaultGauge: feeder,
    needsPlace: true,
    needsPvc: true,
    checks: [
      place('left-bay', 'bay-left', leftAccept, 'Left enclosure in the randomized bay', '230.71(B)', 'Two to Six Service Disconnects', 'A 400-ampere dwelling often uses two 200-ampere service disconnects. For new work, those disconnects are in separate enclosures, grouped at the service.'),
      place('right-bay', 'bay-right', rightAccept, 'Right enclosure in the randomized bay', '230.71(B)', 'Two to Six Service Disconnects', 'Keep the two service disconnects grouped. Do not put a 100-ampere transfer switch on a 200-ampere service disconnect.'),
      pvcCheck('pvc-left', 'meter', 'left', ['pvc-sch80'], 'PVC from the left meter load lug', '230.50(B)', 'Protection of Service Raceways', 'The raceway leaving a Class 320 meter is a service raceway and needs physical-damage protection where it is exposed.'),
      pvcCheck('pvc-right', 'meter', 'right', ['pvc-sch80'], 'PVC from the right meter load lug', '230.43', 'Wiring Methods for 1000 Volts or Less', 'Each set of service-entrance conductors from the dual-lug meter runs in its own permitted raceway to its disconnect.'),
      connect('load-l-l1', ['meter-load-l1', `${leftId}-util-l1`], `Land ${feeder} L1 on the left disconnect`, 'Table 310.16', 'Conductor Ampacity', 'Each 200-ampere disconnect on this 400-ampere service carries only part of the dwelling load, so Table 310.12 does not apply. Size those conductors from Table 310.16.', ['black'], [feeder]),
      connect('load-l-l2', ['meter-load-l2', `${leftId}-util-l2`], `Land ${feeder} L2 on the left disconnect`, 'Table 310.16', 'Conductor Ampacity', `The left 200-ampere set is ${feeder}.`, ['red', 'black'], [feeder]),
      connect('load-l-n', ['meter-load-n', `${leftId}-util-n`, `${leftId}-n-bar`], 'Left disconnect neutral', '250.24(D)', 'Grounded Conductor Brought to Service Equipment', 'Each service disconnect receives the grounded conductor.', ['white'], [feeder]),
      connect('load-r-l1', ['meter-load-b-l1', `${rightId}-util-l1`], `Land ${feeder} L1 on the right disconnect`, 'Table 310.16', 'Conductor Ampacity', `The second 200-ampere set is also ${feeder}, not the 2/0 copper or 4/0 aluminum used on a full 200-ampere dwelling service.`, ['black'], [feeder]),
      connect('load-r-l2', ['meter-load-b-l2', `${rightId}-util-l2`], `Land ${feeder} L2 on the right disconnect`, 'Table 310.16', 'Conductor Ampacity', `The right 200-ampere L2 is ${feeder}.`, ['red', 'black'], [feeder]),
      connect('load-r-n', ['meter-load-b-n', `${rightId}-util-n`, `${rightId}-n-bar`], 'Right disconnect neutral', '250.24(D)', 'Grounded Conductor Brought to Service Equipment', 'The second service disconnect also receives the grounded conductor.', ['white'], [feeder]),
      connect('egc', [`${leftId}-g-bar`, `${rightId}-g-bar`], `Bond the ${egc} equipment grounds`, 'Table 250.122', 'Equipment Grounding Conductor Size', 'On the load side of each 200-ampere service disconnect, the feeder equipment grounding conductor is 6 AWG copper from Table 250.122.', ['green', 'bare'], [egc]),
      connect('gec', [`${leftId}-g-bar`, gecTerminal], `Land the ${gec.required} GEC`, gec.citation, gec.heading, gec.explanation, ['green', 'bare'], [gec.required]),
      bond('mbj-left', `${leftId}-mbj`, ['mbj'], 'Main bonding jumper in the left service disconnect', '250.24(C)', 'Main Bonding Jumper', 'Each service disconnect enclosure gets an unspliced main bonding jumper from the grounded conductor to the enclosure.'),
      bond('mbj-right', `${rightId}-mbj`, ['mbj'], 'Main bonding jumper in the right service disconnect', '250.24(C)', 'Main Bonding Jumper', 'Two service disconnects in separate enclosures each need their own main bonding jumper. Downstream panels stay isolated.'),
    ],
  })
}

type ThreeWayFeed = 'sw1' | 'sw2' | 'light'

function generateThreeWay(rng: Rng, id: string): Scenario {
  const feed = pick(rng, ['sw1', 'sw2', 'light'] as const)
  const order = shuffle(rng, ['sw1', 'light', 'sw2', 'outlet'] as const)
  const brass = chance(rng) ? 'silver' : 'brass'
  const hotCommon = feed === 'sw2' ? 'sw2-com' : 'sw1-com'
  const switchedCommon = feed === 'sw2' ? 'sw1-com' : 'sw2-com'
  const hotTerminals = feed === 'light' ? ['pwr-hot', 'sw1-com'] : ['pwr-hot', hotCommon]

  return baseScenario({
    id,
    kind: 'threeWay',
    title: '3-way switch + constant-hot outlet',
    prompt: `Power enters at ${feedLabel(feed)}. Boxes run ${order.join(' → ')}. Tap a wire color, then tap lug to lug. Common is the black screw, travelers are brass, neutrals stay white, and the outlet stays constant-hot. Then hit SIMULATE and flip both paddles.`,
    mode: 'connect',
    layout: { feed, order: order.join('-'), finish: brass },
    tray: [
      item('hot', 'Hot / L1', 'Black', 'wire', '#1b1406'),
      item('traveler', 'Traveler / L2', 'Red', 'wire', '#c98404'),
      item('neutral', 'Neutral', 'White', 'wire', '#eef3f8'),
      item('ground', 'Ground', 'Green', 'wire', '#1fbf75'),
    ],
    stages: ['Pick a color, tap terminal A, then terminal B'],
    gauges: BRANCH_GAUGES,
    defaultGauge: '14 AWG Cu',
    needsPlace: false,
    needsPvc: false,
    checks: [
      connect('feed-to-common', hotTerminals, 'Hot feed lands on a 3-way Common (black screw)', '404.15', 'Switch Marking', 'The incoming unswitched hot lands on a 3-way Common, the black screw. If power enters at the light, carry that hot to Switch 1 Common.', ['black', 'red'], ['14 AWG Cu']),
      {
        kind: 'connect',
        id: 'travelers',
        conductorId: 'traveler',
        terminals: ['sw1-t1', 'sw1-t2', 'sw2-t1', 'sw2-t2'],
        unordered: true,
        colors: ['black', 'red'],
        gauges: ['14 AWG Cu'],
        title: 'Two travelers between the brass screws',
        citation: '404.2(A)',
        heading: 'Three-Way and Four-Way Switches',
        explanation: 'The two brass traveler screws on Switch 1 connect to the two brass traveler screws on Switch 2. Either pairing works as long as both travelers are landed.',
      },
      connect('switched-hot', [switchedCommon, 'lt-hot'], 'Switched hot from the far Common to the light brass screw', '404.2(A)', 'Three-Way and Four-Way Switches', 'The Common on the switch that is not the feed switch becomes the switched hot and lands on the light’s brass terminal.', ['black', 'red'], ['14 AWG Cu']),
      connect('neutrals', ['pwr-neu', 'lt-neu', 'out-neu', 'sw1-neu', 'sw2-neu'], 'Unswitched neutrals to the light, outlet, and both switch boxes', '404.2(B)', 'Grounded Conductors', 'Switches shall not disconnect the grounded conductor. 404.2(C) also requires the grounded conductor at the lighting switch locations so an electronic switch can be installed later.', ['white'], ['14 AWG Cu']),
      connect('constant-hot', ['pwr-hot', 'out-hot'], 'Constant hot to the outlet brass screw', '200.10(B)', 'Receptacle Identification', 'The duplex outlet is not switched. The ungrounded conductor lands on the brass terminal, and the grounded conductor lands on silver.', ['black', 'red'], ['14 AWG Cu']),
      connect('grounds', ['pwr-gnd', 'sw1-gnd', 'sw2-gnd', 'lt-gnd', 'out-gnd'], 'Equipment ground to every green screw', '404.9(B)', 'Grounding of Snap Switches', 'Metal yokes and boxes are grounded. Land the equipment grounding conductor on the green screw at both switches, the light, and the outlet.', ['green', 'bare'], ['14 AWG Cu']),
    ],
  })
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
    deviceId: `app-${load.id}`,
  }))
  const gauges = unique([...chosen.map((load) => load.gauge), ...BRANCH_GAUGES, '2/0 AWG Cu', '4/0 AWG Al'])
  const breakers = unique([...chosen.map((load) => load.breaker), '15A', '20A', '30A', '40A', '50A', '200A'])

  return baseScenario({
    id,
    kind: 'gaugeMatch',
    title: 'Wire gauge and breaker match',
    prompt: 'Snap the matching breaker into each panel space, pick the wire gauge, then land colored conductors from the breaker lug to the appliance. Small conductors still follow 240.4(D). The 200A dwelling service follows Table 310.12.',
    mode: 'assign',
    layout: { loads: loads.map((load) => load.id).join(','), service: service!.gauge },
    tray: [
      ...gauges.map((gauge) => item(`g-${gauge}`, gauge, 'Conductor', 'gauge', '#f0a202')),
      ...breakers.map((breaker) => item(`b-${breaker}`, breaker, 'Breaker', 'breaker', '#ef5b5b')),
    ],
    loads,
    stages: ['Pick a breaker, tap the panel space, then wire the appliance'],
    gauges,
    defaultGauge: '12 AWG Cu',
    needsPlace: false,
    needsPvc: false,
    checks: chosen.flatMap((load) => [
      {
        kind: 'assign' as const,
        id: `assign-${load.id}`,
        loadId: load.id,
        gauge: load.gauge,
        breaker: load.breaker,
        title: `${load.name}: ${load.gauge} on ${load.breaker}`,
        citation: load.citation,
        heading: load.heading,
        explanation: load.explanation,
      },
      connect(
        `wire-${load.id}`,
        [`brk-${load.id}`, `app-${load.id}-hot`],
        `${load.name} hot landed with ${load.gauge}`,
        load.citation,
        load.heading,
        load.explanation,
        ['black', 'red'],
        [load.gauge],
      ),
    ]),
  })
}

function generateMeterGround(rng: Rng, id: string): Scenario {
  const supply = chance(rng) ? 'overhead' : 'underground'
  const style = chance(rng) ? 'combo' : 'standalone'
  const side: Side = chance(rng) ? 'left' : 'right'
  const material = chance(rng) ? '2/0 AWG Cu' : '4/0 AWG Al'
  const electrodes = pick(rng, ['rods', 'ufer', 'both'] as const)
  const gec = gecForElectrodes(table250_66Copper(material), electrodes)
  const pvcKind = supply === 'overhead' ? 'pvc-sch80' : 'pvc-sch40'
  const gecTerminal = electrodes === 'ufer' ? 'gec-ufer' : 'gec-rod'
  const serviceBond = style === 'combo' ? 'meter-mbj' : 'panel-mbj'

  return baseScenario({
    id,
    kind: 'meterGround',
    title: 'Meter, service, and grounding',
    prompt: `${supply === 'overhead' ? 'Overhead mast' : 'Underground lateral'} on the ${side} side, ${style === 'combo' ? 'meter-main combo' : 'standalone meter plus indoor panel'}. Snap the ${supply === 'overhead' ? 'Schedule 80 riser' : 'Schedule 40 lateral'}, land LINE and LOAD lug to lug, and bond the grounding electrodes.`,
    mode: 'place',
    layout: { supply, style, side, material, electrodes },
    tray: [
      item('pvc-sch80', 'Sch 80 PVC', 'Above-grade riser', 'pvc', '#9aa3ad'),
      item('pvc-sch40', 'Sch 40 PVC', 'Underground', 'pvc', '#c5ced6'),
      item('mbj', 'MBJ jumper', style === 'combo' ? 'At meter-main' : 'At panel main', 'bond', '#f0a202'),
    ],
    stages: ['Snap the PVC', 'Land LINE and LOAD', 'Ground and bond'],
    gauges: unique([material, gec.required, '8 AWG Cu', '6 AWG Cu', '4 AWG Cu']),
    defaultGauge: material,
    needsPlace: false,
    needsPvc: true,
    checks: [
      pvcCheck('pvc', overheadPort(supply), 'meter', [pvcKind], supply === 'overhead' ? 'Schedule 80 PVC mast/riser' : 'Schedule 40 PVC lateral', supply === 'overhead' ? '230.50(B)' : '300.5', supply === 'overhead' ? 'Protection of Service Raceways' : 'Underground Installations', supply === 'overhead' ? 'The above-grade service riser is exposed to physical damage, so Schedule 80 PVC is the usual raceway.' : 'An underground service lateral in PVC may use Schedule 40 where it is not subject to physical damage, with cover as required by Table 300.5.'),
      ...(style === 'standalone'
        ? [pvcCheck('pvc-panel', 'meter', 'panel', ['pvc-sch80', 'pvc-sch40'], 'PVC from meter LOAD to the indoor panel', '230.43', 'Wiring Methods', 'LOAD conductors leave the meter in a permitted raceway toward the service disconnect.')]
        : []),
      connect('line-l1', ['util-l1', 'meter-line-l1'], 'Utility L1 on the LINE lug', '230.42', 'Size and Rating of Service Conductors', `The utility LINE conductors for this 200-ampere dwelling service are ${material} under Table 310.12, landed on the meter LINE lugs.`, ['black'], [material]),
      connect('line-l2', ['util-l2', 'meter-line-l2'], 'Utility L2 on the LINE lug', '230.42', 'Size and Rating of Service Conductors', 'LINE L2 lands on the matching meter LINE lug. Do not reverse LINE and LOAD.', ['red', 'black'], [material]),
      connect('line-n', ['util-n', 'meter-line-n'], 'Utility neutral through the meter', '250.24(D)', 'Grounded Conductor Brought to Service Equipment', 'The grounded service conductor is run with the ungrounded conductors to the service disconnect.', ['white'], [material]),
      ...(style === 'standalone'
        ? [
            connect('load-l1', ['meter-load-l1', 'panel-main-l1'], 'LOAD L1 to the panel main', '230.42', 'Size and Rating of Service Conductors', 'LOAD lugs leave the meter toward the service disconnect.', ['black'], [material]),
            connect('load-l2', ['meter-load-l2', 'panel-main-l2'], 'LOAD L2 to the panel main', '230.42', 'Size and Rating of Service Conductors', 'LOAD L2 leaves the meter toward the service disconnect.', ['red', 'black'], [material]),
            connect('load-n', ['meter-load-n', 'panel-main-n', 'panel-n-bar'], 'LOAD neutral to the panel', '250.24(D)', 'Grounded Conductor Brought to Service Equipment', 'The grounded conductor continues to the service disconnect neutral.', ['white'], [material]),
          ]
        : [
            connect('load-l1', ['meter-load-l1', 'meter-line-l1'], 'Meter-main LOAD stays on the combo', '230.42', 'Size and Rating of Service Conductors', 'A meter-main already contains the service disconnect. LOAD lugs feed the house.', ['black'], [material]),
          ]),
      connect('gec', [style === 'combo' ? 'meter-g-bar' : 'panel-g-bar', gecTerminal], `GEC ${gec.required} from the service`, gec.citation, gec.heading, gec.explanation, ['green', 'bare'], [gec.required]),
      connect('electrode', electrodes === 'both' ? ['gec-rod', 'gec-ufer'] : [gecTerminal], 'GEC bonded to the electrode system', '250.50', 'Grounding Electrode System', 'All grounding electrodes that are present — rods, Ufer, metal water pipe, and the others in 250.52(A) — are bonded together to form the grounding electrode system. 250.53 covers rod installation.', ['green', 'bare'], [gec.required]),
      bond('mbj', serviceBond, ['mbj'], style === 'combo' ? 'Main bonding jumper in the meter-main' : 'Main bonding jumper in the indoor service panel', '250.24(C)', 'Main Bonding Jumper', style === 'combo' ? 'The meter-main contains the service disconnect, so the main bonding jumper is installed there. The indoor panel is a feeder panel with isolated neutral.' : 'With a standalone meter, the indoor panel main is the service disconnect, so the main bonding jumper is installed in that panel.'),
      ...(style === 'combo'
        ? []
        : [connect('meter-bond', ['meter-line-n', 'meter-gnd'], 'Meter enclosure bonded on the supply side', '250.142(A)', 'Supply-Side Equipment', 'A meter enclosure on the supply side of the service disconnect may be bonded to the grounded service conductor under 250.142(A).', ['green', 'bare', 'white'], [material])]),
    ],
  })
}

function overheadPort(supply: string): string {
  return supply === 'overhead' ? 'mast' : 'lat'
}

function hydrateScenario(scenario: Scenario): Scenario {
  const laid = layoutScenario(scenario, emptyPlay(scenario), 'portrait')
  return {
    ...scenario,
    devices: laid.devices,
    zones: laid.zones,
    terminals: laid.terminals,
    ports: laid.ports,
    marks: laid.devices.map((device) => ({
      id: device.id,
      kind: device.kind,
      label: device.label,
      x: device.x,
      y: device.y,
      w: device.w,
      h: device.h,
      meta: device.meta,
    })),
  }
}

function baseScenario(
  partial: Omit<Scenario, 'marks' | 'devices' | 'zones' | 'terminals' | 'ports' | 'loads'> & { loads?: LoadSlot[] },
): Scenario {
  return {
    ...partial,
    marks: [],
    devices: [],
    zones: [],
    terminals: [],
    ports: [],
    loads: partial.loads ?? [],
  }
}

function item(id: string, label: string, sublabel: string, group: TrayItem['group'], swatch: string): TrayItem {
  return { id, label, sublabel, group, swatch }
}

function place(
  id: string,
  targetId: string,
  accept: string[],
  title: string,
  citation: string,
  heading: string,
  explanation: string,
) {
  return { kind: 'place' as const, id, targetId, accept, title, citation, heading, explanation }
}

function bond(
  id: string,
  targetId: string,
  accept: string[],
  title: string,
  citation: string,
  heading: string,
  explanation: string,
) {
  return { kind: 'bond' as const, id, targetId, accept, title, citation, heading, explanation }
}

function pvcCheck(
  id: string,
  from: string,
  to: string,
  accept: string[],
  title: string,
  citation: string,
  heading: string,
  explanation: string,
): PvcCheck {
  return { kind: 'pvc', id, from, to, accept, title, citation, heading, explanation }
}

function connect(
  id: string,
  terminals: string[],
  title: string,
  citation: string,
  heading: string,
  explanation: string,
  colors: WireColor[],
  gauges: string[],
): ConnectCheck {
  return { kind: 'connect', id, conductorId: id, terminals, colors, gauges, title, citation, heading, explanation }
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

export { SERVICE_GAUGES }
