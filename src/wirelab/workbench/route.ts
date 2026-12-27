import type { LugSide } from './types.ts'

export interface Point {
  x: number
  y: number
  side?: LugSide
}

/** Orthogonal insulated-wire path with side-exit stubs and lane offsets so parallel runs stay readable. */
export function routeWire(a: Point, b: Point, lane: number): string {
  const offset = ((lane % 7) - 3) * 6.5
  const aExit = exitPoint(a, 14)
  const bExit = exitPoint(b, 14)

  const dx = bExit.x - aExit.x
  const dy = bExit.y - aExit.y

  const points: Point[] = [a]
  if (aExit.x !== a.x || aExit.y !== a.y) points.push(aExit)

  if (Math.abs(dx) < 10) {
    const midX = aExit.x + offset
    points.push({ x: midX, y: aExit.y }, { x: midX, y: bExit.y })
  } else if (Math.abs(dy) < 10) {
    const midY = aExit.y + offset
    points.push({ x: aExit.x, y: midY }, { x: bExit.x, y: midY })
  } else {
    const midY = (aExit.y + bExit.y) / 2 + offset
    points.push({ x: aExit.x, y: midY }, { x: bExit.x, y: midY })
  }

  if (bExit.x !== b.x || bExit.y !== b.y) points.push(bExit)
  points.push(b)

  return rounded(dedupe(points), 9)
}

export function routePvc(a: Point, b: Point): string {
  const midY = (a.y + b.y) / 2
  return rounded(
    [
      a,
      { x: a.x, y: midY },
      { x: b.x, y: midY },
      b,
    ],
    16,
  )
}

function exitPoint(point: Point, distance: number): Point {
  if (point.side === 'left') return { x: point.x - distance, y: point.y }
  if (point.side === 'right') return { x: point.x + distance, y: point.y }
  if (point.side === 'top') return { x: point.x, y: point.y - distance * 0.65 }
  if (point.side === 'bottom') return { x: point.x, y: point.y + distance * 0.65 }
  return point
}

function dedupe(points: Point[]): Point[] {
  const result: Point[] = []
  for (const point of points) {
    const prev = result[result.length - 1]
    if (!prev || Math.hypot(point.x - prev.x, point.y - prev.y) > 0.5) {
      result.push(point)
    }
  }
  return result
}

function rounded(points: Point[], radius = 10): string {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0]!.x} ${points[0]!.y}`
  let d = `M ${points[0]!.x} ${points[0]!.y}`
  for (let index = 1; index < points.length - 1; index += 1) {
    const prev = points[index - 1]!
    const current = points[index]!
    const next = points[index + 1]!
    const inLen = dist(prev, current)
    const outLen = dist(current, next)
    const r = Math.min(radius, inLen / 2, outLen / 2)
    const start = along(current, prev, r)
    const end = along(current, next, r)
    d += ` L ${start.x} ${start.y} Q ${current.x} ${current.y} ${end.x} ${end.y}`
  }
  const last = points[points.length - 1]!
  d += ` L ${last.x} ${last.y}`
  return d
}

function dist(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y)
}

function along(from: Point, to: Point, distance: number): Point {
  const length = dist(from, to) || 1
  return {
    x: from.x + ((to.x - from.x) / length) * distance,
    y: from.y + ((to.y - from.y) / length) * distance,
  }
}

export const WIRE_STROKE: Record<string, string> = {
  black: '#23262b',
  red: '#dc2626',
  white: '#fbfaf6',
  green: '#16a34a',
}

export const WIRE_EDGE: Record<string, string> = {
  black: '#0c0d10',
  red: '#7f1d1d',
  white: '#7a7468',
  green: '#0c5228',
}
