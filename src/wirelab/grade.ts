import { gaugeOk, netContains, travelersOk } from './graph.ts'
import { simulateCircuit, threeWayOperates } from './simulate.ts'
import type {
  AssignCheck,
  BondCheck,
  CheckResult,
  ConnectCheck,
  DrawnWire,
  GradeReport,
  PlaceCheck,
  PlacementState,
  PvcCheck,
  Scenario,
  ScenarioCheck,
  WireColor,
} from './types.ts'

export function emptyPlay(scenario?: Scenario): PlacementState {
  return {
    tool: scenario?.needsPlace ? 'place' : scenario?.needsPvc ? 'pvc' : scenario?.kind === 'gaugeMatch' ? 'breaker' : 'wire',
    selectedItemId: null,
    selectedLoadId: null,
    selectedColor: 'black',
    selectedGauge: scenario?.defaultGauge ?? '14 AWG Cu',
    selectedBreaker: null,
    pendingTerminalId: null,
    pendingPvcFrom: null,
    placements: {},
    bonds: {},
    pvcRuns: [],
    wires: [],
    assignments: {},
    history: [],
    simulating: false,
    switchOn: { sw1: false, sw2: false },
    utilityOn: true,
    generatorOn: false,
  }
}

export function gradeScenario(scenario: Scenario, play: PlacementState): GradeReport {
  const checks = scenario.checks.map((check) => gradeCheck(scenario, check, play))
  if (scenario.kind === 'threeWay') {
    const operates = threeWayOperates(play)
    checks.push({
      id: 'three-way-live',
      title: '3-way circuit operates through all four switch states',
      citation: '404.2(A)',
      heading: 'Three-Way and Four-Way Switches',
      explanation:
        'A correctly wired pair of 3-way switches turns the light on and off from either location. The constant-hot outlet stays live in every switch position.',
      ok: operates,
      detail: operates
        ? 'SIMULATE: either paddle toggles the light, and the outlet stays live.'
        : 'SIMULATE failed. Flip both paddles — the light should change with either switch, and the outlet should stay live.',
    })
    checks.push(gradeStrayWires(scenario, play))
  }
  if (scenario.kind === 'ats200' || scenario.kind === 'service400' || scenario.kind === 'meterGround') {
    const snap = simulateCircuit(scenario, play)
    checks.push({
      id: 'circuit-live',
      title: 'SIMULATE: power reaches the load through the landed lugs',
      citation: '110.3(B)',
      heading: 'Installation and Use',
      explanation: 'The circuit graph follows the wires you landed. If a lug is open, SIMULATE cannot light the load.',
      ok: snap.panelLive && !snap.shorted,
      detail: snap.shorted ? 'The circuit is shorted.' : snap.panelLive ? 'Power transferred through the landed conductors.' : 'The load is still dark. Check LINE, LOAD, and transfer lugs.',
    })
    if (scenario.kind === 'ats200') {
      checks.push({
        id: 'no-downstream-bond',
        title: 'Downstream panel keeps neutral and ground separated',
        citation: '250.24(B)',
        heading: 'Load-Side Grounding Connections',
        explanation:
          '2023 NEC 250.24(B) forbids reconnecting the grounded conductor to the enclosure or equipment grounding conductors on the load side of the service disconnect.',
        ok: !snap.downstreamBond,
        detail: snap.downstreamBond ? 'Neutral and ground are bonded in the downstream panel.' : 'Neutral and ground stay isolated in the 200A panel.',
      })
    }
  }
  if (scenario.kind === 'gaugeMatch') {
    const snap = simulateCircuit(scenario, play)
    checks.push({
      id: 'gauge-live',
      title: 'SIMULATE: each appliance energizes on the matched gauge and breaker',
      citation: '240.4',
      heading: 'Protection of Conductors',
      explanation: 'A branch circuit is safe in SIMULATE only when the conductor ampacity and the overcurrent device match the load.',
      ok: scenario.loads.every((load) => snap.appliancesLive[load.id]),
      detail: scenario.loads.every((load) => snap.appliancesLive[load.id])
        ? 'Every appliance came up on the correct breaker and conductor.'
        : 'One or more appliances stayed dark or were protected incorrectly.',
    })
  }
  const passed = checks.every((check) => check.ok)
  return {
    passed,
    checks,
    scoreLabel: passed ? 'PASSED!' : 'FIX NEEDED',
  }
}

