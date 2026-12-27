import type {
  Device,
  LaidOutScenario,
  MountZone,
  Orientation,
  PlacementState,
  PvcPort,
  Scenario,
  Terminal,
} from './types.ts'

const PORTRAIT = { width: 400, height: 720 }
const LANDSCAPE = { width: 760, height: 420 }

export function canvasSize(orientation: Orientation): { width: number; height: number } {
  return orientation === 'landscape' ? LANDSCAPE : PORTRAIT
}

export function layoutScenario(
  scenario: Scenario,
  play: PlacementState,
  orientation: Orientation,
): LaidOutScenario {
  const size = canvasSize(orientation)
  if (scenario.kind === 'threeWay') return layoutThreeWay(scenario, play, orientation, size)
  if (scenario.kind === 'gaugeMatch') return layoutGauge(scenario, play, orientation, size)
  if (scenario.kind === 'service400') return layout400(scenario, play, orientation, size)
  if (scenario.kind === 'meterGround') return layoutMeter(scenario, play, orientation, size)
  return layoutAts200(scenario, play, orientation, size)
}

function layoutAts200(
  scenario: Scenario,
  play: PlacementState,
  orientation: Orientation,
  size: { width: number; height: number },
): LaidOutScenario {
  const meterSide = scenario.layout.meterSide === 'right' ? 'right' : 'left'
  const panelSide = scenario.layout.panelSide === 'right' ? 'right' : 'left'
  const stacked = meterSide === panelSide
  const landscape = orientation === 'landscape'
  const meter = rect(meterSide === 'left' ? 14 : landscape ? 592 : 232, 28, 154, 148)
  const panel = rect(
    panelSide === 'left' ? 14 : landscape ? 592 : 232,
    landscape ? 236 : 430,
    154,
    176,
  )
  const atsZone = stacked
    ? rect(meterSide === 'left' ? 14 : landscape ? 592 : 232, landscape ? 188 : 214, 154, 168)
    : rect(landscape ? 292 : 122, landscape ? 118 : 214, 156, 176)
  const decoy = stacked
    ? rect(meterSide === 'left' ? (landscape ? 292 : 232) : 14, landscape ? 28 : 400, 154, 110)
    : rect(panelSide === 'left' ? (landscape ? 292 : 232) : 14, landscape ? 250 : 400, 154, 110)
  const gen = rect(
    meterSide === 'left' ? (landscape ? 292 : 232) : 14,
    landscape ? 250 : 250,
    154,
    110,
  )
  const rods = rect(16, landscape ? 368 : 640, 110, 56)
  const ufer = rect(landscape ? 630 : 274, landscape ? 368 : 640, 110, 56)

  const devices: Device[] = [
    device('meter', 'meter', 'Meter', meter, true),
    device('panel', 'panel200', '200A panel', panel, true, { place: scenario.layout.panelPlace ?? 'exterior' }),
    device('gen', 'generator', 'Generator', gen, true),
  ]
  if (scenario.layout.electrodes !== 'ufer') devices.push(device('rods', 'rods', 'Ground rods', rods, true))
  if (scenario.layout.electrodes !== 'rods') devices.push(device('ufer', 'ufer', 'Ufer', ufer, true))

  const zones: MountZone[] = [
    zone('bay-ats', 'ATS wall mount', atsZone, ['ats-se-200', 'ats-nonse', 'ats-100']),
    zone('bay-decoy', 'Wrong bay', decoy, ['ats-se-200', 'ats-nonse', 'ats-100']),
  ]

  placeOnZone(devices, zones, play, 'bay-ats', 'ats', 'ATS')
  placeOnZone(devices, zones, play, 'bay-decoy', 'ats', 'ATS')

  const terminals: Terminal[] = [
    ...meterTerminals('meter', meter, false),
    ...panelTerminals('panel', panel),
    ...genTerminals('gen', gen),
  ]
  const ats = devices.find((entry) => entry.id === 'ats-bay-ats' || entry.zoneId === 'bay-ats')
  if (ats) terminals.push(...atsTerminals(ats.id, ats))
  if (scenario.layout.electrodes !== 'ufer') terminals.push(term('gec-rod', 'rods', 'Rod clamp', rods.x + 55, rods.y + 18, 'green', 'GEC'))
  if (scenario.layout.electrodes !== 'rods') terminals.push(term('gec-ufer', 'ufer', 'Ufer clamp', ufer.x + 55, ufer.y + 18, 'green', 'GEC'))

  const ports: PvcPort[] = [
    port('meter-out', 'meter', meter.x + meter.w / 2, meter.y + meter.h),
    port('panel-in', 'panel', panel.x + panel.w / 2, panel.y),
    port('gen-in', 'gen', gen.x + gen.w / 2, gen.y),
  ]
  if (ats) {
    ports.push(port('ats-util', ats.id, ats.x + ats.w / 2, ats.y))
    ports.push(port('ats-load', ats.id, ats.x + ats.w / 2, ats.y + ats.h))
    ports.push(port('ats-gen', ats.id, meterSide === 'left' ? ats.x + ats.w : ats.x, ats.y + ats.h / 2))
  }

  return { ...size, devices, zones, terminals, ports }
}

