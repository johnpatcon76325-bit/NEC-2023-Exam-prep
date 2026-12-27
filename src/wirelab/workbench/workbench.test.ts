import { describe, expect, it } from 'vitest'
import { generateAtsWorkbench, liveAts, simulateAts, solveAts } from './ats.ts'
import { emptyWorkbenchPlay, tapLug } from './play.ts'
import { simulateWorkbench, solveWorkbench } from './simulate.ts'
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
  it('uses only two 3-way switches and a light (no outlet) with side screws and box neutral wire nuts', () => {
    const scenario = generateThreeWayWorkbench(21)
    expect(scenario.order.sort()).toEqual(['light', 'sw1', 'sw2'])
    expect(scenario.boxes.some((box) => box.id === 'outlet')).toBe(false)
    expect(scenario.lugs.some((lug) => lug.id.startsWith('out-'))).toBe(false)

    // Switches have side-mounted screws and neutral tie wire nuts
    const sw1Com = scenario.lugs.find((lug) => lug.id === 'sw1-com')
    const sw1T1 = scenario.lugs.find((lug) => lug.id === 'sw1-t1')
    const sw1Neu = scenario.lugs.find((lug) => lug.id === 'sw1-neu')
    expect(sw1Com?.side).toBe('left')
    expect(sw1T1?.side).toBe('right')
    expect(sw1Neu?.visual).toBe('wirenut')

    // No overlapping equipment boxes
    for (let i = 0; i < scenario.boxes.length; i += 1) {
      for (let j = i + 1; j < scenario.boxes.length; j += 1) {
        expect(overlaps(scenario.boxes[i]!, scenario.boxes[j]!)).toBe(false)
      }
    }
  })

  it('passes the 4-state truth table and separates hot, return neutral, and ground flow', () => {
    for (const seed of [1, 7, 21, 35]) {
      const scenario = generateThreeWayWorkbench(seed)
      const play = solveWorkbench(scenario)
      const report = simulateWorkbench(scenario, play)
      expect(report.passed).toBe(true)
      expect(report.lamps).toHaveLength(4)
      expect(report.lamps.filter((lamp) => lamp.lightOn)).toHaveLength(2)

      for (const [sw1, sw2] of COMBOS) {
        const live = liveThreeWay(play.wires, sw1, sw2)
        const flipped1 = liveThreeWay(play.wires, sw1 === 'up' ? 'down' : 'up', sw2)
        const flipped2 = liveThreeWay(play.wires, sw1, sw2 === 'up' ? 'down' : 'up')
        expect(flipped1.lightOn).toBe(!live.lightOn)
        expect(flipped2.lightOn).toBe(!live.lightOn)

        // Ground never carries load flow
        expect(live.hotLugs).not.toContain('pwr-gnd')
        expect(live.returnLugs).not.toContain('pwr-gnd')
        expect(live.hotLugs).not.toContain('sw1-gnd')

        // Neutral return current only flows when the light is actually ON
        if (live.lightOn) {
          expect(live.hotLugs).toContain('lt-hot')
          expect(live.returnLugs).toContain('lt-neu')
          expect(live.returnLugs).toContain('pwr-neu')
        } else {
          expect(live.hotLugs).not.toContain('lt-hot')
          expect(live.returnLugs).toHaveLength(0)
        }
      }
    }
  })

  it('fails a missing 404.2(C) switch-box neutral tie and detects shorts', () => {
    const scenario = generateThreeWayWorkbench(8)
    const noNeutral = solveThreeWay(scenario)
    noNeutral.wires = noNeutral.wires.filter(
      (wire) => wire.a !== 'sw1-neu' && wire.b !== 'sw1-neu' && wire.a !== 'sw2-neu' && wire.b !== 'sw2-neu',
    )
    noNeutral.wires.push({ id: 'direct-neu', a: 'pwr-neu', b: 'lt-neu', color: 'white', gauge: '14 AWG' })
    const neutralReport = simulateThreeWay(scenario, noNeutral)
    expect(neutralReport.passed).toBe(false)
    expect(neutralReport.checks.find((check) => check.id === 'neutral-at-switches')?.ok).toBe(false)
    expect(neutralReport.checks.find((check) => check.id === 'neutral-at-switches')?.citation).toBe('404.2(C)')

    const shorted = solveThreeWay(scenario)
    shorted.wires.push({ id: 'short-wire', a: 'pwr-hot', b: 'pwr-neu', color: 'black', gauge: '14 AWG' })
    const shortReport = simulateThreeWay(scenario, shorted)
    expect(shortReport.shorted).toBe(true)
    expect(shortReport.lightOn).toBe(false)
    expect(shortReport.faultLugs.length).toBeGreaterThan(0)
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

  it('allows tying multiple neutral wires onto the same switch-box wire nut', () => {
    let play = emptyWorkbenchPlay('threeWay')
    play = tapLug(play, 'pwr-neu')
    play = tapLug(play, 'sw1-neu')
    play = tapLug(play, 'sw1-neu')
    play = tapLug(play, 'sw2-neu')
    expect(play.wires).toHaveLength(2)
    expect(play.wires[0]?.b).toBe('sw1-neu')
    expect(play.wires[1]?.a).toBe('sw1-neu')
  })
})

