import type { NecCitation } from './types.ts'

export function formatCitation(citation: NecCitation): string {
  const place = citation.section.startsWith('Table')
    ? citation.section
    : `Section ${citation.section}`
  return `2023 NEC Chapter ${citation.chapter} · Article ${citation.article} · ${place} — ${citation.heading}`
}
