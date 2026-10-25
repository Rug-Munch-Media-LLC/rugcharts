// Live trade stream contract for /ws/trades/{chain}/{pair_address}.
//
// The backend (app/ws/trades.py) sends one JSON object per trade:
//   { token, chain, price, volume, timestamp, side }
// The tape needs the richer `Trade` shape, so this module owns BOTH the URL
// (path params — the old `?chain=&token=` query form 404s) and the
// message→Trade normalisation. Everything else stays dumb.

import type { Trade } from '@/types/trade'

export interface TradeStreamOptions {
  /** Absolute origin, e.g. "https://charts.example" — defaults to window.location. */
  origin?: string
  /** Force wss:// (defaults to the page protocol). */
  secure?: boolean
}

/** Path-based WebSocket URL: /ws/trades/{chain}/{pair}. */
export function buildTradeStreamUrl(chain: string, pairAddress: string, opts: TradeStreamOptions = {}): string {
  const origin = opts.origin ?? window.location.host
  const secure = opts.secure ?? window.location.protocol === 'https:'
  const scheme = secure ? 'wss' : 'ws'
  const host = origin.replace(/^https?:\/\//, '').replace(/\/$/, '')
  return `${scheme}://${host}/ws/trades/${encodeURIComponent(chain)}/${encodeURIComponent(pairAddress)}`
}

function num(value: unknown): number | null {
  // Number(null) === 0 and Number('') === 0 — both would invent a trade.
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value !== 'string' || value.trim() === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

/** Backend timestamps are seconds; the UI works in milliseconds. */
function toMillis(value: unknown): number | null {
  const n = num(value)
  if (n === null) return null
  if (n <= 0) return null
  return n > 1e12 ? Math.round(n) : Math.round(n * 1000)
}

/**
 * Normalise one backend frame into a `Trade`, or null when the frame carries
 * no usable price/volume (a heartbeat, an error envelope, random text).
 */
export function normalizeTradeMessage(raw: unknown, fallbackChain: string): Trade | null {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return null
  const p = raw as Record<string, unknown>
  const volume = num(p.volume) ?? num(p.amount_usd)
  const price = num(p.price) ?? num(p.price_usd)
  if (volume === null && price === null) return null

  const amountUsd = Math.max(0, volume ?? 0)
  const priceUsd = Math.max(0, price ?? 0)
  const timestamp = toMillis(p.timestamp) ?? Date.now()
  const side = str(p.side).toLowerCase() === 'sell' ? 'sell' : 'buy'
  const txHash = str(p.tx_hash)
  const wallet = str(p.wallet) || str(p.token) || 'aggregate'

  return {
    id: txHash || `ws-${timestamp}-${side}-${amountUsd}`,
    side,
    amount_usd: amountUsd,
    amount_token: priceUsd > 0 ? amountUsd / priceUsd : 0,
    price_usd: priceUsd,
    wallet,
    tx_hash: txHash,
    timestamp,
    chain: str(p.chain) || fallbackChain,
  }
}
