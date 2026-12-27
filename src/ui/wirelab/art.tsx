import type { Device, PlacementState } from '../../wirelab/types.ts'

const INK = '#243040'
const PVC = '#9aa3ad'

interface ArtProps {
  device: Device
  play: PlacementState
  live?: boolean
}

export function DeviceArt({ device, play, live }: ArtProps) {
  if (device.kind === 'meter' || device.kind === 'meter320' || device.kind === 'meterMain') return <MeterArt device={device} live={live} />
  if (device.kind === 'panel200' || device.kind === 'panel400') return <PanelArt device={device} play={play} live={live} />
  if (device.kind === 'ats' || device.kind === 'disconnect') return <AtsArt device={device} play={play} live={live} />
  if (device.kind === 'generator') return <GeneratorArt device={device} live={live} />
  if (device.kind === 'switch') return <SwitchArt device={device} play={play} />
  if (device.kind === 'light') return <LightArt device={device} live={live} />
  if (device.kind === 'outlet') return <OutletArt device={device} live={live} />
  if (device.kind === 'rods') return <RodsArt device={device} />
  if (device.kind === 'ufer') return <UferArt device={device} />
  if (device.kind === 'mast') return <MastArt device={device} />
  if (device.kind === 'lateral') return <LateralArt device={device} />
  if (device.kind === 'house') return <HouseArt device={device} />
  if (device.kind === 'source') return <SourceArt device={device} />
  if (device.kind === 'appliance') return <ApplianceArt device={device} live={live} />
  return null
}

function MeterArt({ device, live }: { device: Device; live?: boolean }) {
  const dual = device.kind === 'meter320'
  return (
    <g>
      <rect x={device.x} y={device.y} width={device.w} height={device.h} rx="14" fill="#d5dde4" stroke={INK} strokeWidth="3" />
      <rect x={device.x + 10} y={device.y + 10} width={device.w - 20} height="22" rx="6" fill="#eef3f7" stroke={INK} strokeWidth="1.5" />
      <text x={device.x + device.w / 2} y={device.y + 26} textAnchor="middle" fontSize="11" fontWeight="800" fill={INK}>
        {device.label}
      </text>
      <circle cx={device.x + device.w / 2} cy={device.y + device.h / 2 + 4} r="28" fill={live ? '#fff6c8' : '#f7fbfe'} stroke={INK} strokeWidth="3" />
      <circle cx={device.x + device.w / 2} cy={device.y + device.h / 2 + 4} r="8" fill={live ? '#f0a202' : '#c5ced6'} stroke={INK} strokeWidth="2" />
      <text x={device.x + 18} y={device.y + 48} fontSize="9" fontWeight="800" fill="#8a1c1c">LINE</text>
      <text x={device.x + 18} y={device.y + device.h - 12} fontSize="9" fontWeight="800" fill="#1d4f8a">LOAD</text>
      {dual && (
        <text x={device.x + device.w - 18} y={device.y + device.h - 36} textAnchor="end" fontSize="9" fontWeight="800" fill="#1d4f8a">
          LOAD B
        </text>
      )}
    </g>
  )
}

function PanelArt({ device, play, live }: { device: Device; play: PlacementState; live?: boolean }) {
  const branches = Number(device.meta?.branches ?? 6)
  return (
    <g>
      <rect x={device.x} y={device.y} width={device.w} height={device.h} rx="12" fill="#c5ced6" stroke={INK} strokeWidth="3" />
      <rect x={device.x + 8} y={device.y + 8} width={device.w - 16} height="20" rx="5" fill={live ? '#1fbf75' : '#2b3644'} />
      <text x={device.x + device.w / 2} y={device.y + 22} textAnchor="middle" fontSize="11" fontWeight="800" fill={live ? '#062215' : '#eef3f8'}>
        {device.label}
      </text>
      {Array.from({ length: Math.min(branches, 6) }, (_, index) => {
        const loadId = Object.keys(play.assignments)[index]
        const rating = loadId ? play.assignments[loadId]?.breaker : undefined
        return (
          <g key={index}>
            <rect x={device.x + 16} y={device.y + 40 + index * 18} width={device.w - 52} height="14" rx="3" fill="#2b3644" stroke={INK} strokeWidth="1.2" />
            <text x={device.x + 22} y={device.y + 51 + index * 18} fontSize="9" fontWeight="700" fill="#eef3f8">
              {rating ?? 'BRK'}
            </text>
          </g>
        )
      })}
      <rect x={device.x + 14} y={device.y + device.h - 40} width={device.w / 2 - 22} height="10" rx="2" fill="#d9dee6" stroke={INK} strokeWidth="1.2" />
      <rect x={device.x + device.w / 2 + 8} y={device.y + device.h - 40} width={device.w / 2 - 22} height="10" rx="2" fill="#1fbf75" stroke={INK} strokeWidth="1.2" />
    </g>
  )
}

