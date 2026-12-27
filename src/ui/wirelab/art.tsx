import type { SceneMark } from '../../wirelab/types.ts'

const INK = '#1b1406'
const PVC = '#9aa3ad'

export function SceneArt({ marks }: { marks: SceneMark[] }) {
  return (
    <svg className="wl-svg" viewBox="0 0 360 400" role="img" aria-label="Cartoon wiring scene">
      <rect x="0" y="0" width="360" height="400" rx="18" fill="#d7ecf7" />
      <rect x="0" y="250" width="360" height="150" fill="#c8b48a" />
      <rect x="0" y="246" width="360" height="8" fill="#8d7348" />
      {marks.map((mark) => (
        <g key={mark.id} transform={`translate(${mark.x} ${mark.y})`}>
          <Equipment mark={mark} />
        </g>
      ))}
    </svg>
  )
}

function Equipment({ mark }: { mark: SceneMark }) {
  if (mark.kind === 'wall') return <HouseWall interior={mark.label === 'interior'} />
  if (mark.kind === 'meter' || mark.kind === 'meter320' || mark.kind === 'meterMain') {
    return <MeterCan mark={mark} />
  }
  if (mark.kind === 'panel200' || mark.kind === 'panel400') return <Panel mark={mark} />
  if (mark.kind === 'ats' || mark.kind === 'disconnect') return <Cabinet mark={mark} fill="#f0a202" />
  if (mark.kind === 'generator') return <Generator mark={mark} />
  if (mark.kind === 'switch') return <SwitchArt mark={mark} />
  if (mark.kind === 'light') return <LightArt mark={mark} />
  if (mark.kind === 'outlet') return <OutletArt mark={mark} />
  if (mark.kind === 'rods') return <Rods />
  if (mark.kind === 'ufer') return <Ufer />
  if (mark.kind === 'mast') return <Mast />
  if (mark.kind === 'lateral') return <Lateral />
  if (mark.kind === 'house') return <TinyHouse />
  return <Cabinet mark={mark} fill="#8aa0b5" />
}

function HouseWall({ interior }: { interior: boolean }) {
  return (
    <g>
      <rect x="8" y="8" width="344" height="150" rx="12" fill={interior ? '#f4e2c4' : '#efe0c4'} stroke={INK} strokeWidth="3" />
      <text x="18" y="28" fontSize="11" fontWeight="700" fill="#6d5a3a">
        {interior ? 'Inside wall' : 'Outside wall'}
      </text>
    </g>
  )
}

function MeterCan({ mark }: { mark: SceneMark }) {
  const dual = mark.kind === 'meter320'
  return (
    <g>
      <rect x="8" y="10" width={mark.w - 16} height={mark.h - 18} rx="12" fill="#cfd6de" stroke={INK} strokeWidth="3" />
      <circle cx={mark.w / 2} cy={mark.h / 2 - 4} r="26" fill="#eef6fb" stroke={INK} strokeWidth="3" />
      <circle cx={mark.w / 2} cy={mark.h / 2 - 4} r="8" fill="#f0a202" stroke={INK} strokeWidth="2" />
      <rect x="18" y={mark.h - 36} width="28" height="10" rx="2" fill="#1b1406" />
      <rect x={mark.w - 46} y={mark.h - 36} width="28" height="10" rx="2" fill="#1b1406" />
      {dual && <rect x={mark.w / 2 - 14} y={mark.h - 36} width="28" height="10" rx="2" fill="#1b1406" />}
      <Label x={mark.w / 2} y={mark.h - 8} text={mark.label} />
    </g>
  )
}

function Panel({ mark }: { mark: SceneMark }) {
  return (
    <g>
      <rect x="6" y="6" width={mark.w - 12} height={mark.h - 16} rx="10" fill="#b7c0c8" stroke={INK} strokeWidth="3" />
      {Array.from({ length: 6 }, (_, index) => (
        <rect
          key={index}
          x={22 + (index % 2) * 48}
          y={20 + Math.floor(index / 2) * 18}
          width="36"
          height="12"
          rx="2"
          fill="#2b3644"
          stroke={INK}
          strokeWidth="1.5"
        />
      ))}
      <Label x={mark.w / 2} y={mark.h - 2} text={mark.label} />
    </g>
  )
}

function Cabinet({ mark, fill }: { mark: SceneMark; fill: string }) {
  return (
    <g>
      <rect x="8" y="8" width={mark.w - 16} height={mark.h - 18} rx="10" fill={fill} stroke={INK} strokeWidth="3" />
      <Label x={mark.w / 2} y={mark.h - 2} text={mark.label} />
    </g>
  )
}

function Generator({ mark }: { mark: SceneMark }) {
  return (
    <g>
      <rect x="10" y="22" width={mark.w - 20} height={mark.h - 40} rx="12" fill="#ef5b5b" stroke={INK} strokeWidth="3" />
      <circle cx="34" cy={mark.h - 16} r="10" fill="#2b3644" stroke={INK} strokeWidth="2" />
      <circle cx={mark.w - 34} cy={mark.h - 16} r="10" fill="#2b3644" stroke={INK} strokeWidth="2" />
      <Label x={mark.w / 2} y={16} text={mark.label} />
    </g>
  )
}

