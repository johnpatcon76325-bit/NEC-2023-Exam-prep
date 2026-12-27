export interface Point {
  x: number
  y: number
}

/** Orthogonal insulated-wire path with a lane offset so parallel runs stay readable. */
export function routeWire(a: Point, b: Point, lane: number): string {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const offset = ((lane % 7) - 3) * 7

  if (Math.abs(dx) < 8) {
    const midX = a.x + offset
    return rounded([
      a,
      { x: midX, y: a.y },
      { x: midX, y: b.y },
      b,
    ])
  }

  if (Math.abs(dy) < 8) {
    const midY = a.y + offset
    return rounded([
      a,
      { x: a.x, y: midY },
      { x: b.x, y: midY },
      b,
    ])
  }

  const midY = (a.y + b.y) / 2 + offset
  return rounded([
    a,
    { x: a.x, y: midY },
    { x: b.x, y: midY },
    b,
  ])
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
  black: '#1a1a1a',
  red: '#d7263d',
  white: '#f4f1ea',
  green: '#1f9d57',
}

export const WIRE_EDGE: Record<string, string> = {
  black: '#000000',
  red: '#8d1020',
  white: '#8a8478',
  green: '#0d5c32',
}
