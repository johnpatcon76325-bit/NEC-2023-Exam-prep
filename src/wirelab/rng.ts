export type Rng = () => number

/** Mulberry32. Same seed always yields the same Wire Lab session. */
export function createRng(seed: number): Rng {
  let state = seed >>> 0
  return () => {
    state += 0x6d2b79f5
    let next = Math.imul(state ^ (state >>> 15), 1 | state)
    next ^= next + Math.imul(next ^ (next >>> 7), 61 | next)
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296
  }
}

export function pick<T>(rng: Rng, items: readonly T[]): T {
  if (items.length === 0) throw new Error('Cannot pick from an empty list')
  const index = Math.floor(rng() * items.length)
  return items[Math.min(index, items.length - 1)] as T
}

export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const copy = items.slice()
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(rng() * (index + 1))
    const current = copy[index] as T
    copy[index] = copy[swap] as T
    copy[swap] = current
  }
  return copy
}

export function chance(rng: Rng, probability = 0.5): boolean {
  return rng() < probability
}

export function freshSeed(): number {
  return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0
}
