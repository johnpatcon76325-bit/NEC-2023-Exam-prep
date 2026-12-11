import { codeQuestionsA } from './codeQuestionsA.ts'
import { codeQuestionsB } from './codeQuestionsB.ts'
import { mathQuestions } from './mathQuestions.ts'
import type { Question } from '../domain/types.ts'

export const QUESTION_BANK: Question[] = [...codeQuestionsA, ...codeQuestionsB, ...mathQuestions]

export const QUESTION_MAP: ReadonlyMap<string, Question> = new Map(
  QUESTION_BANK.map((question) => [question.id, question]),
)
