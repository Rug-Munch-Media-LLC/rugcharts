import { describe, expect, it } from 'vitest'
import type { Trade } from '@/types/trade'
import { explorerTxUrl, formatAgo, formatPrice, formatUsd } from '../trade-format'
import { computeTradeStats } from '../tradeStats'

const trade = (over: Partial<Trade>): Trade => ({
  id: over.id ?? 'x',
  side: 'buy',
  amount_usd: 0,
  amount_token: 0,
  price_usd: 1,
  wallet: 'wallet',
  tx_hash: '',
  timestamp: 0,
  chain: 'solana',
  ...over,
})

describe('computeTradeStats', () => {
  it('returns a neutral 50% pressure for an empty tape (never NaN)', () => {
    expect(computeTradeStats([])).toEqual({ buyVol: 0, sellVol: 0, netFlow: 0, buyPressure: 0.5, suspicious: 0 })
  })

  it('splits buy/sell volume and counts suspicious labels', () => {
    const stats = computeTradeStats([
      trade({ id: '1', side: 'buy', amount_usd: 300 }),
      trade({ id: '2', side: 'sell', amount_usd: 100 }),
      trade({ id: '3', side: 'buy', amount_usd: 100, wallet_label: 'whale' }),
      trade({ id: '4', side: 'buy', amount_usd: 0, wallet_label: 'bot' }),
    ])
    expect(stats.buyVol).toBe(400)
    expect(stats.sellVol).toBe(100)
    expect(stats.netFlow).toBe(300)
    expect(stats.buyPressure).toBeCloseTo(0.8)
    expect(stats.suspicious).toBe(1)
  })

  it('ignores non-finite amounts instead of poisoning the totals', () => {
    const stats = computeTradeStats([trade({ amount_usd: Number.NaN }), trade({ side: 'sell', amount_usd: 5 })])
    expect(stats.buyVol).toBe(0)
    expect(Number.isFinite(stats.buyPressure)).toBe(true)
  })
})

describe('trade formatting', () => {
  it('never renders $NaN', () => {
    expect(formatUsd(Number.NaN)).toBe('—')
    expect(formatUsd(1234.6)).toBe('$1,235')
    expect(formatUsd(-12)).toBe('-$12')
    expect(formatPrice(Number.POSITIVE_INFINITY)).toBe('—')
    expect(formatPrice(0)).toBe('—')
    expect(formatPrice(2.345)).toBe('$2.35')
    expect(formatPrice(0.00042)).toBe('$4.200e-4')
  })

  it('formats age in s/m/h and clamps future timestamps', () => {
    const now = 1_000_000_000_000
    expect(formatAgo(now, now)).toBe('0s')
    expect(formatAgo(now + 5_000, now)).toBe('0s')
    expect(formatAgo(now - 90_000, now)).toBe('1m')
    expect(formatAgo(now - 7_200_000, now)).toBe('2h')
  })

  it('only links a transaction when a hash exists', () => {
    expect(explorerTxUrl('solana', '')).toBeNull()
    expect(explorerTxUrl('solana', 'sig')).toBe('https://solscan.io/tx/sig')
    expect(explorerTxUrl('unknown-chain', 'sig')).toBe('https://etherscan.io/tx/sig')
  })
})
