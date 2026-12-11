import { describe, expect, it } from 'vitest'
import {
  advanceSession,
  applyGrade,
  emptyState,
  finishSession,
  isPassingScore,
  previousDay,
  recordAnswer,
  startSession,
  todayKey,
} from './progress.ts'
import { loadState, saveState } from './storage.ts'
import type { AppState, GradeInput } from './types.ts'

function withSession(ids: string[], missedIds: string[] = []): AppState {
  const questionIds = [...ids]
  while (questionIds.length < 15) questionIds.push(`pad-${questionIds.length}`)
  return {
    ...emptyState(),
    missedIds,
    screen: 'quiz',
    activeSession: {
      questionIds: questionIds.slice(0, 15),
      fromMissedIds: missedIds,
      selected: Array.from({ length: 15 }, () => null),
      index: 0,
      startedOn: '2026-12-11',
    },
  }
}

describe('missed pile lifecycle', () => {
  it('adds a wrong answer to the missed pile and removes it from mastered', () => {
    const mastered = applyGrade(emptyState(), 'c-210-kitchen-gfci', true)
    expect(mastered.masteredIds).toEqual(['c-210-kitchen-gfci'])
    expect(mastered.missedIds).toEqual([])

    const missed = applyGrade(mastered, 'c-210-kitchen-gfci', false)
    expect(missed.missedIds).toEqual(['c-210-kitchen-gfci'])
    expect(missed.masteredIds).toEqual([])
  })

  it('keeps a repeated miss in place and does not duplicate it', () => {
    const once = applyGrade(applyGrade(emptyState(), 'a', false), 'b', false)
    const again = applyGrade(once, 'a', false)
    expect(again.missedIds).toEqual(['a', 'b'])
    expect(again.totalAnswered).toBe(3)
    expect(again.totalCorrect).toBe(0)
  })

  it('graduates a correct answer out of the missed pile and into mastered', () => {
    const missed = applyGrade(emptyState(), 'm-ohm', false)
    const cleared = applyGrade(missed, 'm-ohm', true)
    expect(cleared.missedIds).toEqual([])
    expect(cleared.masteredIds).toEqual(['m-ohm'])
    expect(cleared.totalCorrect).toBe(1)
  })

  it('records an answer once against the active session', () => {
    const start = withSession(['m-ohm'], ['m-ohm'])
    const answered = recordAnswer(start, { id: 'm-ohm', correctIndex: 1 }, 0)
    expect(answered.missedIds).toEqual(['m-ohm'])
    expect(answered.activeSession?.selected[0]).toBe(0)
    expect(answered.totalAnswered).toBe(1)

    const repeat = recordAnswer(answered, { id: 'm-ohm', correctIndex: 1 }, 1)
    expect(repeat.totalAnswered).toBe(1)
    expect(repeat.masteredIds).toEqual([])
    expect(repeat.missedIds).toEqual(['m-ohm'])
  })

  it('removes the question from the pile when the session answer is correct', () => {
    const start = withSession(['m-ohm'], ['m-ohm'])
    const answered = recordAnswer(start, { id: 'm-ohm', correctIndex: 1 }, 1)
    expect(answered.missedIds).toEqual([])
    expect(answered.masteredIds).toEqual(['m-ohm'])
  })
})

describe('session finish, streak, and passing mark', () => {
  function answeredState(fromMissed: string[]): AppState {
    const ids = Array.from({ length: 15 }, (_, index) => `q${index + 1}`)
    const state = withSession(ids, fromMissed)
    const selected = ids.map((_, index) => (index < 4 ? 0 : 1))
    return {
      ...state,
      activeSession: state.activeSession
        ? { ...state.activeSession, selected, fromMissedIds: fromMissed }
        : null,
    }
  }

  function reviews(): GradeInput[] {
    return Array.from({ length: 15 }, (_, index) => ({
      questionId: `q${index + 1}`,
      correct: index === 0 || index >= 4,
      fromMissedPile: index < 2,
      citation: `2023 NEC Chapter 2 · Article 210 · Section 210.${index} — Item`,
      topic: 'Topic',
    }))
  }

  it('counts misses added and misses cleared without grading the pile a second time', () => {
    const state = answeredState(['q1', 'q2'])
    const finished = finishSession(state, reviews(), '2026-12-11')
    expect(finished.activeSession).toBeNull()
    expect(finished.screen).toBe('summary')
    expect(finished.history[0]?.score).toBe(12)
    expect(finished.history[0]?.addedToPile).toBe(2)
    expect(finished.history[0]?.clearedFromPile).toBe(1)
    expect(finished.history[0]?.missedReviews.map((review) => review.questionId)).toEqual(['q2', 'q3', 'q4'])
    expect(finished.streak).toBe(1)
  })

  it('increments the streak on consecutive days and resets after a gap', () => {
    const first = finishSession(answeredState([]), reviews(), '2026-12-11')
    expect(first.streak).toBe(1)
    const sameDay = finishSession(
      { ...first, activeSession: answeredState([]).activeSession, screen: 'quiz' },
      reviews(),
      '2026-12-11',
    )
    expect(sameDay.streak).toBe(1)

    const nextDay = finishSession(
      { ...sameDay, activeSession: answeredState([]).activeSession, screen: 'quiz' },
      reviews(),
      '2026-12-12',
    )
    expect(nextDay.streak).toBe(2)
    expect(nextDay.longestStreak).toBe(2)

    const later = finishSession(
      { ...nextDay, activeSession: answeredState([]).activeSession, screen: 'quiz' },
      reviews(),
      '2026-12-15',
    )
    expect(later.streak).toBe(1)
    expect(later.longestStreak).toBe(2)
  })

  it('uses a 70 percent pass line at 11 of 15', () => {
    expect(isPassingScore(10, 15)).toBe(false)
    expect(isPassingScore(11, 15)).toBe(true)
    expect(isPassingScore(15, 15)).toBe(true)
  })

  it('advances only after the current question is answered', () => {
    const start = startSession(emptyState(), Array.from({ length: 15 }, (_, index) => ({
      id: `q${index + 1}`,
      fromMissedPile: false,
    })), '2026-12-11')
    expect(advanceSession(start).activeSession?.index).toBe(0)
    const answered = recordAnswer(start, { id: 'q1', correctIndex: 0 }, 0)
    expect(advanceSession(answered).activeSession?.index).toBe(1)
  })

  it('knows yesterday across a month boundary', () => {
    expect(previousDay('2026-03-01')).toBe('2026-02-28')
    expect(todayKey(new Date(2026, 11, 11))).toBe('2026-12-11')
  })
})

describe('local storage', () => {
  it('round-trips progress and recovers from corrupt data', () => {
    const storage = new Map<string, string>()
    const memory = {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value)
      },
    }
    const state = applyGrade(applyGrade(emptyState(), 'c1', false), 'c2', true)
    saveState(memory, { ...state, streak: 4, lastCompletedOn: '2026-12-11' })
    const loaded = loadState(memory)
    expect(loaded.missedIds).toEqual(['c1'])
    expect(loaded.masteredIds).toEqual(['c2'])
    expect(loaded.streak).toBe(4)

    memory.setItem('nec2023-daily-prep-v1', '{not json')
    expect(loadState(memory)).toEqual(emptyState())
  })
})
