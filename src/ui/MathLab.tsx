import { useEffect, useRef, useState } from 'react'
import { formatCitation } from '../domain/format.ts'
import { MATH_CATEGORY_LABEL, WALKTHROUGH_GUIDES } from '../mathlab/equations.ts'
import { drawMathSet, MATH_BATCH_SIZE, MATH_SET_SIZE, recordMathSession } from '../mathlab/generator.ts'
import type { MathCategory, MathLabStats, MathProblem } from '../mathlab/types.ts'
import { EquationsSheet } from './mathlab/EquationsSheet.tsx'

const LETTERS = ['A', 'B', 'C', 'D'] as const

interface MathLabProps {
  stats: MathLabStats
  onStats: (stats: MathLabStats) => void
  onBusy: (busy: boolean) => void
}

interface ActiveMathSet {
  problems: MathProblem[]
  index: number
  selected: Array<number | null>
  topicLabel: string
  category: MathCategory | null
}

export function MathLab({ stats, onStats, onBusy }: MathLabProps) {
  const [activeSet, setActiveSet] = useState<ActiveMathSet | null>(null)
  const [done, setDone] = useState(false)
  const [eqOpen, setEqOpen] = useState(false)
  const [openGuide, setOpenGuide] = useState<MathCategory | null>('ohms-power')
  const [cycleNotice, setCycleNotice] = useState(false)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
  }, [activeSet?.index, done])

  const accuracy =
    stats.totalAnswered === 0 ? null : Math.round((stats.totalCorrect / stats.totalAnswered) * 100)
  const cyclePct = Math.min(100, Math.round((stats.completedInCycle / MATH_BATCH_SIZE) * 100))

  function startSet(category?: MathCategory) {
    const drawn = drawMathSet(stats, category)
    onStats(drawn.nextStats)
    setCycleNotice(drawn.cycledFreshBatch)
    setActiveSet({
      problems: drawn.problems,
      index: 0,
      selected: drawn.problems.map(() => null),
      topicLabel: category ? MATH_CATEGORY_LABEL[category] : 'Mixed Exam Set',
      category: category ?? null,
    })
    setDone(false)
    onBusy(true)
  }

  function pickAnswer(choiceIndex: number) {
    if (!activeSet) return
    if (activeSet.selected[activeSet.index] !== null) return
    const nextSelected = [...activeSet.selected]
    nextSelected[activeSet.index] = choiceIndex
    setActiveSet({ ...activeSet, selected: nextSelected })
  }

  function nextProblem() {
    if (!activeSet) return
    if (activeSet.index < activeSet.problems.length - 1) {
      setActiveSet({ ...activeSet, index: activeSet.index + 1 })
      return
    }
    const score = activeSet.problems.reduce((sum, problem, idx) => {
      return sum + (activeSet.selected[idx] === problem.correctIndex ? 1 : 0)
    }, 0)
    onStats(recordMathSession(stats, score, activeSet.problems.length))
    setDone(true)
  }

  function exitToHome() {
    setActiveSet(null)
    setDone(false)
    setEqOpen(false)
    onBusy(false)
  }

  // -------------------------------------------------------------------------
  // Home view: Stats + Equation Walkthroughs + Start 3 Test-Level Problems
  // -------------------------------------------------------------------------
  if (!activeSet) {
    return (
      <div className="ml-home" data-testid="mathlab-home">
        <header className="topbar ml-topbar">
          <div>
            <p className="brand-kicker">Test-level calculations</p>
            <h1>Math Lab</h1>
            <p className="lede">
              Quick equation refreshers followed by {MATH_SET_SIZE} randomly generated NEC 2023 math problems cycling
              through a {MATH_BATCH_SIZE}-problem exam batch.
            </p>
          </div>
          <EquationsSheet open={eqOpen} onToggle={() => setEqOpen((v) => !v)} highlightCategory={openGuide} />
        </header>

        <section className="stats" aria-label="Math Lab progress">
          <article className="stat">
            <span className="stat-value">
              {stats.completedInCycle}/{MATH_BATCH_SIZE}
            </span>
            <span className="stat-label">Batch cycle</span>
            <p className="stat-hint">
              {stats.cyclesCompleted === 0
                ? 'Zero repeats until all 50 complete'
                : `${stats.cyclesCompleted} full 50-problem cycle${stats.cyclesCompleted === 1 ? '' : 's'} done`}
            </p>
          </article>
          <article className="stat">
            <span className="stat-value">{accuracy === null ? '—' : `${accuracy}%`}</span>
            <span className="stat-label">Accuracy</span>
            <p className="stat-hint">{stats.totalAnswered} solved</p>
          </article>
          <article className="stat">
            <span className="stat-value">
              {stats.lastScore === null ? '—' : `${stats.lastScore}/${stats.lastTotal}`}
            </span>
            <span className="stat-label">Last set</span>
            <p className="stat-hint">{stats.sessionsCompleted} sets done</p>
          </article>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Current 50-Problem Cycle</h2>
            <span className="muted">{cyclePct}%</span>
          </div>
          <div className="meter" aria-hidden="true">
            <span style={{ width: `${cyclePct}%` }} />
          </div>
          <p className="stat-hint">
            Each run deals {MATH_SET_SIZE} fresh test-level problems without repeats. Once all {MATH_BATCH_SIZE} are
            cycled, a new randomized batch of {MATH_BATCH_SIZE} is generated automatically.
          </p>
          <button
            className="primary ml-start-btn"
            type="button"
            data-testid="start-math-set"
            onClick={() => startSet()}
          >
            <span className="primary-title">Start {MATH_SET_SIZE} Test-Level Problems</span>
            <span className="primary-sub">
              Mixed NEC 2023 calculations · Equations stay available top-right
            </span>
          </button>
        </section>

        <section className="ml-walkthrough-section" aria-label="Equation walkthroughs">
          <div className="card-head ml-section-head">
            <div>
              <p className="brand-kicker">Quick refresher</p>
              <h2>Equation Walkthroughs</h2>
            </div>
            <span className="pill">{WALKTHROUGH_GUIDES.length} core topics</span>
          </div>
          <p className="muted tiny ml-section-sub">
            Review any formula family before starting your 3-problem drill—or launch a focused 3-problem set on one topic.
          </p>

          <div className="ml-guide-list">
            {WALKTHROUGH_GUIDES.map((guide) => {
              const isOpen = openGuide === guide.category
              return (
                <article
                  key={guide.category}
                  className={isOpen ? 'card ml-guide is-open' : 'card ml-guide'}
                  data-testid={`guide-${guide.category}`}
                >
                  <button
                    type="button"
                    className="expand"
                    aria-expanded={isOpen}
                    onClick={() => setOpenGuide(isOpen ? null : guide.category)}
                  >
                    <div>
                      <span className="block-title">{guide.title}</span>
                      <p className="muted tiny ml-guide-sub">{guide.subtitle}</p>
                    </div>
                    <span className="chevron">{isOpen ? 'Hide' : 'Walkthrough'}</span>
                  </button>

                  {isOpen && (
                    <div className="ml-guide-body">
                      <div className="pills">
                        {guide.necRefs.map((ref) => (
                          <span key={ref} className="pill">
                            {ref}
                          </span>
                        ))}
                      </div>

                      <div className="ml-guide-block">
                        <p className="formula-label">Core Equations</p>
                        <ul className="ml-guide-eqs">
                          {guide.equations.map((eq) => (
                            <li key={eq.label}>
                              <strong>{eq.label}</strong>
                              <code className="formula">{eq.formula}</code>
                              <p className="muted tiny">{eq.meaning}</p>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="ml-guide-block">
                        <p className="formula-label">Key Constants &amp; Table Notes</p>
                        <ul className="ml-bullets">
                          {guide.keyConstants.map((note) => (
                            <li key={note}>{note}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="ml-guide-block ml-example-box">
                        <p className="codebook-kicker">{guide.workedExample.title}</p>
                        <p className="ml-example-prompt">{guide.workedExample.prompt}</p>
                        <ol className="steps">
                          {guide.workedExample.steps.map((step) => (
                            <li key={step}>{step}</li>
                          ))}
                        </ol>
                        <p className="ml-example-answer">Answer: {guide.workedExample.answer}</p>
                      </div>

                      <div className="ml-guide-block">
                        <p className="formula-label">Common Exam Traps</p>
                        <ul className="ml-traps">
                          {guide.commonTraps.map((trap) => (
                            <li key={trap}>{trap}</li>
                          ))}
                        </ul>
                      </div>

                      <button
                        type="button"
                        className="secondary ml-topic-btn"
                        data-testid={`practice-${guide.category}`}
                        onClick={() => startSet(guide.category)}
                      >
                        <span className="primary-title">Practice 3 {MATH_CATEGORY_LABEL[guide.category]} Problems</span>
                      </button>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        </section>
      </div>
    )
  }

  // -------------------------------------------------------------------------
  // Summary view after 3 problems
  // -------------------------------------------------------------------------
  if (done) {
    const score = activeSet.problems.reduce((sum, problem, idx) => {
      return sum + (activeSet.selected[idx] === problem.correctIndex ? 1 : 0)
    }, 0)
    const passed = score === activeSet.problems.length

    return (
      <div className="quiz-frame" data-testid="mathlab-summary">
        <div className="quiz-scroll" ref={scrollRef}>
          <header className="row-between ml-quiz-head">
            <div>
              <p className="brand-kicker">Math Lab complete · {activeSet.topicLabel}</p>
              <p className="score-number">
                {score} / {activeSet.problems.length}
              </p>
            </div>
            <EquationsSheet open={eqOpen} onToggle={() => setEqOpen((v) => !v)} />
          </header>

          <p className={passed ? 'pass-flag yes' : 'pass-flag no'}>
            {passed ? 'Clean sweep! Exam-ready calculation work.' : 'Review the worked equations below, then hit Next 3.'}
          </p>

          <p className="muted tiny ml-cycle-line">
            Batch progress: {stats.completedInCycle} / {MATH_BATCH_SIZE} problems cycled
            {cycleNotice ? ' (started a fresh 50-problem batch!)' : ''}
          </p>

          <section className="card">
            <h2>Worked Review</h2>
            <ul className="miss-list">
              {activeSet.problems.map((problem, idx) => {
                const isCorrect = activeSet.selected[idx] === problem.correctIndex
                return (
                  <li key={problem.id}>
                    <span className="section-no">
                      {isCorrect ? 'Correct' : 'Missed'} · {problem.citation.section} · {problem.topic}
                    </span>
                    <p>{problem.prompt}</p>
                    <p className="formula">{problem.formula}</p>
                    <p className="muted tiny">
                      Correct answer: {LETTERS[problem.correctIndex]}. {problem.choices[problem.correctIndex]}
                    </p>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>

        <div className="dock">
          <button
            className="primary"
            type="button"
            data-testid="next-math-set"
            onClick={() => startSet(activeSet.category ?? undefined)}
          >
            <span className="primary-title">
              Next {MATH_SET_SIZE} {activeSet.category ? MATH_CATEGORY_LABEL[activeSet.category] : 'Exam'} Problems
            </span>
          </button>
          <button className="secondary" type="button" onClick={exitToHome}>
            <span className="primary-title">Back to Walkthroughs</span>
          </button>
        </div>
      </div>
    )
  }

  // -------------------------------------------------------------------------
  // Active 3-Problem Test-Level Drill
  // -------------------------------------------------------------------------
  const problem = activeSet.problems[activeSet.index]!
  const selected = activeSet.selected[activeSet.index] ?? null
  const locked = selected !== null
  const correct = locked && selected === problem.correctIndex
  const answeredCount = locked ? activeSet.index + 1 : activeSet.index
  const width = `${(answeredCount / activeSet.problems.length) * 100}%`

  return (
    <div className="quiz-frame" data-testid="mathlab-quiz">
      <div className="quiz-scroll" ref={scrollRef}>
        <header className="quiz-top">
          <div className="ml-quiz-bar">
            <div>
              <p className="brand-kicker">Math Lab · {activeSet.topicLabel}</p>
              <button className="text-button ml-exit-link" type="button" onClick={exitToHome}>
                ← Exit to walkthroughs
              </button>
            </div>
            <EquationsSheet
              open={eqOpen}
              onToggle={() => setEqOpen((v) => !v)}
              highlightCategory={problem.category}
            />
          </div>

          <div className="progress-label">
            <span>
              Problem {activeSet.index + 1} of {activeSet.problems.length}
            </span>
            <span className="muted">
              {stats.completedInCycle}/{MATH_BATCH_SIZE} in cycle
            </span>
          </div>
          <div className="meter quiz" aria-hidden="true">
            <span style={{ width }} />
          </div>
          <div className="pills">
            <span className="pill">
              {problem.articleLabel} · {problem.topic}
            </span>
            <span className="badge math">TEST LEVEL</span>
          </div>
        </header>

        <h2 className="prompt">{problem.prompt}</h2>

        <div className="choices" role="group" aria-label="Answer choices">
          {problem.choices.map((choice, choiceIndex) => {
            const statusClass = choiceClass(choiceIndex, selected, problem.correctIndex)
            const tag =
              locked && choiceIndex === problem.correctIndex
                ? 'Correct answer'
                : locked && choiceIndex === selected
                  ? 'Your answer'
                  : ''
            return (
              <button
                key={choice}
                type="button"
                className={statusClass}
                data-testid="math-choice"
                disabled={locked}
                onClick={() => pickAnswer(choiceIndex)}
              >
                <span className="letter">{LETTERS[choiceIndex]}</span>
                <span className="choice-text">{choice}</span>
                {tag && <span className="choice-tag">{tag}</span>}
              </button>
            )
          })}
        </div>

        {locked && (
          <section
            className={correct ? 'feedback good' : 'feedback bad'}
            data-testid="math-feedback"
            aria-live="polite"
          >
            <p className="feedback-title">{correct ? 'Correct' : 'Incorrect'}</p>
            {!correct && (
              <p className="correct-line">
                Correct answer: {LETTERS[problem.correctIndex]}. {problem.choices[problem.correctIndex]}
              </p>
            )}
            <p className="formula-label">Equation</p>
            <p className="formula">{problem.formula}</p>
            <p className="steps-label">Step-by-step walkthrough</p>
            <ol className="steps">
              {problem.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <p className="why">{problem.explanation}</p>
            <p className="ml-trap-callout">
              <strong>Exam trap:</strong> {problem.examTrap}
            </p>
            <p className="codebook-kicker">2023 NEC Code Book Reference</p>
            <p className="codebook-cite">{formatCitation(problem.citation)}</p>
            <p className="codebook-tip">{problem.citation.lookupTip}</p>
          </section>
        )}
      </div>

      <div className="dock">
        <button className="primary" type="button" data-testid="math-next" disabled={!locked} onClick={nextProblem}>
          <span className="primary-title">
            {activeSet.index === activeSet.problems.length - 1 ? 'See 3-Problem Score' : 'Next Problem'}
          </span>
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
