export type QuestionType = 'code' | 'math'

export interface NecCitation {
  chapter: string
  article: string
  section: string
  heading: string
  lookupTip: string
}

export interface Question {
  id: string
  type: QuestionType
  articleLabel: string
  topic: string
  prompt: string
  choices: [string, string, string, string]
  correctIndex: 0 | 1 | 2 | 3
  citation: NecCitation
  explanation: string
  formula?: string
  steps?: string[]
}

export interface PileSnapshot {
  missedIds: string[]
  masteredIds: string[]
}

export interface ActiveSession {
  questionIds: string[]
  fromMissedIds: string[]
  selected: Array<number | null>
  index: number
  startedOn: string
}

export interface MissedReview {
  questionId: string
  citation: string
  topic: string
}

export interface HistoryEntry {
  id: string
  completedOn: string
  score: number
  total: number
  addedToPile: number
  clearedFromPile: number
  missedReviews: MissedReview[]
}

export type Screen = 'home' | 'quiz' | 'summary'

export interface AppState {
  missedIds: string[]
  masteredIds: string[]
  streak: number
  longestStreak: number
  lastCompletedOn: string | null
  totalAnswered: number
  totalCorrect: number
  history: HistoryEntry[]
  activeSession: ActiveSession | null
  pendingSummaryId: string | null
  screen: Screen
}

export interface GradeInput {
  questionId: string
  correct: boolean
  fromMissedPile: boolean
  citation: string
  topic: string
}
