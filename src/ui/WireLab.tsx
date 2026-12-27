import { useEffect, useMemo, useRef, useState } from 'react'
import { todayKey } from '../domain/progress.ts'
import { generateSession } from '../wirelab/generate.ts'
import { emptyPlay, gradeScenario } from '../wirelab/grade.ts'
import { clearStep, currentStage, selectItem, selectLoad, tapAssign, tapTarget, tapTerminal, undoPlay } from '../wirelab/play.ts'
import { freshSeed } from '../wirelab/rng.ts'
import { recordWireLabSession } from '../wirelab/storage.ts'
import type { GradeReport, PlacementState, WireLabMiss, WireLabSession, WireLabStats } from '../wirelab/types.ts'
import { Scene } from './wirelab/Scene.tsx'
import { Workbench } from './wirelab/Workbench.tsx'
import type { WorkbenchKind } from '../wirelab/workbench/types.ts'

interface WireLabProps {
  stats: WireLabStats
  onStats: (stats: WireLabStats) => void
  onBusy: (busy: boolean) => void
}

export function WireLab({ stats, onStats, onBusy }: WireLabProps) {
  const [session, setSession] = useState<WireLabSession | null>(null)
  const [index, setIndex] = useState(0)
  const [play, setPlay] = useState<PlacementState>(emptyPlay)
  const [report, setReport] = useState<GradeReport | null>(null)
  const [results, setResults] = useState<Array<{ passed: boolean; misses: WireLabMiss[] }>>([])
  const [done, setDone] = useState(false)
  const [workbench, setWorkbench] = useState<WorkbenchKind | null>(null)
  const feedbackRef = useRef<HTMLElement | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (report) feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [report])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
  }, [index, session?.seed, done])

  const scenario = session?.scenarios[index] ?? null
  const stage = scenario ? currentStage(scenario, play) : 1
  const tray = useMemo(() => {
    if (!scenario) return []
    if (scenario.mode !== 'place') return scenario.tray
    if (scenario.kind === 'meterGround') {
      if (stage === 1) return scenario.tray.filter((item) => item.group === 'pvc')
      if (stage === 2) return scenario.tray.filter((item) => item.group === 'wire')
      return scenario.tray.filter((item) => item.group === 'wire' || item.group === 'bond')
    }
    if (stage === 1) return scenario.tray.filter((item) => item.group === 'equipment')
    if (stage === 2) return scenario.tray.filter((item) => item.group === 'pvc')
    return scenario.tray.filter((item) => item.group === 'wire' || item.group === 'bond')
  }, [scenario, stage])

  function start() {
    const next = generateSession(freshSeed())
    setSession(next)
    setIndex(0)
    setPlay(emptyPlay())
    setReport(null)
    setResults([])
    setDone(false)
    onBusy(true)
  }

  function check() {
    if (!scenario) return
    setReport(gradeScenario(scenario, play))
  }

  function advance() {
    if (!scenario || !session || !report) return
    const misses = report.checks
      .filter((item) => !item.ok)
      .map((item) => ({
        scenarioTitle: scenario.title,
        title: item.title,
        citation: item.citation,
        explanation: item.explanation,
      }))
    const nextResults = [...results, { passed: report.passed, misses }]
    if (index >= session.scenarios.length - 1) {
      const score = nextResults.filter((entry) => entry.passed).length
      const missed = nextResults.flatMap((entry) => entry.misses)
      onStats(
        recordWireLabSession(
          stats,
          {
            id: crypto.randomUUID(),
            completedOn: todayKey(),
            score,
            total: session.scenarios.length,
            seed: session.seed,
            missed,
          },
          score,
        ),
      )
      setResults(nextResults)
      setDone(true)
      return
    }
    setResults(nextResults)
    setIndex(index + 1)
    setPlay(emptyPlay())
    setReport(null)
  }

  if (workbench) {
    return (
      <Workbench
        kind={workbench}
        onExit={() => {
          setWorkbench(null)
          onBusy(false)
        }}
      />
    )
  }

  if (!session) {
    return (
      <div data-testid="wirelab-home">
        <header className="topbar">
          <div>
            <p className="brand-kicker">Interactive workbench</p>
            <h1>Wire Lab</h1>
            <p className="lede">
              Draw real lug-to-lug wires on a dotted-grid wall, then hit SIMULATE. Layouts reshuffle every run.
            </p>
          </div>
        </header>
        <section className="stats" aria-label="Wire Lab progress">
          <article className="stat">
            <span className="stat-value">{stats.sessionsCompleted}</span>
            <span className="stat-label">Sessions</span>
          </article>
          <article className="stat">
            <span className="stat-value">{stats.lastScore === null ? '—' : `${stats.lastScore}/${stats.lastTotal}`}</span>
            <span className="stat-label">Last score</span>
          </article>
          <article className="stat">
            <span className="stat-value">{stats.scenariosPassed}</span>
            <span className="stat-label">Jobs passed</span>
            <p className="stat-hint">{stats.scenariosAttempted} attempted</p>
          </article>
        </section>
        <section className="wb-home-grid" aria-label="Workbench scenarios">
          <button
            className="wb-home-card"
            type="button"
            data-testid="start-workbench-threeway"
            onClick={() => {
              setWorkbench('threeWay')
              onBusy(true)
            }}
          >
            <span className="brand-kicker">Workbench</span>
            <strong>3-Way Switch + Light</strong>
            <em>Side-screw switches, box neutral wire nuts, live flow &amp; visual correction.</em>
          </button>
          <button
            className="wb-home-card"
            type="button"
            data-testid="start-workbench-ats"
            onClick={() => {
              setWorkbench('ats200')
              onBusy(true)
            }}
          >
            <span className="brand-kicker">Workbench</span>
            <strong>200A Service + SE-Rated ATS</strong>
            <em>Guided ATS mount, PVC, lug wiring, live transfer flow &amp; visual correction.</em>
          </button>
        </section>
        <section className="card">
          <div className="card-head">
            <h2>Classic lab</h2>
            <span className="pill">Coming-next upgrades</span>
          </div>
          <p className="stat-hint">
            Original tap-to-place jobs stay playable: 400A Class 320, gauge match, meter grounding, plus the classic ATS and 3-way.
          </p>
          <button className="secondary wl-open" type="button" data-testid="start-wirelab" onClick={start}>
            <span className="primary-title">Start Classic Random 5</span>
          </button>
        </section>
      </div>
    )
  }

  if (done && session) {
    const score = results.filter((entry) => entry.passed).length
    const misses = results.flatMap((entry) => entry.misses)
    return (
      <div className="quiz-frame" data-testid="wirelab-summary">
        <div className="quiz-scroll" ref={scrollRef}>
          <p className="brand-kicker">Wire Lab complete</p>
          <p className="score-number">
            {score} / {session.scenarios.length}
          </p>
          <section className="card">
            <h2>Missed items</h2>
            {misses.length === 0 ? (
              <p className="muted">Every job passed. Start a new random 5 to reshuffle the bays.</p>
            ) : (
              <ul className="miss-list">
                {misses.map((miss, missIndex) => (
                  <li key={`${miss.title}-${missIndex}`}>
                    <span className="section-no">{miss.citation}</span>
                    <p>{miss.scenarioTitle}: {miss.title}</p>
                    <p className="muted tiny">{miss.explanation}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
        <div className="dock">
          <button className="primary" type="button" data-testid="new-random-5" onClick={start}>
            <span className="primary-title">New Random 5</span>
          </button>
          <button
            className="secondary"
            type="button"
            onClick={() => {
              setSession(null)
              setDone(false)
              onBusy(false)
            }}
          >
            <span className="primary-title">Back to Wire Lab</span>
          </button>
        </div>
      </div>
    )
  }

  if (!scenario) return null

  return (
    <div className="quiz-frame wl-frame" data-testid="wirelab-play">
      <div className="quiz-scroll" ref={scrollRef}>
        <header className="quiz-top">
          <div className="row-between">
            <p className="brand-kicker">Wire Lab</p>
            <button
              className="ghost"
              type="button"
              onClick={() => {
                setSession(null)
                setReport(null)
                setPlay(emptyPlay())
                onBusy(false)
              }}
            >
              Exit lab
            </button>
            <span className="pill" data-testid="wirelab-progress">
              {index + 1} / {session.scenarios.length}
            </span>
          </div>
          <h2 className="wl-title">{scenario.title}</h2>
          <p className="lede">{scenario.prompt}</p>
          <p className="muted tiny">{scenario.stages[stage - 1]}</p>
        </header>

        <Scene
          scenario={scenario}
          play={play}
          report={report}
          stage={stage}
          onTarget={(targetId) => setPlay((current) => tapTarget(scenario, current, targetId))}
          onTerminal={(terminalId) => setPlay((current) => tapTerminal(current, terminalId))}
          onLoad={(loadId) => setPlay((current) => selectLoad(current, loadId))}
        />

        <div className="wl-tray" data-testid="wirelab-tray">
          {tray.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`wl-pill${play.selectedItemId === item.id ? ' is-selected' : ''}`}
              data-testid={`tray-${item.id}`}
              onClick={() => {
                if (scenario.mode === 'assign') {
                  setPlay((current) => tapAssign(current, item))
                  return
                }
                setPlay((current) => selectItem(current, item.id))
              }}
            >
              <span className="wl-swatch" style={{ background: item.swatch }} />
              <span>
                <strong>{item.label}</strong>
                <em>{item.sublabel}</em>
              </span>
            </button>
          ))}
        </div>

        {report && (
          <section
            ref={feedbackRef}
            className={report.passed ? 'feedback good' : 'feedback bad'}
            data-testid="wirelab-feedback"
            aria-live="polite"
          >
            <p className="feedback-title">{report.passed ? 'Pass' : 'Fix Needed'}</p>
            <ul className="miss-list">
              {report.checks.map((item) => (
                <li key={item.id}>
                  <span className="section-no">
                    {item.ok ? 'Pass' : 'Fix'} · {item.citation}
                  </span>
                  <p>{item.title}</p>
                  <p className="muted tiny">{item.detail}</p>
                  <p className="why">{item.explanation}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <div className="dock">
        <div className="wl-tools">
          <button className="secondary" type="button" data-testid="wirelab-undo" onClick={() => setPlay((current) => undoPlay(current))}>
            Undo
          </button>
          <button
            className="secondary"
            type="button"
            data-testid="wirelab-clear"
            onClick={() => setPlay((current) => clearStep(scenario, current, stage))}
          >
            Clear Step
          </button>
        </div>
        {report ? (
          <button className="primary" type="button" data-testid="wirelab-next" onClick={advance}>
            <span className="primary-title">{index === session.scenarios.length - 1 ? 'See score card' : 'Next scenario'}</span>
          </button>
        ) : (
          <button className="primary" type="button" data-testid="check-wiring" onClick={check}>
            <span className="primary-title">Check Wiring</span>
          </button>
        )}
      </div>
    </div>
  )
}