function layout400(
  scenario: Scenario,
  play: PlacementState,
  orientation: Orientation,
  size: { width: number; height: number },
): LaidOutScenario {
  const landscape = orientation === 'landscape'
  const meterSide = scenario.layout.meterSide === 'right' ? 'right' : 'left'
  const meter = rect(meterSide === 'left' ? 18 : landscape ? 560 : 228, 24, 172, 150)
  const left = rect(18, landscape ? 200 : 220, 168, 168)
  const right = rect(landscape ? 574 : 214, landscape ? 200 : 220, 168, 168)
  const gen = rect(landscape ? 300 : 124, landscape ? 250 : 430, 152, 108)
  const rods = rect(16, landscape ? 360 : 640, 110, 56)
  const ufer = rect(landscape ? 630 : 274, landscape ? 360 : 640, 110, 56)

  const devices: Device[] = [
    device('meter', 'meter320', '400A Class 320', meter, true, { lugs: 'dual' }),
    device('gen', 'generator', 'Generator', gen, true),
  ]
  if (scenario.layout.electrodes !== 'ufer') devices.push(device('rods', 'rods', 'Ground rods', rods, true))
  if (scenario.layout.electrodes !== 'rods') devices.push(device('ufer', 'ufer', 'Ufer', ufer, true))

  const zones: MountZone[] = [
    zone('bay-left', 'Left service bay', left, ['ats-200', 'ats-200-b', 'disc-200', 'ats-100']),
    zone('bay-right', 'Right service bay', right, ['ats-200', 'ats-200-b', 'disc-200', 'ats-100']),
  ]
  placeOnZone(devices, zones, play, 'bay-left', play.placements['bay-left'] === 'disc-200' ? 'disconnect' : 'ats', 'Left')
  placeOnZone(devices, zones, play, 'bay-right', play.placements['bay-right'] === 'disc-200' ? 'disconnect' : 'ats', 'Right')

  const terminals: Terminal[] = [
    ...meterTerminals('meter', meter, true),
    ...genTerminals('gen', gen),
  ]
  for (const id of ['bay-left', 'bay-right'] as const) {
    const placed = devices.find((entry) => entry.zoneId === id)
    if (placed) terminals.push(...atsTerminals(placed.id, placed))
  }
  if (scenario.layout.electrodes !== 'ufer') terminals.push(term('gec-rod', 'rods', 'Rod clamp', rods.x + 55, rods.y + 18, 'green', 'GEC'))
  if (scenario.layout.electrodes !== 'rods') terminals.push(term('gec-ufer', 'ufer', 'Ufer clamp', ufer.x + 55, ufer.y + 18, 'green', 'GEC'))

  const ports: PvcPort[] = [
    port('meter-left', 'meter', meter.x + 40, meter.y + meter.h),
    port('meter-right', 'meter', meter.x + meter.w - 40, meter.y + meter.h),
    port('gen-in', 'gen', gen.x + gen.w / 2, gen.y),
  ]
  const leftDev = devices.find((entry) => entry.zoneId === 'bay-left')
  const rightDev = devices.find((entry) => entry.zoneId === 'bay-right')
  if (leftDev) ports.push(port('left-in', leftDev.id, leftDev.x + leftDev.w / 2, leftDev.y))
  if (rightDev) ports.push(port('right-in', rightDev.id, rightDev.x + rightDev.w / 2, rightDev.y))

  return { ...size, devices, zones, terminals, ports }
}

