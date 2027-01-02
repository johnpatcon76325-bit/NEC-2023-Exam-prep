import { useState } from 'react'
import { QUESTION_BANK, QUESTION_MAP } from '../data/bank.ts'
import { formatCitation } from '../domain/format.ts'
import { accuracyPercent, todayStatus, type TodayStatus } from '../domain/progress.ts'
import type { AppState } from '../domain/types.ts'

const TODAY_LABEL: Record<TodayStatus, string> = {
  'not-started': 'Not started',
  'in-progress': 'In progress',
  complete: 'Complete',
}

interface DashboardProps {
  state: AppState
  today: string
  queuedMisses: number
  onStart: () => void
  onResume: () => void
  onReset: () => void
  onOpenMathLab: () => void
  onOpenWireLab: () => void
}

export function Dashboard({
  state,
  today,
  queuedMisses,
  onStart,
  onResume,
  onReset,
  onOpenMathLab,
  onOpenWireLab,
}: DashboardProps) {
  const [open, setOpen] = useState(false)
  const status = todayStatus(state, today)
  const accuracy = accuracyPercent(state)
  const mastered = state.masteredIds.length
  const total = QUESTION_BANK.length
  const masteredPct = total === 0 ? 0 : Math.round((mastered / total) * 100)
  const missedQuestions = state.missedIds.flatMap((id) => {
    const question = QUESTION_MAP.get(id)
    return question ? [question] : []
  })
  const inProgress = state.activeSession !== null
  const queueLabel =
    queuedMisses === 0
      ? 'No missed questions queued'
      : queuedMisses === 1
        ? '1 missed question queued'
        : `${queuedMisses} missed questions queued`

  return (
    <div data-testid="dashboard">
      <header className="topbar">
        <div>
          <p className="brand-kicker">NFPA 70-2023</p>
          <h1>Daily Exam Prep</h1>
          <p className="lede">
            Fourteen code questions and one math equation. Misses stay in the pile until you answer them correctly.
          </p>
        </div>
      </header>

      <section className="stats" aria-label="Progress">
        <article className="stat">
          <span className="stat-value">{state.streak}</span>
          <span className="stat-label">Day streak</span>
          <p className="stat-hint">Best {state.longestStreak}</p>
        </article>
        <article className="stat">
          <span className="stat-value text">{TODAY_LABEL[status]}</span>
          <span className="stat-label">Today</span>
        </article>
        <article className="stat">
          <span className="stat-value">{accuracy === null ? '—' : `${accuracy}%`}</span>
          <span className="stat-label">Accuracy</span>
          <p className="stat-hint">{state.totalAnswered} answered</p>
        </article>
      </section>

      <section className="pair">
        <article className="stat">
          <span className="stat-value">{state.missedIds.length}</span>
          <span className="stat-label">Missed pile</span>
        </article>
        <article className="stat">
          <span className="stat-value">{mastered}</span>
          <span className="stat-label">Mastered</span>
        </article>
      </section>

      <section className="pair">
        <section className="card ml-dash-card">
          <div className="card-head">
            <h2>Math Lab</h2>
          </div>
          <p className="stat-hint">Equation walkthroughs + 3-problem drills cycling a 50-question NEC batch.</p>
          <button className="secondary wl-open" type="button" data-testid="open-mathlab" onClick={onOpenMathLab}>
            <span className="primary-title">Open Math Lab</span>
          </button>
        </section>

        <section className="card ml-dash-card">
          <div className="card-head">
            <h2>Wire Lab</h2>
          </div>
          <p className="stat-hint">Interactive 3-way lighting &amp; 200A SE ATS workbench with visual correction.</p>
          <button className="secondary wl-open" type="button" data-testid="open-wirelab" onClick={onOpenWireLab}>
            <span className="primary-title">Open Wire Lab</span>
          </button>
        </section>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Mastered</h2>
          <span className="muted">{masteredPct}%</span>
        </div>
        <div className="meter" aria-hidden="true">
          <span style={{ width: `${masteredPct}%` }} />
        </div>
        <p className="stat-hint">
          {mastered} of {total} questions cleared. A later miss sends one back to the pile.
        </p>
      </section>

      <section className="card">
        <button
          className="expand"
          type="button"
          aria-expanded={open}
          data-testid="missed-toggle"
          onClick={() => setOpen((value) => !value)}
        >
          <span>
            <span className="block-title">Missed pile</span>
            <span className="muted tiny"> {state.missedIds.length} waiting</span>
          </span>
          <span className="chevron">{open ? 'Hide' : 'Show'}</span>
        </button>
        {open && (
          missedQuestions.length === 0 ? (
            <p className="muted">No misses yet. A wrong answer lands here until you get it right.</p>
          ) : (
            <ul className="miss-list">
              {missedQuestions.map((question) => (
                <li key={question.id}>
                  <span className="section-no">{question.citation.section}</span>
                  <p>{question.citation.heading}</p>
                  <p className="muted tiny">{formatCitation(question.citation)}</p>
                </li>
              ))}
            </ul>
          )
        )}
      </section>

      <div className="dock">
        {inProgress ? (
          <button className="primary" type="button" data-testid="start-set" onClick={onResume}>
            <span className="primary-title">Resume 15-Question Set</span>
            <span className="primary-sub">Question {(state.activeSession?.index ?? 0) + 1} of 15</span>
            <span className="primary-sub">1 Math Equation Included</span>
          </button>
        ) : (
          <button className="primary" type="button" data-testid="start-set" onClick={onStart}>
            <span className="primary-title">Start 15-Question Set</span>
            <span className="primary-sub">{queueLabel}</span>
            <span className="primary-sub">1 Math Equation Included</span>
          </button>
        )}
      </div>

      <footer className="foot">
        <p>Saved on this device. After the first load, practice works offline.</p>
        <button className="text-button" type="button" onClick={onReset}>
          Reset progress
        </button>
      </footer>
    </div>
  )
}
