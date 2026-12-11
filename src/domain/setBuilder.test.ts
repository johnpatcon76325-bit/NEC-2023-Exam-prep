import { describe, expect, it } from 'vitest'
import { QUESTION_BANK } from '../data/bank.ts'
import { buildPracticeSet, countQueuedMisses } from './setBuilder.ts'
import type { PileSnapshot, QuestionType } from './types.ts'

interface Stub {
  id: string
  type: QuestionType
  fromMissedPile?: boolean
}

function stubBank(codeCount: number, mathCount: number): Stub[] {
  const code = Array.from({ length: codeCount }, (_, index) => ({
    id: `c${index + 1}`,
    type: 'code' as const,
  }))
  const math = Array.from({ length: mathCount }, (_, index) => ({
    id: `m${index + 1}`,
    type: 'math' as const,
  }))
  return [...code, ...math]
}

function assertFifteen(set: Stub[]) {
  expect(set).toHaveLength(15)
  expect(new Set(set.map((question) => question.id)).size).toBe(15)
  expect(set.filter((question) => question.type === 'math')).toHaveLength(1)
  expect(set.filter((question) => question.type === 'code')).toHaveLength(14)
}

function idsOf(set: Stub[], type?: QuestionType): string[] {
  return set.filter((question) => (type ? question.type === type : true)).map((question) => question.id)
}

describe('practice set builder', () => {
  const bank = stubBank(24, 5)

  it('returns 15 unique questions with 1 math and 14 code when the missed pile is empty', () => {
    const set = buildPracticeSet(bank, { missedIds: [], masteredIds: [] }, () => 0.2)
    assertFifteen(set)
    expect(set.every((question) => question.fromMissedPile === false)).toBe(true)
  })

  it('uses the single missed math question for the math slot', () => {
    const set = buildPracticeSet(bank, { missedIds: ['m3'], masteredIds: [] }, () => 0.4)
    assertFifteen(set)
    const math = set.find((question) => question.type === 'math')
    expect(math?.id).toBe('m3')
    expect(math?.fromMissedPile).toBe(true)
    expect(set.filter((question) => question.type === 'code').every((question) => !question.fromMissedPile)).toBe(
      true,
    )
  })

  it('draws exactly one missed math question when several math questions are missed', () => {
    const set = buildPracticeSet(bank, { missedIds: ['m2', 'm4', 'm1'], masteredIds: [] }, () => 0.9)
    assertFifteen(set)
    const math = set.filter((question) => question.type === 'math')
    expect(math).toHaveLength(1)
    expect(math[0]?.id).toBe('m2')
    expect(math[0]?.fromMissedPile).toBe(true)
    expect(idsOf(set)).not.toContain('m4')
    expect(idsOf(set)).not.toContain('m1')
  })

  it.each([1, 3, 7, 14])('includes all %i missed code questions and fills the rest', (count) => {
    const missedIds = Array.from({ length: count }, (_, index) => `c${index + 1}`)
    const set = buildPracticeSet(bank, { missedIds, masteredIds: [] }, () => 0.3)
    assertFifteen(set)
    const selected = new Set(idsOf(set))
    for (const id of missedIds) {
      expect(selected.has(id)).toBe(true)
      expect(set.find((question) => question.id === id)?.fromMissedPile).toBe(true)
    }
    expect(set.filter((question) => question.type === 'code' && question.fromMissedPile)).toHaveLength(count)
  })

  it('takes the 14 oldest missed code questions when 15 or more are waiting', () => {
    const missedIds = Array.from({ length: 18 }, (_, index) => `c${index + 1}`)
    const set = buildPracticeSet(bank, { missedIds, masteredIds: [] }, () => 0.1)
    assertFifteen(set)
    const selected = new Set(idsOf(set, 'code'))
    for (const id of missedIds.slice(0, 14)) expect(selected.has(id)).toBe(true)
    expect(selected.has('c15')).toBe(false)
    expect(selected.has('c16')).toBe(false)
    expect(set.find((question) => question.type === 'math')?.fromMissedPile).toBe(false)
    expect(countQueuedMisses(bank, { missedIds, masteredIds: [] })).toBe(14)
  })

  it('queues one missed math plus 14 missed code when both piles are deep', () => {
    const missedIds = ['m5', 'm1', ...Array.from({ length: 16 }, (_, index) => `c${index + 1}`)]
    const piles: PileSnapshot = { missedIds, masteredIds: [] }
    const set = buildPracticeSet(bank, piles, () => 0.6)
    assertFifteen(set)
    expect(set.find((question) => question.type === 'math')?.id).toBe('m5')
    const code = idsOf(set, 'code')
    expect(code).toEqual(expect.arrayContaining(Array.from({ length: 14 }, (_, index) => `c${index + 1}`)))
    expect(code).not.toContain('c15')
    expect(countQueuedMisses(bank, piles)).toBe(15)
  })

  it('does not spend mastered questions while unseen code remains', () => {
    const masteredIds = ['c1', 'c2', 'c3', 'c4', 'c5']
    const set = buildPracticeSet(bank, { missedIds: [], masteredIds }, () => 0.2)
    assertFifteen(set)
    for (const id of masteredIds) expect(idsOf(set)).not.toContain(id)
  })

  it('fills from mastered review only after unseen code is exhausted', () => {
    const missedIds = ['c1', 'c2']
    const masteredIds = Array.from({ length: 10 }, (_, index) => `c${index + 3}`)
    const fresh = Array.from({ length: 10 }, (_, index) => `c${index + 13}`)
    const wider = stubBank(22, 4)
    const set = buildPracticeSet(wider, { missedIds, masteredIds }, () => 0)
    assertFifteen(set)
    const selected = new Set(idsOf(set))
    for (const id of missedIds) expect(selected.has(id)).toBe(true)
    for (const id of fresh) expect(selected.has(id)).toBe(true)
    const masteredUsed = masteredIds.filter((id) => selected.has(id))
    expect(masteredUsed).toHaveLength(2)
    expect(set.filter((question) => question.fromMissedPile).map((question) => question.id).sort()).toEqual([
      'c1',
      'c2',
    ])
  })

  it('reviews mastered questions when the unseen bank is exhausted', () => {
    const codeIds = Array.from({ length: 16 }, (_, index) => `c${index + 1}`)
    const mathIds = ['m1', 'm2']
    const set = buildPracticeSet(stubBank(16, 2), { missedIds: [], masteredIds: [...codeIds, ...mathIds] }, () => 0.5)
    assertFifteen(set)
    expect(set.every((question) => question.fromMissedPile === false)).toBe(true)
    for (const question of set) {
      expect([...codeIds, ...mathIds]).toContain(question.id)
    }
  })

  it('keeps missed code ahead of mastered review when nothing unseen is left', () => {
    const missedIds = ['c1', 'c2', 'c3', 'c4']
    const masteredIds = Array.from({ length: 12 }, (_, index) => `c${index + 5}`)
    const set = buildPracticeSet(stubBank(16, 2), { missedIds, masteredIds }, () => 0.8)
    assertFifteen(set)
    for (const id of missedIds) {
      expect(set.find((question) => question.id === id)?.fromMissedPile).toBe(true)
    }
    expect(set.filter((question) => question.type === 'code' && !question.fromMissedPile)).toHaveLength(10)
  })

  it('ignores duplicate and unknown missed ids', () => {
    const set = buildPracticeSet(bank, { missedIds: ['c1', 'c1', 'missing', 'm2'], masteredIds: [] }, () => 0.2)
    assertFifteen(set)
    expect(set.filter((question) => question.id === 'c1')).toHaveLength(1)
    expect(set.find((question) => question.type === 'math')?.id).toBe('m2')
  })
})

