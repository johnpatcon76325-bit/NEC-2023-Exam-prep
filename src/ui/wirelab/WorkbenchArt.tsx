import type { EquipmentBox, Lug, SwitchPos, WorkbenchPlay, WorkbenchScenario } from '../../wirelab/workbench/types.ts'

const INK = '#1c1914'
const PVC = '#b7c0c8'

interface ArtProps {
  scenario: WorkbenchScenario
  play: WorkbenchPlay
  lightOn: boolean
  outletLive: boolean
  panelLive: boolean
  simulating: boolean
  onPaddle: (which: 'sw1' | 'sw2') => void
  onBay: () => void
  onEquip: (id: string) => void
}

export function WorkbenchArt({
  scenario,
  play,
  lightOn,
  outletLive,
  panelLive,
  simulating,
  onPaddle,
  onBay,
  onEquip,
}: ArtProps) {
  const { w, h } = scenario.canvas
  return (
    <svg className="wb-svg" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Wiring workbench">
      <defs>
        <pattern id="wb-dots" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="1.2" cy="1.2" r="1.15" fill="#c5c0b4" />
        </pattern>
        <filter id="wb-glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect x="0" y="0" width={w} height={h} fill="#f7f4ec" />
      <rect x="0" y="0" width={w} height={h} fill="url(#wb-dots)" />
      {scenario.boxes.map((box) => (
        <g key={box.id} transform={`translate(${box.x} ${box.y})`}>
          <Equipment
            box={box}
            play={play}
            lightOn={lightOn}
            outletLive={outletLive}
            panelLive={panelLive}
            simulating={simulating}
            onPaddle={onPaddle}
            onBay={onBay}
            onEquip={onEquip}
          />
        </g>
      ))}
    </svg>
  )
}

export function LugLayer({
  lugs,
  pendingLugId,
  atsPlaced,
  kind,
  onLug,
}: {
  lugs: Lug[]
  pendingLugId: string | null
  atsPlaced: boolean
  kind: WorkbenchScenario['kind']
  onLug: (id: string) => void
}) {
  return (
    <g>
      {lugs
        .filter((lug) => kind !== 'ats200' || atsPlaced || !lug.id.startsWith('ats-'))
        .map((lug) => (
          <g key={lug.id} transform={`translate(${lug.x} ${lug.y})`}>
            <circle
              r="22"
              fill="transparent"
              className="wb-hit"
              data-testid={`lug-${lug.id}`}
              onClick={(event) => {
                event.stopPropagation()
                onLug(lug.id)
              }}
            />
            <Screw lug={lug} pending={pendingLugId === lug.id} />
          </g>
        ))}
    </g>
  )
}

function Screw({ lug, pending }: { lug: Lug; pending: boolean }) {
  const fill =
    lug.screw === 'black'
      ? '#1a1a1a'
      : lug.screw === 'brass'
        ? '#d4a017'
        : lug.screw === 'silver'
          ? '#d9dee6'
          : lug.screw === 'green'
            ? '#1f9d57'
            : '#c98404'
  return (
    <g pointerEvents="none">
      {pending && <circle r="13" fill="none" stroke="#f0a202" strokeWidth="3" />}
      {lug.screw === 'lug' ? (
        <rect x="-8" y="-6" width="16" height="12" rx="2" fill="#8d99a6" stroke={INK} strokeWidth="1.6" />
      ) : (
        <circle r="7.5" fill={fill} stroke={INK} strokeWidth="1.6" />
      )}
      <circle r="2.1" fill={lug.screw === 'silver' ? '#6b7280' : '#f8f4ea'} />
      <text y="18" textAnchor="middle" fontSize="8" fontWeight="700" fill={INK}>
        {shortLabel(lug)}
      </text>
    </g>
  )
}

function shortLabel(lug: Lug): string {
  if (lug.role === 'common') return 'COM'
  if (lug.role === 'traveler') return 'T'
  if (lug.role === 'neutral') return 'N'
  if (lug.role === 'ground') return 'G'
  if (lug.role === 'mbj') return 'MBJ'
  if (lug.role === 'bond') return 'BOND'
  if (lug.id.endsWith('l1') || lug.id.endsWith('-l1')) return 'L1'
  if (lug.id.endsWith('l2') || lug.id.endsWith('-l2')) return 'L2'
  if (lug.role === 'hot') return 'H'
  return ''
}

