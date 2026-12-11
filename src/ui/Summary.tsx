import { isPassingScore, scorePercent } from '../domain/progress.ts'
import type { HistoryEntry } from '../domain/types.ts'

interface SummaryProps {
  entry: HistoryEntry
  queuedMisses: number
  onAgain: () => void
  onHome: () => void
}

export function Summary({ entry, queuedMisses, onAgain, onHome }: SummaryProps) {
  const percent = scorePercent(entry.score, entry.total)
  const passed = isPassingScore(entry.score, entry.total)
  const queueLabel =
    queuedMisses === 0
      ? 'No missed questions queued'
      : queuedMisses === 1
        ? '1 missed question queued'
        : `${queuedMisses} missed questions queued`

  return (
    <div className="quiz-frame" data-testid="summary">
      <div className="quiz-scroll">
      <p className="brand-kicker">Set complete</p>
      <div className="score-block">
        <p className="score-number" data-testid="score">
          {entry.score} / {entry.total}
        </p>
        <p className="score-pct">{percent}%</p>
        <p className={passed ? 'pass-flag yes' : 'pass-flag no'}>
          {passed ? 'At or above the 70% passing mark' : 'Below the 70% passing mark'}
        </p>
      </div>

      <section className="tally" aria-label="Missed pile changes">
        <article className="stat cleared">
          <span className="tally-num">{entry.clearedFromPile}</span>
          <span className="stat-label">Cleared</span>
          <p className="stat-hint">from missed pile</p>
        </article>
        <article className="stat added">
          <span className="tally-num">{entry.addedToPile}</span>
          <span className="stat-label">Added</span>
          <p className="stat-hint">to missed pile</p>
        </article>
      </section>

      <section className="card">
        <h2>Missed in this set</h2>
        {entry.missedReviews.length === 0 ? (
          <p className="muted">Nothing missed in this set.</p>
        ) : (
          <ul className="miss-list">
            {entry.missedReviews.map((review) => (
              <li key={review.questionId}>
                <span className="section-no">{review.topic}</span>
                <p>{review.citation}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
      </div>

      <div className="dock">
        <button className="primary" type="button" data-testid="start-set" onClick={onAgain}>
          <span className="primary-title">Start another set</span>
          <span className="primary-sub">{queueLabel}</span>
          <span className="primary-sub">1 Math Equation Included</span>
        </button>
        <button className="secondary" type="button" onClick={onHome}>
          <span className="primary-title">Back to dashboard</span>
        </button>
      </div>
    </div>
  )
}
