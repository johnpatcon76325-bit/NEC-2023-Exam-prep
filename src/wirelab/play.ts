import { emptyPlay } from './grade.ts'
import type { PlacementState, PvcRun, Scenario, ToolMode, TrayItem, WireColor } from './types.ts'

export function selectItem(play: PlacementState, itemId: string): PlacementState {
  return { ...play, selectedItemId: itemId, pendingTerminalId: null, pendingPvcFrom: null }
}

export function selectLoad(play: PlacementState, loadId: string): PlacementState {
  return { ...play, selectedLoadId: loadId }
}

export function setTool(play: PlacementState, tool: ToolMode): PlacementState {
  return { ...play, tool, pendingTerminalId: null, pendingPvcFrom: null, selectedItemId: null }
}

export function setColor(play: PlacementState, color: WireColor): PlacementState {
  return { ...play, tool: 'wire', selectedColor: color, pendingTerminalId: null }
}

export function setGauge(play: PlacementState, gauge: string): PlacementState {
  return { ...play, selectedGauge: gauge, tool: play.tool === 'breaker' ? 'wire' : play.tool }
}

export function setBreaker(play: PlacementState, breaker: string): PlacementState {
  return { ...play, tool: 'breaker', selectedBreaker: breaker }
}

export function tapZone(scenario: Scenario, play: PlacementState, zoneId: string): PlacementState {
  const itemId = play.selectedItemId
  if (!itemId) return play
  const item = scenario.tray.find((entry) => entry.id === itemId)
  const zone = scenario.zones.find((entry) => entry.id === zoneId)
  if (!item || item.group !== 'equipment' || !zone) return play
  return {
    ...play,
    placements: { ...play.placements, [zoneId]: itemId },
    selectedItemId: null,
    history: [...play.history, `zone:${zoneId}`],
  }
}

export function tapTarget(scenario: Scenario, play: PlacementState, targetId: string): PlacementState {
  return tapZone(scenario, play, targetId)
}

export function tapPvcDevice(scenario: Scenario, play: PlacementState, deviceId: string): PlacementState {
  const itemId = play.selectedItemId
  const item = scenario.tray.find((entry) => entry.id === itemId)
  if (!item || item.group !== 'pvc') return play
  if (!play.pendingPvcFrom) return { ...play, pendingPvcFrom: deviceId }
  if (play.pendingPvcFrom === deviceId) return { ...play, pendingPvcFrom: null }
  const run: PvcRun = {
    id: `pvc-${play.pvcRuns.length + 1}`,
    kind: item.id,
    from: play.pendingPvcFrom,
    to: deviceId,
  }
  return {
    ...play,
    pvcRuns: [...play.pvcRuns.filter((entry) => !sameRun(entry, run)), run],
    pendingPvcFrom: null,
    history: [...play.history, `pvc:${run.id}`],
  }
}

export function tapTerminal(play: PlacementState, terminalId: string): PlacementState {
  if (play.simulating) return play
  if (play.tool === 'bond') {
    return {
      ...play,
      bonds: { ...play.bonds, [terminalId]: play.selectedItemId ?? 'mbj' },
      history: [...play.history, `bond:${terminalId}`],
    }
  }
  if (play.tool !== 'wire') return play
  if (!play.pendingTerminalId) return { ...play, pendingTerminalId: terminalId }
  if (play.pendingTerminalId === terminalId) return { ...play, pendingTerminalId: null }
  const wire = {
    id: `wire-${play.wires.length + 1}`,
    color: play.selectedColor,
    gauge: play.selectedGauge,
    a: play.pendingTerminalId,
    b: terminalId,
  }
  return {
    ...play,
    wires: [...play.wires, wire],
    pendingTerminalId: null,
    history: [...play.history, `wire:${wire.id}`],
  }
}

export function tapBreaker(play: PlacementState, loadId: string): PlacementState {
  if (!play.selectedBreaker) return { ...play, selectedLoadId: loadId }
  const current = play.assignments[loadId] ?? {}
  return {
    ...play,
    selectedLoadId: loadId,
    assignments: {
      ...play.assignments,
      [loadId]: { ...current, breaker: play.selectedBreaker, gauge: current.gauge ?? play.selectedGauge },
    },
    history: [...play.history, `assign:${loadId}`],
  }
}

