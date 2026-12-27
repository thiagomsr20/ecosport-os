import { z } from 'zod'
import data from './catalog.json' with { type: 'json' }
export const catalog = data.signals
export const byId = new Map(catalog.map((s) => [s.id, s]))
export const quality = z.enum(['simulated', 'estimated', 'real', 'stale', 'unavailable'])
export const sample = z
  .object({
    value: z
      .union([
        z.number(),
        z.boolean(),
        z.string().max(256),
        z.array(z.string().max(100)).max(128),
        z.array(z.number()).max(512),
        z.record(z.string(), z.union([z.number(), z.string(), z.boolean()])),
      ])
      .nullable(),
    unit: z.string(),
    quality,
  })
  .strict()
export type Sample = z.infer<typeof sample>
export type Signals = Record<string, Sample>
export const capture = z
  .object({
    protocol: z.string().min(1).max(40),
    id: z.string().min(1).max(40),
    bytes: z.array(z.int().min(0).max(255)).max(256),
  })
  .strict()
export const contract = z
  .object({
    schemaVersion: z.literal('1.0'),
    sequence: z.int().nonnegative(),
    timestamp: z.iso.datetime(),
    source: z.enum(['simulator', 'gateway']),
    vehicle: z
      .object({
        manufacturer: z.string().min(1),
        model: z.string().min(1),
        year: z.int().min(1886).max(2200),
      })
      .strict(),
    signals: z.record(z.string(), sample),
    raw: z.array(capture).max(256).optional(),
  })
  .strict()
  .superRefine((frame, ctx) => {
    for (const [key, s] of Object.entries(frame.signals)) {
      const meta = byId.get(key),
        v = s.value
      const correct =
        meta &&
        (v === null
          ? s.quality === 'unavailable' || s.quality === 'stale'
          : s.quality !== 'unavailable' &&
            (Array.isArray(v)
              ? meta.type.endsWith('[]') && v.every((x) => typeof x === meta.type.slice(0, -2))
              : typeof v === meta.type))
      if (!correct || s.unit !== meta?.unit || (frame.source === 'simulator' && s.quality === 'real'))
        ctx.addIssue({
          code: 'custom',
          path: ['signals', key],
          message: 'Unknown signal, wrong type/unit or inconsistent provenance',
        })
    }
  })
export type Frame = z.infer<typeof contract>
export const usable = (s?: Sample) =>
  s && s.quality !== 'stale' && s.quality !== 'unavailable' ? s.value : null
export function numberValue(s?: Sample) {
  const v = usable(s)
  return typeof v === 'number' ? v : null
}
export function stale(frame: Frame): Frame {
  return {
    ...frame,
    signals: Object.fromEntries(
      Object.entries(frame.signals).map(([k, v]) => [
        k,
        v.quality === 'unavailable' ? v : { ...v, quality: 'stale' as const },
      ]),
    ),
  }
}
export function decode(input: string): Frame {
  if (input.length > 262144) throw Error('Frame too large')
  return contract.parse(JSON.parse(input))
}
