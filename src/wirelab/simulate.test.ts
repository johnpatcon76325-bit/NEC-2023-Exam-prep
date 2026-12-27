import { describe, expect, it } from 'vitest'
import { generateSession } from './generate.ts'
import { emptyPlay, gradeScenario, solveScenario } from './grade.ts'
import { simulateCircuit, threeWayOperates, threeWayTruthTable } from './simulate.ts'

function scenarioOf(kind: string, seed = 11) {
  const scenario = generateSession(seed).scenarios.find((entry) => entry.kind === kind)
  if (!scenario) throw new Error(`Missing ${kind}`)
  return scenario
}

describe('Wire Lab circuit-graph simulator', () => {
  it('runs the 3-way 4-state truth table and keeps the outlet live', () => {
    const scenario = scenarioOf('threeWay')
    const play = solveScenario(scenario)
    const rows = threeWayTruthTable(play)
    expect(rows).toHaveLength(4)
    expect(rows.filter((row) => row.lightOn)).toHaveLength(2)
    expect(rows.every((row) => row.outletLive)).toBe(true)
    expect(threeWayOperates(play)).toBe(true)
    const flipped = threeWayTruthTable({ ...play, switchOn: { sw1: true, sw2: false } })
    expect(flipped.find((row) => row.sw1 && !row.sw2)?.lightOn).not.toBe(rows.find((row) => !row.sw1 && !row.sw2)?.lightOn)
  })

  it('fails when a switch box is missing the 404.2(C) neutral', () => {
    const scenario = scenarioOf('threeWay')
    const play = solveScenario(scenario)
    play.wires = play.wires.filter((wire) => wire.a !== 'sw1-neu' && wire.b !== 'sw1-neu')
    const report = gradeScenario(scenario, play)
    expect(report.passed).toBe(false)
    expect(report.checks.find((check) => check.id === 'neutrals')?.ok).toBe(false)
  })

  it('fails the 3-way truth table when travelers are missing', () => {
    const scenario = scenarioOf('threeWay')
    const play = solveScenario(scenario)
    play.wires = play.wires.filter((wire) => !wire.id.startsWith('travelers'))
    expect(threeWayOperates(play)).toBe(false)
  })

  it('transfers a 200A ATS from utility to generator and flags a downstream N-G bond', () => {
    const scenario = scenarioOf('ats200')
    const play = solveScenario(scenario)
    const utility = simulateCircuit(scenario, { ...play, utilityOn: true, generatorOn: false })
    expect(utility.atsSource).toBe('utility')
    expect(utility.panelLive).toBe(true)
    expect(utility.downstreamBond).toBe(false)

    const outage = simulateCircuit(scenario, { ...play, utilityOn: false, generatorOn: true })
    expect(outage.atsSource).toBe('generator')
    expect(outage.panelLive).toBe(true)

    const bonded = simulateCircuit(scenario, { ...play, bonds: { ...play.bonds, 'panel-mbj': 'mbj' } })
    expect(bonded.downstreamBond).toBe(true)

    const openMbj = solveScenario(scenario)
    for (const key of Object.keys(openMbj.bonds)) delete openMbj.bonds[key]
    const report = gradeScenario(scenario, openMbj)
    expect(report.passed).toBe(false)
    expect(report.checks.find((check) => check.id === 'mbj-ats')?.ok).toBe(false)
  })

  it('validates wire gauge on the appliance lab', () => {
    const scenario = scenarioOf('gaugeMatch')
    const play = solveScenario(scenario)
    const live = simulateCircuit(scenario, play)
    expect(scenario.loads.every((load) => live.appliancesLive[load.id])).toBe(true)

    const first = scenario.loads[0]
    if (!first) throw new Error('missing load')
    play.assignments[first.id] = { gauge: '14 AWG Cu', breaker: '50A' }
    const dead = simulateCircuit(scenario, play)
    expect(dead.appliancesLive[first.id]).toBe(false)
  })

  it('keeps an empty bench dark', () => {
    const scenario = scenarioOf('threeWay')
    const snap = simulateCircuit(scenario, emptyPlay(scenario))
    expect(snap.lightOn).toBe(false)
    expect(snap.outletLive).toBe(false)
  })
})
