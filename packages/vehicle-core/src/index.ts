import { decode, contract, stale, type Frame, numberValue } from '@eco/telemetry-contracts'
import { openDB } from 'idb'

export type Link = 'Connected' | 'Connecting' | 'Offline' | 'Stale' | 'Invalid frame' | 'Replay ended'
export const staleMs = 3000
export type Sink = (frame: Frame | null, link: Link) => void
export interface Adapter {
  start(send: Sink): () => void
}
export const driving = (f: Frame | null) =>
  f?.source === 'gateway' &&
  f.signals['vehicle.speed']?.quality === 'real' &&
  (numberValue(f.signals['vehicle.speed']) ?? 0) > 0
export class SocketSource implements Adapter {
  constructor(
    private url: string,
    private factory = (u: string) => new WebSocket(u),
  ) {}
  start(send: Sink) {
    let socket: WebSocket | undefined,
      stopped = false,
      latest: Frame | null = null,
      backoff = 500
    let retry: ReturnType<typeof setTimeout>, expiry: ReturnType<typeof setTimeout>
    const lose = (link: Link) => {
      clearTimeout(expiry)
      send(latest ? stale(latest) : null, link)
    }
    const open = () => {
      if (stopped) return
      if (!latest) send(null, 'Connecting')
      try {
        socket = this.factory(this.url)
      } catch {
        lose('Offline')
        retry = setTimeout(open, backoff)
        backoff = Math.min(10000, backoff * 2)
        return
      }
      socket.onmessage = (e) => {
        if (stopped) return
        try {
          const f = decode(e.data)
          if (latest && f.sequence <= latest.sequence) return
          latest = f
          backoff = 500
          send(f, 'Connected')
          clearTimeout(expiry)
          expiry = setTimeout(() => {
            lose('Stale')
            socket?.close()
          }, staleMs)
        } catch {
          lose('Invalid frame')
          expiry = setTimeout(() => socket?.close(), staleMs)
        }
      }
      socket.onerror = () => socket?.close()
      socket.onclose = () => {
        if (stopped) return
        lose('Offline')
        latest = null
        retry = setTimeout(open, backoff)
        backoff = Math.min(10000, backoff * 2)
      }
      expiry = setTimeout(() => {
        lose('Stale')
        socket?.close()
      }, staleMs)
    }
    open()
    return () => {
      stopped = true
      clearTimeout(retry)
      clearTimeout(expiry)
      socket?.close()
    }
  }
}
export function parseRecording(text: string) {
  if (text.length > 16 * 1024 * 1024) throw Error('Capture exceeds 16 MiB')
  const list: unknown = JSON.parse(text)
  if (!Array.isArray(list) || !list.length || list.length > 1800) throw Error('Expected 1–1800 frames')
  return list.map((f) => contract.parse(f))
}
export class Replay implements Adapter {
  constructor(private frames: Frame[]) {}
  start(send: Sink) {
    let i = 0,
      timer: ReturnType<typeof setTimeout>
    const next = () => {
      const frame = this.frames[i++]
      send(frame, 'Connected')
      const following = this.frames[i]
      const interval = following
        ? Math.max(50, Math.min(5000, Date.parse(following.timestamp) - Date.parse(frame.timestamp)))
        : 1000
      timer = setTimeout(() => (following ? next() : send(stale(frame), 'Replay ended')), interval)
    }
    next()
    return () => clearTimeout(timer)
  }
}
export type Entry = { id: string; kind: string; date: string; data: Record<string, string | number> }
export type Capture = { id: string; frames: Frame[] }
const db = () =>
  openDB('ecosport-os', 1, {
    upgrade(d) {
      for (const key of ['history', 'entries', 'prefs', 'captures']) d.createObjectStore(key)
    },
  })
const caps = { history: 1800, entries: 500, prefs: 10, captures: 3 }
type Store = keyof typeof caps
export async function save(store: Store, key: string, value: unknown) {
  const d = await db()
  try {
    const tx = d.transaction(store, 'readwrite')
    await tx.store.put(value, key)
    const excess = (await tx.store.count()) - caps[store]
    if (excess > 0)
      for (const old of await tx.store.getAllKeys(undefined, excess)) await tx.store.delete(old)
    await tx.done
  } finally {
    d.close()
  }
}
export async function list<T>(store: Store, count?: number): Promise<T[]> {
  const d = await db()
  try {
    const rows: T[] = []
    let it = await d.transaction(store).store.openCursor(null, 'prev')
    while (it && rows.length < (count ?? caps[store])) {
      rows.push(it.value)
      it = await it.continue()
    }
    return rows
  } finally {
    d.close()
  }
}
export function download(name: string, value: unknown, csv = false) {
  const link = document.createElement('a')
  let body = JSON.stringify(value)
  if (csv && Array.isArray(value)) {
    const keys = Array.from(new Set(value.flatMap(Object.keys)))
    const quote = (x: unknown) =>
      '"' +
      String(x ?? '')
        .replace(/^([=+@-])/, "'$1")
        .replaceAll('"', '""') +
      '"'
    body = [keys.map(quote).join(','), ...value.map((r) => keys.map((k) => quote(r[k])).join(','))].join(
      '\r\n',
    )
  }
  link.href = URL.createObjectURL(new Blob([body], { type: csv ? 'text/csv' : 'application/json' }))
  link.download = name + (csv ? '.csv' : '.json')
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
