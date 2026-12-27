import type { DrawnWire, WireColor } from './types.ts'

export function unionFind(ids: string[], links: Array<{ a: string; b: string }>): Map<string, string> {
  const parent = new Map(ids.map((id) => [id, id]))
  for (const link of links) {
    if (!parent.has(link.a)) parent.set(link.a, link.a)
    if (!parent.has(link.b)) parent.set(link.b, link.b)
    const a = find(parent, link.a)
    const b = find(parent, link.b)
    if (a !== b) parent.set(a, b)
  }
  return parent
}

export function find(parent: Map<string, string>, id: string): string {
  let current = id
  if (!parent.has(current)) parent.set(current, current)
  while (parent.get(current) !== current) {
    const next = parent.get(current)
    if (!next) return current
    current = next
  }
  return current
}

export function connected(parent: Map<string, string>, a: string, b: string): boolean {
  return find(parent, a) === find(parent, b)
}

export function wiresOf(wires: DrawnWire[], colors?: WireColor[]): Array<{ a: string; b: string }> {
  return wires
    .filter((wire) => !colors || colors.includes(wire.color))
    .map((wire) => ({ a: wire.a, b: wire.b }))
}

export function netContains(wires: DrawnWire[], terminals: string[], colors?: WireColor[]): boolean {
  if (terminals.length === 0) return true
  const parent = unionFind(terminals, wiresOf(wires, colors))
  const root = find(parent, terminals[0] as string)
  return terminals.every((terminal) => find(parent, terminal) === root)
}

export function travelersOk(wires: DrawnWire[]): boolean {
  const sw1 = ['sw1-t1', 'sw1-t2']
  const sw2 = ['sw2-t1', 'sw2-t2']
  const parent = unionFind([...sw1, ...sw2], wiresOf(wires, ['black', 'red']))
  const roots = new Set(sw1.map((id) => find(parent, id)))
  if (roots.size !== 2) return false
  return sw1.every((left) => sw2.some((right) => find(parent, left) === find(parent, right)))
}

export function gaugeOk(wires: DrawnWire[], terminals: string[], gauges?: string[]): boolean {
  if (!gauges || gauges.length === 0) return true
  const relevant =
    terminals.length < 2
      ? wires.filter((wire) => terminals.includes(wire.a) || terminals.includes(wire.b))
      : wires.filter((wire) => terminals.includes(wire.a) && terminals.includes(wire.b))
  if (relevant.length === 0) return terminals.length < 2
  return relevant.every((wire) => gauges.includes(wire.gauge))
}