function Equipment({
  box,
  play,
  lightOn,
  outletLive,
  panelLive,
  simulating,
  onPaddle,
  onBay,
  onEquip,
}: {
  box: EquipmentBox
  play: WorkbenchPlay
  lightOn: boolean
  outletLive: boolean
  panelLive: boolean
  simulating: boolean
  onPaddle: (which: 'sw1' | 'sw2') => void
  onBay: () => void
  onEquip: (id: string) => void
}) {
  if (box.kind === 'feed') return <FeedArt box={box} />
  if (box.kind === 'switch') {
    const which = box.id === 'sw2' ? 'sw2' : 'sw1'
    const pos: SwitchPos = which === 'sw1' ? play.sw1 : play.sw2
    return <SwitchArt box={box} pos={pos} onPaddle={() => onPaddle(which)} />
  }
  if (box.kind === 'light') return <LightArt box={box} on={simulating && lightOn} />
  if (box.kind === 'outlet') return <OutletArt box={box} live={simulating && outletLive} />
  if (box.kind === 'meter') return <MeterArt box={box} onEquip={() => onEquip('meter')} pending={play.pendingEquipId === 'meter'} />
  if (box.kind === 'generator') {
    return <GeneratorArt box={box} live={simulating && play.source === 'generator'} onEquip={() => onEquip('generator')} pending={play.pendingEquipId === 'generator'} />
  }
  if (box.kind === 'panel') {
    return <PanelArt box={box} live={simulating && panelLive} bonded={play.panelBond} onEquip={() => onEquip('panel')} pending={play.pendingEquipId === 'panel'} />
  }
  if (box.kind === 'rods') return <RodsArt box={box} />
  if (box.kind === 'bay') {
    if (!play.atsPlaced) return <BayArt box={box} onBay={onBay} />
    return (
      <AtsArt
        box={box}
        kind={play.atsKind}
        mbj={play.atsMbj}
        source={play.source}
        simulating={simulating}
        onEquip={() => onEquip('ats')}
        pending={play.pendingEquipId === 'ats'}
      />
    )
  }
  return null
}

function FeedArt({ box }: { box: EquipmentBox }) {
  return (
    <g>
      <rect x="0" y="0" width={box.w} height={box.h} rx="10" fill="#fff" stroke={INK} strokeWidth="2" />
      <text x="10" y="16" fontSize="10" fontWeight="800" fill={INK}>
        {box.label}
      </text>
    </g>
  )
}

function SwitchArt({ box, pos, onPaddle }: { box: EquipmentBox; pos: SwitchPos; onPaddle: () => void }) {
  return (
    <g>
      <rect x="4" y="4" width={box.w - 8} height={box.h - 8} rx="14" fill="#fffdf8" stroke={INK} strokeWidth="2.4" />
      <text x="14" y="22" fontSize="11" fontWeight="800" fill={INK}>
        {box.label} · 3-way
      </text>
      <g
        className="wb-hit"
        data-testid={`paddle-${box.id}`}
        onClick={(event) => {
          event.stopPropagation()
          onPaddle()
        }}
      >
        <rect x={box.w / 2 - 22} y="28" width="44" height="44" rx="10" fill="transparent" />
        <rect x={box.w / 2 - 11} y="26" width="22" height="32" rx="8" fill="#efe6d2" stroke={INK} strokeWidth="2" />
        <rect
          x={box.w / 2 - 8}
          y={pos === 'up' ? 28 : 40}
          width="16"
          height="14"
          rx="5"
          fill="#f0a202"
          stroke={INK}
          strokeWidth="1.6"
        />
      </g>
    </g>
  )
}

function LightArt({ box, on }: { box: EquipmentBox; on: boolean }) {
  return (
    <g>
      <rect x="4" y="4" width={box.w - 8} height={box.h - 8} rx="14" fill="#fffdf8" stroke={INK} strokeWidth="2.4" />
      <text x="14" y="22" fontSize="11" fontWeight="800" fill={INK}>
        {box.label}
      </text>
      <circle
        cx={box.w / 2}
        cy="58"
        r="22"
        fill={on ? '#ffe14a' : '#e7e1d4'}
        stroke={INK}
        strokeWidth="2.4"
        filter={on ? 'url(#wb-glow)' : undefined}
        data-testid="workbench-bulb"
      />
      <rect x={box.w / 2 - 8} y="78" width="16" height="8" rx="2" fill="#c4b8a0" stroke={INK} strokeWidth="1.4" />
      <text x={box.w / 2} y="62" textAnchor="middle" fontSize="10" fontWeight="800" fill={INK}>
        {on ? 'ON' : 'OFF'}
      </text>
    </g>
  )
}

