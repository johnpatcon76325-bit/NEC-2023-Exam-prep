import { useEffect, useMemo, useRef, useState } from 'react'
import { todayKey } from '../domain/progress.ts'
import { generateSession } from '../wirelab/generate.ts'
import { emptyPlay, gradeScenario } from '../wirelab/grade.ts'
import {
  clearPlay,
  enterSimulate,
  exitSimulate,
  removeWire,
  selectItem,
  setBreaker,
  setColor,
  setGauge,
  setTool,
  setUtility,
  tapBreaker,
  tapPvcDevice,
  tapTerminal,
  tapZone,
  toggleSwitch,
  undoPlay,
} from '../wirelab/play.ts'
import { freshSeed } from '../wirelab/rng.ts'
import { simulateCircuit } from '../wirelab/simulate.ts'
import { recordWireLabSession } from '../wirelab/storage.ts'
import type { GradeReport, Orientation, PlacementState, WireColor, WireLabMiss, WireLabSession, WireLabStats } from '../wirelab/types.ts'
import { Workbench } from './wirelab/Workbench.tsx'

interface WireLabProps {
  stats: WireLabStats
  onStats: (stats: WireLabStats) => void
  onBusy: (busy: boolean) => void
}

const COLORS: Array<{ id: WireColor; label: string }> = [
  { id: 'black', label: 'Black L1' },
  { id: 'red', label: 'Red L2' },
  { id: 'white', label: 'White N' },
  { id: 'green', label: 'Green G' },
]

function readSeed(): number {
  const raw = new URLSearchParams(window.location.search).get('seed')
  const parsed = raw ? Number(raw) : NaN
  return Number.isFinite(parsed) ? parsed : freshSeed()
}