function layoutThreeWay(
  scenario: Scenario,
  _play: PlacementState,
  orientation: Orientation,
  size: { width: number; height: number },
): LaidOutScenario {
  const order = (scenario.layout.order ?? 'sw1-light-sw2-outlet').split('-')
  const landscape = orientation === 'landscape'
  const slots = landscape
    ? [rect(12, 28, 176, 250), rect(200, 28, 176, 250), rect(388, 28, 176, 250), rect(576, 28, 176, 250)]
    : [rect(12, 24, 180, 250), rect(208, 24, 180, 250), rect(12, 292, 180, 250), rect(208, 292, 180, 250)]

  const devices: Device[] = order.map((name, index) => {
    const box = slots[index] ?? slots[0]!
    if (name === 'light') return device('light', 'light', 'Light', box, true, { finish: scenario.layout.finish ?? 'brass' })
    if (name === 'outlet') return device('outlet', 'outlet', 'Outlet', box, true)
    return device(name, 'switch', name === 'sw1' ? 'Switch 1' : 'Switch 2', box, true, { role: '3-way' })
  })
  devices.push(device('source', 'source', 'Power', rect(16, landscape ? 300 : 560, landscape ? 728 : 368, 72), true))

  const terminals: Terminal[] = []
  for (const entry of devices) {
    if (entry.kind === 'switch') terminals.push(...switchTerminals(entry.id, entry))
    if (entry.kind === 'light') {
      terminals.push(term('lt-hot', 'light', 'Light brass', entry.x + 48, entry.y + 196, 'brass', 'HOT'))
      terminals.push(term('lt-neu', 'light', 'Light silver', entry.x + 132, entry.y + 196, 'silver', 'N'))
      terminals.push(term('lt-gnd', 'light', 'Light ground', entry.x + 90, entry.y + 228, 'green', 'G'))
    }
    if (entry.kind === 'outlet') {
      terminals.push(term('out-hot', 'outlet', 'Outlet brass', entry.x + 48, entry.y + 196, 'brass', 'HOT'))
      terminals.push(term('out-neu', 'outlet', 'Outlet silver', entry.x + 132, entry.y + 196, 'silver', 'N'))
      terminals.push(term('out-gnd', 'outlet', 'Outlet ground', entry.x + 90, entry.y + 228, 'green', 'G'))
    }
  }
  const source = devices.find((entry) => entry.id === 'source')!
  terminals.push(term('pwr-hot', 'source', 'Power hot', source.x + 48, source.y + 40, 'black', 'HOT'))
  terminals.push(term('pwr-neu', 'source', 'Power neutral', source.x + source.w / 2, source.y + 40, 'silver', 'N'))
  terminals.push(term('pwr-gnd', 'source', 'Power ground', source.x + source.w - 48, source.y + 40, 'green', 'G'))

  return { ...size, devices, zones: [], terminals, ports: [] }
}

function layoutGauge(
  scenario: Scenario,
  _play: PlacementState,
  orientation: Orientation,
  size: { width: number; height: number },
): LaidOutScenario {
  const landscape = orientation === 'landscape'
  const panel = rect(landscape ? 16 : 70, 20, landscape ? 220 : 260, landscape ? 380 : 320)
  const devices: Device[] = [device('panel', 'panel200', '200A panel', panel, true, { branches: String(scenario.loads.length) })]
  const terminals: Terminal[] = [
    term('panel-main-l1', 'panel', 'Main L1', panel.x + 48, panel.y + 42, 'lug', 'L1'),
    term('panel-main-l2', 'panel', 'Main L2', panel.x + panel.w - 48, panel.y + 42, 'lug', 'L2'),
    term('panel-n-bar', 'panel', 'Neutral bar', panel.x + 40, panel.y + panel.h - 36, 'silver', 'N'),
    term('panel-g-bar', 'panel', 'Ground bar', panel.x + panel.w - 40, panel.y + panel.h - 36, 'green', 'G'),
  ]

  scenario.loads.forEach((load, index) => {
    const col = landscape ? 0 : index % 2
    const row = landscape ? index : Math.floor(index / 2)
    const box = landscape
      ? rect(260 + (index % 3) * 164, 20 + Math.floor(index / 3) * 190, 152, 170)
      : rect(16 + col * 192, 360 + row * 140, 176, 128)
    devices.push(device(load.deviceId, 'appliance', load.name, box, true, { art: load.art, amps: String(load.amps) }))
    const breakerY = panel.y + 78 + index * 28
    terminals.push(term(`brk-${load.id}`, 'panel', `${load.name} breaker`, panel.x + panel.w - 36, breakerY, 'lug', 'BRK'))
    terminals.push(term(`app-${load.id}-hot`, load.deviceId, `${load.name} hot`, box.x + 40, box.y + box.h - 28, 'brass', 'HOT'))
    terminals.push(term(`app-${load.id}-n`, load.deviceId, `${load.name} neutral`, box.x + box.w - 40, box.y + box.h - 28, 'silver', 'N'))
    terminals.push(term(`app-${load.id}-g`, load.deviceId, `${load.name} ground`, box.x + box.w / 2, box.y + box.h - 28, 'green', 'G'))
  })

  return { width: size.width, height: landscape ? size.height : 800, devices, zones: [], terminals, ports: [] }
}

