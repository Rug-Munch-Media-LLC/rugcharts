import type { Chart, KLineData } from 'klinecharts'
import { dispose, init } from 'klinecharts'
import { useEffect, useRef } from 'react'
import { ensureKandReady, registerKandIndicators } from './chart/kand-indicators'
import { darkStyles } from './chart/theme'

/**
 * TaCandleChart — candlestick chart with in-browser indicators.
 *
 *  - EMA overlay  → kand (WASM TA-Lib `ema`)
 *  - MACD subpane → kand `ema` passes (12/26/9)
 *  - RSI subpane  → Wilder smoothing in TS (see chart/rsi.ts)
 *
 * The maths and the kand pipeline live in ./chart/*; this file only owns the
 * chart lifecycle (create once, push new candles, dispose on unmount).
 */

export type TaCandleData = KLineData

export interface TaCandleChartProps {
  /** OHLCV candles, oldest first. */
  data: TaCandleData[]
  /** Symbol label shown in the chart header. */
  ticker?: string
  /** Container height in pixels. */
  height?: number
}

export default function TaCandleChart({ data, ticker = 'OHLCV', height = 460 }: TaCandleChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<Chart | null>(null)
  const dataRef = useRef<TaCandleData[]>(data)

  // Keep the newest candles available to the chart's async loader.
  useEffect(() => {
    dataRef.current = data
  }, [data])

  // Create the chart once the kand WASM module is ready.
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    let cancelled = false

    registerKandIndicators()
    void ensureKandReady().then(() => {
      if (cancelled) return
      const chart = init(container, { locale: 'en-US', styles: darkStyles })
      if (!chart) return
      chartRef.current = chart
      chart.setSymbol({ ticker })
      chart.setPeriod({ span: 1, type: 'day' })
      chart.createIndicator('VOL')
      chart.createIndicator({ name: 'KAND_EMA', paneId: 'candle_pane' }, true)
      chart.createIndicator('KAND_MACD')
      chart.createIndicator('KAND_RSI')
      chart.setDataLoader({
        // Reading through the ref means the loader always serves the freshest
        // candles, even if more arrived while the WASM module was initialising.
        getBars: ({ callback }) => callback(dataRef.current),
      })
    })

    return () => {
      cancelled = true
      if (chartRef.current) {
        dispose(chartRef.current)
        chartRef.current = null
      }
    }
  }, [ticker])

  // Push new candles into the live chart whenever the prop changes.
  useEffect(() => {
    const chart = chartRef.current
    if (!chart) return
    chart.setSymbol({ ticker })
    chart.setPeriod({ span: 1, type: 'day' })
    chart.setDataLoader({
      getBars: ({ callback }) => callback(data),
    })
  }, [data, ticker])

  return (
    <div
      ref={containerRef}
      className="w-full overflow-hidden rounded-xl border border-white/10 bg-[#0d0d15]"
      style={{ height }}
      role="img"
      aria-label={`Technical analysis candlestick chart for ${ticker}`}
    />
  )
}