function OutletArt({ box, live }: { box: EquipmentBox; live: boolean }) {
  return (
    <g>
      <rect x="4" y="4" width={box.w - 8} height={box.h - 8} rx="14" fill="#fffdf8" stroke={INK} strokeWidth="2.4" />
      <text x="14" y="22" fontSize="11" fontWeight="800" fill={INK}>
        {box.label} · constant hot
      </text>
      <rect x={box.w / 2 - 24} y="30" width="48" height="52" rx="8" fill="#fff" stroke={INK} strokeWidth="2" />
      <rect x={box.w / 2 - 12} y="40" width="7" height="14" rx="1" fill={INK} />
      <rect x={box.w / 2 + 5} y="40" width="7" height="14" rx="1" fill={INK} />
      <circle cx={box.w / 2} cy="66" r="4.5" fill={INK} />
      <circle
        cx={box.w - 28}
        cy="42"
        r="8"
        fill={live ? '#1fbf75' : '#c5c0b4'}
        stroke={INK}
        strokeWidth="1.6"
        data-testid="outlet-led"
      />
      <text x={box.w - 28} y="60" textAnchor="middle" fontSize="8" fontWeight="700" fill={INK}>
        TEST
      </text>
    </g>
  )
}

function MeterArt({ box, onEquip, pending }: { box: EquipmentBox; onEquip: () => void; pending: boolean }) {
  return (
    <g className="wb-hit" data-testid="equip-meter" onClick={onEquip}>
      <rect x="4" y="4" width={box.w - 8} height={box.h - 8} rx="12" fill="#d5dde4" stroke={pending ? '#f0a202' : INK} strokeWidth="2.4" />
      <circle cx={box.w / 2} cy="48" r="24" fill="#eef6fb" stroke={INK} strokeWidth="2.2" />
      <circle cx={box.w / 2} cy="48" r="7" fill="#f0a202" stroke={INK} strokeWidth="1.6" />
      <text x="12" y="20" fontSize="11" fontWeight="800" fill={INK}>
        {box.label}
      </text>
      <text x={box.w / 2} y="86" textAnchor="middle" fontSize="9" fontWeight="700" fill={INK}>
        LOAD LUGS
      </text>
    </g>
  )
}

function BayArt({ box, onBay }: { box: EquipmentBox; onBay: () => void }) {
  return (
    <g className="wb-hit" data-testid="ats-bay" onClick={onBay}>
      <rect
        x="4"
        y="4"
        width={box.w - 8}
        height={box.h - 8}
        rx="14"
        fill="rgba(255,255,255,0.55)"
        stroke="#8a8172"
        strokeWidth="2.4"
        strokeDasharray="8 6"
      />
      <text x={box.w / 2} y={box.h / 2} textAnchor="middle" fontSize="13" fontWeight="800" fill="#6b6254">
        Tap to place ATS
      </text>
    </g>
  )
}

function AtsArt({
  box,
  kind,
  mbj,
  source,
  simulating,
  onEquip,
  pending,
}: {
  box: EquipmentBox
  kind: WorkbenchPlay['atsKind']
  mbj: boolean
  source: WorkbenchPlay['source']
  simulating: boolean
  onEquip: () => void
  pending: boolean
}) {
  const se = kind === 'se-200'
  return (
    <g>
      <rect
        className="wb-hit"
        data-testid="equip-ats"
        onClick={onEquip}
        x="4"
        y="4"
        width={box.w - 8}
        height={box.h - 8}
        rx="14"
        fill={se ? '#f6d27a' : '#c5ced6'}
        stroke={pending ? '#f0a202' : INK}
        strokeWidth="2.4"
      />
      <text x="16" y="24" fontSize="12" fontWeight="800" fill={INK}>
        {se ? '200A SE ATS' : '200A ATS · not SE'}
      </text>
      <text x="16" y="62" fontSize="9" fontWeight="700" fill={INK}>
        UTILITY
      </text>
      <text x={box.w - 16} y="62" textAnchor="end" fontSize="9" fontWeight="700" fill={INK}>
        GEN
      </text>
      <text x="16" y="128" fontSize="9" fontWeight="700" fill={INK}>
        LOAD
      </text>
      <rect
        x={box.w / 2 - 28}
        y="78"
        width="56"
        height="22"
        rx="6"
        fill={simulating ? (source === 'utility' ? '#1fbf75' : '#ef5b5b') : '#fff'}
        stroke={INK}
        strokeWidth="1.6"
      />
      <text x={box.w / 2} y="93" textAnchor="middle" fontSize="9" fontWeight="800" fill={INK}>
        {simulating ? (source === 'utility' ? 'UTIL' : 'GEN') : 'ATS'}
      </text>
      <text x={box.w - 18} y="28" textAnchor="end" fontSize="9" fontWeight="800" fill={mbj ? '#0d7a48' : '#9b1c1c'}>
        {mbj ? 'MBJ IN' : 'MBJ OUT'}
      </text>
    </g>
  )
}