function layoutMeter(
  scenario: Scenario,
  _play: PlacementState,
  orientation: Orientation,
  size: { width: number; height: number },
): LaidOutScenario {
  const landscape = orientation === 'landscape'
  const side = scenario.layout.side === 'right' ? 'right' : 'left'
  const combo = scenario.layout.style === 'combo'
  const overhead = scenario.layout.supply === 'overhead'
  const meter = rect(side === 'left' ? 18 : landscape ? 568 : 228, overhead ? 88 : 48, 154, combo ? 188 : 150)
  const panel = rect(side === 'left' ? (landscape ? 300 : 228) : 18, landscape ? 80 : 280, 154, 176)
  const mast = rect(meter.x + 52, 8, 48, 78)
  const lateral = rect(meter.x, landscape ? 360 : 620, 154, 40)
  const rods = rect(16, landscape ? 360 : 640, 110, 56)
  const ufer = rect(landscape ? 630 : 274, landscape ? 360 : 640, 110, 56)
  const house = rect(landscape ? 500 : 140, landscape ? 250 : 500, 120, 80)

  const devices: Device[] = [
    overhead ? device('mast', 'mast', 'Mast', mast, true) : device('lat', 'lateral', 'Lateral', lateral, true),
    device('meter', combo ? 'meterMain' : 'meter', combo ? 'Meter-main' : 'Meter', meter, true),
  ]
  if (combo) devices.push(device('house', 'house', 'House', house, true))
  else devices.push(device('panel', 'panel200', 'Indoor panel', panel, true))
  if (scenario.layout.electrodes !== 'ufer') devices.push(device('rods', 'rods', 'Ground rods', rods, true))
  if (scenario.layout.electrodes !== 'rods') devices.push(device('ufer', 'ufer', 'Ufer', ufer, true))

  const terminals: Terminal[] = [
    ...meterTerminals('meter', meter, false),
    term('util-l1', overhead ? 'mast' : 'lat', 'Utility L1', overhead ? mast.x + 10 : lateral.x + 24, overhead ? mast.y + 16 : lateral.y + 20, 'lug', 'L1'),
    term('util-l2', overhead ? 'mast' : 'lat', 'Utility L2', overhead ? mast.x + 38 : lateral.x + 78, overhead ? mast.y + 16 : lateral.y + 20, 'lug', 'L2'),
    term('util-n', overhead ? 'mast' : 'lat', 'Utility N', overhead ? mast.x + 24 : lateral.x + 130, overhead ? mast.y + 40 : lateral.y + 20, 'silver', 'N'),
  ]
  if (!combo) terminals.push(...panelTerminals('panel', panel))
  if (combo) {
    terminals.push(term('meter-mbj', 'meter', 'MBJ screw', meter.x + 36, meter.y + meter.h - 52, 'bond', 'MBJ'))
    terminals.push(term('meter-g-bar', 'meter', 'Ground bar', meter.x + meter.w - 36, meter.y + meter.h - 52, 'green', 'G'))
  }
  if (scenario.layout.electrodes !== 'ufer') terminals.push(term('gec-rod', 'rods', 'Rod clamp', rods.x + 55, rods.y + 18, 'green', 'GEC'))
  if (scenario.layout.electrodes !== 'rods') terminals.push(term('gec-ufer', 'ufer', 'Ufer clamp', ufer.x + 55, ufer.y + 18, 'green', 'GEC'))

  const ports: PvcPort[] = [
    port('meter-line', 'meter', meter.x + meter.w / 2, overhead ? meter.y : meter.y + meter.h),
    port(overhead ? 'mast-out' : 'lat-out', overhead ? 'mast' : 'lat', overhead ? mast.x + 24 : lateral.x + 77, overhead ? mast.y + mast.h : lateral.y),
  ]
  if (!combo) {
    ports.push(port('meter-load', 'meter', meter.x + meter.w / 2, meter.y + meter.h))
    ports.push(port('panel-in', 'panel', panel.x + panel.w / 2, panel.y))
  }

  return { ...size, devices, zones: [], terminals, ports }
}

