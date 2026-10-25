/**
 * Wilder's RSI over a close series.
 *
 * kand@0.1.1 only ships EMA, so RSI lives here — extracted from the chart
 * component so the maths can be verified without a canvas or the WASM module.
 */
export interface RsiPoint {
  rsi: number | null
}

/**
 * RSI from the smoothed averages.
 *
 * Zero-range markets are the important case: when nothing moved, gain and loss
 * are both 0 and the textbook answer is 50 (neutral). Returning 100 (the
 * `avgLoss === 0` shortcut) painted a flat market as maximally overbought.
 */
export function rsiFromAverages(avgGain: number, avgLoss: number): number | null {
  if (!Number.isFinite(avgGain) || !Number.isFinite(avgLoss)) return null
  if (avgGain <= 0 && avgLoss <= 0) return 50
  if (avgLoss <= 0) return 100
  if (avgGain <= 0) return 0
  const rs = avgGain / avgLoss
  return 100 - 100 / (1 + rs)
}

/** Replace non-finite closes with the previous valid close (provider gaps). */
function carryForward(closes: readonly number[]): { series: number[]; firstValid: number } {
  const series: number[] = []
  let last = Number.NaN
  let firstValid = -1
  for (let i = 0; i < closes.length; i++) {
    const value = closes[i]
    if (typeof value === 'number' && Number.isFinite(value)) {
      last = value
      if (firstValid === -1) firstValid = i
    }
    series.push(last)
  }
  return { series, firstValid }
}

/**
 * Standard Wilder smoothing: seed over the first `period` changes, then
 * exponential smoothing. Fewer than `period + 1` closes (or a bad period)
 * yields all-null instead of a half-seeded value.
 */
export function computeRsi(closes: readonly number[], period = 14): RsiPoint[] {
  const result: RsiPoint[] = closes.map(() => ({ rsi: null }))
  if (!Number.isInteger(period) || period < 1) return result
  if (closes.length <= period) return result

  const { series, firstValid } = carryForward(closes)
  if (firstValid < 0 || firstValid + period >= closes.length) return result

  let avgGain = 0
  let avgLoss = 0
  for (let index = firstValid + 1; index < closes.length; index++) {
    const change = (series[index] ?? 0) - (series[index - 1] ?? 0)
    const gain = change > 0 ? change : 0
    const loss = change < 0 ? -change : 0
    const seeded = index - firstValid

    if (seeded <= period) {
      avgGain += gain
      avgLoss += loss
      if (seeded === period) {
        avgGain /= period
        avgLoss /= period
        result[index] = { rsi: rsiFromAverages(avgGain, avgLoss) }
      }
      continue
    }

    avgGain = (avgGain * (period - 1) + gain) / period
    avgLoss = (avgLoss * (period - 1) + loss) / period
    result[index] = { rsi: rsiFromAverages(avgGain, avgLoss) }
  }
  return result
}
