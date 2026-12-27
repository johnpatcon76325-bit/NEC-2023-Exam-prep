import type { WorkbenchScenario } from '../../wirelab/workbench/types.ts'

export function MiniSchematic({ scenario }: { scenario: WorkbenchScenario }) {
  if (scenario.kind === 'threeWay') {
    return (
      <svg className="wb-mini" viewBox="0 0 160 92" aria-label="3-way mini schematic">
        <rect x="0" y="0" width="160" height="92" rx="8" fill="#fff" stroke="#1c1914" strokeWidth="1.5" />
        <text x="8" y="14" fontSize="8" fontWeight="800" fill="#1c1914">
          3-WAY
        </text>
        <rect x="10" y="24" width="28" height="18" rx="3" fill="#efe6d2" stroke="#1c1914" />
        <rect x="10" y="54" width="28" height="18" rx="3" fill="#efe6d2" stroke="#1c1914" />
        <circle cx="118" cy="36" r="12" fill="#ffe14a" stroke="#1c1914" />
        <rect x="104" y="60" width="28" height="18" rx="3" fill="#fff" stroke="#1c1914" />
        <path d="M38 33 H70 V63 H38" fill="none" stroke="#d7263d" strokeWidth="2" />
        <path d="M38 33 H86 V36" fill="none" stroke="#1a1a1a" strokeWidth="2" />
        <path d="M118 48 V60" fill="none" stroke="#1a1a1a" strokeWidth="2" />
        <text x="12" y="36" fontSize="7" fill="#1c1914">
          S1
        </text>
        <text x="12" y="66" fontSize="7" fill="#1c1914">
          S2
        </text>
      </svg>
    )
  }
  return (
    <svg className="wb-mini" viewBox="0 0 160 92" aria-label="ATS mini schematic">
      <rect x="0" y="0" width="160" height="92" rx="8" fill="#fff" stroke="#1c1914" strokeWidth="1.5" />
      <text x="8" y="14" fontSize="8" fontWeight="800" fill="#1c1914">
        200A ATS
      </text>
      <rect x="8" y="22" width="36" height="18" rx="3" fill="#d5dde4" stroke="#1c1914" />
      <rect x="62" y="36" width="40" height="22" rx="3" fill="#f6d27a" stroke="#1c1914" />
      <rect x="116" y="22" width="36" height="18" rx="3" fill="#ef5b5b" stroke="#1c1914" />
      <rect x="62" y="66" width="40" height="18" rx="3" fill="#c5ced6" stroke="#1c1914" />
      <path d="M44 31 H62 V47" fill="none" stroke="#1a1a1a" strokeWidth="2" />
      <path d="M116 31 H102 V47" fill="none" stroke="#d7263d" strokeWidth="2" />
      <path d="M82 58 V66" fill="none" stroke="#1a1a1a" strokeWidth="2" />
      <text x="12" y="34" fontSize="7">
        MTR
      </text>
      <text x="70" y="50" fontSize="7">
        ATS
      </text>
      <text x="122" y="34" fontSize="7">
        GEN
      </text>
    </svg>
  )
}
