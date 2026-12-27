import type { WireLabHistoryEntry, WireLabMiss, WireLabStats } from './types.ts'

export const WIRELAB_STORAGE_KEY = 'nec2023-wirelab-v1'

export function emptyWireLabStats(): WireLabStats {
  return {
    sessionsCompleted: 0,
    scenariosPassed: 0,
    scenariosAttempted: 0,
    lastScore: null,
    lastTotal: null,
    history: [],
  }
}

export function loadWireLabStats(storage: Pick<Storage, 'getItem'>): WireLabStats {
  try {
    const raw = storage.getItem(WIRELAB_STORAGE_KEY)
    if (!raw) return emptyWireLabStats()
    const parsed = JSON.parse(raw) as Partial<WireLabStats>
    return {
      sessionsCompleted: numberOr(parsed.sessionsCompleted, 0),
      scenariosPassed: numberOr(parsed.scenariosPassed, 0),
      scenariosAttempted: numberOr(parsed.scenariosAttempted, 0),
      lastScore: typeof parsed.lastScore === 'number' ? parsed.lastScore : null,
      lastTotal: typeof parsed.lastTotal === 'number' ? parsed.lastTotal : null,
      history: historyOf(parsed.history),
    }
  } catch {
    return emptyWireLabStats()
  }
}

export function saveWireLabStats(storage: Pick<Storage, 'setItem'>, stats: WireLabStats): void {
  storage.setItem(WIRELAB_STORAGE_KEY, JSON.stringify(stats))
}

export function recordWireLabSession(
  stats: WireLabStats,
  entry: WireLabHistoryEntry,
  passedCount: number,
): WireLabStats {
  return {
    sessionsCompleted: stats.sessionsCompleted + 1,
    scenariosPassed: stats.scenariosPassed + passedCount,
    scenariosAttempted: stats.scenariosAttempted + entry.total,
    lastScore: entry.score,
    lastTotal: entry.total,
    history: [entry, ...stats.history].slice(0, 20),
  }
}

function numberOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function historyOf(value: unknown): WireLabHistoryEntry[] {
  if (!Array.isArray(value)) return []
  const entries: WireLabHistoryEntry[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const raw = item as Partial<WireLabHistoryEntry>
    if (typeof raw.id !== 'string' || typeof raw.completedOn !== 'string') continue
    if (typeof raw.score !== 'number' || typeof raw.total !== 'number' || typeof raw.seed !== 'number') continue
    entries.push({
      id: raw.id,
      completedOn: raw.completedOn,
      score: raw.score,
      total: raw.total,
      seed: raw.seed,
      missed: missesOf(raw.missed),
    })
  }
  return entries
}

function missesOf(value: unknown): WireLabMiss[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const raw = item as Partial<WireLabMiss>
    if (typeof raw.scenarioTitle !== 'string' || typeof raw.title !== 'string') return []
    if (typeof raw.citation !== 'string' || typeof raw.explanation !== 'string') return []
    return [
      {
        scenarioTitle: raw.scenarioTitle,
        title: raw.title,
        citation: raw.citation,
        explanation: raw.explanation,
      },
    ]
  })
}