function gradeStrayWires(scenario: Scenario, play: PlacementState): CheckResult {
  const allowed = new Set(scenario.checks.flatMap((check) => (check.kind === 'connect' ? check.terminals : [])))
  const stray = play.wires.find((wire) => !allowed.has(wire.a) || !allowed.has(wire.b) || wrongScrew(wire))
  return {
    id: 'no-stray',
    title: 'No conductor on the wrong terminal',
    citation: '110.3(B)',
    heading: 'Installation and Use',
    explanation:
      'Land each conductor on the terminal the device is listed for: Common on the black screw, travelers on brass, neutrals on silver, and equipment grounds on green.',
    ok: stray === undefined,
    detail: stray ? 'A conductor is landed on a terminal that does not belong to that conductor.' : 'Every jumper stays on the matching terminals.',
  }
}

function wrongScrew(wire: DrawnWire): boolean {
  const ends = [wire.a, wire.b]
  if (wire.color === 'white') return ends.some((id) => id.endsWith('-com') || id.endsWith('-t1') || id.endsWith('-t2') || id.endsWith('-hot') || id === 'lt-hot' || id === 'out-hot' || id === 'pwr-hot')
  if (wire.color === 'green' || wire.color === 'bare') return ends.some((id) => !id.endsWith('-gnd') && id !== 'pwr-gnd' && id !== 'lt-gnd' && id !== 'out-gnd')
  if (wire.color === 'black' || wire.color === 'red') {
    return ends.some((id) => id.endsWith('-neu') || id.endsWith('-gnd') || id === 'pwr-neu' || id === 'pwr-gnd' || id === 'lt-neu' || id === 'out-neu')
  }
  return false
}

function gradeCheck(scenario: Scenario, check: ScenarioCheck, play: PlacementState): CheckResult {
  if (check.kind === 'place') return gradePlace(check, play)
  if (check.kind === 'bond') return gradeBond(check, play)
  if (check.kind === 'connect') return gradeConnect(check, play)
  if (check.kind === 'pvc') return gradePvc(scenario, check, play)
  return gradeAssign(check, play)
}

function gradePlace(check: PlaceCheck, play: PlacementState): CheckResult {
  const placed = play.placements[check.targetId]
  const ok = placed !== undefined && check.accept.includes(placed)
  return result(check, ok, ok ? 'Mounted on the wall.' : placed ? 'Wrong piece on this mount.' : 'Nothing mounted here yet.')
}

function gradeBond(check: BondCheck, play: PlacementState): CheckResult {
  if (check.accept.length === 0) {
    const bonded = play.bonds[check.targetId] === 'mbj' || play.wires.some((wire) => wire.a === check.targetId || wire.b === check.targetId)
    return result(check, !bonded, bonded ? 'A bonding jumper is installed where it does not belong.' : 'Neutral and ground stay separated.')
  }
  const placed = play.bonds[check.targetId]
  const jumper = play.wires.some((wire) => (wire.a === check.targetId || wire.b === check.targetId) && (wire.color === 'green' || wire.color === 'bare'))
  const ok = (placed !== undefined && check.accept.includes(placed)) || jumper
  return result(check, ok, ok ? 'Bonding is correct.' : 'Bonding step is empty.')
}

function gradeAssign(check: AssignCheck, play: PlacementState): CheckResult {
  const assigned = play.assignments[check.loadId]
  const gaugeOkMatch = assigned?.gauge === check.gauge
  const breakerOk = assigned?.breaker === check.breaker
  const ok = gaugeOkMatch && breakerOk
  let detail = 'Match the gauge and the breaker.'
  if (assigned?.gauge && !gaugeOkMatch) detail = `Gauge should be ${check.gauge}.`
  else if (assigned?.breaker && !breakerOk) detail = `Breaker should be ${check.breaker}.`
  else if (ok) detail = 'Gauge and breaker match the load.'
  return result(check, ok, detail)
}

function gradePvc(scenario: Scenario, check: PvcCheck, play: PlacementState): CheckResult {
  void scenario
  const run = play.pvcRuns.find((entry) => matchesPvc(entry.from, entry.to, check.from, check.to))
  const ok = Boolean(run && check.accept.includes(run.kind))
  return result(check, ok, ok ? 'Raceway snapped enclosure to enclosure.' : run ? 'Wrong PVC schedule on this run.' : 'No PVC snapped between these boxes.')
}

