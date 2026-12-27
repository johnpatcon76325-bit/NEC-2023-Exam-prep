import { useMemo, type PointerEvent } from 'react'
import { layoutScenario } from '../../wirelab/layout.ts'
import { gaugeStroke, hitWire, pathD, pvcEndpoints, routePvc, routeWire, terminalPoint, wireColor } from '../../wirelab/route.ts'
import type { CircuitSnapshot } from '../../wirelab/simulate.ts'
import type { Orientation, PlacementState, Point, Scenario } from '../../wirelab/types.ts'
import { DeviceArt, ScrewMark } from './art.tsx'

interface WorkbenchProps {
  scenario: Scenario
  play: PlacementState
  orientation: Orientation
  snapshot: CircuitSnapshot | null
  schematicOpen: boolean
  onZone: (zoneId: string) => void
  onDevice: (deviceId: string) => void
  onTerminal: (terminalId: string) => void
  onPaddle: (switchId: string) => void
  onBreaker: (loadId: string) => void
  onWire: (wireId: string) => void
}

export function Workbench({
  scenario,
  play,
  orientation,
  snapshot,
  schematicOpen,
  onZone,
  onDevice,
  onTerminal,
  onPaddle,
  onBreaker,
  onWire,
}: WorkbenchProps) {
  const laid = useMemo(() => layoutScenario(scenario, play, orientation), [scenario, play, orientation])
  const obstacles = laid.devices.filter((device) => device.kind !== 'source' && device.kind !== 'mast' && device.kind !== 'lateral')

  function canvasPoint(event: PointerEvent<SVGSVGElement>): Point {
    const svg = event.currentTarget
    const rect = svg.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) / rect.width) * laid.width,
      y: ((event.clientY - rect.top) / rect.height) * laid.height,
    }
  }

  return (
    <div className={`wl-bench${orientation === 'landscape' ? ' is-landscape' : ''}`} data-testid="wirelab-scene">
      <svg
        className="wl-canvas"
        viewBox={`0 0 ${laid.width} ${laid.height}`}
        role="img"
        aria-label="Electrical workbench"
        onPointerDown={(event) => {
          if (play.simulating) return
          const point = canvasPoint(event)
          const hit = play.wires.find((wire, index) => {
            const a = terminalPoint(laid.terminals, wire.a)
            const b = terminalPoint(laid.terminals, wire.b)
            if (!a || !b) return false
            return hitWire(point, routeWire(a, b, index, obstacles), 10)
          })
          if (hit) onWire(hit.id)
        }}
      >
        <defs>
          <pattern id="wl-dots" width="18" height="18" patternUnits="userSpaceOnUse">
            <circle cx="1.4" cy="1.4" r="1.15" fill="#c5ced6" />
          </pattern>
        </defs>
        <rect x="0" y="0" width={laid.width} height={laid.height} fill="#f4f6f8" />
        <rect x="0" y="0" width={laid.width} height={laid.height} fill="url(#wl-dots)" />

        {laid.zones.map((zone) => {
          const filled = Boolean(play.placements[zone.id])
          if (filled) return null
          return (
            <g key={zone.id} data-testid={`zone-${zone.id}`} onPointerDown={(event) => { event.stopPropagation(); onZone(zone.id) }}>
              <rect x={zone.x} y={zone.y} width={zone.w} height={zone.h} rx="12" fill="rgba(240,162,2,0.08)" stroke="#c98404" strokeDasharray="7 6" strokeWidth="2.5" />
              <text x={zone.x + zone.w / 2} y={zone.y + zone.h / 2} textAnchor="middle" fontSize="12" fontWeight="800" fill="#8a5a00">
                {zone.label}
              </text>
            </g>
          )
        })}

        {play.pvcRuns.map((run) => {
          const ends = pvcEndpoints(laid.ports, run)
          if (!ends) return null
          const path = routePvc(ends.from, ends.to)
          return (
            <g key={run.id} data-testid={`pvc-${run.id}`}>
              <path d={pathD(path)} fill="none" stroke="#7d868f" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
              <path d={pathD(path)} fill="none" stroke="#c5ced6" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
              <path d={pathD(path)} fill="none" stroke="#eef2f5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )
        })}

        {laid.devices.map((device) => {
          const live =
            device.kind === 'light'
              ? Boolean(snapshot?.lightOn)
              : device.kind === 'outlet'
                ? Boolean(snapshot?.outletLive)
                : device.kind === 'appliance'
                  ? Boolean(snapshot?.appliancesLive[device.id.replace('app-', '')] ?? snapshot?.appliancesLive[scenario.loads.find((load) => load.deviceId === device.id)?.id ?? ''])
                  : Boolean(snapshot?.panelLive)
          return (
            <g
              key={device.id}
              data-testid={`device-${device.id}`}
              onPointerDown={(event) => {
                event.stopPropagation()
                if (play.simulating && device.kind === 'switch') {
                  onPaddle(device.id)
                  return
                }
                if (!play.simulating && play.tool === 'pvc') onDevice(device.id)
                if (!play.simulating && play.tool === 'breaker' && device.kind === 'panel200') {
                  const load = scenario.loads.find((entry) => !play.assignments[entry.id]?.breaker) ?? scenario.loads[0]
                  if (load) onBreaker(load.id)
                }
              }}
            >
              <DeviceArt device={device} play={play} live={play.simulating ? live : false} />
              {device.kind === 'switch' && (
                <rect
                  x={device.x + device.w / 2 - 22}
                  y={device.y + 32}
                  width="44"
                  height="88"
                  fill="transparent"
                  data-testid={`paddle-${device.id}`}
                  onPointerDown={(event) => {
                    event.stopPropagation()
                    if (play.simulating) onPaddle(device.id)
                  }}
                />
              )}
            </g>
          )
        })}

        {play.wires.map((wire, index) => {
          const a = terminalPoint(laid.terminals, wire.a)
          const b = terminalPoint(laid.terminals, wire.b)
          if (!a || !b) return null
          const path = routeWire(a, b, index, obstacles)
          const colors = wireColor(wire.color)
          const width = gaugeStroke(wire.gauge)
          const energized = Boolean(play.simulating && snapshot?.energized.includes(wire.a))
          return (
            <g key={wire.id} data-testid={`wire-${wire.id}`}>
              <path d={pathD(path)} fill="none" stroke={colors.outline} strokeWidth={width + 2.4} strokeLinecap="round" strokeLinejoin="round" />
              <path d={pathD(path)} fill="none" stroke={colors.stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
              <path d={pathD(path)} fill="none" stroke={colors.highlight} strokeWidth={Math.max(1.2, width * 0.28)} strokeLinecap="round" strokeLinejoin="round" opacity={energized ? 1 : 0.85} />
              <circle cx={a.x} cy={a.y} r={width * 0.55} fill={colors.stroke} stroke={colors.outline} strokeWidth="1" />
              <circle cx={b.x} cy={b.y} r={width * 0.55} fill={colors.stroke} stroke={colors.outline} strokeWidth="1" />
            </g>
          )
        })}

        {laid.terminals.map((terminal) => {
          const selected = play.pendingTerminalId === terminal.id
          return (
            <g
              key={terminal.id}
              data-testid={`term-${terminal.id}`}
              onPointerDown={(event) => {
                event.stopPropagation()
                if (play.simulating) return
                if (play.tool === 'pvc') {
                  onDevice(terminal.deviceId)
                  return
                }
                if (play.tool === 'place') return
                if (play.tool === 'bond' && (terminal.screw === 'bond' || terminal.role === 'MBJ')) {
                  onTerminal(terminal.id)
                  return
                }
                if (play.tool === 'breaker' && terminal.id.startsWith('brk-')) {
                  onBreaker(terminal.id.slice(4))
                  return
                }
                onTerminal(terminal.id)
              }}
            >
              <circle cx={terminal.x} cy={terminal.y} r="22" fill="transparent" />
              <ScrewMark x={terminal.x} y={terminal.y} screw={terminal.screw} selected={selected} />
            </g>
          )
        })}

      </svg>

      {schematicOpen && (
        <aside className="wl-schematic" data-testid="mini-schematic">
          <svg viewBox="0 0 160 110" aria-hidden="true">
            <rect x="0" y="0" width="160" height="110" rx="8" fill="#fff" stroke="#243040" />
            {play.wires.slice(0, 12).map((wire, index) => (
              <line
                key={wire.id}
                x1={16 + (index % 4) * 34}
                y1={20 + Math.floor(index / 4) * 28}
                x2={40 + (index % 4) * 34}
                y2={36 + Math.floor(index / 4) * 28}
                stroke={wireColor(wire.color).stroke}
                strokeWidth="3"
              />
            ))}
            <text x="8" y="104" fontSize="9" fontWeight="700" fill="#243040">
              {play.wires.length} wires · {play.pvcRuns.length} PVC
            </text>
          </svg>
        </aside>
      )}
    </div>
  )
}