function meterTerminals(deviceId: string, box: { x: number; y: number; w: number; h: number }, dual: boolean): Terminal[] {
  const terminals: Terminal[] = [
    term(`${deviceId}-line-l1`, deviceId, 'LINE L1', box.x + 36, box.y + 28, 'lug', 'L1'),
    term(`${deviceId}-line-l2`, deviceId, 'LINE L2', box.x + box.w - 36, box.y + 28, 'lug', 'L2'),
    term(`${deviceId}-line-n`, deviceId, 'LINE N', box.x + box.w / 2, box.y + 28, 'silver', 'N'),
    term(`${deviceId}-load-l1`, deviceId, 'LOAD L1', box.x + 36, box.y + box.h - 28, 'lug', 'L1'),
    term(`${deviceId}-load-l2`, deviceId, 'LOAD L2', box.x + box.w - 36, box.y + box.h - 28, 'lug', 'L2'),
    term(`${deviceId}-load-n`, deviceId, 'LOAD N', box.x + box.w / 2, box.y + box.h - 28, 'silver', 'N'),
    term(`${deviceId}-gnd`, deviceId, 'Meter ground', box.x + box.w - 22, box.y + box.h / 2, 'green', 'G'),
  ]
  if (dual) {
    terminals.push(term(`${deviceId}-load-b-l1`, deviceId, 'LOAD B L1', box.x + 36, box.y + box.h - 52, 'lug', 'L1'))
    terminals.push(term(`${deviceId}-load-b-l2`, deviceId, 'LOAD B L2', box.x + box.w - 36, box.y + box.h - 52, 'lug', 'L2'))
    terminals.push(term(`${deviceId}-load-b-n`, deviceId, 'LOAD B N', box.x + box.w / 2, box.y + box.h - 52, 'silver', 'N'))
  }
  return terminals
}

function atsTerminals(deviceId: string, box: { x: number; y: number; w: number; h: number }): Terminal[] {
  return [
    term(`${deviceId}-util-l1`, deviceId, 'Utility L1', box.x + 32, box.y + 30, 'lug', 'L1'),
    term(`${deviceId}-util-l2`, deviceId, 'Utility L2', box.x + box.w - 32, box.y + 30, 'lug', 'L2'),
    term(`${deviceId}-util-n`, deviceId, 'Utility N', box.x + box.w / 2, box.y + 30, 'silver', 'N'),
    term(`${deviceId}-gen-l1`, deviceId, 'Generator L1', box.x + 32, box.y + 62, 'lug', 'L1'),
    term(`${deviceId}-gen-l2`, deviceId, 'Generator L2', box.x + box.w - 32, box.y + 62, 'lug', 'L2'),
    term(`${deviceId}-gen-n`, deviceId, 'Generator N', box.x + box.w / 2, box.y + 62, 'silver', 'N'),
    term(`${deviceId}-load-l1`, deviceId, 'Load L1', box.x + 32, box.y + 94, 'lug', 'L1'),
    term(`${deviceId}-load-l2`, deviceId, 'Load L2', box.x + box.w - 32, box.y + 94, 'lug', 'L2'),
    term(`${deviceId}-load-n`, deviceId, 'Load N', box.x + box.w / 2, box.y + 94, 'silver', 'N'),
    term(`${deviceId}-n-bar`, deviceId, 'Neutral bar', box.x + 36, box.y + box.h - 28, 'silver', 'N'),
    term(`${deviceId}-g-bar`, deviceId, 'Ground bar', box.x + box.w - 36, box.y + box.h - 28, 'green', 'G'),
    term(`${deviceId}-mbj`, deviceId, 'MBJ screw', box.x + box.w / 2, box.y + box.h - 28, 'bond', 'MBJ'),
  ]
}

