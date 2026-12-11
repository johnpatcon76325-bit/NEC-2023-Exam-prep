import { formatCitation } from '../domain/format.ts'
import type { Question } from '../domain/types.ts'

const LETTERS = ['A', 'B', 'C', 'D'] as const

interface QuizProps {
  question: Question
  index: number
  total: number
  selected: number | null
  fromMissedPile: boolean
  onAnswer: (choice: number) => void
  onNext: () => void
  onExit: () => void
}

export function Quiz({
  question,
  index,
  total,
  selected,
  fromMissedPile,
  onAnswer,
  onNext,
  onExit,
}: QuizProps) {
  const locked = selected !== null
  const correct = locked && selected === question.correctIndex
  const answeredCount = locked ? index + 1 : index
  const width = `${(answeredCount / total) * 100}%`
  const correctText = question.choices[question.correctIndex]

  return (
    <div className="quiz-frame" data-testid="quiz">
      <div className="quiz-scroll">
      <header className="quiz-top">
        <div className="row-between">
          <p className="brand-kicker">NEC 2023</p>
          <button className="ghost" type="button" onClick={onExit}>
            Save and exit
          </button>
        </div>
        <div className="progress-label">
          <span>Question {index + 1} of {total}</span>
          <span className="muted">{answeredCount} answered</span>
        </div>
        <div className="meter quiz" aria-hidden="true">
          <span style={{ width }} />
        </div>
        <div className="pills">
          <span className="pill">{question.articleLabel} · {question.topic}</span>
          {question.type === 'math' && <span className="badge math">MATH</span>}
          {fromMissedPile && <span className="badge miss">From Missed Pile</span>}
        </div>
      </header>

      <h2 className="prompt">{question.prompt}</h2>

      <div className="choices" role="group" aria-label="Answer choices">
        {question.choices.map((choice, choiceIndex) => {
          const statusClass = choiceClass(choiceIndex, selected, question.correctIndex)
          const tag =
            locked && choiceIndex === question.correctIndex
              ? 'Correct answer'
              : locked && choiceIndex === selected
                ? 'Your answer'
                : ''
          return (
            <button
              key={choice}
              type="button"
              className={statusClass}
              data-testid="choice"
              disabled={locked}
              onClick={() => onAnswer(choiceIndex)}
            >
              <span className="letter">{LETTERS[choiceIndex]}</span>
              <span className="choice-text">{choice}</span>
              {tag && <span className="choice-tag">{tag}</span>}
            </button>
          )
        })}
      </div>

      {locked && (
        <section className={correct ? 'feedback good' : 'feedback bad'} data-testid="feedback" aria-live="polite">
          <p className="feedback-title">{correct ? 'Correct' : 'Incorrect'}</p>
          {!correct && (
            <p className="correct-line">
              Correct answer: {LETTERS[question.correctIndex]}. {correctText}
            </p>
          )}
          <p className="codebook-kicker">2023 NEC Code Book Reference</p>
          <p className="codebook-cite">{formatCitation(question.citation)}</p>
          <p className="codebook-tip">{question.citation.lookupTip}</p>
          {!correct && (
            <>
              <p className="why">{question.explanation}</p>
              {question.formula && (
                <>
                  <p className="formula-label">Formula</p>
                  <p className="formula">{question.formula}</p>
                </>
              )}
              {question.steps && question.steps.length > 0 && (
                <>
                  <p className="steps-label">Worked equation</p>
                  <ol className="steps">
                    {question.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </>
              )}
            </>
          )}
        </section>
      )}
      </div>

      <div className="dock">
        <button className="primary" type="button" data-testid="next" disabled={!locked} onClick={onNext}>
          <span className="primary-title">{index === total - 1 ? 'See results' : 'Next question'}</span>
        </button>
      </div>
    </div>
  )
}

function choiceClass(choiceIndex: number, selected: number | null, correctIndex: number): string {
  if (selected === null) return 'choice'
  if (choiceIndex === correctIndex) return 'choice is-correct'
  if (choiceIndex === selected) return 'choice is-wrong'
  return 'choice is-idle'
}
