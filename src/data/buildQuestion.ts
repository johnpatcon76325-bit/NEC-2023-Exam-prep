import type { Question, QuestionType } from '../domain/types.ts'

export interface QuestionSpec {
  id: string
  type: QuestionType
  article: string
  topic: string
  prompt: string
  choices: [string, string, string, string]
  correctIndex: 0 | 1 | 2 | 3
  chapter: string
  section: string
  heading: string
  lookupTip: string
  explanation: string
  formula?: string
  steps?: string[]
}

export function q(spec: QuestionSpec): Question {
  return {
    id: spec.id,
    type: spec.type,
    articleLabel: `Art. ${spec.article}`,
    topic: spec.topic,
    prompt: spec.prompt,
    choices: spec.choices,
    correctIndex: spec.correctIndex,
    citation: {
      chapter: spec.chapter,
      article: spec.article,
      section: spec.section,
      heading: spec.heading,
      lookupTip: spec.lookupTip,
    },
    explanation: spec.explanation,
    formula: spec.formula,
    steps: spec.steps,
  }
}
