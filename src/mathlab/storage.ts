import { freshSeed } from '../wirelab/rng.ts'
import type { MathLabStats } from './types.ts'

const STORAGE_KEY = 'nec2023.mathlab.v1'

export function emptyMathLabStats(seed = freshSeed()): MathLabStats {
  return {
    sessionsCompleted: 0,
    totalAnswered: 0,
    totalCorrect: 0,
    batchSeed: seed,
    queue: [],
    completedInCycle: 0,
    cyclesCompleted: 0,
    lastScore: null,
    lastTotal: 3,
  }
}

export function loadMathLabStats(storage: Storage): MathLabStats {
  const raw = storage.getItem(STORAGE_KEY)
  if (!raw) return emptyMathLabStats()
  try {
    const parsed = JSON.parse(raw) as Partial<MathLabStats>
    return {
      sessionsCompleted: typeof parsed.sessionsCompleted === 'number' ? parsed.sessionsCompleted : 0,
      totalAnswered: typeof parsed.totalAnswered === 'number' ? parsed.totalAnswered : 0,
      totalCorrect: typeof parsed.totalCorrect === 'number' ? parsed.totalCorrect : 0,
      batchSeed: typeof parsed.batchSeed === 'number' ? parsed.batchSeed : freshSeed(),
      queue: Array.isArray(parsed.queue) ? parsed.queue.filter((x): x is string => typeof x === 'string') : [],
      completedInCycle: typeof parsed.completedInCycle === 'number' ? parsed.completedInCycle : 0,
      cyclesCompleted: typeof parsed.cyclesCompleted === 'number' ? parsed.cyclesCompleted : 0,
      lastScore: typeof parsed.lastScore === 'number' ? parsed.lastScore : null,
      lastTotal: typeof parsed.lastTotal === 'number' ? parsed.lastTotal : 3,
    }
  } catch {
    return emptyMathLabStats()
  }
}

export function saveMathLabStats(storage: Storage, stats: MathLabStats): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(stats))
}
