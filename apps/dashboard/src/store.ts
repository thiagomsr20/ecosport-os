import { create } from 'zustand'
import { type Frame, type Signals, stale, numberValue, usable } from '@eco/telemetry-contracts'
import { type Entry, type Link, list, save, Replay, SocketSource, driving } from '@eco/vehicle-core'
import { Simulator, type Scenario, type Overrides } from '@eco/simulation-engine'
import { profile } from '@eco/vehicle-profiles'

export const defaults = {
  url: 'ws://192.168.4.1/ws',
  theme: 'Midnight',
  brightness: 100,
  units: 'Metric',
  limit: 105,
  alert: false,
  animations: true,
  watched: [] as string[],
  vehicle: 'Ford EcoSport 2007 · 1.6 Flex',
}
export type Prefs = typeof defaults
export type Source = 'Simulation' | 'WebSocket' | 'Replay'
export type Point = { time: number; source: string; values: Record<string, number> }
type Trip = {
  start: number
  distance: number
  consumed: number
  peak: number | null
  events: number
  duration: number
  source: string
}
type State = {
  frame: Frame | null
  link: Link
  source: Source
  scenario: Scenario
  overrides: Overrides
  history: Point[]
  entries: Entry[]
  prefs: Prefs
  loss: number
  errors: number
  count: number
  hz: number
  trip: Trip | null
  storageError: boolean
  locked: boolean
}
export const useStore = create<State>(() => ({
  frame: null,
  source: 'Simulation',
  link: 'Connecting',
  scenario: 'Urban cruise',
  overrides: {},
  history: [],
  entries: [],
  prefs: defaults,
  loss: 0,
  errors: 0,
  count: 0,
  hz: 0,
  trip: null,
  storageError: false,
  locked: false,
}))
const { getState: get, setState: set } = useStore
export const empty: Signals = {}
function historyPoint(frame: Frame, time: number, source: string): Point {
  const point: Point = { time, source, values: {} }
  for (const [key, s] of Object.entries(frame.signals)) {
    const v = numberValue(s)
    if (v !== null) point.values[key] = v
  }
  return point
}
const storageError = () => set({ storageError: true })
const uid = () => Date.now() + '-' + Math.random().toString(36).slice(2, 8)
export function record(kind: string, data: Entry['data']) {
  const row: Entry = { kind, data, date: new Date().toISOString(), id: uid() }
  set({ entries: [row, ...get().entries].slice(0, 500) })
  void save('entries', row.id, row).catch(storageError)
}
export function settings(patch: Partial<Prefs>) {
  const prefs = { ...get().prefs, ...patch }
  set({ prefs })
  void save('prefs', 'settings', prefs).catch(storageError)
}
let stop = () => {},
  sim = new Simulator(),
  recent: number[] = [],
  previous = '',
  lastPoint = 0,
  previousTime = 0
