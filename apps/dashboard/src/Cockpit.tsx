import { lazy, Suspense } from 'react'
import {
  Box,
  CarFront,
  ChevronRight,
  Fan,
  Fuel,
  Route,
  BatteryMedium,
  Thermometer,
  Leaf,
  Lightbulb,
  ShieldCheck,
  TriangleAlert,
  OctagonAlert,
} from 'lucide-react'
import { numberValue, usable, type Signals } from '@eco/telemetry-contracts'
import { doors } from '@eco/simulation-engine'
import { Graph } from '@eco/ui'
import { empty, incidents, useStore } from './store'
export const Twin = lazy(() => import('./Twin'))

const polar = (angle: number, r: number) => [
  190 + r * Math.sin((angle * Math.PI) / 180),
  190 - r * Math.cos((angle * Math.PI) / 180),
]
const arc = (from: number, to: number, r: number) =>
  'M' + polar(from, r) + 'A' + r + ' ' + r + ' 0 ' + (to - from > 180 ? 1 : 0) + ' 1 ' + polar(to, r)
export function Gauge({ rpm = false, d, imperial }: { rpm?: boolean; d: Signals; imperial: boolean }) {
  const key = rpm ? 'engine.rpm' : 'vehicle.speed',
    v = numberValue(d[key]),
    max = rpm ? 8000 : imperial ? 140 : 200
  const value = v === null ? null : Math.round(v * (!rpm && imperial ? 0.621371 : 1))
  const span = 258,
    start = -129,
    angle = start + span * Math.max(0, Math.min((value ?? 0) / max, 1))
  const n = rpm ? 8 : imperial ? 7 : 10
  const gear = usable(d['vehicle.gear']),
    odo = numberValue(d['vehicle.odometer'])
  const label = rpm ? 'TACHOMETER' : 'SPEED'
  const grad = rpm ? 'revs' : 'speed',
    unit = rpm ? 'rpm' : imperial ? 'mph' : 'km/h'
  return (
    <div className="dial" aria-label={label}>
      <svg viewBox="0 0 380 380">
        <defs>
          <linearGradient id={grad} x1="0%" y1="100%" x2="60%" y2="0%">
            <stop stopColor="#1463ff" />
            <stop offset="1" stopColor="#54dcff" />
          </linearGradient>
          <radialGradient id={grad + 'fill'}>
            <stop offset="0%" stopColor="#142237" stopOpacity=".1" />
            <stop offset="88%" stopColor="#111f32" stopOpacity=".45" />
            <stop offset="100%" stopColor="#142439" stopOpacity=".12" />
          </radialGradient>
        </defs>
        <circle cx="190" cy="190" r="174" fill={'url(#' + grad + 'fill)'} />
        <g fill="none">
          <path d={arc(start, 129, 178)} stroke="#30435b" strokeWidth="1" />
          <path d={arc(start, 129, 165)} stroke="#20334b" strokeWidth="10" />
          {rpm && <path d={arc(80.625, 129, 165)} stroke="#a1414d" strokeWidth="10" />}
          {angle > start && (
            <path
              d={arc(start, angle, 165)}
              stroke={'url(#' + grad + ')'}
              strokeWidth="10"
              className="arc"
            />
          )}
          <path d={arc(start, 129, 134)} stroke="#1b2a3e" strokeWidth=".85" />
        </g>
        {Array.from({ length: n * 10 + 1 }, (_, i) => {
          const a = start + (i * span) / (n * 10),
            major = i % 10 === 0,
            mid = i % 5 === 0,
            [x, y] = polar(a, 154),
            [u, w] = polar(a, major ? 137 : mid ? 141 : 147),
            [tx, ty] = polar(a, 119)
          const hot = rpm && i >= 65
          return (
            <g key={i}>
              <line
                x1={x}
                y1={y}
                x2={u}
                y2={w}
                stroke={hot ? '#ff6969' : major ? '#ccd9ed' : a <= angle ? '#7bb8fa' : '#465975'}
                strokeWidth={major ? 2.3 : mid ? 1.6 : 1}
              />
              {major && (
                <text
                  x={tx}
                  y={ty}
                  fill={hot ? '#ff7378' : '#9eacc2'}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="15"
                  fontWeight="600"
                >
                  {rpm ? i / 10 : i * 2}
                </text>
              )}
            </g>
          )
        })}
        {value !== null && (
          <g transform={'rotate(' + angle + ' 190 190)'}>
            <path d="M187 11H193L190 63Z" fill="white" className="needle" />
            <circle cx={190} cy={25} r={4} fill="white" />
          </g>
        )}
        <text className="g-label" x="190" y="129">
          {rpm ? 'RPM × 1000' : 'SPEED'}
        </text>
        <text className="g-value" x="190" y="214" fontSize={rpm ? '60' : '86'}>
          {value === null ? '—' : value.toLocaleString('en-US')}
        </text>
        <text className="g-unit" x="190" y="243">
          {value === null
            ? (d[key]?.quality ?? 'unavailable')
            : unit +
              (d[key]?.quality === 'estimated'
                ? ' · est.'
                : d[key]?.quality === 'real'
                  ? ' · real'
                  : '')}
        </text>
        <path d="M137 270H243" stroke="#27374b" />
        <text className="g-label" x="190" y="293">
          {rpm ? 'GEAR' : 'ODOMETER'}
        </text>
        <text className="g-secondary" x="190" y="321">
          {rpm
            ? gear === null
              ? '—'
              : String(gear) + (d['vehicle.gear']?.quality === 'estimated' ? ' ᵉˢᵗ' : '')
            : odo === null
              ? '—'
              : Math.round(odo * (imperial ? 0.621371 : 1)).toLocaleString('en-US') +
                (imperial ? ' mi' : ' km')}
        </text>
      </svg>
    </div>
  )
}
export const metrics = [
  ['Fuel level', 'fuel.level', '%', Fuel, '#49aaff', 'Fuel'],
  ['Coolant', 'engine.coolant_temperature', '°C', Thermometer, '#36daca', 'Cooling'],
  ['Battery', 'electrical.battery_voltage', 'V', BatteryMedium, '#9e99ff', 'Electrical'],
  ['Instant economy', 'fuel.instant', 'km/L', Leaf, '#58daa0', 'Fuel'],
  ['Est. range', 'fuel.range', 'km', Route, '#55b9ff', 'Fuel'],
] as const
export function Cockpit({ go, driving }: { go: (name: string) => void; driving: boolean }) {
  const { frame, history, prefs, link, locked } = useStore(),
    d = frame?.signals ?? empty,
    imperial = prefs.units === 'Imperial'
  const alerts = incidents(d, prefs),
    lost = link !== 'Connected',
    open = doors.some((k) => usable(d[k]) === true),
    known = doors.every((k) => usable(d[k]) !== null)
  const headlights = usable(d['electrical.low_beam']),
    fan = usable(d['cooling.fan'])
  const status = lost
    ? link
    : alerts.length
      ? alerts.join(' · ')
      : open
        ? 'Panel open'
        : usable(d['diagnostic.mil']) === null
          ? 'Diagnostics unavailable'
          : 'No active alerts'
  return (
    <section className={'cluster' + (driving ? ' driving' : '')}>
      <div className="instruments">
        <Gauge d={d} imperial={imperial} />
        <div className="center">
          <button
            className={
              'health ' +
              (lost || alerts.length || open || usable(d['diagnostic.mil']) === null ? 'warn' : '')
            }
            onClick={() => go('Diagnostics')}
            disabled={locked}
          >
            {lost || usable(d['diagnostic.mil']) === null ? (
              <OctagonAlert />
            ) : alerts.length || open ? (
              <TriangleAlert />
            ) : (
              <ShieldCheck />
            )}
            {status}
          </button>
          <div className="stage">
            <div className="floor" />
            <div className="shadow" />
            <Suspense fallback={null}>
              <Twin data={d} />
            </Suspense>
          </div>
          <div className="state-row">
            <span title="Low beams" className={headlights ? 'on' : ''}>
              <Lightbulb />
              {headlights === null ? '—' : headlights ? 'Lights on' : 'Lights off'}
            </span>
            <span title="Door sensors" className={open ? 'warn' : ''}>
              <CarFront />
              {open ? 'Open' : known ? 'Closed' : '—'}
            </span>
            <span title="Radiator fan" className={fan ? 'on' : ''}>
              <Fan />
              {fan === null ? '—' : fan ? 'Fan on' : 'Fan off'}
            </span>
          </div>
          {!driving && (
            <button className="inspect" disabled={locked} onClick={() => go('Digital Twin')}>
              <Box /> Inspect 3D <ChevronRight />
            </button>
          )}
        </div>
        <Gauge rpm d={d} imperial={imperial} />
      </div>
      {!driving && (
        <div className="metrics">
          {metrics.map(([label, id, unit, Icon, color, page]) => {
            const v = numberValue(d[id]),
              fuel = id === 'fuel.level',
              q = d[id]?.quality
            const activeHistory = history.slice(-75).map((p) => p.values[id] ?? null)
            const factor = imperial ? (unit === 'km' ? 0.621371 : unit === 'km/L' ? 2.35215 : 1) : 1
            const convert = (v: number) => (imperial && unit === '°C' ? v * 1.8 + 32 : v * factor)
            return (
              <button disabled={locked} key={id} className="metric" onClick={() => go(page)}>
                <div className="metric-title">
                  <Icon style={{ color }} />
                  {q === 'estimated' && !label.startsWith('Est.')
                    ? 'Est. ' + (id === 'fuel.instant' ? 'economy' : label.toLowerCase())
                    : label}
                  <ChevronRight />
                </div>
                <div className="reading">
                  {v === null ? '—' : +convert(v).toFixed(1)}{' '}
                  <small>
                    {v === null
                      ? (q ?? 'unavailable')
                      : imperial
                        ? (({ 'km/L': 'mpg', km: 'mi', '°C': '°F' } as Record<string, string>)[unit] ??
                          unit)
                        : unit}
                  </small>
                </div>
                {fuel ? (
                  <div className="fuelbar">
                    {Array.from({ length: 24 }, (_, i) => (
                      <i key={i} style={{ background: (i * 100) / 24 < (v ?? 0) ? color : undefined }} />
                    ))}
                  </div>
                ) : v === null ? (
                  <div className="no-chart">Signal {q ?? 'unavailable'}</div>
                ) : (
                  <Graph
                    values={activeHistory.map((k) => (k === null ? k : convert(k)))}
                    color={color}
                  />
                )}
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
