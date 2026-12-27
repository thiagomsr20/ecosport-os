import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { buildModel, motion } from '../../apps/dashboard/src/model'
import { Gauge } from '../../apps/dashboard/src/Cockpit'
import { Simulator } from '../../packages/simulation-engine/src'

const frame = () => new Simulator().step(1, {}, Date.parse('2026-01-01T00:00:00Z'))

describe('digital twin', () => {
  it('does not animate unavailable signals', () => {
    const s = motion({})
    expect(s.speed).toBeNull()
    expect(s.doors.every((x) => !x)).toBe(true)
    expect(s.lights).toBe(false)
    expect(s.fan).toBe(false)
  })
  it('maps independent doors, lights, hazards and fan', () => {
    const f = new Simulator('Open doors').step(
      1,
      { 'vehicle.front_right': false, 'electrical.hazards': true, 'cooling.fan': true },
      0,
    )
    const s = motion(f.signals)
    expect(s.doors.slice(0, 2)).toEqual([true, false])
    expect(s.left && s.right && s.fan).toBe(true)
  })
  it('builds articulated pivots and updates only the selected door', () => {
    const model = buildModel()
    expect(model.hinges.map((h) => h.name)).toEqual([
      'FrontLeft',
      'FrontRight',
      'RearLeft',
      'RearRight',
      'Tailgate',
      'Hood',
    ])
    const state = motion(
      new Simulator().step(1, { 'vehicle.front_left': true, 'vehicle.brake': true }, 0).signals,
    )
    model.update(state, 'Exterior', 0, 0.1)
    expect(Math.abs(model.hinges[0].rotation.y)).toBeGreaterThan(0)
    expect(model.hinges[1].rotation.y).toBe(0)
    expect(model.stop.emissiveIntensity).toBeGreaterThan(0)
    model.update(motion({}), 'Exterior', 0, 0.1)
    expect(model.stop.emissiveIntensity).toBe(0)
  })
  it('animates hood, tailgate and fan independently', () => {
    const model = buildModel()
    const f = new Simulator('Engine off').step(
      0,
      { 'vehicle.hood': true, 'vehicle.tailgate': true, 'cooling.fan': true },
      0,
    )
    model.update(motion(f.signals), 'Exterior', 0, 0.1)
    expect(model.hinges[4].rotation.y).not.toBe(0)
    expect(model.hinges[5].rotation.x).toBeLessThan(0)
    expect(model.fan.rotation.z).toBeGreaterThan(0)
    expect(model.hinges[0].rotation.y).toBe(0)
  })
  it('keeps draw calls bounded through mesh batching', () => {
    const model = buildModel()
    let meshes = 0,
      groups = 0
    model.root.traverse((o) => {
      if ('isMesh' in o) {
        meshes++
        expect(
          (o as unknown as { material: { isMeshStandardMaterial: boolean } }).material
            .isMeshStandardMaterial,
        ).toBe(true)
      } else if ('isGroup' in o) groups++
    })
    expect(meshes).toBeLessThan(100)
    expect(groups).toBeGreaterThan(10)
    let before = 0,
      after = 0
    model.root.traverse(() => before++)
    const moving = motion(frame().signals)
    for (let i = 0; i < 1000; i++) model.update(moving, 'Exterior', i / 30, 1 / 30)
    model.root.traverse(() => after++)
    expect(after).toBe(before)
  })
})
describe('instrument markup', () => {
  it('renders metric and imperial values with accessible labels', () => {
    const signals = frame().signals
    signals['vehicle.speed'] = { value: 100, unit: 'km/h', quality: 'simulated' }
    const metric = renderToStaticMarkup(<Gauge d={signals} imperial={false} />)
    const imperial = renderToStaticMarkup(<Gauge d={signals} imperial />)
    expect(metric).toContain('aria-label="SPEED"')
    expect(metric).toContain('>100</text>')
    expect(imperial).toContain('>62</text>')
    expect(imperial).toContain('mph')
  })
  it('renders unavailable RPM without a needle', () => {
    const html = renderToStaticMarkup(<Gauge d={{}} rpm imperial={false} />)
    expect(html).toContain('TACHOMETER')
    expect(html).toContain('unavailable')
    expect(html).not.toContain('class="needle"')
  })
})
