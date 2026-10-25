import { useEffect, useMemo, useRef, useState } from 'react'
import { buildTradeStreamUrl, normalizeTradeMessage } from '@/services/tradeStream'
import type { Trade } from '@/types/trade'
import TradeRow from './TradeRow'
import TradeTapeControls, { type TapeFilter, type TapeStatus } from './TradeTapeControls'
import TradeTapeStats from './TradeTapeStats'
import { computeTradeStats } from './tradeStats'

export type { Trade } from '@/types/trade'

interface LiveTradeTapeProps {
  chain: string
  tokenAddress: string
  initialTrades?: Trade[]
  className?: string
  /** DI seam for tests — defaults to the browser WebSocket. */
  createSocket?: (url: string) => WebSocket
}

const MAX_TRADES = 200

const MATCHERS: Record<TapeFilter, (t: Trade) => boolean> = {
  all: () => true,
  whale: (t) => t.wallet_label === 'whale',
  bot: (t) => t.wallet_label === 'bot' || t.wallet_label === 'sniper',
  suspicious: (t) => Boolean(t.wallet_label && ['insider', 'bundle', 'dev'].includes(t.wallet_label)),
}

/** Merge new rows in front of existing ones, de-duplicated by id, capped. */
function mergeTrades(existing: Trade[], incoming: Trade[]): Trade[] {
  const seen = new Set<string>()
  const merged: Trade[] = []
  for (const t of [...incoming, ...existing]) {
    if (seen.has(t.id)) continue
    seen.add(t.id)
    merged.push(t)
    if (merged.length >= MAX_TRADES) break
  }
  return merged
}

export default function LiveTradeTape({
  chain,
  tokenAddress,
  initialTrades = [],
  className = '',
  createSocket,
}: LiveTradeTapeProps) {
  const [trades, setTrades] = useState<Trade[]>(initialTrades)
  const [paused, setPaused] = useState(false)
  const [filter, setFilter] = useState<TapeFilter>('all')
  const [status, setStatus] = useState<TapeStatus>('connecting')
  const pausedRef = useRef(paused)

  pausedRef.current = paused

  // Externally-provided rows (poller fallback) merge into the tape.
  useEffect(() => {
    if (initialTrades.length === 0) return
    setTrades((prev) => mergeTrades(prev, initialTrades))
  }, [initialTrades])

  useEffect(() => {
    if (!chain || !tokenAddress) return
    const url = buildTradeStreamUrl(chain, tokenAddress)
    let socket: WebSocket | null = null
    let retry: ReturnType<typeof setTimeout> | undefined
    let closed = false

    const connect = () => {
      try {
        socket = createSocket ? createSocket(url) : new WebSocket(url)
      } catch {
        setStatus('offline')
        retry = setTimeout(connect, 5000)
        return
      }
      socket.onopen = () => setStatus('live')
      socket.onmessage = (evt: MessageEvent) => {
        if (pausedRef.current) return
        let raw: unknown
        try {
          raw = JSON.parse(String(evt.data))
        } catch {
          return
        }
        const trade = normalizeTradeMessage(raw, chain)
        if (!trade) return
        setTrades((prev) => mergeTrades(prev, [trade]))
      }
      socket.onerror = () => setStatus('offline')
      socket.onclose = () => {
        setStatus('offline')
        if (!closed) retry = setTimeout(connect, 5000)
      }
    }

    setStatus('connecting')
    connect()
    return () => {
      closed = true
      if (retry) clearTimeout(retry)
      socket?.close()
    }
  }, [chain, tokenAddress, createSocket])

  const stats = useMemo(() => computeTradeStats(trades), [trades])
  const filtered = useMemo(() => trades.filter(MATCHERS[filter]), [trades, filter])

  return (
    <div className={`bg-[#0a0a0f] border border-[rgba(139,92,246,0.15)] rounded-xl overflow-hidden ${className}`}>
      <TradeTapeStats stats={stats} />
      <TradeTapeControls
        filter={filter}
        onFilter={setFilter}
        paused={paused}
        onTogglePause={() => setPaused((p) => !p)}
        status={status}
        suspicious={stats.suspicious}
      />

      <div className="max-h-[500px] overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-[#5C6080] text-sm">
            {trades.length === 0 ? 'Waiting for trades...' : 'No trades match this filter'}
          </div>
        ) : (
          <table className="w-full text-[11px]">
            <thead className="sticky top-0 bg-[#0a0a0f] border-b border-[rgba(139,92,246,0.08)]">
              <tr className="text-[#5C6080] text-[9px] uppercase tracking-wider">
                <th className="text-left px-2 py-1">Time</th>
                <th className="text-left px-2 py-1">Type</th>
                <th className="text-left px-2 py-1">Wallet</th>
                <th className="text-right px-2 py-1">USD</th>
                <th className="text-right px-2 py-1">Token</th>
                <th className="text-right px-2 py-1">Price</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => (
                <TradeRow key={t.id} trade={t} />
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
