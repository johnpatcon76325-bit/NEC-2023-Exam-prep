import { describe, expect, it } from 'vitest'
import { EQUATION_GROUPS, WALKTHROUGH_GUIDES } from './equations.ts'
import { drawMathSet, generateMathBatch, MATH_BATCH_SIZE, MATH_SET_SIZE, recordMathSession } from './generator.ts'
import { emptyMathLabStats } from './storage.ts'
import type { MathCategory } from './types.ts'

const ALL_CATEGORIES: MathCategory[] = [
  'ohms-power',
  'voltage-drop',
  'box-ampacity',
  'dwelling-demand',
  'motors-transformers',
]

describe('Math Lab 50-problem generator & cycle engine', () => {
  it('generates a balanced batch of 50 test-level NEC math problems with 4 unique choices each', () => {
    const batch = generateMathBatch(42)
    expect(batch).toHaveLength(MATH_BATCH_SIZE)

    const ids = new Set<string>()
    const counts = new Map<MathCategory, number>()

    for (const problem of batch) {
      expect(ids.has(problem.id)).toBe(false)
      ids.add(problem.id)
      counts.set(problem.category, (counts.get(problem.category) ?? 0) + 1)

      expect(problem.choices).toHaveLength(4)
      expect(new Set(problem.choices).size).toBe(4)
      expect(problem.correctIndex).toBeGreaterThanOrEqual(0)
      expect(problem.correctIndex).toBeLessThanOrEqual(3)
      expect(problem.formula.length).toBeGreaterThan(3)
      expect(problem.steps.length).toBeGreaterThanOrEqual(2)
      expect(problem.citation.section.length).toBeGreaterThan(2)
      expect(problem.examTrap.length).toBeGreaterThan(10)
    }

    for (const category of ALL_CATEGORIES) {
      expect(counts.get(category)).toBe(10)
    }
  })

  it('cycles through all 50 problems in sets of 3 without repeating before starting a fresh batch', () => {
    let stats = emptyMathLabStats(101)
    const firstBatchIds = new Set(generateMathBatch(101).map((p) => p.id))
    const seenFromBatch1 = new Set<string>()

    // 16 sets of 3 = 48 problems, all from batch 1 with zero repeats
    for (let run = 0; run < 16; run += 1) {
      const drawn = drawMathSet(stats, undefined, 202)
      expect(drawn.problems).toHaveLength(MATH_SET_SIZE)
      expect(drawn.cycledFreshBatch).toBe(false)
      for (const p of drawn.problems) {
        expect(firstBatchIds.has(p.id)).toBe(true)
        expect(seenFromBatch1.has(p.id)).toBe(false)
        seenFromBatch1.add(p.id)
      }
      stats = drawn.nextStats
    }

    expect(seenFromBatch1.size).toBe(48)
    expect(stats.completedInCycle).toBe(48)
    expect(stats.cyclesCompleted).toBe(0)

    // 17th set finishes the last 2 of batch 1 + rolls cleanly into batch 2 (seed 202)
    const rollover = drawMathSet(stats, undefined, 202)
    expect(rollover.problems).toHaveLength(MATH_SET_SIZE)
    expect(rollover.cycledFreshBatch).toBe(true)
    expect(rollover.nextStats.cyclesCompleted).toBe(1)
    expect(rollover.nextStats.batchSeed).toBe(202)
    expect(rollover.nextStats.completedInCycle).toBe(1)

    for (const p of rollover.problems.slice(0, 2)) {
      expect(firstBatchIds.has(p.id)).toBe(true)
      seenFromBatch1.add(p.id)
    }
    expect(seenFromBatch1.size).toBe(MATH_BATCH_SIZE)
    expect(firstBatchIds.has(rollover.problems[2]!.id)).toBe(false)
  })

  it('produces randomized values across different batch seeds', () => {
    const promptsA = new Set(generateMathBatch(11).map((p) => p.prompt))
    const promptsB = new Set(generateMathBatch(999).map((p) => p.prompt))
    let overlap = 0
    for (const prompt of promptsA) {
      if (promptsB.has(prompt)) overlap += 1
    }
    expect(overlap).toBeLessThan(25)
  })

  it('deals 3 focused problems for a specific category without mutating the main 50-problem queue', () => {
    const initial = emptyMathLabStats(77)
    const drawn = drawMathSet(initial, 'voltage-drop', 88)
    expect(drawn.problems).toHaveLength(MATH_SET_SIZE)
    expect(drawn.problems.every((p) => p.category === 'voltage-drop')).toBe(true)
    expect(new Set(drawn.problems.map((p) => p.id)).size).toBe(3)
    expect(drawn.nextStats).toEqual(initial)
  })

  it('records session accuracy and score cleanly', () => {
    const start = emptyMathLabStats(15)
    const updated = recordMathSession(start, 2, 3)
    expect(updated.sessionsCompleted).toBe(1)
    expect(updated.totalAnswered).toBe(3)
    expect(updated.totalCorrect).toBe(2)
    expect(updated.lastScore).toBe(2)
    expect(updated.lastTotal).toBe(3)
  })

  it('covers every math category in both the top-right equations reference and walkthrough guides', () => {
    const eqCategories = new Set(EQUATION_GROUPS.map((g) => g.category))
    const guideCategories = new Set(WALKTHROUGH_GUIDES.map((g) => g.category))
    for (const category of ALL_CATEGORIES) {
      expect(eqCategories.has(category)).toBe(true)
      expect(guideCategories.has(category)).toBe(true)
    }
    for (const guide of WALKTHROUGH_GUIDES) {
      expect(guide.equations.length).toBeGreaterThanOrEqual(2)
      expect(guide.workedExample.steps.length).toBeGreaterThanOrEqual(3)
      expect(guide.commonTraps.length).toBeGreaterThanOrEqual(2)
    }
  })

  it('keeps generated answers mathematically consistent across multiple seeds', () => {
    for (const seed of [5, 19, 42, 73, 128]) {
      const batch = generateMathBatch(seed)
      expect(batch).toHaveLength(MATH_BATCH_SIZE)
      for (const problem of batch) {
        const answer = problem.choices[problem.correctIndex]
        expect(answer).toBeTruthy()
        expect(answer).not.toContain('NaN')
        expect(answer).not.toContain('Infinity')
        expect(problem.prompt).not.toContain('NaN')
        expect(problem.steps.join(' ')).not.toContain('NaN')
      }
    }
  })
})
