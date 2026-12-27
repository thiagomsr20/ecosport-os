import Ajv from 'ajv'
import { createInterface } from 'node:readline'
import { readFileSync } from 'node:fs'
const schema = JSON.parse(
  readFileSync(new URL('../../packages/telemetry-contracts/frame.schema.json', import.meta.url)),
)
const ajv = new Ajv({ strict: false })
ajv.addFormat(
  'date-time',
  (v) => /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/.test(v) && Number.isFinite(Date.parse(v)),
)
const valid = ajv.compile(schema)
let n = 0
for await (const line of createInterface({ input: process.stdin })) {
  if (!line.trim()) continue
  if (!valid(JSON.parse(line))) throw Error(ajv.errorsText(valid.errors))
  n++
}
if (!n) throw Error('No frames on stdin')
console.log(n + ' valid frame(s)')
