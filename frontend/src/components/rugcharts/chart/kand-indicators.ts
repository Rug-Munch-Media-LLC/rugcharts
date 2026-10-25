import kandInit, { ema as kandEma } from 'kand'
import kandWasmUrl from 'kand/kand_bg.wasm?url'
import { type KLineData, registerIndicator } from 'klinecharts'
import { computeRsi } from './rsi'

/**
 * The kand (WASM TA-Lib) indicator pipeline used by TaCandleChart:
 * EMA overlay, MACD subpane, RSI subpane. Kept apart from the component so the
 * warm-up/gap rules are readable on their own.
 */

export interface EmaFigureData {
  ema: number | null
}
export interface MacdFigureData {
  dif: number | null
  dea: number | null
  macd: number | null
}

let kandReady = false
let kandInitPromise: Promise<void> | null = null

/** Initialise the kand WASM module once; safe to call repeatedly. */
export function ensureKandReady(): Promise<void> {
  if (kandInitPromise === null) {
    kandInitPromise = kandInit(kandWasmUrl).then(() => {
      kandReady = true
    })
  }
  return kandInitPromise
}

export function computeKandEma(dataList: KLineData[], period: number): EmaFigureData[] {
  if (!kandReady) return dataList.map(() => ({ ema: null }))
  const closes = Float64Array.from(dataList, (item) => item.close)
  const raw = kandEma(closes, period)
  return dataList.map((_, index) => {
    const value = raw[index]
    // kand's EMA leaves the warm-up window (index < period - 1) as NaN.
    return { ema: index < period - 1 || value === undefined || Number.isNaN(value) ? null : value }
  })
}

export function computeKandMacd(dataList: KLineData[], params: number[]): MacdFigureData[] {
  const fast = params[0] ?? 12
  const slow = params[1] ?? 26
  const signal = params[2] ?? 9
  if (!kandReady) return dataList.map(() => ({ dif: null, dea: null, macd: null }))

  const closes = Float64Array.from(dataList, (item) => item.close)
  const emaFast = kandEma(closes, fast)
  const emaSlow = kandEma(closes, slow)

  // Seed the warm-up with 0 so the recursive signal pass never ingests NaN.
  const difValidStart = Math.max(fast, slow) - 1
  const difValues = Array.from({ length: dataList.length }, () => 0)
  for (let index = difValidStart; index < dataList.length; index++) {
    const fastValue = emaFast[index]
    const slowValue = emaSlow[index]
    difValues[index] = fastValue === undefined || slowValue === undefined ? 0 : fastValue - slowValue
  }
  const deaValues = kandEma(Float64Array.from(difValues), signal)
  const deaValidStart = difValidStart + signal - 1

  return dataList.map((_, index) => {
    const dif = index < difValidStart ? null : (difValues[index] ?? null)
    const deaValue = deaValues[index]
    const dea =
      index < deaValidStart || dif === null || deaValue === undefined || Number.isNaN(deaValue) ? null : deaValue
    const macd = dif === null || dea === null ? null : (dif - dea) * 2
    return { dif, dea, macd }
  })
}

let indicatorsRegistered = false

/** Register the three custom indicators exactly once per module. */
export function registerKandIndicators(): void {
  if (indicatorsRegistered) return
  indicatorsRegistered = true

  registerIndicator<EmaFigureData, number>({
    name: 'KAND_EMA',
    shortName: 'EMA',
    series: 'price',
    calcParams: [20],
    figures: [{ key: 'ema', title: 'EMA: ', type: 'line' }],
    styles: { lines: [{ color: '#f59e0b', size: 1 }] },
    calc: (dataList, indicator) => computeKandEma(dataList, indicator.calcParams[0] ?? 20),
  })

  registerIndicator<MacdFigureData, number[]>({
    name: 'KAND_MACD',
    shortName: 'MACD',
    series: 'normal',
    calcParams: [12, 26, 9],
    figures: [
      { key: 'dif', title: 'DIF: ', type: 'line' },
      { key: 'dea', title: 'DEA: ', type: 'line' },
      { key: 'macd', title: 'MACD: ', type: 'bar', baseValue: 0 },
    ],
    styles: {
      lines: [
        { color: '#22d3ee', size: 1 },
        { color: '#a78bfa', size: 1 },
      ],
      bars: [{ upColor: '#22c55e', downColor: '#ef4444', noChangeColor: '#94a3b8' }],
    },
    calc: (dataList, indicator) => computeKandMacd(dataList, indicator.calcParams),
  })

  registerIndicator<{ rsi: number | null }, number>({
    name: 'KAND_RSI',
    shortName: 'RSI',
    series: 'normal',
    calcParams: [14],
    figures: [{ key: 'rsi', title: 'RSI: ', type: 'line' }],
    styles: { lines: [{ color: '#f472b6', size: 1 }] },
    calc: (dataList, indicator) =>
      computeRsi(
        dataList.map((item) => item.close),
        indicator.calcParams[0] ?? 14,
      ),
  })
}
