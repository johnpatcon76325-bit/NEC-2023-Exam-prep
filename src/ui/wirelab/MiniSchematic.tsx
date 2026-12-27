import type { WorkbenchScenario } from '../../wirelab/workbench/types.ts'

export function MiniSchematic({ scenario }: { scenario: WorkbenchScenario }) {
  if (scenario.kind === 'threeWay') {
    return (
      <svg className="wb-mini" viewBox="0 0 170 96" aria-label="3-way mini schematic">
        <rect x="0" y="0" width="170" height="96" rx="10" fill="#fff" stroke="#1c1914" strokeWidth="1.8" />
        <text x="10" y="15" fontSize="8.5" fontWeight="800" fill="#1c1914">
          3-WAY REFERENCE
        </text>
        {/* Switch 1 */}
        <rect x="10" y="26" width="32" height="24" rx="4" fill="#dbeafe" stroke="#1c1914" strokeWidth="1.2" />
        <text x="26" y="41" textAnchor="middle" fontSize="8" fontWeight="800" fill="#1e3a8a">
          SW1
        </text>
        {/* Switch 2 */}
        <rect x="10" y="60" width="32" height="24" rx="4" fill="#dbeafe" stroke="#1c1914" strokeWidth="1.2" />
        <text x="26" y="75" textAnchor="middle" fontSize="8" fontWeight="800" fill="#1e3a8a">
          SW2
        </text>
        {/* Light */}
        <circle cx="132" cy="52" r="15" fill="#fde047" stroke="#1c1914" strokeWidth="1.4" />
        <text x="132" y="55" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#1c1914">
          LIGHT
        </text>
        {/* Travelers (red) */}
        <path d="M42 34 H72 V68 H42" fill="none" stroke="#dc2626" strokeWidth="2" />
        <path d="M42 42 H82 V76 H42" fill="none" stroke="#dc2626" strokeWidth="2" strokeDasharray="3 2" />
        {/* Switched hot to light (black) */}
        <path d="M42 64 H104 V52 H117" fill="none" stroke="#1a1a1a" strokeWidth="2" />
        {/* Neutral tie (gray/white dashed) */}
        <path d="M26 50 V60 M26 84 V90 H132 V67" fill="none" stroke="#64748b" strokeWidth="1.6" strokeDasharray="3 2" />
        <text x="94" y="28" fontSize="6.8" fontWeight="700" fill="#dc2626">
          Travelers
        </text>
        <text x="88" y="88" fontSize="6.5" fontWeight="700" fill="#64748b">
          Neutrals tied
        </text>
      </svg>
    )
  }
  return (
    <svg className="wb-mini" viewBox="0 0 170 96" aria-label="ATS mini schematic">
      <rect x="0" y="0" width="170" height="96" rx="10" fill="#fff" stroke="#1c1914" strokeWidth="1.8" />
      <text x="10" y="15" fontSize="8.5" fontWeight="800" fill="#1c1914">
        200A SE ATS
      </text>
      <rect x="10" y="24" width="38" height="18" rx="3" fill="#cbd5e1" stroke="#1c1914" />
      <rect x="64" y="38" width="44" height="22" rx="3" fill="#fef3c7" stroke="#1c1914" />
      <rect x="122" y="24" width="38" height="18" rx="3" fill="#fca5a5" stroke="#1c1914" />
      <rect x="64" y="68" width="44" height="18" rx="3" fill="#cbd5e1" stroke="#1c1914" />
      <path d="M48 33 H64 V49" fill="none" stroke="#1a1a1a" strokeWidth="2" />
      <path d="M122 33 H108 V49" fill="none" stroke="#dc2626" strokeWidth="2" />
      <path d="M86 60 V68" fill="none" stroke="#1a1a1a" strokeWidth="2" />
      <text x="29" y="36" textAnchor="middle" fontSize="7" fontWeight="800">
        MTR
      </text>
      <text x="86" y="52" textAnchor="middle" fontSize="7" fontWeight="800">
        ATS+MBJ
      </text>
      <text x="141" y="36" textAnchor="middle" fontSize="7" fontWeight="800">
        GEN
      </text>
      <text x="86" y="80" textAnchor="middle" fontSize="7" fontWeight="800">
        PANEL
      </text>
    </svg>
  )
}
