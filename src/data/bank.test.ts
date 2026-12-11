import { describe, expect, it } from 'vitest'
import { formatCitation } from '../domain/format.ts'
import { buildPracticeSet } from '../domain/setBuilder.ts'
import { QUESTION_BANK } from './bank.ts'

const REQUIRED_ARTICLES = [
  '100',
  '110',
  '210',
  '215',
  '220',
  '225',
  '230',
  '240',
  '250',
  '300',
  '310',
  '314',
  '334',
  '344',
  '352',
  '358',
  '404',
  '406',
  '408',
  '410',
  '422',
  '430',
  '440',
  '450',
  '500',
  '511',
  '514',
  '625',
  '680',
  '690',
  '700',
  '702',
]

describe('question bank integrity', () => {
  it('has at least 80 code questions and 15 math questions', () => {
    const code = QUESTION_BANK.filter((question) => question.type === 'code')
    const math = QUESTION_BANK.filter((question) => question.type === 'math')
    expect(code.length).toBeGreaterThanOrEqual(80)
    expect(math.length).toBeGreaterThanOrEqual(15)
  })

  it('gives every question a unique id, four choices, a citation, and an explanation', () => {
    const ids = new Set<string>()
    for (const question of QUESTION_BANK) {
      expect(ids.has(question.id)).toBe(false)
      ids.add(question.id)
      expect(question.type === 'code' || question.type === 'math').toBe(true)
      expect(question.choices).toHaveLength(4)
      expect(new Set(question.choices).size).toBe(4)
      for (const choice of question.choices) expect(choice.trim().length).toBeGreaterThan(0)
      expect(question.correctIndex).toBeGreaterThanOrEqual(0)
      expect(question.correctIndex).toBeLessThanOrEqual(3)
      expect(Number.isInteger(question.correctIndex)).toBe(true)
      expect(question.explanation.trim().length).toBeGreaterThan(0)
      expect(question.citation.chapter.trim().length).toBeGreaterThan(0)
      expect(question.citation.article.trim().length).toBeGreaterThan(0)
      expect(question.citation.section.trim().length).toBeGreaterThan(0)
      expect(question.citation.heading.trim().length).toBeGreaterThan(0)
      expect(question.citation.lookupTip.trim().length).toBeGreaterThan(0)
      expect(question.citation.chapter).toMatch(/^\d+$/)
      expect(question.citation.article).toMatch(/^\d+$/)
      expect(question.citation.section).toMatch(/\d/)
      const printed = formatCitation(question.citation)
      expect(printed.startsWith('2023 NEC Chapter ')).toBe(true)
      expect(printed).toContain(`Article ${question.citation.article}`)
      expect(printed).toContain(question.citation.section.startsWith('Table') ? question.citation.section : `Section ${question.citation.section}`)
      if (question.type === 'math') {
        expect(question.formula?.trim().length).toBeGreaterThan(0)
        expect(question.steps && question.steps.length > 0).toBe(true)
        expect(question.steps?.every((step) => step.trim().length > 0)).toBe(true)
      }
    }
  })

  it('covers the journeyman and master articles named for this bank', () => {
    const articles = new Set(QUESTION_BANK.map((question) => question.citation.article))
    for (const article of REQUIRED_ARTICLES) expect(articles.has(article)).toBe(true)
  })

  it('prints the kitchen GFCI citation in code-book form', () => {
    const kitchen = QUESTION_BANK.find((question) => question.id === 'c-210-kitchen-gfci')
    if (!kitchen) throw new Error('Missing kitchen GFCI question')
    expect(formatCitation(kitchen.citation)).toBe(
      '2023 NEC Chapter 2 · Article 210 · Section 210.8(A)(6) — Kitchens',
    )
  })

  it('can build a 15-question set from the full bank', () => {
    const set = buildPracticeSet(QUESTION_BANK, { missedIds: [], masteredIds: [] }, () => 0)
    expect(set).toHaveLength(15)
    expect(new Set(set.map((question) => question.id)).size).toBe(15)
    expect(set.filter((question) => question.type === 'math')).toHaveLength(1)
    expect(set.filter((question) => question.type === 'code')).toHaveLength(14)
  })
})
