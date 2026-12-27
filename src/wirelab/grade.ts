import type {
  AssignCheck,
  BondCheck,
  CheckResult,
  ConnectCheck,
  GradeReport,
  PlaceCheck,
  PlacementState,
  Scenario,
  ScenarioCheck,
} from './types.ts'

export function emptyPlay(): PlacementState {
  return {
    selectedItemId: null,
    selectedLoadId: null,
    pendingTerminalId: null,
    placements: {},
    bonds: {},
    links: [],
    assignments: {},
    history: [],
  }
}

export function gradeScenario(scenario: Scenario, play: PlacementState): GradeReport {
  const checks = scenario.checks.map((check) => gradeCheck(check, play))
  if (scenario.mode === 'connect') {
    checks.push(gradeStrayLinks(scenario, play))
  }
  return {
    passed: checks.every((check) => check.ok),
    checks,
  }
}

function gradeStrayLinks(scenario: Scenario, play: PlacementState): CheckResult {
  const allowed = new Map<string, Set<string>>()
  for (const check of scenario.checks) {
    if (check.kind !== 'connect') continue
    const set = allowed.get(check.conductorId) ?? new Set<string>()
    for (const terminal of check.terminals) set.add(terminal)
    allowed.set(check.conductorId, set)
  }
  const stray = play.links.find((link) => {
    const set = allowed.get(link.conductorId)
    return !set || !set.has(link.a) || !set.has(link.b)
  })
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

function gradeCheck(check: ScenarioCheck, play: PlacementState): CheckResult {
  if (check.kind === 'place') return gradePlace(check, play)
  if (check.kind === 'bond') return gradeBond(check, play)
  if (check.kind === 'connect') return gradeConnect(check, play)
  return gradeAssign(check, play)
}

function gradePlace(check: PlaceCheck, play: PlacementState): CheckResult {
  const placed = play.placements[check.targetId]
  const ok = placed !== undefined && check.accept.includes(placed)
  return result(check, ok, ok ? 'Landed correctly.' : placed ? 'Wrong piece on this target.' : 'Nothing placed here yet.')
}

function gradeBond(check: BondCheck, play: PlacementState): CheckResult {
  const placed = play.bonds[check.targetId] ?? play.placements[check.targetId]
  const ok = placed !== undefined && check.accept.includes(placed)
  return result(check, ok, ok ? 'Bonding is correct.' : placed ? 'Wrong bond or jumper here.' : 'Bonding step is empty.')
}

function gradeAssign(check: AssignCheck, play: PlacementState): CheckResult {
  const assigned = play.assignments[check.loadId]
  const gaugeOk = assigned?.gauge === check.gauge
  const breakerOk = assigned?.breaker === check.breaker
  const ok = gaugeOk && breakerOk
  let detail = 'Match the gauge and the breaker.'
  if (assigned?.gauge && !gaugeOk) detail = `Gauge should be ${check.gauge}.`
  else if (assigned?.breaker && !breakerOk) detail = `Breaker should be ${check.breaker}.`
  else if (ok) detail = 'Gauge and breaker match the load.'
  return result(check, ok, detail)
}

function gradeConnect(check: ConnectCheck, play: PlacementState): CheckResult {
  const links = play.links.filter((link) => link.conductorId === check.conductorId)
  if (check.unordered) {
    const ok = travelersOk(links)
    return result(check, ok, ok ? 'Travelers land brass-to-brass.' : 'Need two travelers between the brass screws.')
  }
  const ok = netContains(links, check.terminals)
  return result(
    check,
    ok,
    ok ? 'These terminals share the correct conductor.' : 'These terminals are not tied together with the right conductor.',
  )
}

function travelersOk(links: Array<{ a: string; b: string }>): boolean {
  const sw1 = ['sw1-t1', 'sw1-t2']
  const sw2 = ['sw2-t1', 'sw2-t2']
  const parent = unionFind([...sw1, ...sw2], links)
  const roots = new Set(sw1.map((id) => find(parent, id)))
  if (roots.size !== 2) return false
  return sw1.every((left) => sw2.some((right) => find(parent, left) === find(parent, right)))
}

function netContains(links: Array<{ a: string; b: string }>, terminals: string[]): boolean {
  if (terminals.length === 0) return true
  const parent = unionFind(terminals, links)
  const root = find(parent, terminals[0] as string)
  return terminals.every((terminal) => find(parent, terminal) === root)
}

function unionFind(ids: string[], links: Array<{ a: string; b: string }>): Map<string, string> {
  const parent = new Map(ids.map((id) => [id, id]))
  for (const link of links) {
    if (!parent.has(link.a) || !parent.has(link.b)) continue
    const a = find(parent, link.a)
    const b = find(parent, link.b)
    if (a !== b) parent.set(a, b)
  }
  return parent
}

function find(parent: Map<string, string>, id: string): string {
  let current = id
  while (parent.get(current) !== current) {
    const next = parent.get(current)
    if (!next) return current
    current = next
  }
  return current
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

/** Perfect play used by tests and by the lab's own solution checker. */
export function solveScenario(scenario: Scenario): PlacementState {
  const play = emptyPlay()
  for (const check of scenario.checks) {
    if (check.kind === 'place') play.placements[check.targetId] = check.accept[0] as string
    if (check.kind === 'bond') play.bonds[check.targetId] = check.accept[0] as string
    if (check.kind === 'assign') {
      play.assignments[check.loadId] = { gauge: check.gauge, breaker: check.breaker }
    }
    if (check.kind === 'connect') {
      if (check.unordered) {
        play.links.push({ conductorId: check.conductorId, a: 'sw1-t1', b: 'sw2-t1' })
        play.links.push({ conductorId: check.conductorId, a: 'sw1-t2', b: 'sw2-t2' })
      } else {
        for (let index = 1; index < check.terminals.length; index += 1) {
          play.links.push({
            conductorId: check.conductorId,
            a: check.terminals[0] as string,
            b: check.terminals[index] as string,
          })
        }
      }
    }
  }
  return play
}