describe('practice set builder against the real 2023 bank', () => {
  const codeIds = QUESTION_BANK.filter((question) => question.type === 'code').map((question) => question.id)
  const mathIds = QUESTION_BANK.filter((question) => question.type === 'math').map((question) => question.id)

  function run(missedIds: string[], masteredIds: string[] = []) {
    const set = buildPracticeSet(QUESTION_BANK, { missedIds, masteredIds }, () => 0)
    assertFifteen(set)
    return set
  }

  it('covers an empty pile, one missed math, several missed math, and a deep code pile', () => {
    run([])
    const oneMath = run([mathIds[0] ?? ''])
    expect(oneMath.find((question) => question.type === 'math')?.id).toBe(mathIds[0])

    const manyMath = run(mathIds.slice(0, 4))
    expect(manyMath.filter((question) => question.type === 'math')).toHaveLength(1)
    expect(manyMath.find((question) => question.type === 'math')?.id).toBe(mathIds[0])

    const deep = run(codeIds.slice(0, 20))
    const selected = new Set(deep.map((question) => question.id))
    for (const id of codeIds.slice(0, 14)) expect(selected.has(id)).toBe(true)
    expect(selected.has(codeIds[14] ?? '')).toBe(false)
  })

  it('still builds 15 questions after the unseen bank is exhausted', () => {
    const set = run([], [...codeIds, ...mathIds])
    expect(set.every((question) => question.fromMissedPile === false)).toBe(true)
  })
})