function PanelArt({
  box,
  live,
  bonded,
  onEquip,
  pending,
}: {
  box: EquipmentBox
  live: boolean
  bonded: boolean
  onEquip: () => void
  pending: boolean
}) {
  return (
    <g>
      <rect
        className="wb-hit"
        data-testid="equip-panel"
        onClick={onEquip}
        x="4"
        y="4"
        width={box.w - 8}
        height={box.h - 8}
        rx="12"
        fill="#c5ced6"
        stroke={pending ? '#f0a202' : INK}
        strokeWidth="2.4"
      />
      <text x="12" y="20" fontSize="11" fontWeight="800" fill={INK}>
        {box.label}
      </text>
      {Array.from({ length: 6 }, (_, index) => (
        <rect
          key={index}
          x={22 + (index % 2) * 62}
          y={48 + Math.floor(index / 2) * 16}
          width="48"
          height="11"
          rx="2"
          fill={live ? '#1fbf75' : '#2b3644'}
          stroke={INK}
          strokeWidth="1.2"
        />
      ))}
      <text x={box.w / 2} y="108" textAnchor="middle" fontSize="9" fontWeight="800" fill={bonded ? '#9b1c1c' : '#0d7a48'}>
        {bonded ? 'N-G BONDED' : 'N ISOLATED'}
      </text>
    </g>
  )
}

function GeneratorArt({
  box,
  live,
  onEquip,
  pending,
}: {
  box: EquipmentBox
  live: boolean
  onEquip: () => void
  pending: boolean
}) {
  return (
    <g className="wb-hit" data-testid="equip-generator" onClick={onEquip}>
      <rect x="6" y="16" width={box.w - 12} height={box.h - 28} rx="12" fill={live ? '#ff8a8a' : '#ef5b5b'} stroke={pending ? '#f0a202' : INK} strokeWidth="2.4" />
      <circle cx="32" cy={box.h - 22} r="8" fill="#2b3644" stroke={INK} strokeWidth="2" />
      <circle cx={box.w - 32} cy={box.h - 22} r="8" fill="#2b3644" stroke={INK} strokeWidth="2" />
      <text x={box.w / 2} y="14" textAnchor="middle" fontSize="11" fontWeight="800" fill={INK}>
        {box.label}
      </text>
    </g>
  )
}

function RodsArt({ box }: { box: EquipmentBox }) {
  return (
    <g>
      <rect x="28" y="4" width="10" height="28" fill="#c98404" stroke={INK} strokeWidth="1.6" />
      <rect x="52" y="4" width="10" height="28" fill="#c98404" stroke={INK} strokeWidth="1.6" />
      <text x="8" y="50" fontSize="11" fontWeight="800" fill={INK}>
        {box.label}
      </text>
    </g>
  )
}

export function PvcLayer({
  scenario,
  play,
}: {
  scenario: WorkbenchScenario
  play: WorkbenchPlay
}) {
  if (scenario.kind !== 'ats200' || !play.atsPlaced) return null
  const meter = scenario.boxes.find((box) => box.id === 'meter')
  const panel = scenario.boxes.find((box) => box.id === 'panel')
  const gen = scenario.boxes.find((box) => box.id === 'generator')
  const ats = scenario.atsBay
  if (!meter || !panel || !gen) return null
  const pts = {
    meter: { x: meter.x + meter.w / 2, y: meter.y + meter.h - 6 },
    atsMeter: { x: meter.x + meter.w / 2, y: ats.y + 8 },
    atsPanel: { x: panel.x + panel.w / 2, y: ats.y + ats.h - 8 },
    atsGen: { x: gen.x + gen.w / 2, y: ats.y + 8 },
    panel: { x: panel.x + panel.w / 2, y: panel.y + 8 },
    gen: { x: gen.x + gen.w / 2, y: gen.y + gen.h - 6 },
  }
  return (
    <g fill="none" strokeLinecap="round" opacity="0.95">
      {play.pvc.includes('meter-ats') && (
        <PvcPipe d={`M ${pts.meter.x} ${pts.meter.y} L ${pts.meter.x} ${pts.meter.y + 12} L ${pts.atsMeter.x} ${pts.atsMeter.y - 12} L ${pts.atsMeter.x} ${pts.atsMeter.y}`} />
      )}
      {play.pvc.includes('ats-panel') && (
        <PvcPipe d={`M ${pts.atsPanel.x} ${pts.atsPanel.y} L ${pts.atsPanel.x} ${pts.atsPanel.y + 12} L ${pts.panel.x} ${pts.panel.y - 12} L ${pts.panel.x} ${pts.panel.y}`} />
      )}
      {play.pvc.includes('ats-gen') && (
        <PvcPipe d={`M ${pts.gen.x} ${pts.gen.y} L ${pts.gen.x} ${pts.gen.y + 12} L ${pts.atsGen.x} ${pts.atsGen.y - 12} L ${pts.atsGen.x} ${pts.atsGen.y}`} />
      )}
    </g>
  )
}

function PvcPipe({ d }: { d: string }) {
  return (
    <g>
      <path d={d} fill="none" stroke={INK} strokeWidth="15" />
      <path d={d} fill="none" stroke={PVC} strokeWidth="11" />
    </g>
  )
}
