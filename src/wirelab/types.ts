export type ScenarioKind = 'ats200' | 'service400' | 'threeWay' | 'gaugeMatch' | 'meterGround'

export type Side = 'left' | 'right'

export type TrayGroup = 'equipment' | 'pvc' | 'wire' | 'gauge' | 'breaker' | 'bond'

export type ScrewKind = 'black' | 'brass' | 'silver' | 'green' | 'lug'

export type InteractionMode = 'place' | 'connect' | 'assign'

export interface TrayItem {
  id: string
  label: string
  sublabel: string
  group: TrayGroup
  swatch: string
}

export interface Target {
  id: string
  label: string
  x: number
  y: number
  w: number
  h: number
  stage: number
}

export interface Terminal {
  id: string
  label: string
  x: number
  y: number
  screw: ScrewKind
}

export interface LoadSlot {
  id: string
  name: string
  amps: number
  art: 'lamp' | 'gfci' | 'dryer' | 'heater' | 'range' | 'ev' | 'meter'
}

export interface CheckSpec {
  id: string
  title: string
  citation: string
  heading: string
  explanation: string
}

export interface PlaceCheck extends CheckSpec {
  kind: 'place'
  targetId: string
  accept: string[]
}

export interface BondCheck extends CheckSpec {
  kind: 'bond'
  targetId: string
  accept: string[]
}

export interface ConnectCheck extends CheckSpec {
  kind: 'connect'
  conductorId: string
  terminals: string[]
  /** Travelers may land on either brass screw as long as the pair is complete. */
  unordered?: boolean
}

export interface AssignCheck extends CheckSpec {
  kind: 'assign'
  loadId: string
  gauge: string
  breaker: string
}

export type ScenarioCheck = PlaceCheck | BondCheck | ConnectCheck | AssignCheck

export interface SceneMark {
  id: string
  kind:
    | 'meter'
    | 'meter320'
    | 'meterMain'
    | 'panel200'
    | 'panel400'
    | 'ats'
    | 'disconnect'
    | 'generator'
    | 'switch'
    | 'light'
    | 'outlet'
    | 'rods'
    | 'ufer'
    | 'house'
    | 'mast'
    | 'lateral'
    | 'wall'
  label: string
  x: number
  y: number
  w: number
  h: number
  meta?: Record<string, string>
}

export interface Scenario {
  id: string
  kind: ScenarioKind
  title: string
  prompt: string
  mode: InteractionMode
  layout: Record<string, string>
  marks: SceneMark[]
  tray: TrayItem[]
  targets: Target[]
  terminals: Terminal[]
  loads: LoadSlot[]
  stages: string[]
  checks: ScenarioCheck[]
}

export interface WireLabSession {
  seed: number
  scenarios: Scenario[]
}

export interface CheckResult extends CheckSpec {
  ok: boolean
  detail: string
}

export interface GradeReport {
  passed: boolean
  checks: CheckResult[]
}

export interface PlacementState {
  selectedItemId: string | null
  selectedLoadId: string | null
  pendingTerminalId: string | null
  placements: Record<string, string>
  bonds: Record<string, string>
  links: Array<{ conductorId: string; a: string; b: string }>
  assignments: Record<string, { gauge?: string; breaker?: string }>
  history: string[]
}

export interface WireLabMiss {
  scenarioTitle: string
  title: string
  citation: string
  explanation: string
}

export interface WireLabHistoryEntry {
  id: string
  completedOn: string
  score: number
  total: number
  seed: number
  missed: WireLabMiss[]
}

export interface WireLabStats {
  sessionsCompleted: number
  scenariosPassed: number
  scenariosAttempted: number
  lastScore: number | null
  lastTotal: number | null
  history: WireLabHistoryEntry[]
}
