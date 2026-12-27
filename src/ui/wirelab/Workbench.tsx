import { useMemo, useState } from 'react'
import { freshSeed } from '../../wirelab/rng.ts'
import {
  clearWorkbench,
  emptyWorkbenchPlay,
  removeWire,
  setColor,
  setGauge,
  setPlaceChoice,
  setSource,
  setTool,
  tapBay,
  tapEquipment,
  tapLug,
  tapSwitch,
  toggleSchematic,
  undoWorkbench,
} from '../../wirelab/workbench/play.ts'
import { routeWire, WIRE_EDGE, WIRE_STROKE } from '../../wirelab/workbench/route.ts'
import { generateWorkbench, simulateWorkbench, solveWorkbench } from '../../wirelab/workbench/simulate.ts'
import type { SimReport, WireColor, WorkbenchKind, WorkbenchPlay, WorkbenchScenario } from '../../wirelab/workbench/types.ts'
import { MiniSchematic } from './MiniSchematic.tsx'
import { LugLayer, PvcLayer, WorkbenchArt } from './WorkbenchArt.tsx'

interface WorkbenchProps {
  kind: WorkbenchKind
  onExit: () => void
}

const COLORS: Array<{ id: WireColor; label: string }> = [
  { id: 'black', label: 'Black' },
  { id: 'red', label: 'Red' },
  { id: 'white', label: 'White N' },
  { id: 'green', label: 'Green G' },
]

