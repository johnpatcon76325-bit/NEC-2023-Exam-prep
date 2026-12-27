import type { GradeReport, PlacementState, Scenario } from '../../wirelab/types.ts'
import { SceneArt } from './art.tsx'

interface SceneProps {
  scenario: Scenario
  play: PlacementState
  report: GradeReport | null
  stage: number
  onTarget: (targetId: string) => void
  onTerminal: (terminalId: string) => void
  onLoad: (loadId: string) => void
}

export function Scene({ scenario, play, report, stage, onTarget, onTerminal, onLoad }: SceneProps) {
  return (
    <div className={scenario.kind === 'gaugeMatch' ? 'wl-scene wl-scene-short' : 'wl-scene'} data-testid="wirelab-scene">
      <SceneArt marks={scenario.marks} />
      {scenario.targets
        .filter((target) => {
          const placed = play.placements[target.id] ?? play.bonds[target.id]
          return Boolean(placed) || target.stage === stage
        })
        .map((target) => {
          const placed = play.placements[target.id] ?? play.bonds[target.id]
          const item = scenario.tray.find((entry) => entry.id === placed)
          const failed = report?.checks.some((entry) => {
            const spec = scenario.checks.find((check) => check.id === entry.id)
            return Boolean(spec && 'targetId' in spec && spec.targetId === target.id && !entry.ok)
          })
          return (
            <button
              key={target.id}
              type="button"
              className={`wl-target${placed ? ' is-filled' : ''}${failed ? ' is-bad' : ''}${report && !failed && placed ? ' is-good' : ''}`}
              style={boxStyle(target.x, target.y, target.w, target.h)}
              data-testid={`target-${target.id}`}
              onClick={() => onTarget(target.id)}
            >
              <span>{item ? item.label : target.label}</span>
            </button>
          )
        })}
      {scenario.terminals.map((terminal) => {
        const pending = play.pendingTerminalId === terminal.id
        return (
          <button
            key={terminal.id}
            type="button"
            className={`wl-term screw-${terminal.screw}${pending ? ' is-pending' : ''}`}
            style={boxStyle(terminal.x - 22, terminal.y - 22, 44, 44)}
            data-testid={`term-${terminal.id}`}
            aria-label={terminal.label}
            onClick={() => onTerminal(terminal.id)}
          >
            <span className="wl-term-dot" />
            <span className="wl-term-tag">{terminalTag(terminal.screw, terminal.label)}</span>
          </button>
        )
      })}
      {scenario.loads.map((load, index) => {
        const assigned = play.assignments[load.id]
        const selected = play.selectedLoadId === load.id
        const check = report?.checks.find((entry) => entry.id === `assign-${load.id}`)
        return (
          <button
            key={load.id}
            type="button"
            className={`wl-load${selected ? ' is-selected' : ''}${check ? (check.ok ? ' is-good' : ' is-bad') : ''}`}
            style={boxStyle(16 + (index % 2) * 172, 28 + Math.floor(index / 2) * 110, 156, 96)}
            data-testid={`load-${load.id}`}
            onClick={() => onLoad(load.id)}
          >
            <strong>{load.name}</strong>
            <span>{load.amps}A</span>
            <span>{assigned?.gauge ?? 'Tap gauge'}</span>
            <span>{assigned?.breaker ?? 'Tap breaker'}</span>
          </button>
        )
      })}
      <svg className="wl-links" viewBox="0 0 360 400" aria-hidden="true">
        {play.links.map((link, index) => {
          const a = scenario.terminals.find((terminal) => terminal.id === link.a)
          const b = scenario.terminals.find((terminal) => terminal.id === link.b)
          const color = scenario.tray.find((item) => item.id === link.conductorId)?.swatch ?? '#f0a202'
          if (!a || !b) return null
          return (
            <line
              key={`${link.a}-${link.b}-${index}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={color}
              strokeWidth="4"
              strokeLinecap="round"
            />
          )
        })}
      </svg>
    </div>
  )
}

function terminalTag(screw: string, label: string): string {
  if (label.includes('Common')) return 'COM'
  if (label.includes('traveler')) return 'T'
  if (screw === 'green') return 'G'
  if (screw === 'silver') return 'N'
  if (screw === 'brass') return 'H'
  if (screw === 'black') return 'H'
  return ''
}

function boxStyle(x: number, y: number, w: number, h: number) {
  return {
    left: `${(x / 360) * 100}%`,
    top: `${(y / 400) * 100}%`,
    width: `${(w / 360) * 100}%`,
    height: `${(h / 400) * 100}%`,
  }
}
