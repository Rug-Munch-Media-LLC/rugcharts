const EXPLORERS: Record<string, string> = {
  solana: 'https://solscan.io/tx/',
  ethereum: 'https://etherscan.io/tx/',
  base: 'https://basescan.org/tx/',
  bsc: 'https://bscscan.com/tx/',
  arbitrum: 'https://arbiscan.io/tx/',
  optimism: 'https://optimistic.etherscan.io/tx/',
  polygon: 'https://polygonscan.com/tx/',
}

/** Explorer link for a trade, or null when the frame carries no tx hash. */
export function explorerTxUrl(chain: string, txHash: string): string | null {
  if (!txHash) return null
  return `${EXPLORERS[chain] ?? EXPLORERS.ethereum}${txHash}`
}

/** "$1,234" — non-finite input renders an em dash instead of "$NaN". */
export function formatUsd(value: number): string {
  if (!Number.isFinite(value)) return '—'
  const sign = value < 0 ? '-' : ''
  return `${sign}$${Math.abs(value).toLocaleString(undefined, { maximumFractionDigits: 0 })}`
}

/** Compact age: "12s", "4m", "3h". */
export function formatAgo(timestamp: number, now = Date.now()): string {
  const seconds = Math.max(0, Math.floor((now - timestamp) / 1000))
  if (!Number.isFinite(seconds)) return '—'
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`
  return `${Math.floor(seconds / 3600)}h`
}

/** Price with a stable precision for sub-cent tokens. */
export function formatPrice(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '—'
  if (value >= 1) return `$${value.toFixed(2)}`
  return `$${value.toExponential(3)}`
}
