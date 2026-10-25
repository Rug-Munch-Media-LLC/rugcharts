import type { Trade } from '@/types/trade'

export interface TradeStats {
  buyVol: number
  sellVol: number
  netFlow: number
  /** 0..1 — 0.5 when there is no volume at all (never NaN). */
  buyPressure: number
  suspicious: number
}

const SUSPICIOUS: ReadonlyArray<NonNullable<Trade['wallet_label']>> = ['whale', 'insider', 'bundle']

const finite = (n: number): number => (Number.isFinite(n) ? n : 0)

/** Aggregate tape stats. Non-finite amounts are treated as 0, never NaN. */
export function computeTradeStats(trades: readonly Trade[]): TradeStats {
  let buyVol = 0
  let sellVol = 0
  let suspicious = 0
  for (const t of trades) {
    const amount = finite(t.amount_usd)
    if (t.side === 'buy') buyVol += amount
    else sellVol += amount
    if (t.wallet_label && SUSPICIOUS.includes(t.wallet_label)) suspicious++
  }
  const total = buyVol + sellVol
  return {
    buyVol,
    sellVol,
    netFlow: buyVol - sellVol,
    buyPressure: total > 0 ? buyVol / total : 0.5,
    suspicious,
  }
}