function AtsArt({ device, play, live }: { device: Device; play: PlacementState; live?: boolean }) {
  const bonded = device.zoneId ? play.bonds[`${device.id}-mbj`] === 'mbj' : false
  return (
    <g>
      <rect x={device.x} y={device.y} width={device.w} height={device.h} rx="12" fill={live ? '#ffd56a' : device.kind === 'disconnect' ? '#f3d48a' : '#f0a202'} stroke={INK} strokeWidth="3" />
      <text x={device.x + device.w / 2} y={device.y + 18} textAnchor="middle" fontSize="11" fontWeight="800" fill={INK}>
        {device.label}
      </text>
      <text x={device.x + 14} y={device.y + 28} fontSize="8" fontWeight="800" fill={INK}>UTILITY</text>
      <text x={device.x + 14} y={device.y + 58} fontSize="8" fontWeight="800" fill={INK}>GEN</text>
      <text x={device.x + 14} y={device.y + 90} fontSize="8" fontWeight="800" fill={INK}>LOAD</text>
      <rect x={device.x + 16} y={device.y + device.h - 40} width="36" height="10" rx="2" fill="#d9dee6" stroke={INK} strokeWidth="1.2" />
      <rect x={device.x + device.w - 52} y={device.y + device.h - 40} width="36" height="10" rx="2" fill="#1fbf75" stroke={INK} strokeWidth="1.2" />
      <circle cx={device.x + device.w / 2} cy={device.y + device.h - 28} r="7" fill={bonded ? '#f0a202' : '#fff'} stroke={INK} strokeWidth="2" />
      <text x={device.x + device.w / 2} y={device.y + device.h - 10} textAnchor="middle" fontSize="8" fontWeight="800" fill={INK}>
        MBJ
      </text>
    </g>
  )
}

function GeneratorArt({ device, live }: { device: Device; live?: boolean }) {
  return (
    <g>
      <rect x={device.x + 8} y={device.y + 18} width={device.w - 16} height={device.h - 36} rx="12" fill={live ? '#ff8a80' : '#ef5b5b'} stroke={INK} strokeWidth="3" />
      <circle cx={device.x + 32} cy={device.y + device.h - 16} r="10" fill="#2b3644" stroke={INK} strokeWidth="2" />
      <circle cx={device.x + device.w - 32} cy={device.y + device.h - 16} r="10" fill="#2b3644" stroke={INK} strokeWidth="2" />
      <text x={device.x + device.w / 2} y={device.y + 16} textAnchor="middle" fontSize="11" fontWeight="800" fill={INK}>
        {device.label}
      </text>
    </g>
  )
}

function SwitchArt({ device, play }: { device: Device; play: PlacementState }) {
  const on = Boolean(play.switchOn[device.id])
  return (
    <g>
      <rect x={device.x} y={device.y} width={device.w} height={device.h} rx="14" fill="#f7f1e4" stroke={INK} strokeWidth="3" />
      <text x={device.x + 12} y={device.y + 20} fontSize="12" fontWeight="800" fill={INK}>
        {device.label}
      </text>
      <rect x={device.x + device.w / 2 - 16} y={device.y + 36} width="32" height="78" rx="10" fill="#efe4c8" stroke={INK} strokeWidth="2.5" />
      <rect
        x={device.x + device.w / 2 - 12}
        y={on ? device.y + 42 : device.y + 78}
        width="24"
        height="32"
        rx="8"
        fill={on ? '#f0a202' : '#d9dee6'}
        stroke={INK}
        strokeWidth="2"
      />
      <text x={device.x + device.w / 2} y={device.y + 132} textAnchor="middle" fontSize="10" fontWeight="800" fill={INK}>
        {on ? 'ON' : 'OFF'}
      </text>
      <text x={device.x + device.w / 2} y={device.y + 160} textAnchor="middle" fontSize="9" fontWeight="800" fill={INK}>COM</text>
      <text x={device.x + 40} y={device.y + 160} textAnchor="middle" fontSize="9" fontWeight="800" fill={INK}>N</text>
      <text x={device.x + 40} y={device.y + 196} textAnchor="middle" fontSize="9" fontWeight="800" fill={INK}>T</text>
      <text x={device.x + device.w - 40} y={device.y + 196} textAnchor="middle" fontSize="9" fontWeight="800" fill={INK}>T</text>
    </g>
  )
}