function panelTerminals(deviceId: string, box: { x: number; y: number; w: number; h: number }): Terminal[] {
  return [
    term(`${deviceId}-main-l1`, deviceId, 'Main L1', box.x + 36, box.y + 32, 'lug', 'L1'),
    term(`${deviceId}-main-l2`, deviceId, 'Main L2', box.x + box.w - 36, box.y + 32, 'lug', 'L2'),
    term(`${deviceId}-main-n`, deviceId, 'Main N', box.x + box.w / 2, box.y + 32, 'silver', 'N'),
    term(`${deviceId}-n-bar`, deviceId, 'Neutral bar', box.x + 36, box.y + box.h - 28, 'silver', 'N'),
    term(`${deviceId}-g-bar`, deviceId, 'Ground bar', box.x + box.w - 36, box.y + box.h - 28, 'green', 'G'),
    term(`${deviceId}-mbj`, deviceId, 'MBJ screw', box.x + box.w / 2, box.y + box.h - 28, 'bond', 'MBJ'),
  ]
}

function genTerminals(deviceId: string, box: { x: number; y: number; w: number; h: number }): Terminal[] {
  return [
    term(`${deviceId}-l1`, deviceId, 'Gen L1', box.x + 32, box.y + box.h - 28, 'lug', 'L1'),
    term(`${deviceId}-l2`, deviceId, 'Gen L2', box.x + box.w - 32, box.y + box.h - 28, 'lug', 'L2'),
    term(`${deviceId}-n`, deviceId, 'Gen N', box.x + box.w / 2, box.y + box.h - 28, 'silver', 'N'),
    term(`${deviceId}-g`, deviceId, 'Gen G', box.x + box.w / 2, box.y + 28, 'green', 'G'),
  ]
}

function switchTerminals(prefix: string, box: { x: number; y: number; w: number; h: number }): Terminal[] {
  return [
    term(`${prefix}-com`, prefix, `${prefix} Common`, box.x + box.w / 2, box.y + 168, 'black', 'COM'),
    term(`${prefix}-t1`, prefix, `${prefix} traveler`, box.x + 40, box.y + 204, 'brass', 'T1'),
    term(`${prefix}-t2`, prefix, `${prefix} traveler`, box.x + box.w - 40, box.y + 204, 'brass', 'T2'),
    term(`${prefix}-gnd`, prefix, `${prefix} ground`, box.x + box.w / 2, box.y + 228, 'green', 'G'),
    term(`${prefix}-neu`, prefix, `${prefix} neutral`, box.x + 40, box.y + 168, 'silver', 'N'),
  ]
}

function placeOnZone(
  devices: Device[],
  zones: MountZone[],
  play: PlacementState,
  zoneId: string,
  kind: Device['kind'],
  label: string,
): void {
  const itemId = play.placements[zoneId]
  const zone = zones.find((entry) => entry.id === zoneId)
  if (!itemId || !zone) return
  devices.push({
    id: `${kind}-${zoneId}`,
    kind,
    label: itemId.includes('100') ? '100A ATS' : itemId.includes('nonse') ? 'ATS' : label,
    x: zone.x,
    y: zone.y,
    w: zone.w,
    h: zone.h,
    placed: true,
    zoneId,
    itemId,
  })
}

function device(
  id: string,
  kind: Device['kind'],
  label: string,
  box: { x: number; y: number; w: number; h: number },
  placed: boolean,
  meta?: Record<string, string>,
): Device {
  return { id, kind, label, ...box, placed, meta }
}

function zone(
  id: string,
  label: string,
  box: { x: number; y: number; w: number; h: number },
  accept: string[],
): MountZone {
  return { id, label, ...box, accept }
}

function term(
  id: string,
  deviceId: string,
  label: string,
  x: number,
  y: number,
  screw: Terminal['screw'],
  role: string,
): Terminal {
  return { id, deviceId, label, x, y, screw, role }
}

function port(id: string, deviceId: string, x: number, y: number): PvcPort {
  return { id, deviceId, x, y }
}

function rect(x: number, y: number, w: number, h: number) {
  return { x, y, w, h }
}

export function deviceForPort(laid: LaidOutScenario, portId: string): Device | undefined {
  const found = laid.ports.find((entry) => entry.id === portId)
  return found ? laid.devices.find((entry) => entry.id === found.deviceId) : undefined
}
