import { useEffect, useState, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Activity,
  CarFront,
  ChevronRight,
  CirclePower,
  Ellipsis,
  ChartNoAxesCombined,
  Cog,
  Database,
  Eye,
  Flame,
  Fuel,
  Gauge,
  MapPinned,
  ScanLine,
  Settings2,
  SlidersHorizontal,
  Stethoscope,
  Thermometer,
  Wifi,
  WifiOff,
  Wrench,
  X,
  Zap,
  ArrowLeft,
  Play,
  PanelRightClose,
  Maximize,
  Minimize,
} from 'lucide-react'
import { controls, scenarios, switches, type Scenario } from '@eco/simulation-engine'
import { numberValue, usable } from '@eco/telemetry-contracts'
import { changeSource, empty, initialize, override, scenario, useStore } from './store'
import { Cockpit } from './Cockpit'
import { Page } from './Page'
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/space-grotesk/wght.css'
import './style.css'

const primary: [string, ComponentType][] = [
  ['Cockpit', Gauge],
  ['Engine', Flame],
  ['Cooling', Thermometer],
  ['Electrical', Zap],
  ['Fuel', Fuel],
  ['Diagnostics', Stethoscope],
  ['Trips', MapPinned],
]
const secondary: [string, ComponentType][] = [
  ['Digital Twin', CarFront],
  ['Analytics', ChartNoAxesCombined],
  ['Maintenance', Wrench],
  ['Hardware', Database],
  ['Telemetry Inspector', ScanLine],
  ['Settings', Cog],
]
const all = [...primary, ...secondary]
function Clock() {
  const [date, setDate] = useState(new Date())
  useEffect(() => {
    const id = setInterval(() => setDate(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  return <time>{date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</time>
}
function SimulatorPanel() {
  const { scenario: active, frame, source, overrides } = useStore(),
    d = frame?.signals ?? empty
  return source !== 'Simulation' ? (
    <button className="primary" onClick={() => changeSource('Simulation')}>
      <Play /> Start simulation
    </button>
  ) : (
    <>
      <label className="field">
        Scenario
        <select value={active} onChange={(e) => scenario(e.target.value as Scenario)}>
          {scenarios.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <div className="control-list">
        {controls.map(([id, label, min, max, step]) => {
          const v = numberValue(d[id])
          return (
            <label key={id}>
              {label}{' '}
              <b>
                {v ?? '—'} {d[id]?.unit}
              </b>
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                aria-label={label}
                value={v ?? min}
                disabled={v === null}
                onChange={(e) => override(id, +e.target.value)}
              />
            </label>
          )
        })}
      </div>
      <label className="field">
        Gear
        <select
          value={String(usable(d['vehicle.gear']) ?? 'N')}
          onChange={(e) => override('vehicle.gear', e.target.value)}
        >
          {['N', 'R', '1', '2', '3', '4', '5'].map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
      </label>
      <div className="toggles">
        {Object.entries(switches).map(([id, title]) => (
          <button key={id} aria-pressed={!!usable(d[id])} onClick={() => override(id, !usable(d[id]))}>
            {title}
          </button>
        ))}
      </div>
      <button className="primary" onClick={() => scenario(active)}>
        Reset scenario{' '}
        {Object.keys(overrides).length ? '· ' + Object.keys(overrides).length + ' overrides' : ''}
      </button>
    </>
  )
}
function App() {
  const [page, setPage] = useState('Cockpit'),
    [panel, setPanel] = useState(''),
    [drive, setDrive] = useState(false),
    [full, setFull] = useState(false)
  const { frame, source, link, locked, prefs, storageError } = useStore()
  const sim = frame?.source === 'simulator' || source === 'Simulation',
    ignition = usable(frame?.signals['electrical.ignition'])
  const driving = locked || drive
  const go = (next: string) => {
    if (locked) return
    setPage(next)
    setPanel('')
    setDrive(false)
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPanel('')
    }
    const resized = () => setFull(!!document.fullscreenElement)
    document.addEventListener('keydown', key)
    document.addEventListener('fullscreenchange', resized)
    return () => {
      document.removeEventListener('keydown', key)
      document.removeEventListener('fullscreenchange', resized)
    }
  }, [])
  useEffect(() => {
    if (locked) {
      setPage('Cockpit')
      setPanel('')
    }
  }, [locked])
  const Icon = all.find(([label]) => label === page)?.[1] ?? Activity
  return (
    <main
      className={(prefs.theme === 'Graphite' ? 'graphite ' : '') + (!prefs.animations ? 'reduced' : '')}
      style={{ filter: prefs.brightness < 100 ? 'brightness(' + prefs.brightness + '%)' : undefined }}
    >
      <header>
        <button className="brand" onClick={() => go('Cockpit')}>
          <svg viewBox="0 0 42 31" aria-hidden>
            <path d="M11 1H41L36 8H6ZM6 12H33L28 19H1ZM5 23H27L22 30H0Z" fill="currentColor" />
          </svg>
          <strong>
            EcoSport <em>OS</em>
          </strong>
        </button>
        <i className="separator" />
        <div className="vehicle-name">
          Ford EcoSport <span>2007 · 1.6 Zetec Rocam</span>
        </div>
        <div className="spacer" />
        <button
          className={'source ' + (sim ? 'sim' : '')}
          onClick={() => setPanel('Simulator')}
          disabled={locked}
        >
          <i />
          {source === 'Replay' ? 'Replay · ' : source === 'WebSocket' && sim ? 'WS · ' : ''}
          {sim ? 'Simulation' : source === 'Replay' ? 'Gateway' : source}
        </button>
        <div className={'connection ' + (link === 'Connected' ? 'ok' : 'warn')}>
          {link === 'Connected' ? <Wifi /> : <WifiOff />}
          <span>{link}</span>
        </div>
        <div className={'ignition ' + (ignition ? 'ok' : '')}>
          <CirclePower />
          <span>IGN {ignition === null ? '—' : ignition ? 'ON' : 'OFF'}</span>
        </div>
        <i className="separator" />
        <Clock />
        <button className="icon" aria-label="Settings" disabled={locked} onClick={() => go('Settings')}>
          <Settings2 />
        </button>
      </header>
      {storageError && (
        <div className="toast">Local storage unavailable · history may be incomplete</div>
      )}
      {page === 'Cockpit' || locked ? (
        <Cockpit go={go} driving={driving} />
      ) : (
        <section key={page} className="detail">
          <div className="page-title">
            <button className="icon" onClick={() => go('Cockpit')} aria-label="Back to cockpit">
              <ArrowLeft />
            </button>
            <Icon />
            <h1>{page}</h1>
            <div className="spacer" />
            <span className="dim">
              {' '}
              {frame?.vehicle.model} · {link}
            </span>
          </div>
          <Page page={page} go={go} />
        </section>
      )}
      <nav>
        {!driving && (
          <>
            {primary.map(([name, I]) => (
              <button key={name} className={page === name ? 'active' : ''} onClick={() => go(name)}>
                <I />
                {name}
              </button>
            ))}
            <button
              className={panel === 'More' || secondary.some(([n]) => n === page) ? 'active' : ''}
              onClick={() => setPanel('More')}
            >
              <Ellipsis />
              More
            </button>
            <i className="separator" />
          </>
        )}
        <button
          disabled={locked}
          onClick={() => {
            setDrive(!drive)
            setPage('Cockpit')
          }}
        >
          <Eye />
          {locked ? 'Driving locked' : drive ? 'Exit driving' : 'Driving'}
        </button>
        {!driving && (
          <button className="simulator" onClick={() => setPanel('Simulator')}>
            <SlidersHorizontal />
            Simulator
          </button>
        )}
      </nav>
      {panel && !locked && (
        <div
          className="veil"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPanel('')
          }}
        >
          <aside role="dialog" aria-label={panel}>
            <div className="drawer-title">
              {panel === 'Simulator' ? <SlidersHorizontal /> : <PanelRightClose />}
              <h2>{panel}</h2>
              <button className="icon" onClick={() => setPanel('')} aria-label="Close panel">
                <X />
              </button>
            </div>
            {panel === 'Simulator' ? (
              <SimulatorPanel />
            ) : (
              <div className="menu">
                {secondary.map(([n, I]) => (
                  <button key={n} onClick={() => go(n)}>
                    <I />
                    {n}
                    <ChevronRight />
                  </button>
                ))}
                {document.fullscreenEnabled && (
                  <button
                    onClick={() => {
                      void (full
                        ? document.exitFullscreen()
                        : document.documentElement.requestFullscreen())
                      setPanel('')
                    }}
                  >
                    {full ? <Minimize /> : <Maximize />}
                    {full ? 'Exit fullscreen' : 'Fullscreen'}
                  </button>
                )}
              </div>
            )}
          </aside>
        </div>
      )}
    </main>
  )
}
void initialize()
createRoot(document.getElementById('root')!).render(<App />)
