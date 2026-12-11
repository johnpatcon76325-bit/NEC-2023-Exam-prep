import type { PileSnapshot, QuestionType } from './types.ts'

export interface SelectedQuestion<T> {
  question: T
  fromMissedPile: boolean
}

interface BankItem {
  id: string
  type: QuestionType
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const copy = items.slice()
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1))
    const current = copy[index]
    copy[index] = copy[swapIndex] as T
    copy[swapIndex] = current as T
  }
  return copy
}

function dedupe(ids: readonly string[]): string[] {
  const seen = new Set<string>()
  const ordered: string[] = []
  for (const id of ids) {
    if (seen.has(id)) continue
    seen.add(id)
    ordered.push(id)
  }
  return ordered
}

function pickOne<T extends BankItem>(
  pool: readonly T[],
  random: () => number,
): T | undefined {
  if (pool.length === 0) return undefined
  return shuffle(pool, random)[0]
}

/**
 * Builds one practice set: exactly 1 math question and 14 code questions.
 * Missed questions are taken first (oldest first). The math slot uses one
 * missed math question when any exist. Code slots fill from missed code,
 * then unseen or non-mastered code, then mastered review only after the
 * unseen bank is exhausted.
 */
export function selectPracticeQuestions<T extends BankItem>(
  bank: readonly T[],
  piles: PileSnapshot,
  random: () => number = Math.random,
): Array<SelectedQuestion<T>> {
  const byId = new Map(bank.map((question) => [question.id, question]))
  const missed = dedupe(piles.missedIds)
    .map((id) => byId.get(id))
    .filter((question): question is T => question !== undefined)
  const missedIdSet = new Set(missed.map((question) => question.id))
  const masteredSet = new Set(
    dedupe(piles.masteredIds).filter((id) => byId.has(id) && !missedIdSet.has(id)),
  )

  const missedMath = missed.filter((question) => question.type === 'math')
  const missedCode = missed.filter((question) => question.type === 'code')
  const mathBank = bank.filter((question) => question.type === 'math')
  const codeBank = bank.filter((question) => question.type === 'code')

  const mathQuestion = pickMath(mathBank, missedMath, masteredSet, random)
  const codeQuestions = pickCode(codeBank, missedCode, masteredSet, random)

  if (!mathQuestion || codeQuestions.length !== 14) {
    throw new Error(
      `Unable to build a 15-question set with 1 math and 14 code questions (math ${mathQuestion ? 1 : 0}, code ${codeQuestions.length}).`,
    )
  }

  return shuffle([mathQuestion, ...codeQuestions], random)
}

function pickMath<T extends BankItem>(
  mathBank: readonly T[],
  missedMath: readonly T[],
  masteredSet: Set<string>,
  random: () => number,
): SelectedQuestion<T> | undefined {
  const oldestMiss = missedMath[0]
  if (oldestMiss) return { question: oldestMiss, fromMissedPile: true }

  const fresh = mathBank.filter((question) => !masteredSet.has(question.id))
  const freshPick = pickOne(fresh, random)
  if (freshPick) return { question: freshPick, fromMissedPile: false }

  const review = mathBank.filter((question) => masteredSet.has(question.id))
  const reviewPick = pickOne(review, random)
  if (reviewPick) return { question: reviewPick, fromMissedPile: false }
  return undefined
}

function pickCode<T extends BankItem>(
  codeBank: readonly T[],
  missedCode: readonly T[],
  masteredSet: Set<string>,
  random: () => number,
): Array<SelectedQuestion<T>> {
  const selected: Array<SelectedQuestion<T>> = []
  const used = new Set<string>()

  for (const question of missedCode) {
    if (selected.length >= 14) break
    selected.push({ question, fromMissedPile: true })
    used.add(question.id)
  }

  const missedCodeIds = new Set(missedCode.map((question) => question.id))

  if (selected.length < 14) {
    const fresh = codeBank.filter(
      (question) =>
        !used.has(question.id) &&
        !masteredSet.has(question.id) &&
        !missedCodeIds.has(question.id),
    )
    const need = 14 - selected.length
    for (const question of shuffle(fresh, random).slice(0, need)) {
      selected.push({ question, fromMissedPile: false })
      used.add(question.id)
    }
  }

  if (selected.length < 14) {
    const review = codeBank.filter(
      (question) => !used.has(question.id) && masteredSet.has(question.id),
    )
    const need = 14 - selected.length
    for (const question of shuffle(review, random).slice(0, need)) {
      selected.push({ question, fromMissedPile: false })
      used.add(question.id)
    }
  }

  return selected
}

export function buildPracticeSet<T extends BankItem>(
  bank: readonly T[],
  piles: PileSnapshot,
  random: () => number = Math.random,
): Array<T & { fromMissedPile: boolean }> {
  return selectPracticeQuestions(bank, piles, random).map((item) => ({
    ...item.question,
    fromMissedPile: item.fromMissedPile,
  }))
}

export function countQueuedMisses<T extends BankItem>(
  bank: readonly T[],
  piles: PileSnapshot,
): number {
  return selectPracticeQuestions(bank, piles, () => 0).filter((item) => item.fromMissedPile)
    .length
}