function useOrientation(): Orientation {
  const [orientation, setOrientation] = useState<Orientation>(() =>
    window.innerWidth > window.innerHeight ? 'landscape' : 'portrait',
  )
  useEffect(() => {
    function update() {
      setOrientation(window.innerWidth > window.innerHeight ? 'landscape' : 'portrait')
    }
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  return orientation
}

export function WireLab({ stats, onStats, onBusy }: WireLabProps) {
  const [session, setSession] = useState<WireLabSession | null>(null)
  const [index, setIndex] = useState(0)
  const [play, setPlay] = useState<PlacementState>(emptyPlay)
  const [report, setReport] = useState<GradeReport | null>(null)
  const [results, setResults] = useState<Array<{ passed: boolean; misses: WireLabMiss[] }>>([])
  const [done, setDone] = useState(false)
  const [schematicOpen, setSchematicOpen] = useState(false)
  const feedbackRef = useRef<HTMLElement | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const orientation = useOrientation()

  useEffect(() => {
    if (report) feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [report])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
  }, [index, session?.seed, done])

  const scenario = session?.scenarios[index] ?? null
  const snapshot = useMemo(() => (scenario && play.simulating ? simulateCircuit(scenario, play) : null), [scenario, play])

  function start() {
    const next = generateSession(readSeed())
    setSession(next)
    setIndex(0)
    setPlay(emptyPlay(next.scenarios[0]))
    setReport(null)
    setResults([])
    setDone(false)
    onBusy(true)
  }

  function simulate() {
    if (!scenario) return
    const nextPlay = enterSimulate(play)
    setPlay(nextPlay)
    setReport(gradeScenario(scenario, nextPlay))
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
    const nextScenario = session.scenarios[index + 1]
    setResults(nextResults)
    setIndex(index + 1)
    setPlay(emptyPlay(nextScenario))
    setReport(null)
  }

  if (!session) {
    return (
      <div data-testid="wirelab-home">
        <header className="topbar">
          <div>
            <p className="brand-kicker">Visual wiring bench</p>
            <h1>Wire Lab</h1>
            <p className="lede">
              Five randomized jobs on a dotted-grid wall. Mount the ATS, snap PVC, then tap lug to lug with real colored wires. Hit SIMULATE to flip switches and test the live circuit.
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
        <div className="dock">
          <button className="primary" type="button" data-testid="start-wirelab" onClick={start}>
            <span className="primary-title">Start Random 5</span>
            <span className="primary-sub">ATS, 400A, 3-way, gauges, grounding</span>
          </button>
        </div>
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
              <p className="muted">Every job passed. Start a new random 5 to reshuffle the wall.</p>
            ) : (
              <ul className="miss-list">
                {misses.map((miss, missIndex) => (
                  <li key={`${miss.title}-${missIndex}`}>
                    <span className="section-no">{miss.citation}</span>
                    <p>
                      {miss.scenarioTitle}: {miss.title}
                    </p>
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

  const equipment = scenario.tray.filter((item) => item.group === 'equipment')
  const pvc = scenario.tray.filter((item) => item.group === 'pvc')
  const breakers = scenario.tray.filter((item) => item.group === 'breaker')

  return (
    <div className="quiz-frame wl-frame" data-testid="wirelab-play">
      <div className="quiz-scroll wl-scroll" ref={scrollRef}>
        <header className="quiz-top wl-play-top">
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
          <button className="wl-schematic-toggle" type="button" data-testid="toggle-schematic" onClick={() => setSchematicOpen((open) => !open)}>
            {schematicOpen ? 'Hide schematic' : 'Mini schematic'}
          </button>
        </header>

        <Workbench
          scenario={scenario}
          play={play}
          orientation={orientation}
          snapshot={snapshot}
          schematicOpen={schematicOpen}
          onZone={(zoneId) => setPlay((current) => tapZone(scenario, current, zoneId))}
          onDevice={(deviceId) => setPlay((current) => tapPvcDevice(scenario, current, deviceId))}
          onTerminal={(terminalId) => setPlay((current) => tapTerminal(current, terminalId))}
          onPaddle={(switchId) => setPlay((current) => toggleSwitch(current, switchId))}
          onBreaker={(loadId) => setPlay((current) => tapBreaker(current, loadId))}
          onWire={(wireId) => setPlay((current) => removeWire(current, wireId))}
        />

        {play.simulating && snapshot && (
          <section className="wl-live" data-testid="simulate-status">
            <p>
              {snapshot.lightOn ? 'Light ON' : 'Light OFF'} · Outlet {snapshot.outletLive ? 'live' : 'dead'} · ATS {snapshot.atsSource}
            </p>
            {(scenario.kind === 'ats200' || scenario.kind === 'service400' || scenario.kind === 'meterGround') && (
              <div className="wl-power-toggles">
                <button className={play.utilityOn ? 'wl-chip is-on' : 'wl-chip'} type="button" data-testid="utility-on" onClick={() => setPlay((current) => setUtility(current, true))}>
                  Utility ON
                </button>
                <button className={!play.utilityOn ? 'wl-chip is-on' : 'wl-chip'} type="button" data-testid="utility-off" onClick={() => setPlay((current) => setUtility(current, false))}>
                  Generator outage
                </button>
              </div>
            )}
          </section>
        )}

        {report && (
          <section
            ref={feedbackRef}
            className={report.passed ? 'feedback good' : 'feedback bad'}
            data-testid="wirelab-feedback"
            aria-live="polite"
          >
            <p className="feedback-title">{report.scoreLabel} SCORE {report.passed ? `${index + 1}/${session.scenarios.length}` : '—'}</p>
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

      <div className="dock wl-dock">
        {!play.simulating && (
          <>
            <div className="wl-mode-row">
              {scenario.needsPlace && (
                <button className={play.tool === 'place' ? 'wl-chip is-on' : 'wl-chip'} type="button" data-testid="tool-place" onClick={() => setPlay((current) => setTool(current, 'place'))}>
                  Place
                </button>
              )}
              {scenario.needsPvc && (
                <button className={play.tool === 'pvc' ? 'wl-chip is-on' : 'wl-chip'} type="button" data-testid="tool-pvc" onClick={() => setPlay((current) => setTool(current, 'pvc'))}>
                  PVC
                </button>
              )}
              <button className={play.tool === 'wire' ? 'wl-chip is-on' : 'wl-chip'} type="button" data-testid="tool-wire" onClick={() => setPlay((current) => setTool(current, 'wire'))}>
                Wire
              </button>
              {(scenario.kind === 'ats200' || scenario.kind === 'service400' || scenario.kind === 'meterGround') && (
                <button className={play.tool === 'bond' ? 'wl-chip is-on' : 'wl-chip'} type="button" data-testid="tool-bond" onClick={() => setPlay((current) => setTool(current, 'bond'))}>
                  MBJ
                </button>
              )}
              {scenario.kind === 'gaugeMatch' && (
                <button className={play.tool === 'breaker' ? 'wl-chip is-on' : 'wl-chip'} type="button" data-testid="tool-breaker" onClick={() => setPlay((current) => setTool(current, 'breaker'))}>
                  Breaker
                </button>
              )}
            </div>

            {(play.tool === 'place' || play.tool === 'pvc') && (
              <div className="wl-tray" data-testid="wirelab-tray">
                {(play.tool === 'place' ? equipment : pvc).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`wl-pill${play.selectedItemId === item.id ? ' is-selected' : ''}`}
                    data-testid={`tray-${item.id}`}
                    onClick={() => setPlay((current) => selectItem(current, item.id))}
                  >
                    <span className="wl-swatch" style={{ background: item.swatch }} />
                    <span>
                      <strong>{item.label}</strong>
                      <em>{item.sublabel}</em>
                    </span>
                  </button>
                ))}
              </div>
            )}

            {play.tool === 'wire' && (
              <div className="wl-wire-picks">
                <div className="wl-mode-row" data-testid="wire-colors">
                  {COLORS.map((color) => (
                    <button
                      key={color.id}
                      type="button"
                      className={`wl-chip color-${color.id}${play.selectedColor === color.id ? ' is-on' : ''}`}
                      data-testid={`color-${color.id}`}
                      onClick={() => setPlay((current) => setColor(current, color.id))}
                    >
                      {color.label}
                    </button>
                  ))}
                </div>
                <div className="wl-mode-row" data-testid="wire-gauges">
                  {scenario.gauges.map((gauge) => (
                    <button
                      key={gauge}
                      type="button"
                      className={`wl-chip${play.selectedGauge === gauge ? ' is-on' : ''}`}
                      data-testid={`gauge-${gauge}`}
                      onClick={() =>
                        setPlay((current) => {
                          const next = setGauge(current, gauge)
                          if (scenario.kind !== 'gaugeMatch' || !current.selectedLoadId) return next
                          const assigned = next.assignments[current.selectedLoadId] ?? {}
                          return {
                            ...next,
                            assignments: { ...next.assignments, [current.selectedLoadId]: { ...assigned, gauge } },
                            history: [...next.history, `assign:${current.selectedLoadId}`],
                          }
                        })
                      }
                    >
                      {gauge.replace(' AWG Cu', '').replace(' AWG Al', ' Al')}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {play.tool === 'breaker' && (
              <div className="wl-mode-row" data-testid="breaker-picks">
                {breakers.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`wl-chip${play.selectedBreaker === item.label ? ' is-on' : ''}`}
                    data-testid={`tray-${item.id}`}
                    onClick={() => setPlay((current) => setBreaker(current, item.label))}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        <div className="wl-tools">
          <button className="secondary" type="button" data-testid="wirelab-undo" onClick={() => setPlay((current) => undoPlay(current))}>
            Undo
          </button>
          <button className="secondary" type="button" data-testid="wirelab-clear" onClick={() => setPlay((current) => clearPlay(current))}>
            Clear
          </button>
        </div>
        {report ? (
          <div className="wl-tools">
            <button className="secondary" type="button" data-testid="edit-wiring" onClick={() => { setPlay((current) => exitSimulate(current)); setReport(null) }}>
              Edit wiring
            </button>
            <button className="primary" type="button" data-testid="wirelab-next" onClick={advance}>
              <span className="primary-title">{index === session.scenarios.length - 1 ? 'See score card' : 'Next scenario'}</span>
            </button>
          </div>
        ) : (
          <button className="primary wl-simulate" type="button" data-testid="simulate" onClick={simulate}>
            <span className="primary-title">SIMULATE</span>
          </button>
        )}
      </div>
    </div>
  )
}
