import { describe, expect, it } from 'vitest'
import { buildTradeStreamUrl, normalizeTradeMessage } from '../tradeStream'

const PAIR = 'So11111111111111111111111111111111111111112'

describe('buildTradeStreamUrl', () => {
  it('uses the backend path form /ws/trades/{chain}/{pair} (query form is a 404)', () => {
    const url = buildTradeStreamUrl('solana', PAIR, { origin: 'charts.example', secure: true })
    expect(url).toBe(`wss://charts.example/ws/trades/solana/${PAIR}`)
    expect(url).not.toContain('?')
  })

  it('drops an http(s) scheme from the origin and encodes params', () => {
    const url = buildTradeStreamUrl('eth mainnet', '0xAB/12', { origin: 'https://charts.example/', secure: false })
    expect(url).toBe('ws://charts.example/ws/trades/eth%20mainnet/0xAB%2F12')
  })
})

describe('normalizeTradeMessage', () => {
  const frame = { token: PAIR, chain: 'solana', price: 2, volume: 100, timestamp: 1_700_000_000, side: 'buy' }

  it('maps a backend frame onto the tape Trade shape', () => {
    const trade = normalizeTradeMessage(frame, 'solana')
    expect(trade).toMatchObject({
      side: 'buy',
      amount_usd: 100,
      amount_token: 50, // volume / price
      price_usd: 2,
      wallet: PAIR,
      tx_hash: '',
      chain: 'solana',
    })
    // backend sends seconds; the UI works in milliseconds
    expect(trade?.timestamp).toBe(1_700_000_000_000)
  })

  it('keeps millisecond timestamps as-is and honours sell', () => {
    const trade = normalizeTradeMessage({ ...frame, timestamp: 1_700_000_000_123, side: 'SELL' }, 'solana')
    expect(trade?.timestamp).toBe(1_700_000_000_123)
    expect(trade?.side).toBe('sell')
  })

  it('derives token amount as 0 when price is 0 (no divide-by-zero / Infinity)', () => {
    const trade = normalizeTradeMessage({ ...frame, price: 0 }, 'solana')
    expect(trade?.amount_token).toBe(0)
    expect(Number.isFinite(trade?.amount_token ?? Number.NaN)).toBe(true)
  })

  it('falls back to amount_usd/price_usd aliases', () => {
    const trade = normalizeTradeMessage({ amount_usd: 10, price_usd: 0.5 }, 'base')
    expect(trade).toMatchObject({ amount_usd: 10, price_usd: 0.5, amount_token: 20, chain: 'base' })
  })

  it.each([null, 'hello', 42, [], {}, { msg: 'ping' }, { volume: 'abc', price: null }])(
    'rejects frames with no usable numbers: %j',
    (raw) => {
      expect(normalizeTradeMessage(raw, 'solana')).toBeNull()
    },
  )

  it('clamps negative volume instead of emitting a negative trade', () => {
    expect(normalizeTradeMessage({ volume: -50, price: 1 }, 'solana')?.amount_usd).toBe(0)
  })

  it('builds a deterministic id and uses tx_hash when present', () => {
    const a = normalizeTradeMessage(frame, 'solana')
    const b = normalizeTradeMessage(frame, 'solana')
    expect(a?.id).toBe(b?.id)
    expect(normalizeTradeMessage({ ...frame, tx_hash: '0xdead' }, 'solana')?.id).toBe('0xdead')
  })
})
