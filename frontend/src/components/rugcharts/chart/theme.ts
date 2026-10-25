import type { DeepPartial, Styles } from 'klinecharts'

/** Dark theme for the TA chart (keys verified against klinecharts v10). */
export const darkStyles: DeepPartial<Styles> = {
  grid: {
    horizontal: { show: true, size: 1, color: 'rgba(148, 163, 184, 0.12)', dashedValue: [2, 2] },
    vertical: { show: true, size: 1, color: 'rgba(148, 163, 184, 0.12)', dashedValue: [2, 2] },
  },
  candle: {
    bar: {
      upColor: '#22c55e',
      downColor: '#ef4444',
      noChangeColor: '#94a3b8',
      upBorderColor: '#22c55e',
      downBorderColor: '#ef4444',
      noChangeBorderColor: '#94a3b8',
      upWickColor: '#22c55e',
      downWickColor: '#ef4444',
      noChangeWickColor: '#94a3b8',
    },
    priceMark: {
      last: { upColor: '#22c55e', downColor: '#ef4444', noChangeColor: '#94a3b8' },
    },
  },
  xAxis: {
    axisLine: { color: 'rgba(148, 163, 184, 0.25)' },
    tickLine: { show: false },
    tickText: { color: '#94a3b8' },
  },
  yAxis: {
    axisLine: { color: 'rgba(148, 163, 184, 0.25)' },
    tickLine: { show: false },
    tickText: { color: '#94a3b8' },
  },
  separator: { color: 'rgba(148, 163, 184, 0.15)', size: 1 },
  crosshair: {
    horizontal: {
      line: { color: 'rgba(148, 163, 184, 0.5)', size: 1 },
      text: { backgroundColor: '#334155', color: '#f1f5f9' },
    },
    vertical: {
      line: { color: 'rgba(148, 163, 184, 0.5)', size: 1 },
      text: { backgroundColor: '#334155', color: '#f1f5f9' },
    },
  },
}
