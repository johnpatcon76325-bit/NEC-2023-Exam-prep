import { describe, expect, it } from 'vitest'
import { QUESTION_BANK } from './bank.ts'

function choice(id: string): string {
  const question = QUESTION_BANK.find((item) => item.id === id)
  if (!question) throw new Error(`Missing ${id}`)
  return question.choices[question.correctIndex]
}

function round(value: number, places: number): number {
  const factor = 10 ** places
  return Math.round(value * factor) / factor
}

describe('math question audit', () => {
  it('checks Ohm, power, and continuous-load arithmetic', () => {
    expect(240 / 12).toBe(20)
    expect(choice('m-ohm')).toBe('20 A')
    expect(120 * 12.5).toBe(1500)
    expect(choice('m-power')).toBe('1,500 W')
    expect(16 * 1.25).toBe(20)
    expect(choice('m-continuous')).toBe('20 A')
  })

  it('checks single-phase and three-phase voltage drop', () => {
    const single = (2 * 12.9 * 16 * 75) / 6530
    expect(round(single, 2)).toBe(4.74)
    expect(choice('m-vd-1')).toBe('4.74 V')

    const three = (1.732 * 12.9 * 50 * 100) / 41740
    expect(round(three, 2)).toBe(2.68)
    expect(choice('m-vd-3')).toBe('2.68 V')
  })

  it('checks box fill', () => {
    const allowances = 4 + 1 + 1 + 2
    expect(allowances * 2.25).toBe(18)
    expect(choice('m-box')).toBe('18.0 in³')
    const remaining = 21 - 8 * 2
    expect(Math.floor(remaining / 2)).toBe(2)
    expect(choice('m-box-add')).toBe('2')
  })

  it('checks ampacity adjustment, ambient correction, and NM ceiling', () => {
    expect(75 * 0.8).toBe(60)
    expect(choice('m-derate')).toBe('60 A')
    const attic = 55 * 0.8 * 0.91
    expect(attic).toBeCloseTo(40.04, 2)
    expect(choice('m-ambient')).toBe('40 A')
    expect(Math.min(30 * 0.8, 20)).toBe(20)
    expect(choice('m-nm')).toBe('20 A')
  })

  it('checks dwelling, range, dryer, appliance, neutral, and EVSE demand', () => {
    const connected = 2000 * 3 + 1500 * 2 + 1500
    const demand = 3000 + (connected - 3000) * 0.35
    expect(demand).toBe(5625)
    expect(choice('m-dwelling')).toBe('5,625 VA')

    expect(8 * (1 + 0.05 * (14 - 12))).toBeCloseTo(8.8, 5)
    expect(choice('m-range-14')).toBe('8.8 kW')
    expect(choice('m-ranges')).toBe('20 kW')

    expect(5 * 5000 * 0.85).toBe(21250)
    expect(choice('m-dryers')).toBe('21,250 VA')

    expect((1200 + 1400 + 900 + 1100) * 0.75).toBe(3450)
    expect(choice('m-appl')).toBe('3,450 VA')

    expect(8000 * 0.7).toBe(5600)
    expect(choice('m-neutral')).toBe('5,600 VA')
    expect(Math.max(5000, 7200)).toBe(7200)
    expect(choice('m-evse')).toBe('7,200 VA')
  })

  it('checks motor and transformer calculations', () => {
    expect(28 * 1.25).toBe(35)
    expect(choice('m-motor-amp')).toBe('35 A')
    expect(28 * 2.5).toBe(70)
    expect(choice('m-motor-ocpd')).toBe('70 A')
    expect(26 * 1.25).toBe(32.5)
    expect(choice('m-overload')).toBe('32.5 A')
    expect(28 * 1.25 + 15.2 + 9.6).toBeCloseTo(59.8, 5)
    expect(choice('m-feeder')).toBe('59.8 A')

    const primary = (25000 / 480) * 1.25
    expect(primary).toBeCloseTo(65.104, 2)
    expect(primary).toBeGreaterThan(60)
    expect(primary).toBeLessThan(70)
    expect(choice('m-xfmr-ocpd')).toBe('70 A')

    const secondary = 45000 / (208 * 1.732)
    expect(round(secondary, 1)).toBe(124.9)
    expect(choice('m-xfmr-flc')).toBe('124.9 A')
  })
})
