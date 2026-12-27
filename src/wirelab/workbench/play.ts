import type { DrawnWire, PvcId, ToolMode, WireColor, WorkbenchPlay, WorkbenchScenario } from './types.ts'

export function emptyWorkbenchPlay(kind: WorkbenchScenario['kind']): WorkbenchPlay {
  return {
    tool: kind === 'ats200' ? 'place' : 'wire',
    color: 'black',
    gauge: kind === 'ats200' ? '2/0 Cu' : '14 AWG',
    pendingLugId: null,
    pendingEquipId: null,
    placeChoice: kind === 'ats200' ? 'se-200' : null,
    wires: [],
    atsPlaced: false,
    atsKind: null,
    pvc: [],
    atsMbj: false,
    panelBond: false,
    sw1: 'up',
    sw2: 'up',
    source: 'utility',
    showSchematic: false,
    history: [],
  }
}

export function setTool(play: WorkbenchPlay, tool: ToolMode): WorkbenchPlay {
  return { ...play, tool, pendingLugId: null, pendingEquipId: null }
}

export function setColor(play: WorkbenchPlay, color: WireColor): WorkbenchPlay {
  return { ...play, color, tool: 'wire', pendingLugId: null }
}

export function setGauge(play: WorkbenchPlay, gauge: string): WorkbenchPlay {
  return { ...play, gauge, tool: 'wire' }
}

export function toggleSchematic(play: WorkbenchPlay): WorkbenchPlay {
  return { ...play, showSchematic: !play.showSchematic }
}

export function tapSwitch(play: WorkbenchPlay, which: 'sw1' | 'sw2'): WorkbenchPlay {
  if (which === 'sw1') return { ...play, sw1: play.sw1 === 'up' ? 'down' : 'up' }
  return { ...play, sw2: play.sw2 === 'up' ? 'down' : 'up' }
}

export function setSource(play: WorkbenchPlay, source: WorkbenchPlay['source']): WorkbenchPlay {
  return { ...play, source }
}

export function tapLug(play: WorkbenchPlay, lugId: string): WorkbenchPlay {
  if (play.tool !== 'wire') return play
  if (lugId === 'ats-mbj') {
    return {
      ...play,
      atsMbj: !play.atsMbj,
      pendingLugId: null,
      history: [...play.history, 'mbj'],
    }
  }
  if (lugId === 'panel-mbj') {
    return {
      ...play,
      panelBond: !play.panelBond,
      pendingLugId: null,
      history: [...play.history, 'panel-bond'],
    }
  }
  if (!play.pendingLugId) return { ...play, pendingLugId: lugId }
  if (play.pendingLugId === lugId) return { ...play, pendingLugId: null }
  const a = play.pendingLugId
  const b = lugId
  const filtered = play.wires.filter((entry) => !((entry.a === a && entry.b === b) || (entry.a === b && entry.b === a)))
  const wire: DrawnWire = {
    id: `w-${play.history.length + 1}-${a}-${b}`,
    a,
    b,
    color: play.color,
    gauge: play.gauge,
  }
  return {
    ...play,
    wires: [...filtered, wire],
    pendingLugId: null,
    history: [...play.history, `wire:${wire.id}`],
  }
}

export function removeWire(play: WorkbenchPlay, wireId: string): WorkbenchPlay {
  return {
    ...play,
    wires: play.wires.filter((wire) => wire.id !== wireId),
    pendingLugId: null,
    history: [...play.history, `remove:${wireId}`],
  }
}

export function tapBay(play: WorkbenchPlay): WorkbenchPlay {
  if (play.tool !== 'place' || !play.placeChoice) return play
  return {
    ...play,
    atsPlaced: true,
    atsKind: play.placeChoice,
    pendingEquipId: null,
    history: [...play.history, 'place-ats'],
  }
}

export function setPlaceChoice(play: WorkbenchPlay, choice: 'se-200' | 'non-se'): WorkbenchPlay {
  return { ...play, tool: 'place', placeChoice: choice, pendingEquipId: null }
}

export function tapEquipment(play: WorkbenchPlay, equipId: string): WorkbenchPlay {
  if (play.tool !== 'pvc') return play
  if (!play.atsPlaced) return play
  if (!play.pendingEquipId) return { ...play, pendingEquipId: equipId }
  if (play.pendingEquipId === equipId) return { ...play, pendingEquipId: null }
  const run = pvcPair(play.pendingEquipId, equipId)
  if (!run) return { ...play, pendingEquipId: equipId }
  if (play.pvc.includes(run)) return { ...play, pendingEquipId: null }
  return {
    ...play,
    pvc: [...play.pvc, run],
    pendingEquipId: null,
    history: [...play.history, `pvc:${run}`],
  }
}

export function undoWorkbench(play: WorkbenchPlay): WorkbenchPlay {
  const last = play.history[play.history.length - 1]
  if (!last) return { ...play, pendingLugId: null, pendingEquipId: null }
  const history = play.history.slice(0, -1)
  if (last.startsWith('wire:')) {
    const id = last.slice(5)
    return { ...play, wires: play.wires.filter((wire) => wire.id !== id), pendingLugId: null, history }
  }
  if (last.startsWith('remove:')) {
    return { ...play, history }
  }
  if (last.startsWith('pvc:')) {
    const run = last.slice(4) as PvcId
    return { ...play, pvc: play.pvc.filter((entry) => entry !== run), history }
  }
  if (last === 'place-ats') {
    return { ...play, atsPlaced: false, atsKind: null, pvc: [], history }
  }
  if (last === 'mbj') return { ...play, atsMbj: !play.atsMbj, history }
  if (last === 'panel-bond') return { ...play, panelBond: !play.panelBond, history }
  return { ...play, history }
}

export function clearWorkbench(play: WorkbenchPlay, kind: WorkbenchScenario['kind']): WorkbenchPlay {
  return {
    ...emptyWorkbenchPlay(kind),
    showSchematic: play.showSchematic,
    sw1: play.sw1,
    sw2: play.sw2,
    source: play.source,
  }
}

function pvcPair(a: string, b: string): PvcId | null {
  const pair = [a, b].sort().join(':')
  if (pair === 'ats:meter') return 'meter-ats'
  if (pair === 'ats:panel') return 'ats-panel'
  if (pair === 'ats:generator') return 'ats-gen'
  return null
}
