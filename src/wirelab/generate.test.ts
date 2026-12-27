import { describe, expect, it } from 'vitest'
import { generateSession } from './generate.ts'
import { gradeScenario, solveScenario } from './grade.ts'
import { layoutScenario } from './layout.ts'
import { gecForElectrodes, table250_66Copper, table250_122Copper } from './nec.ts'
import { emptyPlay } from './grade.ts'
import type { ScenarioKind } from './types.ts'

const KINDS: ScenarioKind[] = ['ats200', 'service400', 'threeWay', 'gaugeMatch', 'meterGround']

describe('Wire Lab scenario generator', () => {
  it('builds a 5-scenario session that covers every category once', () => {
    const session = generateSession(42)
    expect(session.scenarios).toHaveLength(5)
    expect(new Set(session.scenarios.map((scenario) => scenario.kind))).toEqual(new Set(KINDS))
  })

  it('repeats the same layouts when the seed is unchanged', () => {
    expect(generateSession(99)).toEqual(generateSession(99))
  })

  it('varies meter side, materials, 400A variants, 3-way feeds, and loads across seeds', () => {
    const meterSides = new Set<string>()
    const materials = new Set<string>()
    const variants = new Set<string>()
    const feeds = new Set<string>()
    const orders = new Set<string>()
    const loadSets = new Set<string>()
    const supplies = new Set<string>()
    const styles = new Set<string>()
    const panelPlaces = new Set<string>()

    for (let seed = 1; seed <= 80; seed += 1) {
      const session = generateSession(seed)
      for (const scenario of session.scenarios) {
        if (scenario.kind === 'ats200') {
          meterSides.add(scenario.layout.meterSide ?? '')
          materials.add(scenario.layout.material ?? '')
          panelPlaces.add(scenario.layout.panelPlace ?? '')
        }
        if (scenario.kind === 'service400') variants.add(scenario.layout.variant ?? '')
        if (scenario.kind === 'threeWay') {
          feeds.add(scenario.layout.feed ?? '')
          orders.add(scenario.layout.order ?? '')
        }
        if (scenario.kind === 'gaugeMatch') loadSets.add(scenario.layout.loads ?? '')
        if (scenario.kind === 'meterGround') {
          supplies.add(scenario.layout.supply ?? '')
          styles.add(scenario.layout.style ?? '')
        }
      }
    }

    expect(meterSides).toEqual(new Set(['left', 'right']))
    expect(materials).toEqual(new Set(['2/0 AWG Cu', '4/0 AWG Al']))
    expect(panelPlaces).toEqual(new Set(['interior', 'exterior']))
    expect(variants).toEqual(new Set(['single-ats', 'dual-ats']))
    expect(feeds).toEqual(new Set(['sw1', 'sw2', 'light']))
    expect(orders.size).toBeGreaterThan(3)
    expect(loadSets.size).toBeGreaterThan(5)
    expect(supplies).toEqual(new Set(['overhead', 'underground']))
    expect(styles).toEqual(new Set(['combo', 'standalone']))
  })

  it('keeps ATS and decoy bays from overlapping', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const scenario = generateSession(seed).scenarios.find((entry) => entry.kind === 'ats200')
      if (!scenario) throw new Error('missing ATS scenario')
      const laid = layoutScenario(scenario, emptyPlay(scenario), 'portrait')
      const ats = laid.zones.find((zone) => zone.id === 'bay-ats')
      const decoy = laid.zones.find((zone) => zone.id === 'bay-decoy')
      if (!ats || !decoy) throw new Error('missing ATS bays')
      const overlapX = ats.x < decoy.x + decoy.w && decoy.x < ats.x + ats.w
      const overlapY = ats.y < decoy.y + decoy.h && decoy.y < ats.y + ats.h
      expect(overlapX && overlapY).toBe(false)
    }
  })

  it('grades a solved session as a perfect pass', () => {
    const session = generateSession(7)
    for (const scenario of session.scenarios) {
      const report = gradeScenario(scenario, solveScenario(scenario))
      expect(report.passed, `${scenario.kind}: ${report.checks.filter((check) => !check.ok).map((check) => check.id).join(',')}`).toBe(true)
    }
  })
})

describe('NEC 2023 Wire Lab tables', () => {
  it('sizes dwelling services, EGCs, and GECs from the 2023 tables', () => {
    expect(table250_66Copper('2/0 AWG Cu')).toBe('4 AWG Cu')
    expect(table250_66Copper('4/0 AWG Al')).toBe('4 AWG Cu')
    expect(table250_66Copper('400 kcmil Cu')).toBe('1/0 AWG Cu')
    expect(table250_66Copper('600 kcmil Al')).toBe('1/0 AWG Cu')
    expect(table250_122Copper(15)).toBe('14 AWG Cu')
    expect(table250_122Copper(20)).toBe('12 AWG Cu')
    expect(table250_122Copper(200)).toBe('6 AWG Cu')
    expect(table250_122Copper(400)).toBe('3 AWG Cu')
    expect(gecForElectrodes('4 AWG Cu', 'rods').required).toBe('6 AWG Cu')
    expect(gecForElectrodes('1/0 AWG Cu', 'ufer').required).toBe('4 AWG Cu')
    expect(gecForElectrodes('1/0 AWG Cu', 'both').required).toBe('1/0 AWG Cu')
  })
})
