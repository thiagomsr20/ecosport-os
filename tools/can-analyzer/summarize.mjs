// Offline byte statistics only. No bus adapter, standard identifiers or decoding assumptions.
import { readFileSync } from 'node:fs'
const path = process.argv[2]
if (!path) throw Error('Pass a JSON capture exported by Telemetry Inspector')
const list = JSON.parse(readFileSync(path, 'utf8'))
const summary = new Map()
for (const frame of list)
  for (const { protocol, id, bytes } of frame.raw ?? []) {
    const key = JSON.stringify([protocol, id])
    const entry = summary.get(key) ?? { protocol, id, count: 0, changes: [], previous: [] }
    entry.count++
    bytes.forEach(
      (b, i) =>
        (entry.changes[i] =
          (entry.changes[i] ?? 0) + Number(i < entry.previous.length && entry.previous[i] !== b)),
    )
    entry.previous = bytes
    summary.set(key, entry)
  }
for (const { protocol, id, count, changes } of summary.values())
  console.log(JSON.stringify({ protocol, id, count, changes }))
