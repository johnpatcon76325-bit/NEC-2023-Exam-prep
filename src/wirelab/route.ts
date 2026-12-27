import type { DrawnWire, Point, PvcPort, PvcRun, Rect, Terminal } from './types.ts'

export function gaugeStroke(gauge: string): number {
  if (gauge.includes('14')) return 3.2
  if (gauge.includes('12')) return 3.8
  if (gauge.includes('10')) return 4.4
  if (gauge.includes('8 AWG')) return 5.2
  if (gauge.includes('6 AWG')) return 6
  if (gauge.includes('4 AWG')) return 6.8
  if (gauge.includes('1/0') || gauge.includes('2/0')) return 8
  if (gauge.includes('3/0') || gauge.includes('4/0')) return 9
  if (gauge.includes('250') || gauge.includes('400') || gauge.includes('600')) return 10.5
  return 4.5
}

export function wireColor(color: DrawnWire['color']): { stroke: string; highlight: string; outline: string } {
  if (color === 'black') return { stroke: '#1a1a1a', highlight: '#5a5a5a', outline: '#0b0b0b' }
  if (color === 'red') return { stroke: '#d32f2f', highlight: '#ff8a80', outline: '#7f1414' }
  if (color === 'white') return { stroke: '#f4f1ea', highlight: '#ffffff', outline: '#8d8a82' }
  if (color === 'green') return { stroke: '#2e7d32', highlight: '#81c784', outline: '#1b4d1e' }
  return { stroke: '#b0b7bf', highlight: '#eceff1', outline: '#6d757d' }
}

export function routeWire(a: Point, b: Point, index: number, obstacles: Rect[]): Point[] {
  const offset = ((index % 9) - 4) * 6
  const channelX = pickChannel(a.x, b.x, obstacles, offset)
  const channelY = pickChannel(a.y, b.y, obstacles, offset, true)
  const path = [
    a,
    { x: a.x, y: channelY },
    { x: channelX, y: channelY },
    { x: channelX, y: b.y },
    b,
  ]
  return simplify(nudgeAround(path, obstacles)).map((point) => ({
    x: Math.max(8, Math.min(752, point.x)),
    y: Math.max(8, Math.min(792, point.y)),
  }))
}

export function routePvc(from: PvcPort, to: PvcPort): Point[] {
  const midY = (from.y + to.y) / 2
  if (Math.abs(from.x - to.x) < 8) return [from, to]
  return [from, { x: from.x, y: midY }, { x: to.x, y: midY }, to]
}

export function pathD(points: Point[]): string {
  if (points.length === 0) return ''
  const [first, ...rest] = points
  return `M ${first!.x} ${first!.y} ${rest.map((point) => `L ${point.x} ${point.y}`).join(' ')}`
}

export function hitWire(point: Point, path: Point[], width: number): boolean {
  for (let index = 1; index < path.length; index += 1) {
    if (distanceToSegment(point, path[index - 1]!, path[index]!) <= width) return true
  }
  return false
}

export function terminalPoint(terminals: Terminal[], id: string): Point | null {
  const terminal = terminals.find((entry) => entry.id === id)
  return terminal ? { x: terminal.x, y: terminal.y } : null
}

export function pvcEndpoints(ports: PvcPort[], run: PvcRun): { from: PvcPort; to: PvcPort } | null {
  const fromPorts = ports.filter((port) => port.deviceId === run.from || port.id === run.from)
  const toPorts = ports.filter((port) => port.deviceId === run.to || port.id === run.to)
  if (fromPorts.length === 0 || toPorts.length === 0) return null
  let best: { from: PvcPort; to: PvcPort; dist: number } | null = null
  for (const from of fromPorts) {
    for (const to of toPorts) {
      if (from.id === to.id) continue
      const dist = Math.hypot(from.x - to.x, from.y - to.y)
      if (!best || dist < best.dist) best = { from, to, dist }
    }
  }
  return best ? { from: best.from, to: best.to } : null
}

function pickChannel(a: number, b: number, obstacles: Rect[], offset: number, vertical = false): number {
  const mid = (a + b) / 2 + offset
  const edges = obstacles.flatMap((box) => (vertical ? [box.y - 10, box.y + box.h + 10] : [box.x - 10, box.x + box.w + 10]))
  const candidates = [mid, ...edges].filter((value) => value > 8 && value < 780)
  candidates.sort((left, right) => Math.abs(left - mid) - Math.abs(right - mid))
  return candidates[0] ?? mid
}

function simplify(path: Point[]): Point[] {
  return path.filter((point, index) => {
    const prev = path[index - 1]
    return !prev || prev.x !== point.x || prev.y !== point.y
  })
}

function nudgeAround(path: Point[], obstacles: Rect[]): Point[] {
  return path.map((point, index) => {
    if (index === 0 || index === path.length - 1) return point
    const hit = obstacles.find((box) => inside(point, box))
    if (!hit) return point
    return { x: hit.x + hit.w + 10, y: point.y }
  })
}

function inside(point: Point, box: Rect): boolean {
  return point.x > box.x + 8 && point.x < box.x + box.w - 8 && point.y > box.y + 8 && point.y < box.y + box.h - 8
}

function distanceToSegment(point: Point, a: Point, b: Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const length = dx * dx + dy * dy
  if (length === 0) return Math.hypot(point.x - a.x, point.y - a.y)
  const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / length))
  return Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy))
}

