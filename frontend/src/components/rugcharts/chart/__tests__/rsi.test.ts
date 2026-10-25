import { describe, expect, it } from 'vitest'
import { computeRsi, rsiFromAverages } from '../rsi'

const closes = (values: number[]) => values

describe('rsiFromAverages', () => {
  it('treats a zero-range market as neutral 50, not overbought 100', () => {
    expect(rsiFromAverages(0, 0)).toBe(50)
  })

  it('returns 100 when there is only gain and 0 when there is only loss', () => {
    expect(rsiFromAverages(5, 0)).toBe(100)
    expect(rsiFromAverages(0, 5)).toBe(0)
  })

  it('returns null (not NaN) for non-finite averages', () => {
    expect(rsiFromAverages(Number.NaN, 1)).toBeNull()
    expect(rsiFromAverages(1, Number.POSITIVE_INFINITY)).toBeNull()
  })

  it('computes the classic 50% split for equal gain and loss', () => {
    expect(rsiFromAverages(2, 2)).toBe(50)
  })
})

describe('computeRsi', () => {
  it('emits no value during the warm-up window', () => {
    const out = computeRsi(closes([1, 2, 3, 4]), 3)
    expect(out.slice(0, 3).map((p) => p.rsi)).toEqual([null, null, null])
    expect(out[3]?.rsi).toBe(100)
  })

  it('returns all nulls when there is not enough history', () => {
    expect(computeRsi([1, 2, 3], 14).every((p) => p.rsi === null)).toBe(true)
  })

  it('returns all nulls for a non-positive period', () => {
    expect(computeRsi([1, 2, 3, 4, 5], 0).every((p) => p.rsi === null)).toBe(true)
    expect(computeRsi([1, 2, 3, 4, 5], 2.5).every((p) => p.rsi === null)).toBe(true)
  })

  it('is 100 for a monotonic rise and 0 for a monotonic fall', () => {
    const up = computeRsi(
      Array.from({ length: 20 }, (_, i) => 100 + i),
      5,
    )
    const down = computeRsi(
      Array.from({ length: 20 }, (_, i) => 100 - i),
      5,
    )
    expect(up.at(-1)?.rsi).toBe(100)
    expect(down.at(-1)?.rsi).toBe(0)
  })

  it('is 50 for a completely flat series (zero range)', () => {
    const flat = computeRsi(
      Array.from({ length: 20 }, () => 42),
      5,
    )
    expect(flat.slice(5).every((p) => p.rsi === 50)).toBe(true)
  })

  it('carries the last close across a NaN gap so later values stay finite', () => {
    const withGap = [100, 101, 102, 103, 104, 105, 106, 107, 108, 109]
    const out = computeRsi([...withGap.slice(0, 6), Number.NaN, ...withGap.slice(6)], 3)
    const tail = out.slice(6)
    expect(tail.every((p) => p.rsi === null || Number.isFinite(p.rsi))).toBe(true)
    expect(tail.at(-1)?.rsi).toBe(100)
  })

  it('returns all nulls when every close is unusable', () => {
    const out = computeRsi([Number.NaN, Number.NaN, Number.NaN, Number.NaN], 2)
    expect(out.every((p) => p.rsi === null)).toBe(true)
  })

  it('stays within 0..100 for noisy input', () => {
    const noisy = Array.from({ length: 200 }, (_, i) => 100 + Math.sin(i) * 10 + (i % 3))
    for (const point of computeRsi(noisy, 14)) {
      if (point.rsi === null) continue
      expect(point.rsi).toBeGreaterThanOrEqual(0)
      expect(point.rsi).toBeLessThanOrEqual(100)
    }
  })
})