describe('200A ATS circuit-graph simulator', () => {
  it('transfers the panel from utility to generator with accurate hot/return flow separation', () => {
    const scenario = generateAtsWorkbench(33)
    const play = solveWorkbench(scenario)
    const utility = liveAts(scenario, play, 'utility')
    const generator = liveAts(scenario, { ...play, source: 'generator' }, 'generator')

    expect(utility.panelLive).toBe(true)
    expect(utility.transfer).toBe('utility')
    expect(utility.hotLugs).toContain('meter-l1')
    expect(utility.hotLugs).toContain('panel-l1')
    expect(utility.hotLugs).not.toContain('gen-l1')
    expect(utility.returnLugs).toContain('panel-n-bar')
    expect(utility.returnLugs).not.toContain('rod-clamp')
    expect(utility.returnLugs).not.toContain('panel-g-bar')

    expect(generator.panelLive).toBe(true)
    expect(generator.transfer).toBe('generator')
    expect(generator.hotLugs).toContain('gen-l1')
    expect(generator.hotLugs).toContain('panel-l1')
    expect(generator.hotLugs).not.toContain('meter-l1')
    expect(generator.returnLugs).toContain('panel-n-bar')
    expect(generator.returnLugs).not.toContain('rod-clamp')

    expect(simulateWorkbench(scenario, play).passed).toBe(true)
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

  it('randomizes meter and panel left-right layout without overlapping equipment', () => {
    const meters = new Set<string>()
    const panels = new Set<string>()
    for (let seed = 1; seed <= 40; seed += 1) {
      const scenario = generateAtsWorkbench(seed)
      meters.add(scenario.meterSide)
      panels.add(scenario.panelSide)
      const meter = scenario.boxes.find((box) => box.id === 'meter')
      const gen = scenario.boxes.find((box) => box.id === 'generator')
      const panel = scenario.boxes.find((box) => box.id === 'panel')
      const rods = scenario.boxes.find((box) => box.id === 'rods')
      if (!meter || !gen || !panel || !rods) throw new Error('missing ATS equipment')
      expect(overlaps(meter, scenario.atsBay)).toBe(false)
      expect(overlaps(gen, scenario.atsBay)).toBe(false)
      expect(overlaps(panel, scenario.atsBay)).toBe(false)
      expect(overlaps(meter, gen)).toBe(false)
      expect(overlaps(panel, rods)).toBe(false)
    }
    expect(meters).toEqual(new Set(['left', 'right']))
    expect(panels).toEqual(new Set(['left', 'right']))
  })
})