export function Workbench({ kind, onExit }: WorkbenchProps) {
  const [seed, setSeed] = useState(() => freshSeed())
  const scenario = useMemo(() => generateWorkbench(kind, seed), [kind, seed])
  const [play, setPlay] = useState<WorkbenchPlay>(() => emptyWorkbenchPlay(kind))
  const [simulating, setSimulating] = useState(false)
  const [viewMode, setViewMode] = useState<'yours' | 'solution'>('yours')

  const userReport: SimReport | null = useMemo(
    () => (simulating ? simulateWorkbench(scenario, play) : null),
    [simulating, scenario, play],
  )

  const solutionPlay: WorkbenchPlay = useMemo(() => {
    const base = solveWorkbench(scenario)
    return {
      ...base,
      sw1: play.sw1,
      sw2: play.sw2,
      source: play.source,
      showSchematic: play.showSchematic,
    }
  }, [scenario, play.sw1, play.sw2, play.source, play.showSchematic])

  const solutionReport: SimReport | null = useMemo(
    () => (simulating && viewMode === 'solution' ? simulateWorkbench(scenario, solutionPlay) : null),
    [simulating, viewMode, scenario, solutionPlay],
  )

  const showingSolution = simulating && viewMode === 'solution'
  const activePlay = showingSolution ? solutionPlay : play
  const activeReport = showingSolution ? solutionReport : userReport
  const lugMap = useMemo(() => new Map(scenario.lugs.map((lug) => [lug.id, lug])), [scenario.lugs])

  const wireCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const wire of activePlay.wires) {
      counts.set(wire.a, (counts.get(wire.a) ?? 0) + 1)
      counts.set(wire.b, (counts.get(wire.b) ?? 0) + 1)
    }
    return counts
  }, [activePlay.wires])

  const hotSet = useMemo(() => new Set(activeReport?.hotLugs ?? []), [activeReport])
  const returnSet = useMemo(() => new Set(activeReport?.returnLugs ?? []), [activeReport])
  const faultSet = useMemo(() => new Set(activeReport?.faultLugs ?? []), [activeReport])

  function reshuffle() {
    setSeed(freshSeed())
    setPlay(emptyWorkbenchPlay(kind))
    setSimulating(false)
    setViewMode('yours')
  }

  function handleSimulate() {
    setSimulating(true)
    setViewMode('yours')
  }

  const hintText = buildHint({ scenario, play, simulating, showingSolution, lugMap })
  const atsStepDone = {
    place: play.atsPlaced && play.atsKind === 'se-200',
    pvc: play.pvc.length === 3,
    wire: play.wires.length >= 10 && play.atsMbj && !play.panelBond,
  }

  return (
    <div
      className="wb-frame"
      data-testid="workbench"
      data-kind={kind}
      data-feed={scenario.kind === 'threeWay' ? scenario.feed : ''}
      data-meter-side={scenario.kind === 'ats200' ? scenario.meterSide : ''}
      data-panel-side={scenario.kind === 'ats200' ? scenario.panelSide : ''}
    >
      <div className="wb-inner">
        <div className="wb-scroll">
          <header className="wb-top">
            <div className="row-between">
              <p className="brand-kicker">Wire Lab workbench</p>
              <button className="ghost" type="button" onClick={onExit}>
                Exit
              </button>
            </div>
            <h2 className="wl-title">{scenario.title}</h2>
            <p className="wb-prompt">{scenario.prompt}</p>
          </header>

          {kind === 'ats200' && !showingSolution && (
            <div className="wb-steps" aria-label="ATS build steps">
              <button
                type="button"
                className={`wb-step${play.tool === 'place' ? ' is-active' : ''}${atsStepDone.place ? ' is-done' : ''}`}
                onClick={() => setPlay((current) => setTool(current, 'place'))}
              >
                {atsStepDone.place ? '✓' : '1.'} Place ATS
              </button>
              <button
                type="button"
                className={`wb-step${play.tool === 'pvc' ? ' is-active' : ''}${atsStepDone.pvc ? ' is-done' : ''}`}
                onClick={() => setPlay((current) => setTool(current, 'pvc'))}
              >
                {atsStepDone.pvc ? '✓' : '2.'} PVC ({play.pvc.length}/3)
              </button>
              <button
                type="button"
                className={`wb-step${play.tool === 'wire' ? ' is-active' : ''}${atsStepDone.wire ? ' is-done' : ''}`}
                onClick={() => setPlay((current) => setTool(current, 'wire'))}
              >
                {atsStepDone.wire ? '✓' : '3.'} Wire &amp; Bond
              </button>
            </div>
          )}

          {simulating && userReport && (
            <div className="wb-view-tabs" role="tablist" aria-label="Wiring comparison" data-testid="workbench-view-tabs">
              <button
                type="button"
                role="tab"
                aria-selected={!showingSolution}
                className={`wb-tab${!showingSolution ? ' is-on' : ''}`}
                data-testid="tab-your-wiring"
                onClick={() => setViewMode('yours')}
              >
                Your Wiring
                <span className={`wb-tab-badge ${userReport.passed ? 'is-pass' : 'is-fail'}`}>
                  {userReport.score}/{userReport.total}
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={showingSolution}
                className={`wb-tab${showingSolution ? ' is-on is-solution' : ''}`}
                data-testid="tab-correct-wiring"
                onClick={() => setViewMode('solution')}
              >
                Correct Wiring
                <span className="wb-tab-badge is-pass">✓ NEC</span>
              </button>
            </div>
          )}

          <div className={`wb-hint${showingSolution ? ' is-solution' : ''}`} data-testid="workbench-hint">
            {hintText}
          </div>

          <div
            className={`wb-stage${showingSolution ? ' is-solution' : ''}`}
            style={{ aspectRatio: `${scenario.canvas.w} / ${scenario.canvas.h}` }}
          >
            <WorkbenchArt
              scenario={scenario}
              play={activePlay}
              lightOn={Boolean(activeReport?.lightOn)}
              panelLive={Boolean(activeReport?.panelLive)}
              simulating={simulating}
              hotLugs={activeReport?.hotLugs ?? []}
              onPaddle={(which) => setPlay((current) => tapSwitch(current, which))}
              onBay={() => {
                if (!showingSolution) setPlay((current) => tapBay(current))
              }}
              onEquip={(id) => {
                if (!showingSolution) setPlay((current) => tapEquipment(current, id))
              }}
            />
            <svg className="wb-overlay" viewBox={`0 0 ${scenario.canvas.w} ${scenario.canvas.h}`}>
              <PvcLayer scenario={scenario} play={activePlay} />
              {activePlay.wires.map((wire, index) => {
                const a = lugMap.get(wire.a)
                const b = lugMap.get(wire.b)
                if (!a || !b) return null
                const d = routeWire(a, b, index)
                const isFault = Boolean(activeReport?.shorted && faultSet.has(wire.a) && faultSet.has(wire.b))
                const isHot = Boolean(activeReport && !isFault && hotSet.has(wire.a) && hotSet.has(wire.b))
                const isReturn = Boolean(activeReport && !isFault && returnSet.has(wire.a) && returnSet.has(wire.b))
                const isActiveLoad =
                  scenario.kind === 'threeWay' ? Boolean(activeReport?.lightOn) : Boolean(activeReport?.panelLive)
                return (
                  <g key={wire.id}>
                    {!showingSolution && (
                      <path
                        d={d}
                        fill="none"
                        stroke="transparent"
                        strokeWidth="18"
                        className="wb-hit"
                        data-testid={`wire-${wire.id}`}
                        onClick={() => setPlay((current) => removeWire(current, wire.id))}
                      >
                        <title>Tap to remove {wire.color} {wire.gauge} wire</title>
                      </path>
                    )}
                    {/* Outer wire jacket */}
                    <path
                      d={d}
                      fill="none"
                      stroke={isFault ? '#dc2626' : wire.color === 'white' ? '#6b6458' : WIRE_EDGE[wire.color]}
                      strokeWidth={isHot || isReturn || isFault ? 8.5 : 7}
                      strokeLinecap="round"
                    />
                    {/* Main wire insulation */}
                    <path
                      d={d}
                      fill="none"
                      stroke={WIRE_STROKE[wire.color]}
                      strokeWidth={isHot || isReturn || isFault ? 5.4 : 4.4}
                      strokeLinecap="round"
                    />
                    {/* Directional electrical flow overlay */}
                    {isHot && (
                      <path
                        d={d}
                        fill="none"
                        stroke={isActiveLoad ? '#fde047' : '#f59e0b'}
                        strokeWidth={isActiveLoad ? 3.2 : 2.4}
                        strokeLinecap="round"
                        className={isActiveLoad ? 'wb-flow-hot' : 'wb-flow-standby'}
                        pointerEvents="none"
                      />
                    )}
                    {isReturn && (
                      <path
                        d={d}
                        fill="none"
                        stroke="#0ea5e9"
                        strokeWidth="3"
                        strokeLinecap="round"
                        className="wb-flow-return"
                        pointerEvents="none"
                      />
                    )}
                    {isFault && (
                      <path
                        d={d}
                        fill="none"
                        stroke="#ef4444"
                        strokeWidth="3.6"
                        strokeLinecap="round"
                        className="wb-flow-fault"
                        pointerEvents="none"
                      />
                    )}
                    {/* Copper wire termination eyelets */}
                    <circle cx={a.x} cy={a.y} r="4" fill="#d97706" stroke="#1c1914" strokeWidth="1.2" pointerEvents="none" />
                    <circle cx={b.x} cy={b.y} r="4" fill="#d97706" stroke="#1c1914" strokeWidth="1.2" pointerEvents="none" />
                  </g>
                )
              })}
              {!showingSolution && play.pendingLugId && lugMap.get(play.pendingLugId) && (
                <circle
                  cx={lugMap.get(play.pendingLugId)!.x}
                  cy={lugMap.get(play.pendingLugId)!.y}
                  r="16"
                  fill="none"
                  stroke="#f0a202"
                  strokeWidth="3"
                  pointerEvents="none"
                />
              )}
              {scenario.kind === 'threeWay' &&
                scenario.boxes
                  .filter((box) => box.kind === 'switch')
                  .map((box) => (
                    <rect
                      key={`paddle-${box.id}`}
                      className="wb-hit"
                      data-testid={`paddle-${box.id}`}
                      x={box.x + box.w / 2 - 20}
                      y={box.y + 44}
                      width="40"
                      height="60"
                      rx="8"
                      fill="transparent"
                      onClick={() => setPlay((current) => tapSwitch(current, box.id === 'sw2' ? 'sw2' : 'sw1'))}
                    />
                  ))}
              <LugLayer
                lugs={scenario.lugs}
                pendingLugId={showingSolution ? null : play.pendingLugId}
                atsPlaced={activePlay.atsPlaced}
                kind={kind}
                wireCounts={wireCounts}
                hotLugs={activeReport?.hotLugs ?? []}
                readOnly={showingSolution}
                onLug={(id) => setPlay((current) => tapLug(current, id))}
              />
            </svg>
            {play.showSchematic && <MiniSchematic scenario={scenario} />}
          </div>

          {simulating && activeReport && (
            <div className="wb-flow-legend" aria-label="Electrical flow legend">
              <span className="wb-legend-item">
                <span className="wb-legend-dot is-hot" /> Hot live
              </span>
              <span className="wb-legend-item">
                <span className="wb-legend-dot is-return" /> Return neutral
              </span>
              <span className="wb-legend-item">
                <span className="wb-legend-dot is-gnd" /> Ground (no load)
              </span>
            </div>
          )}

          {kind === 'threeWay' && simulating && (
            <div className="wb-sim-controls" data-testid="threeway-sim-controls">
              <button
                type="button"
                className={`wb-chip${play.sw1 === 'up' ? ' is-on' : ''}`}
                data-testid="toggle-sw1"
                onClick={() => setPlay((current) => tapSwitch(current, 'sw1'))}
              >
                Switch 1: {play.sw1 === 'up' ? '▲ UP' : '▼ DOWN'}
              </button>
              <button
                type="button"
                className={`wb-chip${play.sw2 === 'up' ? ' is-on' : ''}`}
                data-testid="toggle-sw2"
                onClick={() => setPlay((current) => tapSwitch(current, 'sw2'))}
              >
                Switch 2: {play.sw2 === 'up' ? '▲ UP' : '▼ DOWN'}
              </button>
              <span className={`wb-status-pill${activeReport?.lightOn ? ' is-lit' : ''}`} data-testid="light-status-pill">
                Light: {activeReport?.lightOn ? 'ON' : 'OFF'}
              </span>
            </div>
          )}

          {kind === 'ats200' && simulating && (
            <div className="wb-sim-controls" data-testid="ats-sim-controls">
              <button
                type="button"
                className={play.source === 'utility' ? 'wb-chip is-on' : 'wb-chip'}
                data-testid="source-utility"
                onClick={() => setPlay((current) => setSource(current, 'utility'))}
              >
                Utility ON
              </button>
              <button
                type="button"
                className={play.source === 'generator' ? 'wb-chip is-on' : 'wb-chip'}
                data-testid="source-generator"
                onClick={() => setPlay((current) => setSource(current, 'generator'))}
              >
                Generator Outage
              </button>
              <span className={`wb-status-pill${activeReport?.panelLive ? ' is-lit' : ''}`} data-testid="panel-status-pill">
                Panel: {activeReport?.panelLive ? (play.source === 'utility' ? 'UTIL LIVE' : 'GEN LIVE') : 'DARK'}
              </span>
            </div>
          )}

          {userReport && (
            <div className="wb-score-row">
              <div className={userReport.passed ? 'wb-score is-pass' : 'wb-score is-fail'} data-testid="workbench-score">
                {userReport.passed ? 'PASSED!' : 'NEEDS FIX'} · {userReport.score}/{userReport.total}
              </div>
              {!showingSolution ? (
                <button
                  type="button"
                  className="wb-chip wb-compare-btn"
                  data-testid="show-correct-wiring"
                  onClick={() => setViewMode('solution')}
                >
                  Show Correct Wiring →
                </button>
              ) : (
                <button
                  type="button"
                  className="wb-chip wb-compare-btn"
                  data-testid="back-to-your-wiring"
                  onClick={() => setViewMode('yours')}
                >
                  ← Back to Your Wiring
                </button>
              )}
            </div>
          )}

          {userReport && (
            <section className={userReport.passed ? 'feedback good' : 'feedback bad'} data-testid="workbench-feedback">
              <p className="feedback-title">
                {userReport.passed
                  ? 'PASSED! Circuit graph is live and NEC-compliant.'
                  : 'Fix the wiring — tap "Correct Wiring" above to see the textbook layout'}
              </p>
              {userReport.shorted && <p className="why">Short circuit: hot landed on neutral or ground.</p>}
              {userReport.transfer === 'parallel' && (
                <p className="why">Parallel backfeed fault: utility and generator hots are tied together.</p>
              )}
              <ul className="miss-list">
                {userReport.checks.map((check) => (
                  <li key={check.id}>
                    <span className="section-no">
                      {check.ok ? 'Pass' : 'Fix'} · {check.citation}
                    </span>
                    <p>{check.title}</p>
                    <p className="muted tiny">{check.detail}</p>
                    {!check.ok && <p className="why">{check.explanation}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="wb-dock">
          {showingSolution ? (
            <div className="wb-solution-bar">
              <p className="wb-solution-note">
                Viewing textbook NEC-compliant wiring on this layout. Flip the controls above to test live flow.
              </p>
              <div className="wb-tools">
                <button className="secondary" type="button" onClick={() => setViewMode('yours')}>
                  Back to Your Wiring
                </button>
                <button className="secondary" type="button" onClick={reshuffle}>
                  New Layout
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="wb-tools">
                {kind === 'ats200' && (
                  <>
                    <button
                      type="button"
                      className={play.tool === 'place' ? 'wb-chip is-on' : 'wb-chip'}
                      data-testid="tool-place"
                      onClick={() => setPlay((current) => setTool(current, 'place'))}
                    >
                      Place ATS
                    </button>
                    <button
                      type="button"
                      className={play.tool === 'pvc' ? 'wb-chip is-on' : 'wb-chip'}
                      data-testid="tool-pvc"
                      onClick={() => setPlay((current) => setTool(current, 'pvc'))}
                    >
                      PVC
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className={play.tool === 'wire' ? 'wb-chip is-on' : 'wb-chip'}
                  data-testid="tool-wire"
                  onClick={() => setPlay((current) => setTool(current, 'wire'))}
                >
                  Wire
                </button>
                <button
                  type="button"
                  className={play.showSchematic ? 'wb-chip is-on' : 'wb-chip'}
                  data-testid="toggle-schematic"
                  onClick={() => setPlay((current) => toggleSchematic(current))}
                >
                  Mini Diagram
                </button>
              </div>

              {kind === 'ats200' && play.tool === 'place' && (
                <div className="wb-tools">
                  <button
                    type="button"
                    className={play.placeChoice === 'se-200' ? 'wb-chip is-on' : 'wb-chip'}
                    data-testid="place-se-200"
                    onClick={() => setPlay((current) => setPlaceChoice(current, 'se-200'))}
                  >
                    200A SE ATS
                  </button>
                  <button
                    type="button"
                    className={play.placeChoice === 'non-se' ? 'wb-chip is-on' : 'wb-chip'}
                    data-testid="place-non-se"
                    onClick={() => setPlay((current) => setPlaceChoice(current, 'non-se'))}
                  >
                    Not SE-rated
                  </button>
                </div>
              )}

              {play.tool === 'wire' && (
                <>
                  <div className="wb-tools">
                    {COLORS.map((color) => (
                      <button
                        key={color.id}
                        type="button"
                        className={`wb-color${play.color === color.id ? ' is-on' : ''}`}
                        data-testid={`color-${color.id}`}
                        onClick={() => setPlay((current) => setColor(current, color.id))}
                      >
                        <span className={`wb-swatch swatch-${color.id}`} />
                        {color.label}
                      </button>
                    ))}
                  </div>
                  <div className="wb-tools">
                    {scenario.gauges.map((gauge) => (
                      <button
                        key={gauge}
                        type="button"
                        className={play.gauge === gauge ? 'wb-chip is-on' : 'wb-chip'}
                        data-testid={`gauge-${gauge.replace(/\s+/g, '-')}`}
                        onClick={() => setPlay((current) => setGauge(current, gauge))}
                      >
                        {gauge}
                      </button>
                    ))}
                  </div>
                </>
              )}

              <div className="wb-tools">
                <button
                  className="secondary"
                  type="button"
                  data-testid="workbench-undo"
                  onClick={() => setPlay((current) => undoWorkbench(current))}
                >
                  Undo
                </button>
                <button
                  className="secondary"
                  type="button"
                  data-testid="workbench-clear"
                  onClick={() => {
                    setPlay((current) => clearWorkbench(current, kind))
                    setSimulating(false)
                    setViewMode('yours')
                  }}
                >
                  Clear
                </button>
                <button className="secondary" type="button" data-testid="workbench-reshuffle" onClick={reshuffle}>
                  New layout
                </button>
              </div>
              <button
                className="wb-simulate"
                type="button"
                data-testid="workbench-simulate"
                onClick={handleSimulate}
              >
                {simulating ? 'RE-CHECK & SIMULATE' : 'SIMULATE'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function buildHint({
  scenario,
  play,
  simulating,
  showingSolution,
  lugMap,
}: {
  scenario: WorkbenchScenario
  play: WorkbenchPlay
  simulating: boolean
  showingSolution: boolean
  lugMap: Map<string, { label: string }>
}): string {
  if (showingSolution) {
    return scenario.kind === 'threeWay'
      ? 'Correct Wiring: tap Switch 1 or Switch 2 paddles to see how hot and return current flow.'
      : 'Correct Wiring: toggle Utility ON / Generator Outage below to watch live ATS transfer flow.'
  }
  if (simulating) {
    return scenario.kind === 'threeWay'
      ? 'Live simulation: tap either switch paddle to test, or switch to Correct Wiring to compare.'
      : 'Live simulation: toggle Utility ON / Generator Outage to test transfer, or view Correct Wiring.'
  }
  if (scenario.kind === 'ats200') {
    if (play.tool === 'place') {
      return play.atsPlaced
        ? 'ATS mounted! Move to step 2 (PVC) to snap conduit between Meter, ATS, Panel, and Generator.'
        : 'Step 1: Select 200A SE ATS below, then tap the dashed ATS bay to mount it.'
    }
    if (play.tool === 'pvc') {
      return play.pendingEquipId
        ? `PVC started at ${play.pendingEquipId.toUpperCase()} — tap the next enclosure to snap Schedule 40 PVC.`
        : 'Step 2: Tap Meter → ATS, ATS → Panel, and ATS → Generator to snap PVC raceways.'
    }
  }
  if (play.pendingLugId) {
    const startLabel = lugMap.get(play.pendingLugId)?.label ?? play.pendingLugId
    return `Started at ${startLabel} — tap a destination screw or wire nut to land the ${play.color} ${play.gauge} wire.`
  }
  if (scenario.kind === 'threeWay') {
    return play.wires.length === 0
      ? 'Pick a wire color, then tap any two screws (or Neutral Wire Nuts) to connect them. Tap a wire to remove it.'
      : 'Keep wiring (tie white neutrals at each N TIE wire nut), or tap SIMULATE to test.'
  }
  return 'Step 3: Tap lugs to draw conductors, tap ATS MBJ screw to bond neutral-to-ground, leave panel BOND open.'
}
