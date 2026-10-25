/** Canonical trade shape rendered by the live trade tape. */
export interface Trade {
  id: string
  side: 'buy' | 'sell'
  amount_usd: number
  amount_token: number
  price_usd: number
  wallet: string
  wallet_label?: 'whale' | 'sniper' | 'bot' | 'fresh' | 'insider' | 'bundle' | 'dev'
  tx_hash: string
  timestamp: number
  chain: string
  is_liquidity?: boolean
}
