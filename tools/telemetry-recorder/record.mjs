// A bounded receive-only bench capture. Redirect stdout into a private local file.
import Ajv from 'ajv'
import { readFileSync } from 'node:fs'
const endpoint = new URL(process.argv[2])
const count = Number(process.argv[3] ?? 25)
if (
  !['ws:', 'wss:'].includes(endpoint.protocol) ||
  endpoint.username ||
  endpoint.password ||
  endpoint.search ||
  !Number.isInteger(count) ||
  count < 1 ||
  count > 1800
)
  throw Error('Expected ws(s) address without credentials or query, and 1–1800 samples')
const schema = JSON.parse(
  readFileSync(new URL('../../packages/telemetry-contracts/frame.schema.json', import.meta.url)),
)
const check = new Ajv({ strict: false, validateFormats: false }).compile(schema)
const frames = []
const socket = new WebSocket(endpoint)
let size = 2,
  done = false
const expiry = setTimeout(() => finish('No complete capture in ten minutes'), 600000)
function finish(reason) {
  if (done) return
  done = true
  clearTimeout(expiry)
  socket.close()
  if (reason) {
    console.error(reason)
    process.exitCode = 1
  } else console.log(JSON.stringify(frames))
}
socket.addEventListener('error', () => finish('WebSocket failed'))
socket.addEventListener('close', () => finish('Socket closed early'))
socket.addEventListener('message', (e) => {
  if (done) return
  try {
    if (typeof e.data !== 'string' || Buffer.byteLength(e.data) > 262144) throw Error()
    const frame = JSON.parse(e.data)
    if (!check(frame) || !Number.isFinite(Date.parse(frame.timestamp))) throw Error()
    size += Buffer.byteLength(JSON.stringify(frame)) + 1
    if (size > 16 * 1024 * 1024) return finish('Capture exceeds 16 MiB')
    frames.push(frame)
    if (frames.length === count) finish()
  } catch {
    finish('Invalid telemetry frame')
  }
})
