import type { ActiveSession, AppState, GradeInput, HistoryEntry } from './types.ts'

export function emptyState(): AppState {
  return {
    missedIds: [],
    masteredIds: [],
    streak: 0,
    longestStreak: 0,
    lastCompletedOn: null,
    totalAnswered: 0,
    totalCorrect: 0,
    history: [],
    activeSession: null,
    pendingSummaryId: null,
    screen: 'home',
  }
}

export function todayKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function previousDay(key: string): string {
  const [year, month, day] = key.split('-').map(Number)
  const date = new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1)
  date.setDate(date.getDate() - 1)
  return todayKey(date)
}

export function isPassingScore(score: number, total = 15): boolean {
  return total > 0 && score / total >= 0.7
}

export function scorePercent(score: number, total = 15): number {
  if (total <= 0) return 0
  return Math.round((score / total) * 100)
}

export function accuracyPercent(state: AppState): number | null {
  if (state.totalAnswered <= 0) return null
  return Math.round((state.totalCorrect / state.totalAnswered) * 100)
}

export type TodayStatus = 'not-started' | 'in-progress' | 'complete'

export function todayStatus(state: AppState, today: string): TodayStatus {
  if (state.activeSession) return 'in-progress'
  if (state.lastCompletedOn === today) return 'complete'
  return 'not-started'
}

/** Wrong answers enter the missed pile and stay there, in place, until a correct answer. */
export function applyGrade(state: AppState, questionId: string, correct: boolean): AppState {
  const masteredIds = state.masteredIds.filter((id) => id !== questionId)
  let missedIds: string[]
  if (correct) {
    missedIds = state.missedIds.filter((id) => id !== questionId)
    masteredIds.push(questionId)
  } else if (state.missedIds.includes(questionId)) {
    missedIds = state.missedIds
  } else {
    missedIds = [...state.missedIds, questionId]
  }

  return {
    ...state,
    missedIds,
    masteredIds,
    totalAnswered: state.totalAnswered + 1,
    totalCorrect: state.totalCorrect + (correct ? 1 : 0),
  }
}

export function startSession(
  state: AppState,
  built: Array<{ id: string; fromMissedPile: boolean }>,
  today: string,
): AppState {
  if (state.activeSession) return state
  if (built.length !== 15) return state
  const activeSession: ActiveSession = {
    questionIds: built.map((question) => question.id),
    fromMissedIds: built.filter((question) => question.fromMissedPile).map((question) => question.id),
    selected: built.map(() => null),
    index: 0,
    startedOn: today,
  }
  return {
    ...state,
    activeSession,
    pendingSummaryId: null,
    screen: 'quiz',
  }
}

export function resumeSession(state: AppState): AppState {
  if (!state.activeSession) return state
  return { ...state, screen: 'quiz' }
}

export function exitToHome(state: AppState): AppState {
  return { ...state, screen: 'home', pendingSummaryId: null }
}

export function recordAnswer(
  state: AppState,
  question: { id: string; correctIndex: number },
  selectedIndex: number,
): AppState {
  const session = state.activeSession
  if (!session) return state
  if (session.questionIds[session.index] !== question.id) return state
  if (session.selected[session.index] !== null) return state

  const correct = selectedIndex === question.correctIndex
  const graded = applyGrade(state, question.id, correct)
  const selected = session.selected.slice()
  selected[session.index] = selectedIndex
  return {
    ...graded,
    activeSession: { ...session, selected },
  }
}

export function advanceSession(state: AppState): AppState {
  const session = state.activeSession
  if (!session) return state
  if (session.selected[session.index] === null) return state
  if (session.index >= session.questionIds.length - 1) return state
  return {
    ...state,
    activeSession: { ...session, index: session.index + 1 },
  }
}

export function finishSession(state: AppState, reviews: GradeInput[], today: string): AppState {
  const session = state.activeSession
  if (!session) return state
  if (session.selected.some((value) => value === null)) return state
  if (reviews.length !== session.questionIds.length) return state

  const score = reviews.filter((review) => review.correct).length
  const entry: HistoryEntry = {
    id: crypto.randomUUID(),
    completedOn: today,
    score,
    total: session.questionIds.length,
    addedToPile: reviews.filter((review) => !review.correct && !review.fromMissedPile).length,
    clearedFromPile: reviews.filter((review) => review.correct && review.fromMissedPile).length,
    missedReviews: reviews
      .filter((review) => !review.correct)
      .map((review) => ({
        questionId: review.questionId,
        citation: review.citation,
        topic: review.topic,
      })),
  }

  let streak = 1
  if (state.lastCompletedOn === today) streak = state.streak
  else if (state.lastCompletedOn === previousDay(today)) streak = state.streak + 1

  return {
    ...state,
    streak,
    longestStreak: Math.max(state.longestStreak, streak),
    lastCompletedOn: today,
    history: [entry, ...state.history].slice(0, 40),
    activeSession: null,
    pendingSummaryId: entry.id,
    screen: 'summary',
  }
}

export function reconcileState(state: AppState, validIds: Set<string>): AppState {
  const missedIds = dedupe(state.missedIds.filter((id) => validIds.has(id)))
  const missedSet = new Set(missedIds)
  const masteredIds = dedupe(
    state.masteredIds.filter((id) => validIds.has(id) && !missedSet.has(id)),
  )
  let activeSession = state.activeSession
  if (
    activeSession &&
    (activeSession.questionIds.length !== 15 ||
      activeSession.questionIds.some((id) => !validIds.has(id)) ||
      activeSession.selected.length !== activeSession.questionIds.length)
  ) {
    activeSession = null
  }

  let screen = state.screen
  if (screen === 'quiz' && !activeSession) screen = 'home'
  if (screen === 'summary' && !state.history.some((entry) => entry.id === state.pendingSummaryId)) {
    screen = 'home'
  }

  return {
    ...state,
    missedIds,
    masteredIds,
    activeSession,
    screen,
    pendingSummaryId: screen === 'home' ? null : state.pendingSummaryId,
  }
}

function dedupe(ids: string[]): string[] {
  const seen = new Set<string>()
  const ordered: string[] = []
  for (const id of ids) {
    if (seen.has(id)) continue
    seen.add(id)
    ordered.push(id)
  }
  return ordered
}