export function tapAssign(play: PlacementState, item: TrayItem): PlacementState {
  if (item.group === 'gauge') {
    const loadId = play.selectedLoadId
    const next = setGauge(play, item.label)
    if (!loadId) return next
    const current = play.assignments[loadId] ?? {}
    return {
      ...next,
      assignments: { ...play.assignments, [loadId]: { ...current, gauge: item.label } },
      history: [...play.history, `assign:${loadId}`],
    }
  }
  if (item.group === 'breaker') return setBreaker(play, item.label)
  return selectItem(play, item.id)
}

export function removeWire(play: PlacementState, wireId: string): PlacementState {
  return {
    ...play,
    wires: play.wires.filter((wire) => wire.id !== wireId),
    history: [...play.history, `remove:${wireId}`],
  }
}

export function toggleSwitch(play: PlacementState, switchId: string): PlacementState {
  return { ...play, switchOn: { ...play.switchOn, [switchId]: !play.switchOn[switchId] } }
}

export function setUtility(play: PlacementState, utilityOn: boolean): PlacementState {
  return { ...play, utilityOn, generatorOn: utilityOn ? play.generatorOn : true }
}

export function enterSimulate(play: PlacementState): PlacementState {
  return { ...play, simulating: true, pendingTerminalId: null, pendingPvcFrom: null }
}

export function exitSimulate(play: PlacementState): PlacementState {
  return { ...play, simulating: false }
}

export function undoPlay(play: PlacementState): PlacementState {
  const last = play.history[play.history.length - 1]
  if (!last) return { ...play, selectedItemId: null, pendingTerminalId: null, pendingPvcFrom: null }
  const history = play.history.slice(0, -1)
  if (last.startsWith('wire:')) return { ...play, wires: play.wires.slice(0, -1), pendingTerminalId: null, history }
  if (last.startsWith('pvc:')) return { ...play, pvcRuns: play.pvcRuns.slice(0, -1), pendingPvcFrom: null, history }
  if (last.startsWith('bond:')) {
    const targetId = last.slice('bond:'.length)
    const bonds = { ...play.bonds }
    delete bonds[targetId]
    return { ...play, bonds, history }
  }
  if (last.startsWith('assign:')) {
    const loadId = last.slice('assign:'.length)
    const assignments = { ...play.assignments }
    delete assignments[loadId]
    return { ...play, assignments, history }
  }
  if (last.startsWith('zone:') || last.startsWith('target:')) {
    const targetId = last.slice(last.indexOf(':') + 1)
    const placements = { ...play.placements }
    delete placements[targetId]
    return { ...play, placements, selectedItemId: null, history }
  }
  return { ...play, history }
}

export function clearPlay(play: PlacementState): PlacementState {
  return {
    ...emptyPlay(),
    selectedColor: play.selectedColor,
    selectedGauge: play.selectedGauge,
    switchOn: play.switchOn,
    utilityOn: play.utilityOn,
    generatorOn: play.generatorOn,
  }
}

export function clearStep(scenario: Scenario, play: PlacementState, stage: number): PlacementState {
  void scenario
  void stage
  return clearPlay(play)
}

export function currentStage(scenario: Scenario, play: PlacementState): number {
  if (!scenario.needsPlace && !scenario.needsPvc) return 1
  if (scenario.needsPlace) {
    const zonesFilled = scenario.checks
      .filter((check) => check.kind === 'place')
      .every((check) => check.kind === 'place' && play.placements[check.targetId])
    if (!zonesFilled) return 1
  }
  if (scenario.needsPvc) {
    const pvcFilled = scenario.checks.filter((check) => check.kind === 'pvc').length <= play.pvcRuns.length
    if (!pvcFilled) return scenario.needsPlace ? 2 : 1
  }
  return scenario.stages.length
}

function sameRun(a: PvcRun, b: PvcRun): boolean {
  return (a.from === b.from && a.to === b.to) || (a.from === b.to && a.to === b.from)
}
