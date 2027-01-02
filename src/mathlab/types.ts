import type { NecCitation } from '../domain/types.ts'

export type MathCategory =
  | 'ohms-power'
  | 'voltage-drop'
  | 'box-ampacity'
  | 'dwelling-demand'
  | 'motors-transformers'

export interface MathProblem {
  id: string
  category: MathCategory
  articleLabel: string
  topic: string
  prompt: string
  choices: [string, string, string, string]
  correctIndex: 0 | 1 | 2 | 3
  citation: NecCitation
  formula: string
  steps: string[]
  explanation: string
  examTrap: string
}

export interface EquationItem {
  id: string
  label: string
  formula: string
  note: string
  necRef: string
}

export interface EquationGroup {
  category: MathCategory
  shortTitle: string
  title: string
  items: EquationItem[]
}

export interface WalkthroughGuide {
  category: MathCategory
  title: string
  subtitle: string
  necRefs: string[]
  equations: Array<{ label: string; formula: string; meaning: string }>
  keyConstants: string[]
  commonTraps: string[]
  workedExample: {
    title: string
    prompt: string
    steps: string[]
    answer: string
  }
}

export interface MathLabStats {
  sessionsCompleted: number
  totalAnswered: number
  totalCorrect: number
  batchSeed: number
  queue: string[]
  completedInCycle: number
  cyclesCompleted: number
  lastScore: number | null
  lastTotal: number
}
