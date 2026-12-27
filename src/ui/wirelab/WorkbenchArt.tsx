import type { EquipmentBox, Lug, SwitchPos, WorkbenchPlay, WorkbenchScenario } from '../../wirelab/workbench/types.ts'

const INK = '#1c1914'
const PVC = '#b7c0c8'

interface ArtProps {
  scenario: WorkbenchScenario
  play: WorkbenchPlay
  lightOn: boolean
  panelLive: boolean
  simulating: boolean
  hotLugs?: string[]
  onPaddle: (which: 'sw1' | 'sw2') => void
  onBay: () => void
  onEquip: (id: string) => void
}

export function WorkbenchArt({
  scenario,
  play,
  lightOn,
  panelLive,
  simulating,
  hotLugs = [],
  onPaddle,
  onBay,
  onEquip,
}: ArtProps) {
  const { w, h } = scenario.canvas
  return (
    <svg className="wb-svg" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Wiring workbench">
      <defs>
        <pattern id="wb-dots" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.15" fill="#cfc9bc" />
        </pattern>
        <filter id="wb-glow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="5.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="wb-shadow" x="-10%" y="-10%" width="120%" height="125%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#1c1914" floodOpacity="0.12" />
        </filter>
      </defs>
      <rect x="0" y="0" width={w} height={h} fill="#f8f5ee" />
      <rect x="0" y="0" width={w} height={h} fill="url(#wb-dots)" />
      {scenario.boxes.map((box) => (
        <g key={box.id} transform={`translate(${box.x} ${box.y})`}>
          <Equipment
            box={box}
            play={play}
            lightOn={lightOn}
            panelLive={panelLive}
            simulating={simulating}
            hotLugs={hotLugs}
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
  wireCounts,
  hotLugs = [],
  readOnly = false,
  onLug,
}: {
  lugs: Lug[]
  pendingLugId: string | null
  atsPlaced: boolean
  kind: WorkbenchScenario['kind']
  wireCounts?: Map<string, number>
  hotLugs?: string[]
  readOnly?: boolean
  onLug: (id: string) => void
}) {
  const hotSet = new Set(hotLugs)
  return (
    <g>
      {lugs
        .filter((lug) => kind !== 'ats200' || atsPlaced || !lug.id.startsWith('ats-'))
        .map((lug) => {
          const count = wireCounts?.get(lug.id) ?? 0
          const isHot = hotSet.has(lug.id)
          return (
            <g key={lug.id} transform={`translate(${lug.x} ${lug.y})`}>
              {!readOnly && (
                <circle
                  r="22"
                  fill="transparent"
                  className="wb-hit"
                  data-testid={`lug-${lug.id}`}
                  onClick={(event) => {
                    event.stopPropagation()
                    onLug(lug.id)
                  }}
                >
                  <title>{lug.label}</title>
                </circle>
              )}
              <TerminalGlyph lug={lug} pending={pendingLugId === lug.id} isHot={isHot} wireCount={count} />
            </g>
          )
        })}
    </g>
  )
}

function TerminalGlyph({
  lug,
  pending,
  isHot,
  wireCount,
}: {
  lug: Lug
  pending: boolean
  isHot: boolean
  wireCount: number
}) {
  const label = lug.shortLabel ?? defaultShortLabel(lug)
  const labelY = lug.side === 'top' ? -13 : 19
  const labelX = lug.visual === 'wirenut' ? 28 : 0
  const labelYAdjusted = lug.visual === 'wirenut' ? 4 : labelY
  const textAnchor = lug.visual === 'wirenut' ? 'start' : 'middle'

  if (lug.visual === 'wirenut') {
    const tied = wireCount >= 2
    return (
      <g pointerEvents="none">
        {pending && <circle r="16" fill="none" stroke="#f0a202" strokeWidth="3" />}
        {/* Silver neutral splice base */}
        <rect x="-7" y="4" width="14" height="5" rx="2" fill="#e2e8f0" stroke={INK} strokeWidth="1.4" />
        {/* Cartoon fluted yellow/amber wire nut */}
        <path d="M -9 5 L -6 -8 Q 0 -12 6 -8 L 9 5 Z" fill={tied ? '#f59e0b' : '#fbbf24'} stroke={INK} strokeWidth="1.7" />
        <line x1="-3.5" y1="-7" x2="-4.5" y2="4" stroke="#b45309" strokeWidth="1.2" />
        <line x1="0" y1="-8.5" x2="0" y2="4" stroke="#b45309" strokeWidth="1.2" />
        <line x1="3.5" y1="-7" x2="4.5" y2="4" stroke="#b45309" strokeWidth="1.2" />
        {tied && <circle cx="9" cy="-7" r="5" fill="#16a34a" stroke={INK} strokeWidth="1.2" />}
        {tied && (
          <text x="9" y="-4.5" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#fff">
            {wireCount}
          </text>
        )}
        <rect x="13" y="-6" width="34" height="13" rx="4" fill="#ffffff" fillOpacity="0.92" stroke="#cbd5e1" strokeWidth="1" />
        <text x={labelX + 2} y={labelYAdjusted} textAnchor="middle" fontSize="7.5" fontWeight="800" fill={INK}>
          {label}
        </text>
      </g>
    )
  }

  const fill =
    lug.screw === 'black'
      ? '#23262b'
      : lug.screw === 'brass'
        ? '#eab308'
        : lug.screw === 'silver'
          ? '#e2e8f0'
          : lug.screw === 'green'
            ? '#16a34a'
            : '#94a3b8'

  const slotColor = lug.screw === 'silver' || lug.screw === 'brass' ? '#475569' : '#f8fafc'

  return (
    <g pointerEvents="none">
      {isHot && <circle r="11.5" fill="rgba(245, 158, 11, 0.32)" />}
      {pending && <circle r="14" fill="none" stroke="#f0a202" strokeWidth="3" />}
      {/* Threaded side shank connecting screw head to device body */}
      {lug.side === 'left' && (
        <rect x="5" y="-3" width="12" height="6" rx="1" fill={lug.screw === 'green' ? '#86efac' : '#cbd5e1'} stroke={INK} strokeWidth="1.2" />
      )}
      {lug.side === 'right' && (
        <rect x="-17" y="-3" width="12" height="6" rx="1" fill="#fde68a" stroke={INK} strokeWidth="1.2" />
      )}
      {lug.visual === 'lug' || lug.screw === 'lug' ? (
        <g>
          <rect x="-9" y="-7" width="18" height="14" rx="3" fill="#94a3b8" stroke={INK} strokeWidth="1.6" />
          <rect x="-6.5" y="-4.5" width="13" height="9" rx="1.5" fill="#cbd5e1" />
          <circle r="3" fill="#334155" />
        </g>
      ) : (
        <g>
          <circle r="8" fill={fill} stroke={INK} strokeWidth="1.7" />
          {/* Slotted/Phillips screw cross */}
          <line x1="-4" y1="0" x2="4" y2="0" stroke={slotColor} strokeWidth="1.5" strokeLinecap="round" />
          <line x1="0" y1="-4" x2="0" y2="4" stroke={slotColor} strokeWidth="1.5" strokeLinecap="round" />
        </g>
      )}
      <text x={labelX} y={labelY} textAnchor={textAnchor} fontSize="7.8" fontWeight="800" fill={INK}>
        {label}
      </text>
    </g>
  )
}

function defaultShortLabel(lug: Lug): string {
  if (lug.role === 'common') return 'COM'
  if (lug.role === 'traveler') return 'T'
  if (lug.role === 'neutral') return 'N'
  if (lug.role === 'ground') return 'G'
  if (lug.role === 'mbj') return 'MBJ'
  if (lug.role === 'bond') return 'BOND'
  if (lug.id.endsWith('l1') || lug.id.endsWith('-l1')) return 'L1'
  if (lug.id.endsWith('l2') || lug.id.endsWith('-l2')) return 'L2'
  if (lug.role === 'hot') return 'HOT'
  return ''
}

function Equipment({
  box,
  play,
  lightOn,
  panelLive,
  simulating,
  hotLugs,
  onPaddle,
  onBay,
  onEquip,
}: {
  box: EquipmentBox
  play: WorkbenchPlay
  lightOn: boolean
  panelLive: boolean
  simulating: boolean
  hotLugs: string[]
  onPaddle: (which: 'sw1' | 'sw2') => void
  onBay: () => void
  onEquip: (id: string) => void
}) {
  if (box.kind === 'feed') return <FeedArt box={box} simulating={simulating} />
  if (box.kind === 'switch') {
    const which = box.id === 'sw2' ? 'sw2' : 'sw1'
    const pos: SwitchPos = which === 'sw1' ? play.sw1 : play.sw2
    const comHot = simulating && hotLugs.includes(`${which}-com`)
    return <SwitchArt box={box} pos={pos} simulating={simulating} comHot={comHot} onPaddle={() => onPaddle(which)} />
  }
  if (box.kind === 'light') return <LightArt box={box} on={simulating && lightOn} />
  if (box.kind === 'meter') return <MeterArt box={box} live={simulating && play.source === 'utility'} onEquip={() => onEquip('meter')} pending={play.pendingEquipId === 'meter'} />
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
        panelLive={panelLive}
        onEquip={() => onEquip('ats')}
        pending={play.pendingEquipId === 'ats'}
      />
    )
  }
  return null
}

function FeedArt({ box, simulating }: { box: EquipmentBox; simulating: boolean }) {
  return (
    <g filter="url(#wb-shadow)">
      <rect x="0" y="0" width={box.w} height={box.h} rx="12" fill="#ffffff" stroke={INK} strokeWidth="2.2" />
      <path d={`M 0 12 Q 0 0 12 0 H ${box.w - 12} Q ${box.w} 0 ${box.w} 12 V 20 H 0 Z`} fill="#24303e" />
      <circle cx="14" cy="10" r="4.5" fill={simulating ? '#fbbf24' : '#64748b'} />
      <text x="25" y="13.5" fontSize="9.5" fontWeight="800" fill="#f8fafc" letterSpacing="0.03em">
        {box.label}
      </text>
      <text x={box.w - 10} y="13.5" textAnchor="end" fontSize="8" fontWeight="800" fill={simulating ? '#fde047' : '#94a3b8'}>
        {simulating ? '120V ON' : 'BREAKER'}
      </text>
    </g>
  )
}

function SwitchArt({
  box,
  pos,
  simulating,
  comHot,
  onPaddle,
}: {
  box: EquipmentBox
  pos: SwitchPos
  simulating: boolean
  comHot: boolean
  onPaddle: () => void
}) {
  const cx = box.w / 2
  const activeTravelerY = pos === 'up' ? 58 : 102
  return (
    <g filter="url(#wb-shadow)">
      {/* Blue electrical single-gang wall box */}
      <rect x="3" y="3" width={box.w - 6} height={box.h - 6} rx="14" fill="#dbeafe" stroke={INK} strokeWidth="2.4" />
      <rect x="9" y="23" width={box.w - 18} height={box.h - 30} rx="9" fill="#eff6ff" stroke="#93c5fd" strokeWidth="1.5" />
      {/* Box header */}
      <text x="12" y="17.5" fontSize="10.5" fontWeight="800" fill="#1e3a8a">
        {box.label}
      </text>
      <rect x={box.w - 48} y="7" width="38" height="14" rx="7" fill={pos === 'up' ? '#fef3c7' : '#e2e8f0'} stroke={INK} strokeWidth="1.2" />
      <text x={box.w - 29} y="16.8" textAnchor="middle" fontSize="7.8" fontWeight="800" fill={INK}>
        {pos === 'up' ? '▲ UP' : '▼ DN'}
      </text>

      {/* Metal mounting yoke (top & bottom plaster ears) */}
      <rect x={cx - 18} y="25" width="36" height="13" rx="3" fill="#cbd5e1" stroke={INK} strokeWidth="1.6" />
      <circle cx={cx} cy="31" r="2.2" fill="#475569" />
      <rect x={cx - 18} y="109" width="36" height="13" rx="3" fill="#cbd5e1" stroke={INK} strokeWidth="1.6" />
      <circle cx={cx} cy="116" r="2.2" fill="#475569" />

      {/* Grounding lug ear on lower-left yoke */}
      <path d={`M ${cx - 28} 97 H ${cx - 16} V 107 H ${cx - 28} Z`} fill="#94a3b8" stroke={INK} strokeWidth="1.4" />

      {/* Molded 3-way switch body */}
      <rect x={cx - 28} y="37" width="56" height="74" rx="7" fill="#fffdf7" stroke={INK} strokeWidth="2.2" />
      <rect x={cx - 23} y="42" width="46" height="64" rx="4" fill="#f5f0e6" stroke="#d6cfc2" strokeWidth="1.2" />

      {/* Subtle internal SPDT contact bridge when simulating so user sees which traveler is active */}
      {simulating && (
        <line
          x1={cx - 26}
          y1="58"
          x2={cx + 26}
          y2={activeTravelerY}
          stroke={comHot ? '#f59e0b' : '#94a3b8'}
          strokeWidth={comHot ? 3 : 2}
          strokeDasharray="4 3"
          strokeLinecap="round"
        />
      )}

      {/* Interactive Toggle / Rocker Paddle */}
      <g
        className="wb-hit"
        data-testid={`paddle-${box.id}`}
        onClick={(event) => {
          event.stopPropagation()
          onPaddle()
        }}
      >
        <rect x={cx - 18} y="46" width="36" height="56" rx="7" fill="#e7e0d2" stroke={INK} strokeWidth="1.8" />
        {/* Upper half of rocker */}
        <rect
          x={cx - 14}
          y="50"
          width="28"
          height="24"
          rx="4"
          fill={pos === 'up' ? '#fbbf24' : '#f8f5ee'}
          stroke={INK}
          strokeWidth="1.4"
        />
        {/* Lower half of rocker */}
        <rect
          x={cx - 14}
          y="74"
          width="28"
          height="24"
          rx="4"
          fill={pos === 'down' ? '#fbbf24' : '#f8f5ee'}
          stroke={INK}
          strokeWidth="1.4"
        />
        <text x={cx} y="65" textAnchor="middle" fontSize="9" fontWeight="800" fill={pos === 'up' ? INK : '#94a3b8'}>
          ▲
        </text>
        <text x={cx} y="89" textAnchor="middle" fontSize="9" fontWeight="800" fill={pos === 'down' ? INK : '#94a3b8'}>
          ▼
        </text>
      </g>
    </g>
  )
}

function LightArt({ box, on }: { box: EquipmentBox; on: boolean }) {
  const cx = box.w / 2
  const cy = 76
  return (
    <g filter="url(#wb-shadow)">
      {/* Ceiling electrical box card */}
      <rect x="3" y="3" width={box.w - 6} height={box.h - 6} rx="14" fill="#f1f5f9" stroke={INK} strokeWidth="2.4" />
      <text x="12" y="18" fontSize="10.5" fontWeight="800" fill={INK}>
        {box.label}
      </text>
      <rect
        x={box.w - 46}
        y="7"
        width="36"
        height="14"
        rx="7"
        fill={on ? '#fde047' : '#e2e8f0'}
        stroke={INK}
        strokeWidth="1.2"
      />
      <text x={box.w - 28} y="16.8" textAnchor="middle" fontSize="8" fontWeight="800" fill={INK}>
        {on ? 'ON' : 'OFF'}
      </text>

      {/* Octagonal ceiling junction box outline */}
      <polygon
        points={`${cx - 24},30 ${cx + 24},30 ${cx + 46},52 ${cx + 46},100 ${cx + 24},122 ${cx - 24},122 ${cx - 46},100 ${cx - 46},52`}
        fill="#e2e8f0"
        stroke="#64748b"
        strokeWidth="1.6"
      />

      {/* White porcelain keyless lampholder */}
      <circle cx={cx} cy={cy} r="36" fill="#ffffff" stroke={INK} strokeWidth="2.2" />
      <circle cx={cx} cy={cy} r="29" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.3" />

      {/* Warm light rays when ON */}
      {on && (
        <g stroke="#f59e0b" strokeWidth="2.6" strokeLinecap="round">
          <line x1={cx} y1={cy - 42} x2={cx} y2={cy - 36} />
          <line x1={cx - 30} y1={cy - 30} x2={cx - 25} y2={cy - 25} />
          <line x1={cx + 30} y1={cy - 30} x2={cx + 25} y2={cy - 25} />
          <line x1={cx - 30} y1={cy + 28} x2={cx - 25} y2={cy + 23} />
          <line x1={cx + 30} y1={cy + 28} x2={cx + 25} y2={cy + 23} />
        </g>
      )}

      {/* Edison brass socket ring */}
      <rect x={cx - 9} y={cy + 16} width="18" height="9" rx="2" fill="#cbd5e1" stroke={INK} strokeWidth="1.5" />
      <line x1={cx - 8} y1={cy + 19} x2={cx + 8} y2={cy + 19} stroke="#64748b" strokeWidth="1" />
      <line x1={cx - 8} y1={cy + 22} x2={cx + 8} y2={cy + 22} stroke="#64748b" strokeWidth="1" />

      {/* Glass bulb */}
      <circle
        cx={cx}
        cy={cy - 2}
        r="21"
        fill={on ? '#fde047' : '#e2e8f0'}
        stroke={INK}
        strokeWidth="2.2"
        filter={on ? 'url(#wb-glow)' : undefined}
        data-testid="workbench-bulb"
      />
      {/* Specular cartoon glass glint */}
      <path d={`M ${cx - 12} ${cy - 10} Q ${cx - 8} ${cy - 17} ${cx - 2} ${cy - 16}`} fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
      {/* Coiled filament */}
      <path
        d={`M ${cx - 6} ${cy + 13} L ${cx - 5} ${cy - 1} L ${cx - 2} ${cy - 5} L ${cx} ${cy - 1} L ${cx + 2} ${cy - 5} L ${cx + 5} ${cy - 1} L ${cx + 6} ${cy + 13}`}
        fill="none"
        stroke={on ? '#ea580c' : '#64748b'}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  )
}

function MeterArt({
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
  const cx = box.w / 2
  return (
    <g className="wb-hit" data-testid="equip-meter" onClick={onEquip} filter="url(#wb-shadow)">
      {/* NEMA 3R meter enclosure */}
      <rect x="4" y="4" width={box.w - 8} height={box.h - 8} rx="12" fill="#cbd5e1" stroke={pending ? '#f0a202' : INK} strokeWidth={pending ? 3 : 2.4} />
      {/* Rain hood cap */}
      <rect x="4" y="4" width={box.w - 8} height="20" rx="10" fill="#94a3b8" stroke={INK} strokeWidth="2" />
      <text x="12" y="17.5" fontSize="10" fontWeight="800" fill="#0f172a">
        {box.label}
      </text>
      {/* Glass utility meter dome */}
      <circle cx={cx} cy="54" r="24" fill="#e0f2fe" stroke={INK} strokeWidth="2.2" />
      <circle cx={cx} cy="54" r="19" fill="#f8fafc" stroke="#64748b" strokeWidth="1.2" />
      <rect x={cx - 13} y="47" width="26" height="10" rx="2" fill={live ? '#dcfce7' : '#e2e8f0'} stroke={INK} strokeWidth="1.1" />
      <text x={cx} y="54.5" textAnchor="middle" fontSize="6.8" fontWeight="800" fill={live ? '#15803d' : '#475569'}>
        240V OK
      </text>
      <circle cx={cx} cy="64" r="3" fill={live ? '#16a34a' : '#94a3b8'} />
      <text x={cx} y="88" textAnchor="middle" fontSize="8" fontWeight="800" fill="#334155">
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
        fill="rgba(255,255,255,0.72)"
        stroke="#78716c"
        strokeWidth="2.4"
        strokeDasharray="8 6"
      />
      <rect x={box.w / 2 - 86} y={box.h / 2 - 22} width="172" height="44" rx="12" fill="#fef3c7" stroke="#d97706" strokeWidth="1.8" />
      <text x={box.w / 2} y={box.h / 2 - 2} textAnchor="middle" fontSize="12.5" fontWeight="800" fill={INK}>
        Tap here to mount ATS
      </text>
      <text x={box.w / 2} y={box.h / 2 + 13} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#92400e">
        Pick 200A SE-Rated ATS below first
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
  panelLive,
  onEquip,
  pending,
}: {
  box: EquipmentBox
  kind: WorkbenchPlay['atsKind']
  mbj: boolean
  source: WorkbenchPlay['source']
  simulating: boolean
  panelLive: boolean
  onEquip: () => void
  pending: boolean
}) {
  const se = kind === 'se-200'
  const cx = box.w / 2
  const bladeX = source === 'utility' ? cx - 44 : cx + 44
  return (
    <g filter="url(#wb-shadow)">
      <rect
        className="wb-hit"
        data-testid="equip-ats"
        onClick={onEquip}
        x="4"
        y="4"
        width={box.w - 8}
        height={box.h - 8}
        rx="14"
        fill={se ? '#fef3c7' : '#e2e8f0'}
        stroke={pending ? '#f0a202' : INK}
        strokeWidth={pending ? 3 : 2.4}
      />
      {/* Cabinet header */}
      <path d={`M 4 16 Q 4 4 16 4 H ${box.w - 16} Q ${box.w - 4} 4 ${box.w - 4} 16 V 26 H 4 Z`} fill={se ? '#d97706' : '#64748b'} />
      <text x="14" y="18.5" fontSize="10.5" fontWeight="800" fill="#ffffff">
        {se ? '200A SE-RATED ATS (SERVICE DISCONNECT)' : '200A ATS · NOT SE-RATED'}
      </text>
      <rect x={box.w - 86} y="7" width="76" height="15" rx="7" fill={mbj ? '#dcfce7' : '#fee2e2'} stroke={INK} strokeWidth="1.2" />
      <text x={box.w - 48} y="17.2" textAnchor="middle" fontSize="7.8" fontWeight="800" fill={mbj ? '#166534' : '#991b1b'}>
        {mbj ? 'MBJ BONDED ✓' : 'MBJ OPEN'}
      </text>

      {/* Section labels */}
      <text x="78" y="64" textAnchor="middle" fontSize="8" fontWeight="800" fill="#475569">
        UTILITY IN
      </text>
      <text x={box.w - 78} y="64" textAnchor="middle" fontSize="8" fontWeight="800" fill="#475569">
        GENERATOR IN
      </text>
      <text x="78" y="132" textAnchor="middle" fontSize="8" fontWeight="800" fill="#475569">
        LOAD OUT
      </text>

      {/* Mechanical transfer contactor visualization */}
      <rect x={cx - 72} y="72" width="144" height="44" rx="8" fill="#ffffff" stroke={INK} strokeWidth="1.8" />
      <circle cx={cx - 44} cy="83" r="5" fill={source === 'utility' ? '#16a34a' : '#cbd5e1'} stroke={INK} strokeWidth="1.3" />
      <circle cx={cx + 44} cy="83" r="5" fill={source === 'generator' ? '#ef4444' : '#cbd5e1'} stroke={INK} strokeWidth="1.3" />
      <circle cx={cx} cy="106" r="5" fill={simulating && panelLive ? '#f59e0b' : '#94a3b8'} stroke={INK} strokeWidth="1.3" />
      <line
        x1={cx}
        y1="106"
        x2={bladeX}
        y2="83"
        stroke={simulating ? (source === 'utility' ? '#16a34a' : '#dc2626') : '#334155'}
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <text x={cx - 44} y="100" textAnchor="middle" fontSize="7.2" fontWeight="800" fill="#334155">
        UTIL
      </text>
      <text x={cx + 44} y="100" textAnchor="middle" fontSize="7.2" fontWeight="800" fill="#334155">
        GEN
      </text>
      <text x={cx} y="82" textAnchor="middle" fontSize="7.5" fontWeight="800" fill={INK}>
        TRANSFER
      </text>

      {/* Neutral & Ground Bus Bars + visual MBJ green bonding strap */}
      <rect x="176" y="138" width="40" height="24" rx="4" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.2" />
      <rect x="292" y="138" width="40" height="24" rx="4" fill="#dcfce7" stroke="#16a34a" strokeWidth="1.2" />
      {mbj ? (
        <rect x="214" y="146" width="80" height="8" rx="3" fill="#16a34a" stroke={INK} strokeWidth="1.3" />
      ) : (
        <line x1="216" y1="150" x2="292" y2="150" stroke="#94a3b8" strokeWidth="2" strokeDasharray="4 4" />
      )}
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
    <g filter="url(#wb-shadow)">
      <rect
        className="wb-hit"
        data-testid="equip-panel"
        onClick={onEquip}
        x="4"
        y="4"
        width={box.w - 8}
        height={box.h - 8}
        rx="12"
        fill="#cbd5e1"
        stroke={pending ? '#f0a202' : INK}
        strokeWidth={pending ? 3 : 2.4}
      />
      <path d={`M 4 16 Q 4 4 16 4 H ${box.w - 16} Q ${box.w - 4} 4 ${box.w - 4} 16 V 24 H 4 Z`} fill="#334155" />
      <text x="12" y="17.5" fontSize="10" fontWeight="800" fill="#f8fafc">
        {box.label}
      </text>
      {/* Main bus + dual-column breakers */}
      <rect x="16" y="54" width={box.w - 32} height="56" rx="6" fill="#1e293b" stroke={INK} strokeWidth="1.5" />
      <rect x={box.w / 2 - 4} y="56" width="8" height="52" fill={live ? '#f59e0b' : '#475569'} />
      {Array.from({ length: 6 }, (_, index) => {
        const left = index % 2 === 0
        const bx = left ? 22 : box.w / 2 + 8
        const by = 60 + Math.floor(index / 2) * 16
        return (
          <g key={index}>
            <rect x={bx} y={by} width="54" height="12" rx="2" fill="#334155" stroke="#0f172a" strokeWidth="1" />
            <rect x={left ? bx + 40 : bx + 4} y={by + 2.5} width="10" height="7" rx="1.5" fill={live ? '#22c55e' : '#94a3b8'} />
          </g>
        )
      })}
      {/* Isolated Neutral & Ground bars + bond status */}
      <rect x="20" y="124" width="36" height="24" rx="4" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.2" />
      <rect x={box.w - 56} y="124" width="36" height="24" rx="4" fill="#dcfce7" stroke="#16a34a" strokeWidth="1.2" />
      {bonded && <rect x="54" y="132" width={box.w - 108} height="8" rx="3" fill="#ef4444" stroke={INK} strokeWidth="1.2" />}
      <rect x={box.w / 2 - 48} y="112" width="96" height="13" rx="6" fill={bonded ? '#fee2e2' : '#dcfce7'} stroke={INK} strokeWidth="1" />
      <text x={box.w / 2} y="121.2" textAnchor="middle" fontSize="7.4" fontWeight="800" fill={bonded ? '#991b1b' : '#166534'}>
        {bonded ? 'N-G BONDED ⚠' : 'N ISOLATED ✓'}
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
    <g className="wb-hit" data-testid="equip-generator" onClick={onEquip} filter="url(#wb-shadow)">
      <rect x="4" y="4" width={box.w - 8} height={box.h - 8} rx="12" fill="#fee2e2" stroke={pending ? '#f0a202' : INK} strokeWidth={pending ? 3 : 2.4} />
      <path d={`M 4 16 Q 4 4 16 4 H ${box.w - 16} Q ${box.w - 4} 4 ${box.w - 4} 16 V 24 H 4 Z`} fill="#dc2626" />
      <text x="12" y="17.5" fontSize="10" fontWeight="800" fill="#ffffff">
        {box.label}
      </text>
      {/* Generator housing body */}
      <rect x="16" y="30" width={box.w - 32} height="48" rx="8" fill={live ? '#fca5a5' : '#ef4444'} stroke={INK} strokeWidth="2" />
      {/* Cooling louvers */}
      {[38, 46, 54, 62].map((y) => (
        <line key={y} x1="26" y1={y} x2="88" y2={y} stroke="#7f1d1d" strokeWidth="2.4" strokeLinecap="round" />
      ))}
      {/* Status LED + badge */}
      <rect x="100" y="37" width="44" height="30" rx="5" fill="#1e293b" stroke={INK} strokeWidth="1.4" />
      <circle cx="122" cy="48" r="5" fill={live ? '#22c55e' : '#64748b'} />
      <text x="122" y="62" textAnchor="middle" fontSize="7" fontWeight="800" fill={live ? '#86efac' : '#94a3b8'}>
        {live ? 'RUNNING' : 'STANDBY'}
      </text>
      <text x={box.w / 2} y="88" textAnchor="middle" fontSize="7.8" fontWeight="800" fill="#7f1d1d">
        OUTPUT LUGS
      </text>
    </g>
  )
}

function RodsArt({ box }: { box: EquipmentBox }) {
  return (
    <g filter="url(#wb-shadow)">
      <rect x="4" y="4" width={box.w - 8} height={box.h - 8} rx="12" fill="#f8fafc" stroke={INK} strokeWidth="2" />
      {/* Grass & earth cross-section */}
      <rect x="6" y="32" width={box.w - 12} height="8" fill="#4ade80" />
      <path d={`M 6 40 H ${box.w - 6} V ${box.h - 14} Q ${box.w - 6} ${box.h - 6} ${box.w - 14} ${box.h - 6} H 14 Q 6 ${box.h - 6} 6 ${box.h - 14} Z`} fill="#c29b70" />
      {/* Two copper-clad ground rods */}
      <rect x="44" y="18" width="9" height="44" rx="2" fill="#d97706" stroke={INK} strokeWidth="1.6" />
      <rect x="104" y="18" width="9" height="44" rx="2" fill="#d97706" stroke={INK} strokeWidth="1.6" />
      {/* Bonding jumper between the two rods */}
      <line x1="48" y1="24" x2="108" y2="24" stroke="#16a34a" strokeWidth="3.5" />
      <text x={box.w / 2} y="62" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#291a0a">
        {box.label} (250.53)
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
      <path d={d} fill="none" stroke={INK} strokeWidth="16" />
      <path d={d} fill="none" stroke={PVC} strokeWidth="11.5" />
    </g>
  )
}
