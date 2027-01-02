import { useEffect, useMemo, useState } from 'react'
import { QUESTION_BANK, QUESTION_MAP } from './data/bank.ts'
import { formatCitation } from './domain/format.ts'
import { buildPracticeSet, countQueuedMisses } from './domain/setBuilder.ts'
import {
  advanceSession,
  emptyState,
  exitToHome,
  finishSession,
  reconcileState,
  recordAnswer,
  resumeSession,
  startSession,
  todayKey,
} from './domain/progress.ts'
import { loadState, saveState } from './domain/storage.ts'
import type { AppState, GradeInput } from './domain/types.ts'
import { emptyMathLabStats, loadMathLabStats, saveMathLabStats } from './mathlab/storage.ts'
import type { MathLabStats } from './mathlab/types.ts'
import { Dashboard } from './ui/Dashboard.tsx'
import { MathLab } from './ui/MathLab.tsx'
import { Quiz } from './ui/Quiz.tsx'
import { Summary } from './ui/Summary.tsx'
import { WireLab } from './ui/WireLab.tsx'
import { emptyWireLabStats, loadWireLabStats, saveWireLabStats } from './wirelab/storage.ts'
import type { WireLabStats } from './wirelab/types.ts'

const VALID_IDS = new Set(QUESTION_BANK.map((question) => question.id))

type AppTab = 'exam' | 'math' | 'wirelab'

function readInitialState(): AppState {
  try {
    return reconcileState(loadState(window.localStorage), VALID_IDS)
  } catch {
    return emptyState()
  }
}

function readWireLabStats(): WireLabStats {
  try {
    return loadWireLabStats(window.localStorage)
  } catch {
    return emptyWireLabStats()
  }
}

function readMathLabStats(): MathLabStats {
  try {
    return loadMathLabStats(window.localStorage)
  } catch {
    return emptyMathLabStats()
  }
}

export default function App() {
  const [state, setState] = useState<AppState>(readInitialState)
  const [wireStats, setWireStats] = useState<WireLabStats>(readWireLabStats)
  const [mathStats, setMathStats] = useState<MathLabStats>(readMathLabStats)
  const [tab, setTab] = useState<AppTab>('exam')
  const [wireBusy, setWireBusy] = useState(false)
  const [mathBusy, setMathBusy] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const today = todayKey()

  useEffect(() => {
    try {
      saveState(window.localStorage, state)
    } catch {
      // Private mode can block storage. The session still runs in memory.
    }
  }, [state])

  useEffect(() => {
    try {
      saveWireLabStats(window.localStorage, wireStats)
    } catch {
      // Private mode can block storage. Wire Lab still runs in memory.
    }
  }, [wireStats])

  useEffect(() => {
    try {
      saveMathLabStats(window.localStorage, mathStats)
    } catch {
      // Private mode can block storage. Math Lab still runs in memory.
    }
  }, [mathStats])

  const piles = useMemo(
    () => ({ missedIds: state.missedIds, masteredIds: state.masteredIds }),
    [state.missedIds, state.masteredIds],
  )
  const queuedMisses = useMemo(() => countQueuedMisses(QUESTION_BANK, piles), [piles])
  const summary = state.history.find((entry) => entry.id === state.pendingSummaryId) ?? null
  const screen =
    state.screen === 'quiz' && state.activeSession
      ? 'quiz'
      : state.screen === 'summary' && summary
        ? 'summary'
        : 'home'
  const showTabs =
    (tab === 'exam' && screen === 'home') ||
    (tab === 'math' && !mathBusy) ||
    (tab === 'wirelab' && !wireBusy)

  function begin() {
    const built = buildPracticeSet(QUESTION_BANK, piles)
    setState((current) => startSession(current, built, today))
  }

  function reviewsFrom(current: AppState): GradeInput[] {
    const session = current.activeSession
    if (!session) return []
    return session.questionIds.map((id, index) => {
      const question = QUESTION_MAP.get(id)
      const selected = session.selected[index]
      return {
        questionId: id,
        correct: question !== undefined && selected === question.correctIndex,
        fromMissedPile: session.fromMissedIds.includes(id),
        citation: question ? formatCitation(question.citation) : id,
        topic: question?.topic ?? '',
      }
    })
  }

  const active = state.activeSession
  const activeQuestion = active ? QUESTION_MAP.get(active.questionIds[active.index] ?? '') : undefined

  return (
    <main className={showTabs ? 'shell' : 'shell has-dock'}>
      {showTabs && (
        <nav className="tabs" aria-label="App sections">
          <button
            type="button"
            className={tab === 'exam' ? 'tab is-active' : 'tab'}
            data-testid="tab-exam"
            onClick={() => setTab('exam')}
          >
            Exam Prep
          </button>
          <button
            type="button"
            className={tab === 'math' ? 'tab is-active' : 'tab'}
            data-testid="tab-math"
            onClick={() => setTab('math')}
          >
            Math
          </button>
          <button
            type="button"
            className={tab === 'wirelab' ? 'tab is-active' : 'tab'}
            data-testid="tab-wirelab"
            onClick={() => setTab('wirelab')}
          >
            Wire Lab
          </button>
        </nav>
      )}

      {tab === 'math' && <MathLab stats={mathStats} onStats={setMathStats} onBusy={setMathBusy} />}

      {tab === 'wirelab' && <WireLab stats={wireStats} onStats={setWireStats} onBusy={setWireBusy} />}

      {tab === 'exam' && screen === 'home' && (
        <Dashboard
          state={state}
          today={today}
          queuedMisses={queuedMisses}
          onStart={begin}
          onResume={() => setState((current) => resumeSession(current))}
          onReset={() => setResetOpen(true)}
          onOpenMathLab={() => setTab('math')}
          onOpenWireLab={() => setTab('wirelab')}
        />
      )}

      {tab === 'exam' && screen === 'quiz' && active && activeQuestion && (
        <Quiz
          question={activeQuestion}
          index={active.index}
          total={active.questionIds.length}
          selected={active.selected[active.index] ?? null}
          fromMissedPile={active.fromMissedIds.includes(activeQuestion.id)}
          onAnswer={(choice) => setState((current) => recordAnswer(current, activeQuestion, choice))}
          onNext={() => {
            if (active.index >= active.questionIds.length - 1) {
              setState((current) => finishSession(current, reviewsFrom(current), today))
              return
            }
            setState((current) => advanceSession(current))
          }}
          onExit={() => setState((current) => exitToHome(current))}
        />
      )}

      {tab === 'exam' && screen === 'summary' && summary && (
        <Summary
          entry={summary}
          queuedMisses={queuedMisses}
          onAgain={begin}
          onHome={() => setState((current) => exitToHome(current))}
        />
      )}

      {resetOpen && (
        <div className="backdrop" role="presentation" onClick={() => setResetOpen(false)}>
          <div
            className="dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="reset-title">Reset all progress?</h2>
            <p>This erases the missed pile, mastered set, streak, history, Math Lab cycle, and Wire Lab stats stored on this device.</p>
            <div className="dialog-actions">
              <button className="secondary" type="button" onClick={() => setResetOpen(false)}>
                <span className="primary-title">Cancel</span>
              </button>
              <button
                className="primary danger"
                type="button"
                onClick={() => {
                  setState(emptyState())
                  setWireStats(emptyWireLabStats())
                  setMathStats(emptyMathLabStats())
                  setResetOpen(false)
                }}
              >
                <span className="primary-title">Reset progress</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
