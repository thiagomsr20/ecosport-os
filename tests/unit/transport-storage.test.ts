import 'fake-indexeddb/auto'
import { afterEach, describe, it, expect, vi } from 'vitest'
import {
  SocketSource,
  Replay,
  parseRecording,
  save,
  list,
  staleMs,
  type Link,
} from '../../packages/vehicle-core/src'
import { Simulator } from '../../packages/simulation-engine/src'
import type { Frame } from '../../packages/telemetry-contracts/src'

const now = Date.parse('2026-01-01T00:00:00.000Z')
const frame = (n = 0) => new Simulator().step(0.25, {}, now + n * 250)
class FakeSocket {
  onmessage: ((e: { data: string }) => void) | null = null
  onclose: (() => void) | null = null
  onerror: (() => void) | null = null
  closed = false
  close() {
    if (!this.closed) {
      this.closed = true
      this.onclose?.()
    }
  }
  message(data: string) {
    this.onmessage?.({ data })
  }
}
afterEach(() => vi.useRealTimers())
describe('local transport', () => {
  it('retries a socket constructor failure and cancels the pending attempt on stop', () => {
    vi.useFakeTimers()
    const factory = vi.fn(() => {
      throw Error('Unavailable')
    })
    const stop = new SocketSource('ws://example.test', factory).start(() => {})
    vi.advanceTimersByTime(500)
    expect(factory).toHaveBeenCalledTimes(2)
    stop()
    vi.advanceTimersByTime(20000)
    expect(factory).toHaveBeenCalledTimes(2)
  })
  it('validates incoming frames, marks stale data and reconnects after closure', () => {
    vi.useFakeTimers()
    const sockets: FakeSocket[] = []
    const events: { frame: Frame | null; link: Link }[] = []
    const source = new SocketSource('ws://example.test', () => {
      const s = new FakeSocket()
      sockets.push(s)
      return s as unknown as WebSocket
    })
    const stop = source.start((f, link) => events.push({ frame: f, link }))
    expect(events.at(-1)?.link).toBe('Connecting')
    sockets[0].message('invalid')
    expect(events.at(-1)?.link).toBe('Invalid frame')
    sockets[0].message(JSON.stringify(frame()))
    expect(events.at(-1)?.link).toBe('Connected')
    const count = events.length
    sockets[0].message(JSON.stringify(frame()))
    expect(events).toHaveLength(count)
    vi.advanceTimersByTime(staleMs)
    expect(
      events.some((e) => e.link === 'Stale' && e.frame?.signals['engine.rpm'].quality === 'stale'),
    ).toBe(true)
    expect(events.at(-1)?.link).toBe('Offline')
    vi.advanceTimersByTime(500)
    expect(sockets).toHaveLength(2)
    sockets[1].message(JSON.stringify(frame(1)))
    expect(events.at(-1)?.link).toBe('Connected')
    stop()
    vi.advanceTimersByTime(20000)
    expect(sockets).toHaveLength(2)
  })
  it('replays ordered frames and signals end without changing original samples', () => {
    vi.useFakeTimers()
    const frames = [frame(), frame(1)]
    const events: { frame: Frame | null; link: Link }[] = []
    const stop = new Replay(frames).start((f, link) => events.push({ frame: f, link }))
    expect(events[0].frame).toBe(frames[0])
    vi.advanceTimersByTime(250)
    expect(events[1].frame).toBe(frames[1])
    vi.advanceTimersByTime(1000)
    expect(events[2].link).toBe('Replay ended')
    expect(events[2].frame?.signals['engine.rpm'].quality).toBe('stale')
    expect(frames[1].signals['engine.rpm'].quality).toBe('simulated')
    stop()
  })
  it('validates imported recordings and rejects empty or malformed data', () => {
    expect(parseRecording(JSON.stringify([frame()]))).toHaveLength(1)
    expect(() => parseRecording('[]')).toThrow()
    expect(() => parseRecording('[{}]')).toThrow()
    expect(() => parseRecording('x'.repeat(16 * 1024 * 1024 + 1))).toThrow()
  })
})
describe('local persistence', () => {
  it('stores and lists values with bounded capture retention', async () => {
    for (let i = 0; i < 4; i++)
      await save('captures', 'test-' + i, { id: 'test-' + i, frames: [frame(i)] })
    const captures = await list<{ id: string; frames: Frame[] }>('captures')
    expect(captures.map((c) => c.id)).toEqual(['test-3', 'test-2', 'test-1'])
    expect(captures[0].frames[0].timestamp).toBe(new Date(now + 750).toISOString())
  })
  it('updates preferences without duplicating the key', async () => {
    await save('prefs', 'test', { value: 1 })
    await save('prefs', 'test', { value: 2 })
    expect(await list('prefs')).toEqual([{ value: 2 }])
  })
})
