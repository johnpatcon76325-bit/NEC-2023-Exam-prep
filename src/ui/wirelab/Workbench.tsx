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
import { generateWorkbench, simulateWorkbench } from '../../wirelab/workbench/simulate.ts'
import type { SimReport, WireColor, WorkbenchKind, WorkbenchPlay } from '../../wirelab/workbench/types.ts'
import { MiniSchematic } from './MiniSchematic.tsx'
import { LugLayer, PvcLayer, WorkbenchArt } from './WorkbenchArt.tsx'

interface WorkbenchProps {
  kind: WorkbenchKind
  onExit: () => void
}

const COLORS: Array<{ id: WireColor; label: string }> = [
  { id: 'black', label: 'Black L1' },
  { id: 'red', label: 'Red L2/T' },
  { id: 'white', label: 'White N' },
  { id: 'green', label: 'Green G' },
]

export function Workbench({ kind, onExit }: WorkbenchProps) {
  const [seed, setSeed] = useState(() => freshSeed())
  const scenario = useMemo(() => generateWorkbench(kind, seed), [kind, seed])
  const [play, setPlay] = useState<WorkbenchPlay>(() => emptyWorkbenchPlay(kind))
  const [simulating, setSimulating] = useState(false)
  const report: SimReport | null = simulating ? simulateWorkbench(scenario, play) : null
  const lugMap = useMemo(() => new Map(scenario.lugs.map((lug) => [lug.id, lug])), [scenario.lugs])

  function reshuffle() {
    setSeed(freshSeed())
    setPlay(emptyWorkbenchPlay(kind))
    setSimulating(false)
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

        <div className="wb-stage" style={{ aspectRatio: `${scenario.canvas.w} / ${scenario.canvas.h}` }}>
          <WorkbenchArt
            scenario={scenario}
            play={play}
            lightOn={Boolean(report?.lightOn)}
            outletLive={Boolean(report?.outletLive)}
            panelLive={Boolean(report?.panelLive)}
            simulating={simulating}
            onPaddle={(which) => setPlay((current) => tapSwitch(current, which))}
            onBay={() => setPlay((current) => tapBay(current))}
            onEquip={(id) => setPlay((current) => tapEquipment(current, id))}
          />
          <svg className="wb-overlay" viewBox={`0 0 ${scenario.canvas.w} ${scenario.canvas.h}`}>
            <PvcLayer scenario={scenario} play={play} />
            {play.wires.map((wire, index) => {
              const a = lugMap.get(wire.a)
              const b = lugMap.get(wire.b)
              if (!a || !b) return null
              const d = routeWire(a, b, index)
              const live = Boolean(report?.energizedLugs.includes(wire.a) || report?.energizedLugs.includes(wire.b))
              return (
                <g key={wire.id}>
                  <path
                    d={d}
                    fill="none"
                    stroke="transparent"
                    strokeWidth="18"
                    className="wb-hit"
                    data-testid={`wire-${wire.id}`}
                    onClick={() => setPlay((current) => removeWire(current, wire.id))}
                  />
                  <path d={d} fill="none" stroke={wire.color === 'white' ? '#6b6458' : WIRE_EDGE[wire.color]} strokeWidth={live ? 8.5 : 7.5} strokeLinecap="round" />
                  <path
                    d={d}
                    fill="none"
                    stroke={WIRE_STROKE[wire.color]}
                    strokeWidth={live ? 5.5 : 4.5}
                    strokeLinecap="round"
                    className={live ? 'wb-wire-live' : undefined}
                  />
                  <circle cx={a.x} cy={a.y} r="5" fill="#d08a2a" stroke="#1c1914" strokeWidth="1.2" pointerEvents="none" />
                  <circle cx={b.x} cy={b.y} r="5" fill="#d08a2a" stroke="#1c1914" strokeWidth="1.2" pointerEvents="none" />
                </g>
              )
            })}
            {play.pendingLugId && lugMap.get(play.pendingLugId) && (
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
                    x={box.x + box.w / 2 - 22}
                    y={box.y + 24}
                    width="44"
                    height="44"
                    fill="transparent"
                    onClick={() => setPlay((current) => tapSwitch(current, box.id === 'sw2' ? 'sw2' : 'sw1'))}
                  />
                ))}
            <LugLayer
              lugs={scenario.lugs}
              pendingLugId={play.pendingLugId}
              atsPlaced={play.atsPlaced}
              kind={kind}
              onLug={(id) => setPlay((current) => tapLug(current, id))}
            />
          </svg>
          {play.showSchematic && <MiniSchematic scenario={scenario} />}
        </div>
        {report && (
          <div className={report.passed ? 'wb-score is-pass' : 'wb-score is-fail'} data-testid="workbench-score">
            {report.passed ? 'PASSED!' : 'FIX'} SCORE {report.score}/{report.total}
          </div>
        )}

        {kind === 'ats200' && simulating && (
          <div className="wb-source">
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
          </div>
        )}

        {report && (
          <section className={report.passed ? 'feedback good' : 'feedback bad'} data-testid="workbench-feedback">
            <p className="feedback-title">{report.passed ? 'PASSED! Circuit graph is live.' : 'Fix the wiring'}</p>
            {report.shorted && <p className="why">Short circuit: hot landed on neutral or ground.</p>}
            <ul className="miss-list">
              {report.checks.map((check) => (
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
        <div className="wb-tools">
          {kind === 'ats200' && (
            <>
              <button
                type="button"
                className={play.tool === 'place' ? 'wb-chip is-on' : 'wb-chip'}
                data-testid="tool-place"
                onClick={() => setPlay((current) => setTool(current, 'place'))}
              >
                Place Equipment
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
            Schematic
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
        <div className="wb-tools">
          <button className="secondary" type="button" data-testid="workbench-undo" onClick={() => setPlay((current) => undoWorkbench(current))}>
            Undo
          </button>
          <button
            className="secondary"
            type="button"
            data-testid="workbench-clear"
            onClick={() => {
              setPlay((current) => clearWorkbench(current, kind))
              setSimulating(false)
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
          onClick={() => setSimulating(true)}
        >
          SIMULATE
        </button>
      </div>
    </div>
  )
}
