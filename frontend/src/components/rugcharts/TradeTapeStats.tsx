import { formatUsd } from './trade-format'
import type { TradeStats } from './tradeStats'

const CELL = 'text-[10px] text-[#5C6080] uppercase tracking-wider'

/** Four-cell volume summary above the tape. */
export default function TradeTapeStats({ stats }: { stats: TradeStats }) {
  return (
    <div className="grid grid-cols-4 gap-px bg-[rgba(139,92,246,0.08)] border-b border-[rgba(139,92,246,0.15)]">
      <div className="bg-[#0a0a0f] px-3 py-2">
        <div className={CELL}>Buy Vol</div>
        <div className="text-sm font-semibold text-[#06D6A0]">{formatUsd(stats.buyVol)}</div>
      </div>
      <div className="bg-[#0a0a0f] px-3 py-2">
        <div className={CELL}>Sell Vol</div>
        <div className="text-sm font-semibold text-[#FF3366]">{formatUsd(stats.sellVol)}</div>
      </div>
      <div className="bg-[#0a0a0f] px-3 py-2">
        <div className={CELL}>Net Flow</div>
        <div className={`text-sm font-semibold ${stats.netFlow >= 0 ? 'text-[#06D6A0]' : 'text-[#FF3366]'}`}>
          {stats.netFlow >= 0 ? '+' : ''}
          {formatUsd(stats.netFlow)}
        </div>
      </div>
      <div className="bg-[#0a0a0f] px-3 py-2">
        <div className={CELL}>Buy Pressure</div>
        <div className="text-sm font-semibold" style={{ color: stats.buyPressure > 0.5 ? '#06D6A0' : '#FF3366' }}>
          {(stats.buyPressure * 100).toFixed(1)}%
        </div>
      </div>
    </div>
  )
}