export const incidents = (d: Signals, p: Prefs) => {
  const warnings: string[] = []
  if (usable(d['diagnostic.mil'])) warnings.push('Engine fault')
  if (
    usable(d['cooling.abnormal']) ||
    (p.alert && (numberValue(d['engine.coolant_temperature']) ?? -Infinity) > p.limit)
  )
    warnings.push('Coolant alert')
  if (usable(d['electrical.alternator']) === 'Fault') warnings.push('Charging fault')
  if (d['fuel.level']?.quality === 'simulated' && (numberValue(d['fuel.level']) ?? 100) < 10)
    warnings.push('Low fuel')
  if (
    Object.entries(d).some(
      ([k, s]) =>
        k.startsWith('vehicle.tire') && s.quality === 'simulated' && (numberValue(s) ?? 100) < 1.6,
    )
  )
    warnings.push('Low tire')
  return warnings
}
function receive(frame: Frame | null, link: Link) {
  const old = get(),
    now = Date.now()
  const data = frame?.signals ?? empty
  const alerts = incidents(data, old.prefs).join(' · ') || (link !== 'Connected' ? link : '')
  const origin = old.source + ' / ' + (frame?.source ?? 'unknown')
  let trip = old.trip
  if (alerts !== previous && alerts) {
    const codes = usable(data['diagnostic.active'])
    const freeze = usable(data['diagnostic.freeze'])
    record('Event', {
      event: alerts,
      source: origin,
      frame: frame?.sequence ?? '—',
      codes: Array.isArray(codes) ? codes.join(', ') : '',
      freeze: freeze ? JSON.stringify(freeze) : '',
    })
    if (trip) trip = { ...trip, events: trip.events + 1 }
  }
  previous = alerts
  const fresh = link === 'Connected' && frame !== null
  if (fresh) recent.push(now)
  recent = recent.filter((t) => now - t < 2000)
  let history = frame && old.history.at(-1)?.source !== origin ? [] : old.history
  if (fresh && now - lastPoint >= 950) {
    const point = historyPoint(frame, now, origin)
    history = [...history.slice(-1799), point]
    void save('history', String(now), point).catch(storageError)
    lastPoint = now
  }
  if (trip && fresh) {
    const dt = previousTime ? Math.min((now - Math.max(previousTime, trip.start)) / 1000, 2) : 0
    const speed = numberValue(data['vehicle.speed']),
      eff = numberValue(data['fuel.instant']),
      temp = numberValue(data['engine.coolant_temperature'])
    if (speed !== null) {
      const delta = (speed * dt) / 3600
      trip = {
        ...trip,
        distance: trip.distance + delta,
        duration: trip.duration + dt,
        consumed: trip.consumed + (eff && eff > 0 ? delta / eff : 0),
        peak: temp === null ? trip.peak : Math.max(trip.peak ?? temp, temp),
      }
    }
  }
  previousTime = fresh ? now : 0
  const live = old.source === 'WebSocket'
  const speed = data['vehicle.speed']
  const locked =
    live && (driving(frame) || (old.locked && !(speed?.quality === 'real' && numberValue(speed) === 0)))
  set({
    frame,
    link,
    history,
    trip,
    locked,
    hz: recent.length / 2,
    count: old.count + Number(fresh),
    errors: old.errors + Number(link === 'Invalid frame'),
    loss:
      old.loss +
      (fresh && old.link === 'Connected' && old.frame
        ? Math.max(0, frame.sequence - old.frame.sequence - 1)
        : 0),
  })
}
export function toggleTrip() {
  const { trip, source, frame } = get()
  if (!trip) {
    set({
      trip: {
        start: Date.now(),
        distance: 0,
        duration: 0,
        consumed: 0,
        events: 0,
        peak: null,
        source: source + ' / ' + frame?.source,
      },
    })
    return
  }
  record('Trip', {
    source: trip.source,
    km: trip.duration ? +trip.distance.toFixed(3) : '—',
    seconds: Math.round(trip.duration),
    average: trip.duration ? +((trip.distance * 3600) / trip.duration).toFixed(1) : '—',
    liters: trip.consumed ? +trip.consumed.toFixed(3) : '—',
    peak: trip.peak ?? '—',
    events: trip.events,
  })
  set({ trip: null })
}
function tick(dt: number) {
  const { scenario, overrides, frame } = get()
  if (scenario === 'Connection lost') {
    if (get().link !== 'Offline') receive(frame ? stale(frame) : null, 'Offline')
    return
  }
  receive(sim.step(dt, overrides), scenario === 'Stale samples' ? 'Stale' : 'Connected')
}
export function changeSource(source: Source, frames?: Frame[]) {
  if (get().locked) return
  if (get().trip) toggleTrip()
  stop()
  previous = ''
  previousTime = 0
  lastPoint = 0
  recent = []
  set({ source, frame: null, link: 'Connecting', history: [], loss: 0, errors: 0, count: 0, hz: 0 })
  if (source === 'Simulation') {
    sim = new Simulator(get().scenario, profile)
    tick(0)
    const handle = setInterval(() => tick(0.25), 250)
    stop = () => clearInterval(handle)
  } else if (source === 'WebSocket') stop = new SocketSource(get().prefs.url).start(receive)
  else if (frames?.length) stop = new Replay(frames).start(receive)
}
export function scenario(value: Scenario) {
  set({ scenario: value, overrides: {} })
  sim = new Simulator(value, profile)
  tick(0)
}
export function override(key: string, value: Overrides[string]) {
  set({ overrides: { ...get().overrides, [key]: value } })
  tick(0)
}
export async function initialize() {
  try {
    const [prefs, entries, history] = await Promise.all([
      list<Prefs>('prefs'),
      list<Entry>('entries'),
      list<Point>('history'),
    ])
    set({ prefs: { ...defaults, ...prefs.find((p) => p.vehicle) }, entries })
    changeSource('Simulation')
    const prior = history.reverse().filter((p) => p.source === 'Simulation / simulator')
    const end = Date.now()
    if (!prior.length) {
      const intro = new Simulator()
      for (let i = 60; i > 0; i--)
        prior.push(
          historyPoint(intro.step(1, {}, end - 1000 * i), end - 1000 * i, 'Simulation / simulator'),
        )
      sim = intro
    }
    set({ history: [...prior, ...get().history].slice(-1800) })
  } catch {
    storageError()
    changeSource('Simulation')
  }
}