function LightArt({ device, live }: { device: Device; live?: boolean }) {
  return (
    <g>
      <rect x={device.x} y={device.y} width={device.w} height={device.h} rx="14" fill="#fff8ea" stroke={INK} strokeWidth="3" />
      <text x={device.x + 12} y={device.y + 20} fontSize="12" fontWeight="800" fill={INK}>
        {device.label}
      </text>
      {live && <circle cx={device.x + device.w / 2} cy={device.y + 88} r="52" fill="#ffe082" opacity="0.7" />}
      <circle cx={device.x + device.w / 2} cy={device.y + 88} r="30" fill={live ? '#fff176' : '#e0b15a'} stroke={INK} strokeWidth="3" />
      {live && <circle cx={device.x + device.w / 2} cy={device.y + 88} r="16" fill="#fffde7" />}
      <rect x={device.x + device.w / 2 - 12} y={device.y + 116} width="24" height="16" rx="3" fill="#c5ced6" stroke={INK} strokeWidth="2" />
      <text x={device.x + 48} y={device.y + 188} textAnchor="middle" fontSize="9" fontWeight="800" fill={INK}>HOT</text>
      <text x={device.x + 132} y={device.y + 188} textAnchor="middle" fontSize="9" fontWeight="800" fill={INK}>N</text>
    </g>
  )
}

function OutletArt({ device, live }: { device: Device; live?: boolean }) {
  return (
    <g>
      <rect x={device.x} y={device.y} width={device.w} height={device.h} rx="14" fill="#f4efe4" stroke={INK} strokeWidth="3" />
      <text x={device.x + 12} y={device.y + 20} fontSize="12" fontWeight="800" fill={INK}>
        {device.label}
      </text>
      <rect x={device.x + device.w / 2 - 28} y={device.y + 40} width="56" height="70" rx="10" fill="#fff" stroke={INK} strokeWidth="2.5" />
      <rect x={device.x + device.w / 2 - 12} y={device.y + 54} width="7" height="16" rx="1" fill={INK} />
      <rect x={device.x + device.w / 2 + 5} y={device.y + 54} width="7" height="16" rx="1" fill={INK} />
      <circle cx={device.x + device.w / 2} cy={device.y + 86} r="5" fill={INK} />
      <circle cx={device.x + device.w / 2 + 40} cy={device.y + 48} r="7" fill={live ? '#1fbf75' : '#c5ced6'} stroke={INK} strokeWidth="1.5" />
      <text x={device.x + 48} y={device.y + 188} textAnchor="middle" fontSize="9" fontWeight="800" fill={INK}>HOT</text>
      <text x={device.x + 132} y={device.y + 188} textAnchor="middle" fontSize="9" fontWeight="800" fill={INK}>N</text>
    </g>
  )
}

