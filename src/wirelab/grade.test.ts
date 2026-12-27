import { describe, expect, it } from 'vitest'
import { generateSession } from './generate.ts'
import { emptyPlay, gradeScenario, solveScenario } from './grade.ts'
import { tapTerminal, tapZone, undoPlay } from './play.ts'
import { emptyWireLabStats, loadWireLabStats, recordWireLabSession, saveWireLabStats } from './storage.ts'

function scenarioOf(kind: string, seed = 11) {
  const scenario = generateSession(seed).scenarios.find((entry) => entry.kind === kind)
  if (!scenario) throw new Error(`Missing ${kind}`)
  return scenario
}

describe('Wire Lab grading', () => {
  it('fails an empty 200A ATS scenario and cites the bonding rules', () => {
    const scenario = scenarioOf('ats200')
    const report = gradeScenario(scenario, emptyPlay(scenario))
    expect(report.passed).toBe(false)
    expect(report.checks.some((check) => check.citation === '250.24(C)' && !check.ok)).toBe(true)
    expect(report.checks.some((check) => check.citation === '250.24(B)')).toBe(true)
    expect(report.checks.some((check) => check.citation === '250.142(B)' && !check.ok)).toBe(true)
  })

  it('fails when the main bonding jumper is put in the downstream panel', () => {
    const scenario = scenarioOf('ats200')
    const play = solveScenario(scenario)
    play.bonds['panel-mbj'] = 'mbj'
    const report = gradeScenario(scenario, play)
    expect(report.passed).toBe(false)
    const miss = report.checks.find((check) => check.id === 'panel-isolated')
    expect(miss?.ok).toBe(false)
    expect(miss?.citation).toBe('250.24(B)')
  })

  it('fails a non-SE transfer switch in the service bay', () => {
    const scenario = scenarioOf('ats200')
    const play = solveScenario(scenario)
    play.placements['bay-ats'] = 'ats-nonse'
    const report = gradeScenario(scenario, play)
    expect(report.checks.find((check) => check.id === 'ats-bay')?.ok).toBe(false)
  })

  it('accepts either traveler pairing on a 3-way', () => {
    const scenario = scenarioOf('threeWay')
    const play = solveScenario(scenario)
    play.wires = play.wires.filter((wire) => wire.a !== 'sw1-t1' && wire.a !== 'sw1-t2' && wire.b !== 'sw1-t1' && wire.b !== 'sw1-t2')
    play.wires.push({ id: 't-a', color: 'red', gauge: '14 AWG Cu', a: 'sw1-t1', b: 'sw2-t2' })
    play.wires.push({ id: 't-b', color: 'red', gauge: '14 AWG Cu', a: 'sw1-t2', b: 'sw2-t1' })
    expect(gradeScenario(scenario, play).passed).toBe(true)
  })

  it('fails a switched neutral on the 3-way light', () => {
    const scenario = scenarioOf('threeWay')
    const play = solveScenario(scenario)
    play.wires.push({ id: 'bad-n', color: 'white', gauge: '14 AWG Cu', a: 'lt-neu', b: 'sw1-com' })
    const report = gradeScenario(scenario, play)
    expect(report.passed).toBe(false)
    expect(report.checks.find((check) => check.id === 'no-stray')?.ok).toBe(false)
  })

  it('requires the 240.4(D) and 310.12 matches on the gauge lab', () => {
    const scenario = scenarioOf('gaugeMatch')
    const play = solveScenario(scenario)
    const first = scenario.loads[0]
    if (!first) throw new Error('missing load')
    play.assignments[first.id] = { gauge: '6 AWG Cu', breaker: '15A' }
    const report = gradeScenario(scenario, play)
    expect(report.passed).toBe(false)
    expect(report.checks.find((check) => check.id === `assign-${first.id}`)?.ok).toBe(false)
  })

  it('places, undoes, and lands a tray item on a target', () => {
    const scenario = scenarioOf('ats200')
    let play = emptyPlay(scenario)
    play = { ...play, selectedItemId: 'ats-se-200' }
    play = tapZone(scenario, play, 'bay-ats')
    expect(play.placements['bay-ats']).toBe('ats-se-200')
    play = undoPlay(play)
    expect(play.placements['bay-ats']).toBeUndefined()
  })

  it('connects two terminals after a conductor is selected', () => {
    let play = emptyPlay()
    play = { ...play, tool: 'wire', selectedColor: 'black', selectedGauge: '14 AWG Cu' }
    play = tapTerminal(play, 'pwr-hot')
    play = tapTerminal(play, 'sw1-com')
    expect(play.wires).toEqual([{ id: 'wire-1', color: 'black', gauge: '14 AWG Cu', a: 'pwr-hot', b: 'sw1-com' }])
  })
})

describe('Wire Lab storage', () => {
  it('round-trips stats and recovers from corrupt data', () => {
    const storage = new Map<string, string>()
    const memory = {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value)
      },
    }
    const stats = recordWireLabSession(
      emptyWireLabStats(),
      {
        id: 'lab-1',
        completedOn: '2026-12-27',
        score: 4,
        total: 5,
        seed: 12,
        missed: [
          {
            scenarioTitle: '200A service + ATS',
            title: 'Main bonding jumper only at the SE-rated ATS',
            citation: '250.24(C)',
            explanation: 'Bond at the service disconnect.',
          },
        ],
      },
      4,
    )
    saveWireLabStats(memory, stats)
    expect(loadWireLabStats(memory).lastScore).toBe(4)
    expect(loadWireLabStats(memory).history[0]?.missed).toHaveLength(1)
    memory.setItem('nec2023-wirelab-v1', '{bad')
    expect(loadWireLabStats(memory)).toEqual(emptyWireLabStats())
  })
})
