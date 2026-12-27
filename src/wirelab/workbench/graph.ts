export interface GraphEdge {
  a: string
  b: string
}

export function unionFind(ids: Iterable<string>, edges: GraphEdge[]): Map<string, string> {
  const parent = new Map<string, string>()
  for (const id of ids) parent.set(id, id)
  for (const edge of edges) {
    if (!parent.has(edge.a)) parent.set(edge.a, edge.a)
    if (!parent.has(edge.b)) parent.set(edge.b, edge.b)
    const a = find(parent, edge.a)
    const b = find(parent, edge.b)
    if (a !== b) parent.set(a, b)
  }
  return parent
}

export function find(parent: Map<string, string>, id: string): string {
  let current = id
  while (parent.get(current) !== current) {
    const next = parent.get(current)
    if (!next) return current
    current = next
  }
  let walk = id
  while (walk !== current) {
    const next = parent.get(walk)
    if (!next) break
    parent.set(walk, current)
    walk = next
  }
  return current
}

export function sameNet(parent: Map<string, string>, a: string, b: string): boolean {
  if (!parent.has(a) || !parent.has(b)) return false
  return find(parent, a) === find(parent, b)
}

export function membersOf(parent: Map<string, string>, id: string): string[] {
  if (!parent.has(id)) return []
  const root = find(parent, id)
  const members: string[] = []
  for (const key of parent.keys()) {
    if (find(parent, key) === root) members.push(key)
  }
  return members
}

export function connectedToAny(parent: Map<string, string>, id: string, sources: string[]): boolean {
  return sources.some((source) => sameNet(parent, id, source))
}
