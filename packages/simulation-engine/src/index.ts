import { catalog, type Frame, type Sample, type Signals } from '@eco/telemetry-contracts'

export const scenarios = [
  'Urban cruise',
  'Highway',
  'Engine off',
  'Ignition',
  'Start engine',
  'Idle',
  'Warm-up',
  'Acceleration',
  'Coasting',
  'Braking',
  'Gear changes',
  'Fan cycle',
  'AC on',
  'Headlights',
  'Open doors',
  'Reverse',
  'Low fuel',
  'Overheating',
  'Charging fault',
  'Check engine',
  'Low tire',
  'Connection lost',
  'Stale samples',
  'Missing sensors',
] as const
export type Scenario = (typeof scenarios)[number]
export type Overrides = Record<string, number | boolean | string>
export const controls = [
  ['vehicle.speed', 'Speed', 0, 200, 1],
  ['engine.rpm', 'RPM', 0, 8000, 50],
  ['engine.coolant_temperature', 'Coolant', 0, 140, 1],
  ['fuel.level', 'Fuel', 0, 100, 1],
  ['electrical.battery_voltage', 'Battery', 8, 17, 0.1],
  ['vehicle.steering', 'Steering', -35, 35, 1],
] as const
export const switches: Record<string, string> = {
  'electrical.ignition': 'Ignition',
  'electrical.low_beam': 'Low beams',
  'electrical.high_beam': 'High beams',
  'electrical.parking': 'Parking lights',
  'electrical.left': 'Left indicator',
  'electrical.right': 'Right indicator',
  'electrical.hazards': 'Hazards',
  'electrical.fog': 'Fog lamps',
  'vehicle.brake': 'Brake',
  'vehicle.handbrake': 'Parking brake',
  'cooling.fan': 'Fan',
  'climate.ac': 'A/C',
  'diagnostic.mil': 'Engine fault',
  'vehicle.front_left': 'Front left',
  'vehicle.front_right': 'Front right',
  'vehicle.rear_left': 'Rear left',
  'vehicle.rear_right': 'Rear right',
  'vehicle.tailgate': 'Tailgate',
  'vehicle.hood': 'Hood',
}
export const doors = Object.keys(switches).slice(-6)
const round = (n: number) => Math.round(n * 10) / 10
const clamp = (n: number) => Math.max(0, Math.min(1, n))
export class Simulator {
  seq = 0
  t = 0
  distance = 0
  used = 0
  fanSeconds = 0
  cycles = 0
  wasFan = false
  temps: number[] = []
  constructor(
    public scenario: Scenario = 'Urban cruise',
    public vehicle: Frame['vehicle'] = { manufacturer: 'Ford', model: 'EcoSport', year: 2007 },
  ) {}
  step(dt: number, overrides: Overrides = {}, now = Date.now()): Frame {
    this.t += dt
    const t = this.t,
      s = this.scenario,
      wave = Math.sin(t / 4),
      p = t % 20
    const off = s === 'Engine off',
      ign = s === 'Ignition',
      start = s === 'Start engine',
      cold = s === 'Warm-up'
    const moving = ![
      'Engine off',
      'Ignition',
      'Start engine',
      'Idle',
      'Warm-up',
      'Fan cycle',
      'Open doors',
      'AC on',
      'Headlights',
    ].includes(s)
    const get = (id: string, v: number) => Number(overrides[id] ?? v)
    const on = (id: string, v = false) => Boolean(overrides[id] ?? v)
    const ignition = on('electrical.ignition', !off)
    const running = ignition && !ign && (!start || t > 0.6)
    const speed = Math.round(
      get(
        'vehicle.speed',
        !moving
          ? 0
          : s === 'Highway'
            ? 108 + wave * 6
            : s === 'Acceleration'
              ? clamp(p / 16) * 118
              : s === 'Gear changes'
                ? p * 4
                : s === 'Coasting'
                  ? 86 - 3 * p
                  : s === 'Braking'
                    ? Math.max(0, 74 - p * 12)
                    : s === 'Reverse'
                      ? 6
                      : 68 + wave * 6 + Math.sin(t * 1.2) * 1.8,
      ),
    )
    const gear = String(
      overrides['vehicle.gear'] ??
        (s === 'Reverse'
          ? 'R'
          : !speed
            ? 'N'
            : speed < 16
              ? '1'
              : speed < 32
                ? '2'
                : speed < 51
                  ? '3'
                  : speed < 81
                    ? '4'
                    : '5'),
    )
    const rpm = Math.round(
      get(
        'engine.rpm',
        !running
          ? 0
          : start && t < 2
            ? 400 + 600 * t
            : speed
              ? 1100 +
                speed *
                  (gear === '5' ? 19 : gear === '4' ? 23 : gear === '3' ? 32 : gear === '2' ? 56 : 95) +
                40 * wave
              : 840 + 16 * wave,
      ),
    )
    const temp = round(
      get(
        'engine.coolant_temperature',
        s === 'Overheating'
          ? 114 + wave * 4
          : off || ign
            ? 28
            : cold || start
              ? 25 + 65 * clamp(t / 60)
              : s === 'Fan cycle'
                ? 94 + wave * 5
                : 91 + wave * 1.3 + 0.18 * Math.sin(t * 1.4),
      ),
    )
    const voltage = round(
      get(
        'electrical.battery_voltage',
        s === 'Charging fault'
          ? 10.8 + wave * 0.4
          : running
            ? 14.1 + wave * 0.17 + 0.05 * Math.sin(t * 2.5)
            : 12.5,
      ),
    )
    const fuel = round(get('fuel.level', Math.max(0, (s === 'Low fuel' ? 7 : 72) - this.used * 2)))
    const brake = on('vehicle.brake', s === 'Braking' && speed > 0),
      mil = on('diagnostic.mil', s === 'Check engine')
    const ac = on('climate.ac', s === 'AC on'),
      fan = on('cooling.fan', running && (temp > 95 || ac))
    const instant = running && speed ? round(11.8 + wave * 0.85 + Math.cos(t * 2) * 0.3) : null
    this.distance += (speed * dt) / 3600
    if (running) this.used += instant ? (speed * dt) / 3600 / instant : (dt * 0.7) / 3600
    if (fan) {
      this.fanSeconds += dt
      if (!this.wasFan) this.cycles++
    }
    this.wasFan = fan
    this.temps.push(temp)
    if (this.temps.length > 240) this.temps.shift()
    const values: Record<string, Sample['value']> = {}
    function group(name: string, items: Record<string, Sample['value']>) {
      for (const [k, v] of Object.entries(items)) values[name + '.' + k] = v
    }
    group('engine', {
      rpm,
      state: running ? 'Running' : ignition ? 'Ignition' : 'Off',
      coolant_temperature: temp,
      intake_temperature: round(34 + wave),
      map: running ? round(46 + wave * 4) : null,
      throttle: running ? round(4 + speed * 0.3) : 0,
      accelerator: brake || !running ? 0 : round(speed * 0.4),
      load: running ? round(15 + speed * 0.4) : 0,
      injection_time: running ? round(3 + wave * 0.2) : 0,
      ignition_advance: running ? round(16 + wave * 2) : null,
      lambda: running ? 1 : null,
      short_trim: running ? round(wave * 2) : null,
      long_trim: running ? 1 : null,
      misfires: mil ? 3 : 0,
      afr: running ? 14.5 : null,
    })
    group('cooling', {
      minimum: Math.min(...this.temps),
      maximum: Math.max(...this.temps),
      history: [...this.temps],
      fan,
      stage: fan ? (temp > 106 ? 2 : 1) : 0,
      fan_time: Math.floor(this.fanSeconds),
      cycles: this.cycles,
      trend: round(((temp - this.temps[0]) * 60) / Math.max(1, dt * (this.temps.length - 1))),
      warmup: running ? Math.floor(Math.min(t, 60)) : 0,
      abnormal: s === 'Overheating',
    })
    group('fuel', {
      level: fuel,
      volume: round(fuel * 0.5),
      range: Math.round(fuel * (5.8 + 0.055 * Math.sin(t / 8) + 0.025 * Math.sin(t / 3))),
      instant,
      average: this.used ? round(this.distance / this.used) : null,
      used: Math.round(this.used * 1000) / 1000,
      cost: round(this.used * 6),
      cost_per_km: this.distance ? round((this.used * 6) / this.distance) : null,
    })
    group('vehicle', {
      speed,
      gear,
      distance: round(this.distance),
      odometer: Math.floor(124836 + this.distance),
      steering: get('vehicle.steering', 0),
      brake,
      clutch: s === 'Gear changes' && p % 4 < 0.5,
      handbrake: off,
      driver_belt: running,
      tire_fl: s === 'Low tire' ? 1.2 : 2.2,
      tire_fr: 2.2,
      tire_rl: 2.1,
      tire_rr: 2.1,
    })
    group('electrical', {
      ignition,
      battery_voltage: voltage,
      charging_voltage: running ? voltage : null,
      alternator: !running ? 'Off' : s === 'Charging fault' ? 'Fault' : 'Charging',
      low_beam: running,
      high_beam: s === 'Headlights',
      brake_lights: brake,
      reverse: gear === 'R',
      parking: running,
    })
    group('climate', { ac, compressor: running && ac, inside: 23, outside: 29 })
    group('diagnostic', {
      mil,
      active: mil ? ['P0300'] : [],
      pending: [],
      history: [],
      freeze: mil ? { rpm: 2150, speed: 47, coolant: 89 } : null,
      communication: 'Online',
      modules: ['Simulated PCM'],
    })
    group('gateway', {
      uptime: Math.floor(t),
      errors: 0,
      firmware: 'Virtual 1.0',
      interfaces: ['Simulation'],
    })
    for (const key of Object.keys(switches))
      values[key] = on(key, Boolean(values[key]) || (s === 'Open doors' && doors.includes(key)))
    const signals: Signals = {}
    for (const meta of catalog) {
      const id = meta.id
      const value =
        s === 'Missing sensors' &&
        [
          'engine.coolant_temperature',
          'electrical.battery_voltage',
          'fuel.level',
          'fuel.range',
          'cooling.fan',
          'vehicle.speed',
        ].includes(id)
          ? null
          : (values[id] ?? null)
      signals[id] = {
        value,
        unit: meta.unit,
        quality:
          value === null
            ? 'unavailable'
            : s === 'Stale samples'
              ? 'stale'
              : meta.capabilities.estimated
                ? 'estimated'
                : 'simulated',
      }
    }
    return {
      schemaVersion: '1.0',
      sequence: ++this.seq,
      timestamp: new Date(now).toISOString(),
      source: 'simulator',
      vehicle: this.vehicle,
      signals,
      raw: [
        { protocol: 'SYNTHETIC', id: 'demo.motion', bytes: [speed, rpm >> 8, rpm & 255, Number(brake)] },
        {
          protocol: 'SYNTHETIC',
          id: 'demo.status',
          bytes: [
            Math.round(temp),
            Math.round(voltage * 10),
            Math.round(fuel),
            Number(fan),
            Number(mil),
          ],
        },
      ],
    }
  }
}
