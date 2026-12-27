import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { type Frame } from '@eco/telemetry-contracts'
import { download, list, parseRecording, save, type Capture } from '@eco/vehicle-core'
import './inspector.css'

type Note = { text: string; time: string; frame: string }
type RawRow = { time: string; sequence: number; protocol: string; id: string; bytes: number[] }
const keyOf = (r: RawRow) => r.protocol + ' / ' + r.id
const hex = (n: number) => n.toString(16).toUpperCase().padStart(2, '0')
const rowsOf = (f: Frame): RawRow[] =>
  (f.raw ?? []).map((r) => ({ ...r, time: f.timestamp, sequence: f.sequence }))
const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Operation failed')
function correlation(pairs: [number, number][]) {
  if (pairs.length < 3) return null
  const mx = pairs.reduce((s, p) => s + p[0], 0) / pairs.length
  const my = pairs.reduce((s, p) => s + p[1], 0) / pairs.length
  let xy = 0,
    xx = 0,
    yy = 0
  for (const [x, y] of pairs) {
    xy += (x - mx) * (y - my)
    xx += (x - mx) ** 2
    yy += (y - my) ** 2
  }
  return xx && yy ? xy / Math.sqrt(xx * yy) : null
}

export function Inspector({
  frame,
  onReplay,
}: {
  frame: Frame | null
  onReplay: (frames: Frame[]) => void
}) {
  const [recent, setRecent] = useState<Frame[]>([])
  const [recording, setRecording] = useState(false)
  const [count, setCount] = useState(0)
  const recordingRef = useRef<Frame[] | null>(null)
  const bytes = useRef(2)
  const lastKey = useRef('')
  const [captures, setCaptures] = useState<Capture[]>([])
  const [imported, setImported] = useState<Frame[] | null>(null)
  const [message, setMessage] = useState('')
  const [filter, setFilter] = useState('')
  const [protocol, setProtocol] = useState('')
  const [selected, setSelected] = useState('')
  const [signal, setSignal] = useState('')
  const [offset, setOffset] = useState(0)
  const [notes, setNotes] = useState<Note[]>([])
  const [draft, setDraft] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    let active = true
    void Promise.all([list<Capture>('captures'), list<{ notes: Note[] }>('prefs')])
      .then(([c, p]) => {
        if (active) {
          setCaptures(c)
          setNotes(p.find((x) => Array.isArray(x?.notes))?.notes ?? [])
        }
      })
      .catch((e) => {
        if (active) setMessage(errorText(e))
      })
    return () => {
      active = false
    }
  }, [])
  useEffect(() => {
    if (!frame) return
    const key = frame.source + '|' + frame.timestamp + '|' + frame.sequence
    if (lastKey.current === key) return
    lastKey.current = key
    setRecent((old) => [...old, frame].slice(-120))
    if (recordingRef.current) {
      const size = new TextEncoder().encode(JSON.stringify(frame)).byteLength + 1
      const full = bytes.current + size > 16 * 1024 * 1024
      if (!full) {
        bytes.current += size
        recordingRef.current.push(frame)
      }
      setCount(recordingRef.current.length)
      if (full || recordingRef.current.length >= 1800) {
        const frames = recordingRef.current
        recordingRef.current = null
        setRecording(false)
        const capture = { id: new Date().toISOString(), frames }
        void save('captures', capture.id, capture)
          .then(() => list<Capture>('captures'))
          .then(setCaptures)
          .catch((e) => setMessage(errorText(e)))
        setMessage('Recording reached the frame or size limit. Saving locally.')
      }
    }
  }, [frame])
  useEffect(
    () => () => {
      const frames = recordingRef.current
      recordingRef.current = null
      if (frames?.length) {
        const capture = { id: new Date().toISOString(), frames }
        void save('captures', capture.id, capture).catch(() => {
          /* Storage may be unavailable during shutdown. */
        })
      }
    },
    [],
  )
  const rows = useMemo(() => recent.flatMap(rowsOf).reverse(), [recent])
  const protocols = useMemo(() => Array.from(new Set(rows.map((r) => r.protocol))).sort(), [rows])
  const keys = useMemo(() => Array.from(new Set(rows.map(keyOf))).sort(), [rows])
  const selectedKey = keys.includes(selected) ? selected : (keys[0] ?? '')
  const matching = useMemo(
    () =>
      rows.filter(
        (r) =>
          (!protocol || r.protocol === protocol) &&
          (!filter ||
            (keyOf(r) + ' ' + r.bytes.map(hex).join(' ')).toLowerCase().includes(filter.toLowerCase())),
      ),
    [rows, protocol, filter],
  )
  const pair = rows.filter((r) => keyOf(r) === selectedKey).slice(0, 2)
  const numericSignals = useMemo(
    () =>
      Array.from(
        new Set(
          recent.flatMap((f) =>
            Object.entries(f.signals)
              .filter(
                ([, s]) =>
                  typeof s.value === 'number' && s.quality !== 'stale' && s.quality !== 'unavailable',
              )
              .map(([id]) => id),
          ),
        ),
      ).sort(),
    [recent],
  )
  const signalKey = numericSignals.includes(signal) ? signal : (numericSignals[0] ?? '')
  const pairs = useMemo(() => {
    const out: [number, number][] = []
    for (const f of recent) {
      const s = f.signals[signalKey]
      const r = rowsOf(f).find((x) => keyOf(x) === selectedKey)
      const b = r?.bytes[offset]
      if (
        s &&
        typeof s.value === 'number' &&
        s.quality !== 'stale' &&
        s.quality !== 'unavailable' &&
        b !== undefined
      )
        out.push([b, s.value])
    }
    return out
  }, [recent, signalKey, selectedKey, offset])
  const corr = correlation(pairs)
  const start = () => {
    bytes.current = 2
    recordingRef.current = []
    setCount(0)
    setRecording(true)
    setMessage('Recording incoming frames locally.')
  }
  const stop = async () => {
    const frames = recordingRef.current ?? []
    recordingRef.current = null
    setRecording(false)
    if (!frames.length) {
      setMessage('No frames were captured.')
      return
    }
    const capture = { id: new Date().toISOString(), frames }
    try {
      await save('captures', capture.id, capture)
      setCaptures(await list<Capture>('captures'))
      setMessage('Recording saved locally.')
    } catch (e) {
      setMessage(errorText(e))
    }
  }
  const importFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      if (file.size > 16 * 1024 * 1024) throw Error('Capture exceeds 16 MiB')
      setImported(parseRecording(await file.text()))
      setMessage('Imported recording validated. Ready for replay.')
    } catch (err) {
      setImported(null)
      setMessage(errorText(err))
    }
  }
  const addNote = async () => {
    if (!draft.trim()) return
    const next = [
      {
        text: draft.trim(),
        time: new Date().toISOString(),
        frame: frame ? frame.timestamp + ' #' + frame.sequence : 'No frame',
      },
      ...notes,
    ].slice(0, 100)
    try {
      await save('prefs', 'inspector-notes', { notes: next })
      setNotes(next)
      setDraft('')
      setMessage('Note saved locally.')
    } catch (e) {
      setMessage(errorText(e))
    }
  }
  return (
    <div className="eco-inspector">
      <section className="ei-card">
        <div className="ei-head">
          <div>
            <h2>Capture sessions</h2>
            <p>Record incoming telemetry for local replay.</p>
          </div>
          <span className={'ei-badge ' + (recording ? 'ei-live' : '')}>
            {recording ? 'Recording' : 'Idle'}
          </span>
        </div>
        <div className="ei-actions">
          <button onClick={recording ? () => void stop() : start}>
            {recording ? 'Stop and save' : 'Start recording'}
          </button>
          <button onClick={() => fileRef.current?.click()} disabled={recording}>
            Import JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => void importFile(e)}
          />
          <span>{count} / 1,800 frames</span>
        </div>
        {imported && (
          <div className="ei-session">
            <span>Imported · {imported.length} frames</span>
            <button disabled={recording} onClick={() => onReplay(imported)}>
              Replay
            </button>
          </div>
        )}
        {captures.length === 0 && <p>No saved sessions yet.</p>}
        {captures.map((c) => (
          <div className="ei-session" key={c.id}>
            <span>
              {c.id} · {c.frames.length} frames
            </span>
            <div className="ei-actions">
              <button disabled={recording} onClick={() => onReplay(c.frames)}>
                Replay
              </button>
              <button onClick={() => download('capture-' + c.id.replaceAll(':', '-'), c.frames)}>
                Export JSON
              </button>
            </div>
          </div>
        ))}
        <p>
          Each recording is capped at 16 MiB. Up to three sessions are retained in this browser. Export
          important captures before recording more.
        </p>
        {message && (
          <p role="status" className="ei-message">
            {message}
          </p>
        )}
      </section>
      <section className="ei-card">
        <div className="ei-head">
          <div>
            <h2>Raw traffic</h2>
            <p>Recent frames · timestamps are UTC. Synthetic traffic is labeled by its protocol.</p>
          </div>
          <span className="ei-badge">{matching.length} rows</span>
        </div>
        <div className="ei-actions">
          <label>
            Protocol
            <select value={protocol} onChange={(e) => setProtocol(e.target.value)}>
              <option value="">All protocols</option>
              {protocols.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label>
            Identifier or hex
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter traffic"
            />
          </label>
        </div>
        <div className="ei-table">
          <table>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Protocol</th>
                <th>Identifier</th>
                <th>Bytes (hex)</th>
              </tr>
            </thead>
            <tbody>
              {matching.slice(0, 100).map((r, i) => (
                <tr key={r.time + '-' + r.id + '-' + i}>
                  <td>{r.time}</td>
                  <td>{r.protocol}</td>
                  <td>{r.id}</td>
                  <td className="ei-mono">{r.bytes.map(hex).join(' ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!matching.length && <p>No matching raw messages available.</p>}
        <p>Showing up to 100 rows from the latest 120 telemetry frames.</p>
      </section>
      <section className="ei-card">
        <h2>Byte comparison</h2>
        <label>
          Message
          <select value={selectedKey} onChange={(e) => setSelected(e.target.value)}>
            {!keys.length && <option value="">No messages</option>}
            {keys.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        {pair.length < 2 ? (
          <p>Two matching messages are needed.</p>
        ) : (
          <div className="ei-compare">
            {pair.map((r, i) => (
              <div key={i}>
                <p>
                  {i === 0 ? 'Latest' : 'Previous'} · {r.time}
                </p>
                <div className="ei-bytes">
                  {Array.from(
                    { length: Math.max(pair[0].bytes.length, pair[1].bytes.length) },
                    (_, n) => (
                      <span
                        key={n}
                        className={pair[0].bytes[n] !== pair[1].bytes[n] ? 'ei-changed' : ''}
                      >
                        <small>{n}</small>
                        {r.bytes[n] === undefined ? '—' : hex(r.bytes[n])}
                      </span>
                    ),
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      <section className="ei-card">
        <h2>Signal correlation</h2>
        <p>
          Compare a byte with a numeric signal across recent frames. Correlation is exploratory and does
          not establish a decoder.
        </p>
        <div className="ei-actions">
          <label>
            Signal
            <select value={signalKey} onChange={(e) => setSignal(e.target.value)}>
              {!numericSignals.length && <option value="">No numeric signals</option>}
              {numericSignals.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Byte offset
            <input
              type="number"
              min={0}
              max={255}
              value={offset}
              onChange={(e) =>
                setOffset(Math.max(0, Math.min(255, Math.trunc(Number(e.target.value) || 0))))
              }
            />
          </label>
        </div>
        <p>
          Pearson r · {corr === null ? 'Unavailable' : corr.toFixed(3)} · {pairs.length} paired samples.
          Requires at least three samples with variation.
        </p>
      </section>
      <section className="ei-card">
        <h2>Investigation notes</h2>
        <p>Notes include the current frame timestamp and sequence.</p>
        <label>
          Observation
          <textarea
            maxLength={1000}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Record a hypothesis or observation"
          />
        </label>
        <button disabled={!draft.trim()} onClick={() => void addNote()}>
          Save note
        </button>
        {notes.map((n, i) => (
          <div className="ei-note" key={n.time + '-' + i}>
            <small>
              {n.time} · {n.frame}
            </small>
            <p>{n.text}</p>
          </div>
        ))}
      </section>
    </div>
  )
}