function SwitchArt({ mark }: { mark: SceneMark }) {
  return (
    <g>
      <rect x="8" y="8" width={mark.w - 16} height={mark.h - 16} rx="12" fill="#f7f1e4" stroke={INK} strokeWidth="3" />
      <rect x={mark.w / 2 - 10} y="28" width="20" height="32" rx="6" fill="#efe4c8" stroke={INK} strokeWidth="2" />
      <circle cx={mark.w / 2} cy="78" r="8" fill="#1b1406" stroke={INK} strokeWidth="2" />
      <circle cx="36" cy="78" r="8" fill="#d9dee6" stroke={INK} strokeWidth="2" />
      <circle cx="36" cy="122" r="8" fill="#d4a017" stroke={INK} strokeWidth="2" />
      <circle cx={mark.w - 36} cy="122" r="8" fill="#d4a017" stroke={INK} strokeWidth="2" />
      <circle cx={mark.w / 2} cy="148" r="8" fill="#1fbf75" stroke={INK} strokeWidth="2" />
      <text x="12" y="20" fontSize="10" fontWeight="700" fill={INK}>
        {mark.label}
      </text>
      <text x={mark.w / 2} y="72" fontSize="9" textAnchor="middle" fill={INK}>COM</text>
      <text x="36" y="72" fontSize="9" textAnchor="middle" fill={INK}>N</text>
      <text x="36" y="116" fontSize="9" textAnchor="middle" fill={INK}>T</text>
      <text x={mark.w - 36} y="116" fontSize="9" textAnchor="middle" fill={INK}>T</text>
      <text x={mark.w / 2} y="142" fontSize="9" textAnchor="middle" fill={INK}>G</text>
    </g>
  )
}

function LightArt({ mark }: { mark: SceneMark }) {
  const brass = mark.meta?.finish !== 'silver'
  return (
    <g>
      <rect x="8" y="8" width={mark.w - 16} height={mark.h - 16} rx="12" fill="#fff8ea" stroke={INK} strokeWidth="3" />
      <circle cx={mark.w / 2} cy="58" r="22" fill={brass ? '#e0b15a' : '#d5dde6'} stroke={INK} strokeWidth="3" />
      <circle cx="40" cy="118" r="8" fill="#d4a017" stroke={INK} strokeWidth="2" />
      <circle cx={mark.w - 40} cy="118" r="8" fill="#d9dee6" stroke={INK} strokeWidth="2" />
      <circle cx={mark.w / 2} cy="148" r="8" fill="#1fbf75" stroke={INK} strokeWidth="2" />
      <text x="12" y="20" fontSize="10" fontWeight="700" fill={INK}>
        {mark.label}
      </text>
    </g>
  )
}

function OutletArt({ mark }: { mark: SceneMark }) {
  return (
    <g>
      <rect x="8" y="8" width={mark.w - 16} height={mark.h - 16} rx="12" fill="#f4efe4" stroke={INK} strokeWidth="3" />
      <rect x={mark.w / 2 - 22} y="32" width="44" height="52" rx="8" fill="#fff" stroke={INK} strokeWidth="2" />
      <rect x={mark.w / 2 - 10} y="42" width="6" height="12" rx="1" fill={INK} />
      <rect x={mark.w / 2 + 4} y="42" width="6" height="12" rx="1" fill={INK} />
      <circle cx={mark.w / 2} cy="66" r="4" fill={INK} />
      <circle cx="40" cy="118" r="8" fill="#d4a017" stroke={INK} strokeWidth="2" />
      <circle cx={mark.w - 40} cy="118" r="8" fill="#d9dee6" stroke={INK} strokeWidth="2" />
      <circle cx={mark.w / 2} cy="148" r="8" fill="#1fbf75" stroke={INK} strokeWidth="2" />
      <text x="12" y="20" fontSize="10" fontWeight="700" fill={INK}>
        {mark.label}
      </text>
    </g>
  )
}

function Rods() {
  return (
    <g>
      <rect x="18" y="4" width="8" height="24" fill="#c98404" stroke={INK} strokeWidth="2" />
      <rect x="40" y="4" width="8" height="24" fill="#c98404" stroke={INK} strokeWidth="2" />
      <text x="0" y="32" fontSize="10" fontWeight="700" fill={INK}>
        Rods
      </text>
    </g>
  )
}

function Ufer() {
  return (
    <g>
      <rect x="4" y="8" width="70" height="16" rx="4" fill="#b7c0c8" stroke={INK} strokeWidth="2" />
      <text x="8" y="20" fontSize="10" fontWeight="700" fill={INK}>
        Ufer
      </text>
    </g>
  )
}

function Mast() {
  return (
    <g>
      <rect x="18" y="0" width="12" height="70" fill={PVC} stroke={INK} strokeWidth="2" />
      <path d="M8 8 H40" stroke={INK} strokeWidth="3" />
    </g>
  )
}

function Lateral() {
  return <rect x="0" y="10" width="140" height="14" rx="7" fill={PVC} stroke={INK} strokeWidth="2" />
}

function TinyHouse() {
  return (
    <g>
      <polygon points="10,40 60,8 110,40" fill="#ef5b5b" stroke={INK} strokeWidth="3" />
      <rect x="22" y="40" width="76" height="28" fill="#f4e2c4" stroke={INK} strokeWidth="3" />
    </g>
  )
}

function Label({ x, y, text }: { x: number; y: number; text: string }) {
  return (
      <text x={x} y={y} fontSize="13" fontWeight="700" textAnchor="middle" fill={INK}>
      {text}
    </text>
  )
}

export function PvcRun({ x, y, w }: { x: number; y: number; w: number }) {
  return <rect x={x} y={y} width={w} height="12" rx="6" fill={PVC} stroke={INK} strokeWidth="2" />
}
