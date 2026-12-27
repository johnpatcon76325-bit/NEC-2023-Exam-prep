export type WorkbenchKind = 'threeWay' | 'ats200'

export type WireColor = 'black' | 'red' | 'white' | 'green'

export type ToolMode = 'wire' | 'place' | 'pvc'

export type SwitchPos = 'up' | 'down'

export type PowerSource = 'utility' | 'generator'

export type Side = 'left' | 'right'

export type ScrewKind = 'black' | 'brass' | 'silver' | 'green' | 'lug'

export type LugRole = 'hot' | 'neutral' | 'ground' | 'traveler' | 'common' | 'mbj' | 'bond'

export type LugSide = 'left' | 'right' | 'top' | 'bottom' | 'center'

export type LugVisual = 'screw' | 'wirenut' | 'lug'

export type BoxKind =
  | 'switch'
  | 'light'
  | 'feed'
  | 'meter'
  | 'ats'
  | 'panel'
  | 'generator'
  | 'rods'
  | 'bay'

export interface Lug {
  id: string
  label: string
  shortLabel?: string
  x: number
  y: number
  screw: ScrewKind
  role: LugRole
  side?: LugSide
  visual?: LugVisual
}

export interface EquipmentBox {
  id: string
  kind: BoxKind
  label: string
  x: number
  y: number
  w: number
  h: number
}

export interface DrawnWire {
  id: string
  a: string
  b: string
  color: WireColor
  gauge: string
}

export type PvcId = 'meter-ats' | 'ats-panel' | 'ats-gen'

export interface Bay {
  x: number
  y: number
  w: number
  h: number
}

export interface ThreeWayScenario {
  kind: 'threeWay'
  seed: number
  title: string
  prompt: string
  feed: 'sw1' | 'sw2' | 'light'
  order: Array<'sw1' | 'sw2' | 'light'>
  boxes: EquipmentBox[]
  lugs: Lug[]
  gauges: string[]
  canvas: { w: number; h: number }
}

export interface AtsScenario {
  kind: 'ats200'
  seed: number
  title: string
  prompt: string
  meterSide: Side
  panelSide: Side
  material: '2/0 AWG Cu' | '4/0 AWG Al'
  boxes: EquipmentBox[]
  lugs: Lug[]
  gauges: string[]
  atsBay: Bay
  canvas: { w: number; h: number }
}

export type WorkbenchScenario = ThreeWayScenario | AtsScenario

export interface WorkbenchPlay {
  tool: ToolMode
  color: WireColor
  gauge: string
  pendingLugId: string | null
  pendingEquipId: string | null
  placeChoice: 'se-200' | 'non-se' | null
  wires: DrawnWire[]
  atsPlaced: boolean
  atsKind: 'se-200' | 'non-se' | null
  pvc: PvcId[]
  atsMbj: boolean
  panelBond: boolean
  sw1: SwitchPos
  sw2: SwitchPos
  source: PowerSource
  showSchematic: boolean
  history: string[]
}

export interface SimCheck {
  id: string
  ok: boolean
  title: string
  citation: string
  explanation: string
  detail: string
}

export interface LampState {
  sw1: SwitchPos
  sw2: SwitchPos
  lightOn: boolean
}

export interface SimReport {
  passed: boolean
  score: number
  total: number
  shorted: boolean
  lightOn: boolean
  panelLive: boolean
  transfer: PowerSource | 'none' | 'parallel'
  checks: SimCheck[]
  lamps: LampState[]
  energizedLugs: string[]
  hotLugs: string[]
  returnLugs: string[]
  faultLugs: string[]
}