function ApplianceArt({ device, live }: { device: Device; live?: boolean }) {
  const art = device.meta?.art ?? 'lamp'
  return (
    <g>
      <rect x={device.x} y={device.y} width={device.w} height={device.h} rx="14" fill={live ? '#fff4c4' : '#f7f1e4'} stroke={INK} strokeWidth="3" />
      <text x={device.x + 10} y={device.y + 18} fontSize="11" fontWeight="800" fill={INK}>
        {device.label}
      </text>
      <text x={device.x + 10} y={device.y + 34} fontSize="10" fontWeight="700" fill="#5c6b7a">
        {device.meta?.amps ?? ''}A
      </text>
      {art === 'dryer' && <rect x={device.x + 48} y={device.y + 42} width="56" height="48" rx="8" fill="#d5dde4" stroke={INK} strokeWidth="2" />}
      {art === 'range' && <rect x={device.x + 40} y={device.y + 42} width="72" height="48" rx="6" fill="#cfd6de" stroke={INK} strokeWidth="2" />}
      {art === 'ev' && <rect x={device.x + 52} y={device.y + 40} width="48" height="52" rx="8" fill="#1fbf75" stroke={INK} strokeWidth="2" />}
      {art === 'gfci' && <rect x={device.x + 58} y={device.y + 42} width="40" height="50" rx="8" fill="#fff" stroke={INK} strokeWidth="2" />}
      {art === 'lamp' && <circle cx={device.x + device.w / 2} cy={device.y + 64} r="18" fill={live ? '#ffeb3b' : '#e0b15a'} stroke={INK} strokeWidth="2" />}
      {art === 'heater' && <rect x={device.x + 50} y={device.y + 40} width="52" height="52" rx="8" fill="#ef5b5b" stroke={INK} strokeWidth="2" />}
      {art === 'meter' && <circle cx={device.x + device.w / 2} cy={device.y + 64} r="20" fill="#eef6fb" stroke={INK} strokeWidth="2" />}
    </g>
  )
}

function RodsArt({ device }: { device: Device }) {
  return (
    <g>
      <rect x={device.x + 28} y={device.y + 4} width="8" height="28" fill="#c98404" stroke={INK} strokeWidth="2" />
      <rect x={device.x + 52} y={device.y + 4} width="8" height="28" fill="#c98404" stroke={INK} strokeWidth="2" />
      <text x={device.x + 8} y={device.y + 48} fontSize="11" fontWeight="800" fill={INK}>Ground rods</text>
    </g>
  )
}

function UferArt({ device }: { device: Device }) {
  return (
    <g>
      <rect x={device.x + 8} y={device.y + 8} width={device.w - 16} height="18" rx="4" fill="#b7c0c8" stroke={INK} strokeWidth="2" />
      <text x={device.x + 12} y={device.y + 44} fontSize="11" fontWeight="800" fill={INK}>Ufer</text>
    </g>
  )
}

function MastArt({ device }: { device: Device }) {
  return (
    <g>
      <rect x={device.x + 16} y={device.y} width="14" height={device.h} fill={PVC} stroke={INK} strokeWidth="2" />
      <path d={`M ${device.x + 4} ${device.y + 10} H ${device.x + 42}`} stroke={INK} strokeWidth="3" />
    </g>
  )
}

function LateralArt({ device }: { device: Device }) {
  return <rect x={device.x} y={device.y + 10} width={device.w} height="16" rx="8" fill={PVC} stroke={INK} strokeWidth="2" />
}

function HouseArt({ device }: { device: Device }) {
  return (
    <g>
      <polygon points={`${device.x + 10},${device.y + 36} ${device.x + 60},${device.y + 6} ${device.x + 110},${device.y + 36}`} fill="#ef5b5b" stroke={INK} strokeWidth="3" />
      <rect x={device.x + 22} y={device.y + 36} width="76" height="32" fill="#f4e2c4" stroke={INK} strokeWidth="3" />
    </g>
  )
}

function SourceArt({ device }: { device: Device }) {
  return (
    <g>
      <rect x={device.x} y={device.y} width={device.w} height={device.h} rx="12" fill="#e8eef3" stroke={INK} strokeWidth="2.5" />
      <text x={device.x + 12} y={device.y + 18} fontSize="11" fontWeight="800" fill={INK}>Power in</text>
    </g>
  )
}

export function ScrewMark({ x, y, screw, selected }: { x: number; y: number; screw: string; selected: boolean }) {
  const fill =
    screw === 'black' ? '#1b1406' : screw === 'brass' ? '#d4a017' : screw === 'silver' ? '#d9dee6' : screw === 'green' ? '#1fbf75' : screw === 'bond' ? '#f0a202' : '#8aa0b5'
  return (
    <g>
      {selected && <circle cx={x} cy={y} r="16" fill="none" stroke="#f0a202" strokeWidth="3" />}
      <circle cx={x} cy={y} r="8" fill={fill} stroke={INK} strokeWidth="2" />
      <path d={`M ${x - 4} ${y} H ${x + 4} M ${x} ${y - 4} V ${y + 4}`} stroke={screw === 'black' ? '#f4f1ea' : INK} strokeWidth="1.4" />
    </g>
  )
}
