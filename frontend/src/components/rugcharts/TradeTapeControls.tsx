import { AlertTriangle } from 'lucide-react'

export type TapeFilter = 'all' | 'whale' | 'bot' | 'suspicious'
export type TapeStatus = 'connecting' | 'live' | 'offline'

const FILTERS: readonly TapeFilter[] = ['all', 'whale', 'bot', 'suspicious']

const STATUS: Record<TapeStatus, { label: string; color: string }> = {
  live: { label: 'LIVE', color: '#06D6A0' },
  connecting: { label: 'CONNECTING', color: '#FFB800' },
  offline: { label: 'OFFLINE', color: '#FF3366' },
}

interface Props {
  filter: TapeFilter
  onFilter: (f: TapeFilter) => void
  paused: boolean
  onTogglePause: () => void
  status: TapeStatus
  suspicious: number
}

/** Filter switch, stream state, and pause control. */
export default function TradeTapeControls({ filter, onFilter, paused, onTogglePause, status, suspicious }: Props) {
  const s = STATUS[status]
  return (
    <div className="flex items-center justify-between px-3 py-2 border-b border-[rgba(139,92,246,0.08)]">
      <div className="flex gap-1">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => onFilter(f)}
            aria-pressed={filter === f}
            className={`px-2 py-0.5 text-[10px] uppercase tracking-wider rounded transition-colors ${
              filter === f
                ? 'bg-[#8B5CF6] text-white'
                : 'bg-[rgba(139,92,246,0.08)] text-[#5C6080] hover:text-[#F1F1F6]'
            }`}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2 text-[10px] text-[#5C6080]">
        <span role="status" data-testid="tape-status" className="font-semibold" style={{ color: s.color }}>
          ● {s.label}
        </span>
        {suspicious > 0 && (
          <span className="flex items-center gap-1 text-[#FF3366]">
            <AlertTriangle className="w-3 h-3" />
            {suspicious} SUSPICIOUS
          </span>
        )}
        <button
          type="button"
          onClick={onTogglePause}
          aria-pressed={paused}
          className="px-2 py-0.5 bg-[rgba(139,92,246,0.08)] hover:bg-[rgba(139,92,246,0.2)] rounded text-[10px]"
        >
          {paused ? '▶ RESUME' : '⏸ PAUSE'}
        </button>
      </div>
    </div>
  )
}
