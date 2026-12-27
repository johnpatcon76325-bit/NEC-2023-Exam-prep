export type ScenarioKind = 'ats200' | 'service400' | 'threeWay' | 'gaugeMatch' | 'meterGround'

export type Side = 'left' | 'right'

export type TrayGroup = 'equipment' | 'pvc' | 'wire' | 'gauge' | 'breaker' | 'bond'

export type ScrewKind = 'black' | 'brass' | 'silver' | 'green' | 'lug' | 'bond'

export type InteractionMode = 'place' | 'connect' | 'assign'

export type ToolMode = 'place' | 'pvc' | 'wire' | 'bond' | 'breaker'

export type WireColor = 'black' | 'red' | 'white' | 'green' | 'bare'

export type Orientation = 'portrait' | 'landscape'

export type DeviceKind =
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
  | 'source'
  | 'appliance'
  | 'zone'

export type ApplianceArt = 'lamp' | 'gfci' | 'dryer' | 'heater' | 'range' | 'ev' | 'meter'

export interface TrayItem {
  id: string
  label: string
  sublabel: string
  group: TrayGroup
  swatch: string
}

export interface Point {
  x: number
  y: number
}

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface Terminal {
  id: string
  deviceId: string
  label: string
  x: number
  y: number
  screw: ScrewKind
  role: string
}

export interface Device {
  id: string
  kind: DeviceKind
  label: string
  x: number
  y: number
  w: number
  h: number
  placed: boolean
  zoneId?: string
  itemId?: string
  meta?: Record<string, string>
}

export interface MountZone {
  id: string
  label: string
  x: number
  y: number
  w: number
  h: number
  accept: string[]
}

export interface PvcPort {
  id: string
  deviceId: string
  x: number
  y: number
}

export interface LoadSlot {
  id: string
  name: string
  amps: number
  art: ApplianceArt
  deviceId: string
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
  unordered?: boolean
  colors?: WireColor[]
  gauges?: string[]
}

export interface PvcCheck extends CheckSpec {
  kind: 'pvc'
  from: string
  to: string
  accept: string[]
}

export interface AssignCheck extends CheckSpec {
  kind: 'assign'
  loadId: string
  gauge: string
  breaker: string
}

export type ScenarioCheck = PlaceCheck | BondCheck | ConnectCheck | AssignCheck | PvcCheck

export interface SceneMark {
  id: string
  kind: DeviceKind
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
  devices: Device[]
  zones: MountZone[]
  terminals: Terminal[]
  ports: PvcPort[]
  loads: LoadSlot[]
  stages: string[]
  checks: ScenarioCheck[]
  gauges: string[]
  defaultGauge: string
  needsPlace: boolean
  needsPvc: boolean
}

export interface WireLabSession {
  seed: number
  scenarios: Scenario[]
}

export interface DrawnWire {
  id: string
  color: WireColor
  gauge: string
  a: string
  b: string
}

export interface PvcRun {
  id: string
  kind: string
  from: string
  to: string
}

export interface CheckResult extends CheckSpec {
  ok: boolean
  detail: string
}

export interface GradeReport {
  passed: boolean
  checks: CheckResult[]
  scoreLabel: string
}

export interface PlacementState {
  tool: ToolMode
  selectedItemId: string | null
  selectedLoadId: string | null
  selectedColor: WireColor
  selectedGauge: string
  selectedBreaker: string | null
  pendingTerminalId: string | null
  pendingPvcFrom: string | null
  placements: Record<string, string>
  bonds: Record<string, string>
  pvcRuns: PvcRun[]
  wires: DrawnWire[]
  assignments: Record<string, { gauge?: string; breaker?: string }>
  history: string[]
  simulating: boolean
  switchOn: Record<string, boolean>
  utilityOn: boolean
  generatorOn: boolean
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

export interface LaidOutScenario {
  width: number
  height: number
  devices: Device[]
  zones: MountZone[]
  terminals: Terminal[]
  ports: PvcPort[]
}
