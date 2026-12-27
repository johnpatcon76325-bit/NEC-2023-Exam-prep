import { describe, expect, it } from 'vitest'
import { generateAtsWorkbench, liveAts, simulateAts, solveAts } from './ats.ts'
import { emptyWorkbenchPlay, tapLug } from './play.ts'
import { generateThreeWayWorkbench, liveThreeWay, simulateThreeWay, solveThreeWay } from './threeWay.ts'
import type { SwitchPos } from './types.ts'

function overlaps(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number },
): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
}

const COMBOS: Array<[SwitchPos, SwitchPos]> = [
  ['up', 'up'],
  ['up', 'down'],
  ['down', 'up'],
  ['down', 'down'],
]

describe('3-way circuit-graph simulator', () => {
  it('passes the 4-state truth table and keeps the outlet live on a correct graph', () => {
    const scenario = generateThreeWayWorkbench(21)
    const play = solveThreeWay(scenario)
    const report = simulateThreeWay(scenario, play)
    expect(report.passed).toBe(true)
    expect(report.lamps).toHaveLength(4)
    expect(report.lamps.filter((lamp) => lamp.lightOn)).toHaveLength(2)
    expect(report.lamps.every((lamp) => lamp.outletLive)).toBe(true)

    for (const [sw1, sw2] of COMBOS) {
      const live = liveThreeWay(play.wires, sw1, sw2)
      const flipped1 = liveThreeWay(play.wires, sw1 === 'up' ? 'down' : 'up', sw2)
      const flipped2 = liveThreeWay(play.wires, sw1, sw2 === 'up' ? 'down' : 'up')
      expect(flipped1.lightOn).toBe(!live.lightOn)
      expect(flipped2.lightOn).toBe(!live.lightOn)
      expect(live.outletLive).toBe(true)
    }
  })

  it('fails a switched outlet and a missing 404.2(C) neutral', () => {
    const scenario = generateThreeWayWorkbench(8)
    const switched = solveThreeWay(scenario)
    switched.wires = switched.wires.filter((wire) => !(wire.a === 'pwr-hot' && wire.b === 'out-hot'))
    switched.wires.push({ id: 'bad-out', a: 'lt-hot', b: 'out-hot', color: 'black', gauge: '14 AWG' })
    const switchedReport = simulateThreeWay(scenario, switched)
    expect(switchedReport.passed).toBe(false)
    expect(switchedReport.checks.find((check) => check.id === 'outlet-constant')?.ok).toBe(false)

    const noNeutral = solveThreeWay(scenario)
    noNeutral.wires = noNeutral.wires.filter((wire) => wire.a !== 'sw1-neu' && wire.b !== 'sw1-neu' && wire.a !== 'sw2-neu' && wire.b !== 'sw2-neu')
    const neutralReport = simulateThreeWay(scenario, noNeutral)
    expect(neutralReport.checks.find((check) => check.id === 'neutral-at-switches')?.ok).toBe(false)
    expect(neutralReport.checks.find((check) => check.id === 'neutral-at-switches')?.citation).toBe('404.2(C)')
  })

  it('randomizes box order and feed location across seeds', () => {
    const feeds = new Set<string>()
    const orders = new Set<string>()
    const firstSlots = new Set<string>()
    for (let seed = 1; seed <= 60; seed += 1) {
      const scenario = generateThreeWayWorkbench(seed)
      feeds.add(scenario.feed)
      orders.add(scenario.order.join('-'))
      const sw1 = scenario.boxes.find((box) => box.id === 'sw1')
      firstSlots.add(`${sw1?.x},${sw1?.y}`)
    }
    expect(feeds).toEqual(new Set(['sw1', 'sw2', 'light']))
    expect(orders.size).toBeGreaterThan(3)
    expect(firstSlots.size).toBeGreaterThan(1)
  })

  it('draws a wire after two lug taps', () => {
    let play = emptyWorkbenchPlay('threeWay')
    play = tapLug(play, 'pwr-hot')
    play = tapLug(play, 'sw1-com')
    expect(play.wires).toHaveLength(1)
    expect(play.wires[0]?.a).toBe('pwr-hot')
    expect(play.wires[0]?.b).toBe('sw1-com')
  })
})

describe('200A ATS circuit-graph simulator', () => {
  it('transfers the panel from utility to generator on a correct graph', () => {
    const scenario = generateAtsWorkbench(33)
    const play = solveAts(scenario)
    const utility = liveAts(scenario, play, 'utility')
    const generator = liveAts(scenario, { ...play, source: 'generator' }, 'generator')
    expect(utility.panelLive).toBe(true)
    expect(utility.transfer).toBe('utility')
    expect(generator.panelLive).toBe(true)
    expect(generator.transfer).toBe('generator')
    expect(simulateAts(scenario, play).passed).toBe(true)
  })

  it('fails 2023 NEC 250.24(B) when the downstream panel bonds neutral to ground', () => {
    const scenario = generateAtsWorkbench(12)
    const play = solveAts(scenario)
    play.panelBond = true
    const report = simulateAts(scenario, play)
    expect(report.passed).toBe(false)
    const miss = report.checks.find((check) => check.id === 'panel-isolated')
    expect(miss?.ok).toBe(false)
    expect(miss?.citation).toBe('250.24(B)')
  })

  it('fails when the ATS main bonding jumper is left open', () => {
    const scenario = generateAtsWorkbench(12)
    const play = solveAts(scenario)
    play.atsMbj = false
    const report = simulateAts(scenario, play)
    expect(report.checks.find((check) => check.id === 'mbj-ats')?.ok).toBe(false)
  })

  it('randomizes meter and panel left-right layout', () => {
    const meters = new Set<string>()
    const panels = new Set<string>()
    for (let seed = 1; seed <= 40; seed += 1) {
      const scenario = generateAtsWorkbench(seed)
      meters.add(scenario.meterSide)
      panels.add(scenario.panelSide)
      const meter = scenario.boxes.find((box) => box.id === 'meter')
      const gen = scenario.boxes.find((box) => box.id === 'generator')
      const panel = scenario.boxes.find((box) => box.id === 'panel')
      if (!meter || !gen || !panel) throw new Error('missing ATS equipment')
      expect(overlaps(meter, scenario.atsBay)).toBe(false)
      expect(overlaps(gen, scenario.atsBay)).toBe(false)
      expect(overlaps(panel, scenario.atsBay)).toBe(false)
      expect(overlaps(meter, gen)).toBe(false)
    }
    expect(meters).toEqual(new Set(['left', 'right']))
    expect(panels).toEqual(new Set(['left', 'right']))
  })
})
