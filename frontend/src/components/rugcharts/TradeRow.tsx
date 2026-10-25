import { AlertTriangle, ArrowDownRight, ArrowUpRight, Bot, Eye, type LucideIcon, Wallet, Zap } from 'lucide-react'
import type { Trade } from '@/types/trade'
import { explorerTxUrl, formatAgo, formatPrice, formatUsd } from './trade-format'

type WalletLabel = NonNullable<Trade['wallet_label']>

const LABEL_STYLES: Record<WalletLabel, { color: string; bg: string; icon: LucideIcon; label: string }> = {
  whale: { color: '#FFB800', bg: 'rgba(255,184,0,0.15)', icon: Eye, label: 'WHALE' },
  sniper: { color: '#FF3366', bg: 'rgba(255,51,102,0.15)', icon: Zap, label: 'SNIPER' },
  bot: { color: '#8B5CF6', bg: 'rgba(139,92,246,0.15)', icon: Bot, label: 'BOT' },
  fresh: { color: '#5C6080', bg: 'rgba(92,96,128,0.15)', icon: Wallet, label: 'FRESH' },
  insider: { color: '#FF6B6B', bg: 'rgba(255,107,107,0.2)', icon: AlertTriangle, label: 'INSIDER' },
  bundle: { color: '#EC4899', bg: 'rgba(236,72,153,0.15)', icon: Bot, label: 'BUNDLE' },
  dev: { color: '#F59E0B', bg: 'rgba(245,158,11,0.2)', icon: AlertTriangle, label: 'DEV' },
}

function WalletCell({ trade }: { trade: Trade }) {
  const style = trade.wallet_label ? LABEL_STYLES[trade.wallet_label] : null
  const Icon = style?.icon
  const href = explorerTxUrl(trade.chain, trade.tx_hash)
  const short = trade.wallet.length > 8 ? `${trade.wallet.slice(0, 4)}...${trade.wallet.slice(-4)}` : trade.wallet
  const body = (
    <>
      <code className="text-[#F1F1F6] font-mono text-[10px]">{short || '—'}</code>
      {style && Icon && (
        <span
          className="px-1 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider flex items-center gap-0.5"
          style={{ color: style.color, background: style.bg }}
          title={style.label}
        >
          <Icon className="w-2.5 h-2.5" />
          {style.label}
        </span>
      )}
    </>
  )

  if (!href) return <span className="flex items-center gap-1.5">{body}</span>

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-1.5 hover:underline"
      aria-label={`${trade.side} ${formatUsd(trade.amount_usd)} — view transaction`}
    >
      {body}
    </a>
  )
}

/** One tape row. Presentational only — safe against missing fields. */
export default function TradeRow({ trade }: { trade: Trade }) {
  return (
    <tr className="border-b border-[rgba(139,92,246,0.04)] hover:bg-[rgba(139,92,246,0.04)] transition-colors">
      <td className="px-2 py-1.5 text-[#5C6080] font-mono text-[10px]">{formatAgo(trade.timestamp)}</td>
      <td className="px-2 py-1.5">
        <span
          className={`flex items-center gap-1 font-semibold ${trade.side === 'buy' ? 'text-[#06D6A0]' : 'text-[#FF3366]'}`}
        >
          {trade.side === 'buy' ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
          {trade.side.toUpperCase()}
        </span>
      </td>
      <td className="px-2 py-1.5">
        <WalletCell trade={trade} />
      </td>
      <td className="px-2 py-1.5 text-right font-mono font-semibold text-[#F1F1F6]">{formatUsd(trade.amount_usd)}</td>
      <td className="px-2 py-1.5 text-right font-mono text-[#5C6080]">
        {Number.isFinite(trade.amount_token)
          ? trade.amount_token.toLocaleString(undefined, { maximumFractionDigits: 0 })
          : '—'}
      </td>
      <td className="px-2 py-1.5 text-right font-mono text-[#5C6080]">{formatPrice(trade.price_usd)}</td>
    </tr>
  )
}
