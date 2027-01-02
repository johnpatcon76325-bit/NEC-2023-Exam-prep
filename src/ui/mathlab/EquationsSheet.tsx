import { useState } from 'react'
import { EQUATION_GROUPS, QUICK_CONSTANTS } from '../../mathlab/equations.ts'
import type { MathCategory } from '../../mathlab/types.ts'

interface EquationsSheetProps {
  open: boolean
  onToggle: () => void
  highlightCategory?: MathCategory | null
}

export function EquationsSheet({ open, onToggle, highlightCategory = null }: EquationsSheetProps) {
  const [filter, setFilter] = useState<MathCategory | 'all'>('all')

  const visibleGroups =
    filter === 'all' ? EQUATION_GROUPS : EQUATION_GROUPS.filter((group) => group.category === filter)

  return (
    <div className="ml-eq-corner" data-testid="equations-corner">
      <button
        type="button"
        className={open ? 'ml-eq-btn is-open' : 'ml-eq-btn'}
        aria-expanded={open}
        data-testid="equations-toggle"
        onClick={onToggle}
      >
        <span className="ml-eq-sigma" aria-hidden="true">
          Σ
        </span>
        <span>{open ? 'Hide Equations' : 'Equations'}</span>
      </button>

      {open && (
        <aside className="ml-eq-panel" aria-label="NEC 2023 equations reference" data-testid="equations-panel">
          <div className="ml-eq-head">
            <div>
              <p className="brand-kicker">Quick Reference</p>
              <h3>Electrical Equations</h3>
            </div>
            <button type="button" className="ml-eq-close" onClick={onToggle} aria-label="Close equations">
              ✕
            </button>
          </div>

          <div className="ml-eq-filters" role="group" aria-label="Filter equation category">
            <button
              type="button"
              className={filter === 'all' ? 'ml-eq-pill is-on' : 'ml-eq-pill'}
              onClick={() => setFilter('all')}
            >
              All
            </button>
            {EQUATION_GROUPS.map((group) => (
              <button
                key={group.category}
                type="button"
                className={
                  filter === group.category
                    ? 'ml-eq-pill is-on'
                    : highlightCategory === group.category
                      ? 'ml-eq-pill is-hint'
                      : 'ml-eq-pill'
                }
                onClick={() => setFilter(group.category)}
              >
                {group.shortTitle}
              </button>
            ))}
          </div>

          <div className="ml-eq-body">
            {visibleGroups.map((group) => (
              <section
                key={group.category}
                className={
                  highlightCategory === group.category ? 'ml-eq-group is-highlighted' : 'ml-eq-group'
                }
              >
                <h4>{group.title}</h4>
                <ul className="ml-eq-list">
                  {group.items.map((item) => (
                    <li key={item.id}>
                      <div className="ml-eq-row">
                        <span className="ml-eq-name">{item.label}</span>
                        <span className="section-no">{item.necRef}</span>
                      </div>
                      <code className="ml-eq-formula">{item.formula}</code>
                      <p className="ml-eq-note">{item.note}</p>
                    </li>
                  ))}
                </ul>
              </section>
            ))}

            <section className="ml-eq-constants">
              <h4>Key NEC Constants</h4>
              <ul>
                {QUICK_CONSTANTS.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </section>
          </div>
        </aside>
      )}
    </div>
  )
}
