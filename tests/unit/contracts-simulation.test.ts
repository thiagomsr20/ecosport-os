import { describe, it, expect } from 'vitest'
import Ajv from 'ajv'
import { contract, decode, numberValue, stale, usable } from '../../packages/telemetry-contracts/src'
import schema from '../../packages/telemetry-contracts/frame.schema.json'
import { Simulator, scenarios } from '../../packages/simulation-engine/src'

const now = Date.parse('2026-01-01T00:00:00.000Z')
const validate = new Ajv({ strict: false, validateFormats: false }).compile(schema)

describe('telemetry contract and simulator', () => {
  it.each(scenarios)('emits valid frames for %s', (scenario) => {
    const sim = new Simulator(scenario)
    for (let i = 0; i < 4; i++) {
      const frame = sim.step(0.25, {}, now + i * 250)
      expect(contract.safeParse(frame).success).toBe(true)
      expect(validate(frame), JSON.stringify(validate.errors)).toBe(true)
      expect(frame.sequence).toBe(i + 1)
      expect(frame.source).toBe('simulator')
    }
  })
  it('rejects structural errors in both schema implementations', () => {
    const frame = new Simulator().step(0, {}, now)
    const invalid = [
      { ...frame, schemaVersion: '9.0' },
      { ...frame, sequence: -1 },
      { ...frame, unexpected: true },
      { ...frame, signals: { 'engine.rpm': { value: 'fast', unit: 'rpm', quality: 'simulated' } } },
    ]
    for (const item of invalid) {
      expect(contract.safeParse(item).success).toBe(false)
      expect(validate(item)).toBe(false)
    }
  })
  it('enforces provenance and units at runtime', () => {
    const frame = new Simulator().step(0, {}, now)
    const signal = frame.signals['engine.rpm']
    const change = (patch: object) => ({
      ...frame,
      signals: { ...frame.signals, 'engine.rpm': { ...signal, ...patch } },
    })
    expect(contract.safeParse(change({ quality: 'real' })).success).toBe(false)
    expect(contract.safeParse(change({ unit: 'volts' })).success).toBe(false)
    expect(contract.safeParse(change({ value: null, quality: 'simulated' })).success).toBe(false)
    for (const invalid of [
      change({ quality: 'real' }),
      change({ unit: 'volts' }),
      change({ value: null, quality: 'simulated' }),
    ]) {
      expect(validate(invalid)).toBe(false)
    }
    expect(() => decode('not json')).toThrow()
    expect(decode(JSON.stringify(frame)).sequence).toBe(1)
  })
  it('distinguishes missing and stale signals from zero', () => {
    const missing = new Simulator('Missing sensors').step(1, {}, now)
    expect(missing.signals['vehicle.speed'].quality).toBe('unavailable')
    expect(numberValue(missing.signals['vehicle.speed'])).toBeNull()
    const off = new Simulator('Engine off').step(1, {}, now)
    expect(numberValue(off.signals['vehicle.speed'])).toBe(0)
    const old = stale(off)
    expect(old.signals['vehicle.speed'].quality).toBe('stale')
    expect(usable(old.signals['vehicle.speed'])).toBeNull()
    expect(old.signals['engine.oil_pressure']).toEqual(off.signals['engine.oil_pressure'])
    expect(off.signals['vehicle.speed'].quality).not.toBe('stale')
  })
  it('applies scenarios and overrides coherently', () => {
    const off = new Simulator('Engine off').step(1, {}, now)
    const heat = new Simulator('Overheating').step(1, {}, now)
    const fault = new Simulator('Check engine').step(1, {}, now)
    const doors = new Simulator('Open doors').step(1, {}, now)
    const reverse = new Simulator('Reverse').step(1, {}, now)
    const override = new Simulator().step(
      1,
      { 'vehicle.speed': 42, 'engine.rpm': 1234, 'electrical.hazards': true },
      now,
    )
    expect(numberValue(off.signals['engine.rpm'])).toBe(0)
    expect(heat.signals['cooling.abnormal'].value).toBe(true)
    expect(fault.signals['diagnostic.mil'].value).toBe(true)
    expect(doors.signals['vehicle.front_left'].value).toBe(true)
    expect(reverse.signals['electrical.reverse'].value).toBe(true)
    expect(numberValue(override.signals['vehicle.speed'])).toBe(42)
    expect(numberValue(override.signals['engine.rpm'])).toBe(1234)
    expect(override.signals['electrical.hazards'].value).toBe(true)
  })
  it('bounds history and accumulates distance', () => {
    const sim = new Simulator('Highway')
    for (let i = 0; i < 500; i++) sim.step(1, {}, now + i * 1000)
    expect(sim.temps).toHaveLength(240)
    expect(sim.distance).toBeGreaterThan(10)
    expect(sim.used).toBeGreaterThan(0)
  })
})
