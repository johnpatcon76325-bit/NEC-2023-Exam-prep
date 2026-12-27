import { emptyPlay } from './grade.ts'
import type { PlacementState, Scenario, TrayItem } from './types.ts'

export function selectItem(play: PlacementState, itemId: string): PlacementState {
  return { ...play, selectedItemId: itemId, pendingTerminalId: null }
}

export function selectLoad(play: PlacementState, loadId: string): PlacementState {
  return { ...play, selectedLoadId: loadId }
}

export function tapTarget(scenario: Scenario, play: PlacementState, targetId: string): PlacementState {
  const itemId = play.selectedItemId
  if (!itemId) return play
  const item = scenario.tray.find((entry) => entry.id === itemId)
  if (!item) return play
  const target = scenario.targets.find((entry) => entry.id === targetId)
  if (!target) return play

  const history = [...play.history, `target:${targetId}`]
  if (item.group === 'bond' || targetId.startsWith('bond-')) {
    return {
      ...play,
      bonds: { ...play.bonds, [targetId]: itemId },
      selectedItemId: null,
      history,
    }
  }
  return {
    ...play,
    placements: { ...play.placements, [targetId]: itemId },
    selectedItemId: null,
    history,
  }
}

export function tapTerminal(play: PlacementState, terminalId: string): PlacementState {
  const conductorId = play.selectedItemId
  if (!conductorId) return play
  if (!play.pendingTerminalId) {
    return { ...play, pendingTerminalId: terminalId }
  }
  if (play.pendingTerminalId === terminalId) {
    return { ...play, pendingTerminalId: null }
  }
  return {
    ...play,
    links: [...play.links, { conductorId, a: play.pendingTerminalId, b: terminalId }],
    pendingTerminalId: null,
    history: [...play.history, `link:${play.links.length}`],
  }
}

export function tapAssign(play: PlacementState, item: TrayItem): PlacementState {
  const loadId = play.selectedLoadId
  if (!loadId) return { ...play, selectedItemId: item.id }
  const current = play.assignments[loadId] ?? {}
  const next =
    item.group === 'gauge'
      ? { ...current, gauge: item.label }
      : item.group === 'breaker'
        ? { ...current, breaker: item.label }
        : current
  return {
    ...play,
    assignments: { ...play.assignments, [loadId]: next },
    selectedItemId: item.id,
    history: [...play.history, `assign:${loadId}`],
  }
}

export function undoPlay(play: PlacementState): PlacementState {
  const last = play.history[play.history.length - 1]
  if (!last) {
    return { ...play, selectedItemId: null, pendingTerminalId: null }
  }
  const history = play.history.slice(0, -1)
  if (last.startsWith('link:')) {
    return { ...play, links: play.links.slice(0, -1), pendingTerminalId: null, history }
  }
  if (last.startsWith('assign:')) {
    const loadId = last.slice('assign:'.length)
    const assignments = { ...play.assignments }
    delete assignments[loadId]
    return { ...play, assignments, history }
  }
  const targetId = last.slice('target:'.length)
  const placements = { ...play.placements }
  const bonds = { ...play.bonds }
  delete placements[targetId]
  delete bonds[targetId]
  return { ...play, placements, bonds, selectedItemId: null, history }
}

export function clearStep(scenario: Scenario, play: PlacementState, stage: number): PlacementState {
  if (scenario.mode === 'connect') {
    return { ...emptyPlay(), selectedLoadId: play.selectedLoadId }
  }
  if (scenario.mode === 'assign') {
    return { ...emptyPlay() }
  }
  const stageTargets = new Set(scenario.targets.filter((target) => target.stage === stage).map((target) => target.id))
  const placements = { ...play.placements }
  const bonds = { ...play.bonds }
  for (const id of stageTargets) {
    delete placements[id]
    delete bonds[id]
  }
  return {
    ...play,
    placements,
    bonds,
    selectedItemId: null,
    pendingTerminalId: null,
    history: play.history.filter((entry) => !entry.startsWith('target:') || !stageTargets.has(entry.slice(7))),
  }
}

export function currentStage(scenario: Scenario, play: PlacementState): number {
  if (scenario.stages.length <= 1) return 1
  const required = new Set(
    scenario.checks.flatMap((check) => ('targetId' in check ? [check.targetId] : [])),
  )
  for (let stage = 1; stage <= scenario.stages.length; stage += 1) {
    const needed = scenario.targets.filter((target) => target.stage === stage && required.has(target.id))
    const filled = needed.every((target) => play.placements[target.id] || play.bonds[target.id])
    if (!filled) return stage
  }
  return scenario.stages.length
}
