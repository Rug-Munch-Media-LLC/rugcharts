import { render, screen, within } from '@testing-library/react'
import { act } from 'react'
import { describe, expect, it } from 'vitest'
import LiveTradeTape from '../LiveTradeTape'

const PAIR = 'So11111111111111111111111111111111111111112'

/** Minimal WebSocket double: records the URL, lets the test push frames. */
class FakeSocket {
  static instances: FakeSocket[] = []
  url: string
  closed = false
  onopen: (() => void) | null = null
  onclose: (() => void) | null = null
  onerror: (() => void) | null = null
  onmessage: ((evt: { data: string }) => void) | null = null

  constructor(url: string) {
    this.url = url
    FakeSocket.instances.push(this)
  }

  open() {
    this.onopen?.()
  }

  send(data: unknown) {
    this.onmessage?.({ data: typeof data === 'string' ? data : JSON.stringify(data) })
  }

  close() {
    if (this.closed) return
    this.closed = true
    this.onclose?.()
  }
}

const factory = (url: string) => new FakeSocket(url) as unknown as WebSocket

function setup() {
  FakeSocket.instances = []
  return render(<LiveTradeTape chain="solana" tokenAddress={PAIR} createSocket={factory} />)
}

describe('LiveTradeTape — live WebSocket stream', () => {
  it('subscribes to the backend path route for the pair', () => {
    setup()
    expect(FakeSocket.instances).toHaveLength(1)
    expect(FakeSocket.instances[0]?.url).toBe(`ws://localhost:3000/ws/trades/solana/${PAIR}`)
  })

  it('shows CONNECTING before open and LIVE after', () => {
    setup()
    expect(screen.getByTestId('tape-status')).toHaveTextContent('CONNECTING')
    act(() => FakeSocket.instances[0]?.open())
    expect(screen.getByTestId('tape-status')).toHaveTextContent('LIVE')
  })

  it('renders an inbound backend frame as a trade row with volume and price', () => {
    setup()
    act(() => {
      FakeSocket.instances[0]?.open()
      FakeSocket.instances[0]?.send({
        token: PAIR,
        chain: 'solana',
        price: 2,
        volume: 1500,
        timestamp: 1_700_000_000,
        side: 'buy',
      })
    })
    const row = screen.getByRole('row', { name: /BUY/i })
    expect(within(row).getByText('$1,500')).toBeInTheDocument()
    expect(within(row).getByText('$2.00')).toBeInTheDocument()
    // the summary bar picks the same volume up as Buy Vol
    expect(screen.getAllByText('$1,500')).toHaveLength(2)
    expect(screen.queryByText('Waiting for trades...')).not.toBeInTheDocument()
  })

  it('ignores malformed frames without crashing the tape', () => {
    setup()
    act(() => {
      FakeSocket.instances[0]?.open()
      FakeSocket.instances[0]?.send('not json')
      FakeSocket.instances[0]?.send({ msg: 'ping' })
    })
    expect(screen.getByText('Waiting for trades...')).toBeInTheDocument()
    expect(screen.getByTestId('tape-status')).toHaveTextContent('LIVE')
  })

  it('marks the stream OFFLINE when the socket closes', () => {
    setup()
    act(() => {
      FakeSocket.instances[0]?.open()
      FakeSocket.instances[0]?.onerror?.()
      FakeSocket.instances[0]?.close()
    })
    expect(screen.getByTestId('tape-status')).toHaveTextContent('OFFLINE')
  })

  it('closes the socket on unmount (no leaked connection)', () => {
    const { unmount } = setup()
    const socket = FakeSocket.instances[0]
    expect(socket?.closed).toBe(false)
    unmount()
    expect(socket?.closed).toBe(true)
  })

  it('drops frames while paused instead of reconnecting the socket', () => {
    setup()
    const socket = FakeSocket.instances[0]
    act(() => socket?.open())
    act(() => screen.getByRole('button', { name: /PAUSE/i }).click())
    act(() => socket?.send({ volume: 10, price: 1, side: 'buy' }))
    expect(screen.getByText('Waiting for trades...')).toBeInTheDocument()
    expect(FakeSocket.instances).toHaveLength(1)

    act(() => screen.getByRole('button', { name: /RESUME/i }).click())
    act(() => socket?.send({ volume: 10, price: 1, side: 'buy' }))
    expect(screen.getByRole('row', { name: /BUY/i })).toBeInTheDocument()
  })

  it('deduplicates frames that repeat the same tx hash', () => {
    setup()
    const socket = FakeSocket.instances[0]
    act(() => socket?.open())
    const frame = { volume: 10, price: 1, side: 'buy', tx_hash: '0xabc' }
    act(() => {
      socket?.send(frame)
      socket?.send(frame)
    })
    expect(screen.getAllByText('BUY')).toHaveLength(1)
  })

  it('explains an empty filter result rather than claiming it is waiting', () => {
    setup()
    const socket = FakeSocket.instances[0]
    act(() => socket?.open())
    act(() => socket?.send({ volume: 10, price: 1, side: 'buy', wallet_label: undefined }))
    act(() => screen.getByRole('button', { name: 'whale' }).click())
    expect(screen.getByText('No trades match this filter')).toBeInTheDocument()
  })
})
