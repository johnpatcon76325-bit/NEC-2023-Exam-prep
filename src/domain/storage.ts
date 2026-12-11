import { emptyState } from './progress.ts'
import type { ActiveSession, AppState, HistoryEntry, Screen } from './types.ts'

const STORAGE_KEY = 'nec2023-daily-prep-v1'

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === 'string')
}

function numberOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function screenOf(value: unknown): Screen {
  if (value === 'home' || value === 'quiz' || value === 'summary') return value
  return 'home'
}

function sessionOf(value: unknown): ActiveSession | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Partial<ActiveSession>
  if (!Array.isArray(raw.questionIds) || raw.questionIds.length !== 15) return null
  if (!raw.questionIds.every((id) => typeof id === 'string')) return null
  if (!Array.isArray(raw.selected) || raw.selected.length !== 15) return null
  if (
    !raw.selected.every((item) => item === null || (typeof item === 'number' && item >= 0 && item <= 3))
  ) {
    return null
  }
  if (typeof raw.index !== 'number' || raw.index < 0 || raw.index > 14) return null
  if (typeof raw.startedOn !== 'string') return null
  const fromMissedIds = stringList(raw.fromMissedIds)
  return {
    questionIds: raw.questionIds as string[],
    fromMissedIds,
    selected: raw.selected as Array<number | null>,
    index: raw.index,
    startedOn: raw.startedOn,
  }
}

function historyOf(value: unknown): HistoryEntry[] {
  if (!Array.isArray(value)) return []
  const entries: HistoryEntry[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const raw = item as Partial<HistoryEntry>
    if (typeof raw.id !== 'string' || typeof raw.completedOn !== 'string') continue
    if (typeof raw.score !== 'number' || typeof raw.total !== 'number') continue
    const missedReviews = Array.isArray(raw.missedReviews)
      ? raw.missedReviews.flatMap((review) => {
          if (!review || typeof review !== 'object') return []
          const row = review as HistoryEntry['missedReviews'][number]
          if (typeof row.questionId !== 'string' || typeof row.citation !== 'string') return []
          return [
            {
              questionId: row.questionId,
              citation: row.citation,
              topic: typeof row.topic === 'string' ? row.topic : '',
            },
          ]
        })
      : []
    entries.push({
      id: raw.id,
      completedOn: raw.completedOn,
      score: raw.score,
      total: raw.total,
      addedToPile: numberOr(raw.addedToPile, 0),
      clearedFromPile: numberOr(raw.clearedFromPile, 0),
      missedReviews,
    })
  }
  return entries
}

export function loadState(storage: Pick<Storage, 'getItem'>): AppState {
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (!raw) return emptyState()
    const parsed = JSON.parse(raw) as Partial<AppState>
    const base = emptyState()
    return {
      ...base,
      missedIds: stringList(parsed.missedIds),
      masteredIds: stringList(parsed.masteredIds),
      streak: numberOr(parsed.streak, 0),
      longestStreak: numberOr(parsed.longestStreak, 0),
      lastCompletedOn: typeof parsed.lastCompletedOn === 'string' ? parsed.lastCompletedOn : null,
      totalAnswered: numberOr(parsed.totalAnswered, 0),
      totalCorrect: numberOr(parsed.totalCorrect, 0),
      history: historyOf(parsed.history),
      activeSession: sessionOf(parsed.activeSession),
      pendingSummaryId: typeof parsed.pendingSummaryId === 'string' ? parsed.pendingSummaryId : null,
      screen: screenOf(parsed.screen),
    }
  } catch {
    return emptyState()
  }
}

export function saveState(storage: Pick<Storage, 'setItem'>, state: AppState): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(state))
}