function matchesPvc(from: string, to: string, needFrom: string, needTo: string): boolean {
  const aliases = (id: string): string[] => {
    if (id === 'ats') return ['ats', 'ats-bay-ats', 'bay-ats']
    if (id === 'left') return ['left', 'ats-bay-left', 'disconnect-bay-left', 'bay-left']
    if (id === 'right') return ['right', 'ats-bay-right', 'disconnect-bay-right', 'bay-right']
    if (id === 'mast' || id === 'lat') return ['mast', 'lat', id]
    return [id]
  }
  const fromOk = aliases(needFrom).includes(from) || aliases(from).includes(needFrom)
  const toOk = aliases(needTo).includes(to) || aliases(to).includes(needTo)
  const swapFrom = aliases(needFrom).includes(to) || aliases(to).includes(needFrom)
  const swapTo = aliases(needTo).includes(from) || aliases(from).includes(needTo)
  return (fromOk && toOk) || (swapFrom && swapTo)
}

function gradeConnect(check: ConnectCheck, play: PlacementState): CheckResult {
  if (check.unordered) {
    const ok = travelersOk(play.wires) && gaugeOk(play.wires, check.terminals, check.gauges)
    return result(check, ok, ok ? 'Travelers land brass-to-brass.' : 'Need two travelers between the brass screws.')
  }
  const colors = check.colors
  const ok = netContains(play.wires, check.terminals, colors) && gaugeOk(play.wires, check.terminals, check.gauges)
  return result(
    check,
    ok,
    ok ? 'These terminals share the correct conductor.' : 'These terminals are not tied together with the right color and gauge.',
  )
}

function result(check: ScenarioCheck, ok: boolean, detail: string): CheckResult {
  return {
    id: check.id,
    title: check.title,
    citation: check.citation,
    heading: check.heading,
    explanation: check.explanation,
    ok,
    detail,
  }
}

export function solveScenario(scenario: Scenario): PlacementState {
  const play = emptyPlay(scenario)
  for (const check of scenario.checks) {
    if (check.kind === 'place') play.placements[check.targetId] = check.accept[0] as string
    if (check.kind === 'bond' && check.accept[0]) play.bonds[check.targetId] = check.accept[0]
    if (check.kind === 'pvc') {
      play.pvcRuns.push({
        id: `pvc-${check.id}`,
        kind: check.accept[0] as string,
        from: pvcDevice(check.from),
        to: pvcDevice(check.to),
      })
    }
    if (check.kind === 'assign') {
      play.assignments[check.loadId] = { gauge: check.gauge, breaker: check.breaker }
    }
    if (check.kind === 'connect') {
      const color = (check.colors?.[0] ?? 'black') as WireColor
      const gauge = check.gauges?.[0] ?? scenario.defaultGauge
      if (check.unordered) {
        play.wires.push({ id: `${check.id}-a`, color: 'red', gauge, a: 'sw1-t1', b: 'sw2-t1' })
        play.wires.push({ id: `${check.id}-b`, color: 'red', gauge, a: 'sw1-t2', b: 'sw2-t2' })
      } else {
        for (let index = 1; index < check.terminals.length; index += 1) {
          play.wires.push({
            id: `${check.id}-${index}`,
            color,
            gauge,
            a: check.terminals[0] as string,
            b: check.terminals[index] as string,
          })
        }
      }
    }
  }
  if (scenario.kind === 'gaugeMatch') {
    for (const load of scenario.loads) {
      const assigned = play.assignments[load.id]
      if (!assigned?.gauge) continue
      play.wires.push({
        id: `neu-${load.id}`,
        color: 'white',
        gauge: assigned.gauge,
        a: 'panel-n-bar',
        b: `app-${load.id}-n`,
      })
      play.wires.push({
        id: `gnd-${load.id}`,
        color: 'green',
        gauge: assigned.gauge,
        a: 'panel-g-bar',
        b: `app-${load.id}-g`,
      })
    }
  }
  return play
}

function pvcDevice(id: string): string {
  if (id === 'ats') return 'ats-bay-ats'
  if (id === 'left') return 'ats-bay-left'
  if (id === 'right') return 'ats-bay-right'
  return id
}
