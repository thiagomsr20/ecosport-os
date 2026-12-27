import { Suspense, useEffect, useState, type ReactNode } from 'react'
import { Download, Play, Square } from 'lucide-react'
import { byId, catalog, numberValue, usable, type Signals } from '@eco/telemetry-contracts'
import { download, type Entry } from '@eco/vehicle-core'
import { Graph } from '@eco/ui'
import { Inspector } from '@eco/telemetry-inspector'
import { Twin } from './Cockpit'
import { views, type View } from './model'
import { changeSource, empty, record, settings, toggleTrip, useStore, type Point } from './store'

const names: Record<string, string> = {
  'engine.rpm': 'Engine RPM',
  'engine.coolant_temperature': 'Coolant temperature',
  'engine.map': 'Manifold pressure',
  'engine.afr': 'Air–fuel ratio',
  'diagnostic.active': 'Active DTCs',
  'diagnostic.mil': 'Check engine',
  'diagnostic.history': 'Historical DTCs',
  'diagnostic.pending': 'Pending DTCs',
  'diagnostic.freeze': 'Freeze frame',
  'fuel.instant': 'Instant economy',
  'fuel.average': 'Average economy',
  'vehicle.front_left': 'Front left door',
  'vehicle.front_right': 'Front right door',
  'vehicle.rear_left': 'Rear left door',
  'vehicle.rear_right': 'Rear right door',
  'climate.ac': 'A/C',
}
const units: Record<string, string> = {
  celsius: '°C',
  percent: '%',
  volt: 'V',
  bar: 'bar',
  bool: '',
  text: '',
  codes: '',
  object: '',
  series: '',
  count: '',
  level: '',
  ratio: '',
}
const title = (id: string) =>
  names[id] ??
  id
    .split('.')
    .at(-1)!
    .replaceAll('_', ' ')
    .replace(/^./, (s) => s.toUpperCase())
const unit = (id: string) => {
  const u = byId.get(id)?.unit ?? ''
  return units[u] ?? u
}
const ids = (...groups: string[]) =>
  catalog.filter((s) => groups.includes(s.id.split('.')[0]) && s.type !== 'number[]').map((m) => m.id)
function Card({
  title,
  children,
  wide = false,
}: {
  title: string
  children: ReactNode
  wide?: boolean
}) {
  return (
    <section className={'card' + (wide ? ' wide' : '')}>
      <h2>{title}</h2>
      {children}
    </section>
  )
}
function Row({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="row">
      <span>{name}</span>
      <b>{children}</b>
    </div>
  )
}
function Readings({ keys }: { keys: string[] }) {
  const d = useStore((s) => s.frame?.signals) ?? empty
  return (
    <>
      {keys.map((id) => {
        const s = d[id],
          v = usable(s)
        const display =
          v === null
            ? '—'
            : typeof v === 'boolean'
              ? v
                ? 'On'
                : 'Off'
              : Array.isArray(v)
                ? v.join(', ') || 'None'
                : typeof v === 'object'
                  ? JSON.stringify(v)
                  : v + ' ' + unit(id)
        return (
          <div className="row" key={id}>
            <span>{title(id)}</span>
            <b>{display}</b>
            <small className={s?.quality}>{s?.quality ?? 'unavailable'}</small>
          </div>
        )
      })}
    </>
  )
}
const periods = [30, 60, 300, 1800]
function Trend({
  options,
  initial,
  analysis = false,
}: {
  options: string[]
  initial: string
  analysis?: boolean
}) {
  const [id, setId] = useState(initial),
    [duration, setDuration] = useState(60),
    [other, setOther] = useState('vehicle.speed')
  const { frame, history } = useStore()
  const points = history.filter((p) => p.time > Date.now() - duration * 1000),
    values = points.map((p) => p.values[id] ?? null)
  const usableValues = values.filter((v) => v !== null),
    current = numberValue(frame?.signals[id])
  const select = (active: string, update: (v: string) => void) => (
    <select
      aria-label={active === id ? 'Chart signal' : 'Compare signal'}
      value={active}
      onChange={(e) => update(e.target.value)}
    >
      {options.map((k) => (
        <option key={k} value={k}>
          {title(k)}
        </option>
      ))}
    </select>
  )
  const data = points.map((p) => ({
    time: new Date(p.time).toISOString(),
    source: p.source,
    ...p.values,
  }))
  return (
    <Card title={analysis ? 'Signal comparison' : 'Live trend'}>
      <div className="actions">
        {select(id, setId)}
        <select aria-label="Time window" value={duration} onChange={(e) => setDuration(+e.target.value)}>
          {periods.map((n) => (
            <option value={n} key={n}>
              {n < 60 ? n + ' sec' : n / 60 + ' min'}
            </option>
          ))}
        </select>
      </div>
      <div className="reading" style={{ marginTop: '1rem' }}>
        {current ?? '—'}{' '}
        <small>
          {unit(id)} · {frame?.signals[id]?.quality ?? 'unavailable'}
        </small>
      </div>
      <Graph large values={values} unit={unit(id)} />
      <div className="row">
        <span>Min {usableValues.length ? Math.min(...usableValues) : '—'}</span>
        <span>Max {usableValues.length ? Math.max(...usableValues) : '—'}</span>
        <span>{usableValues.length} samples</span>
      </div>
      {analysis && (
        <>
          <div className="actions">{select(other, setOther)}</div>
          <Graph large color="#3ce0b0" values={points.map((p) => p.values[other] ?? null)} />
          <Row name="Pearson correlation">{correlation(points, id, other)}</Row>
          <p>
            Only simultaneous samples with variation contribute. Correlation does not establish
            causation.
          </p>
          <Exports data={data} name="telemetry" />
        </>
      )}
    </Card>
  )
}
function correlation(points: Point[], a: string, b: string) {
  const pairs = points
    .map((p) => [p.values[a], p.values[b]])
    .filter(([a, b]) => a !== undefined && b !== undefined)
  if (pairs.length < 3) return '—'
  const mean = (i: number) => pairs.reduce((sum, p) => sum + p[i], 0) / pairs.length
  const x = mean(0),
    y = mean(1)
  let xy = 0,
    xx = 0,
    yy = 0
  for (const [u, v] of pairs) {
    xy += (u - x) * (v - y)
    xx += (u - x) ** 2
    yy += (v - y) ** 2
  }
  return xx && yy ? (xy / Math.sqrt(xx * yy)).toFixed(3) : '—'
}
function Exports({ data, name }: { data: unknown[]; name: string }) {
  return (
    <div className="actions">
      {['CSV', 'JSON'].map((format) => (
        <button
          key={format}
          disabled={!data.length}
          onClick={() => download(name, data, format === 'CSV')}
        >
          <Download />
          {format}
        </button>
      ))}
    </div>
  )
}
function CompareTrips() {
  const entries = useStore((s) => s.entries).filter((e) => e.kind === 'Trip')
  const [first, setFirst] = useState(''),
    [second, setSecond] = useState('')
  const a = entries.find((e) => e.id === first) ?? entries[0],
    b = entries.find((e) => e.id === second) ?? entries[1]
  if (!a || !b)
    return (
      <Card title="Compare trips">
        <p>Finish two trips to compare their distance, consumption and peak temperature.</p>
      </Card>
    )
  const options = entries.map((e, i) => (
    <option key={e.id} value={e.id}>
      #{entries.length - i} · {new Date(e.date).toLocaleString()} · {e.data.source}
    </option>
  ))
  return (
    <Card title="Compare trips">
      <label className="field">
        Trip A
        <select value={a.id} onChange={(e) => setFirst(e.target.value)}>
          {options}
        </select>
      </label>
      <label className="field">
        Trip B
        <select value={b.id} onChange={(e) => setSecond(e.target.value)}>
          {options}
        </select>
      </label>
      {a === b ? (
        <p>Select two different trips.</p>
      ) : (
        Object.entries({
          km: 'Distance · km',
          seconds: 'Sampled time · s',
          average: 'Average · km/h',
          liters: 'Est. fuel · L',
          peak: 'Peak coolant · °C',
          events: 'Events',
        }).map(([key, label]) => (
          <Row key={key} name={label}>
            A {a.data[key]} · B {b.data[key]}
          </Row>
        ))
      )}
    </Card>
  )
}
function Log({ kind, exportable = false }: { kind: string; exportable?: boolean }) {
  const entries = useStore((s) => s.entries).filter((e) => e.kind === kind)
  const odo = numberValue(useStore((s) => s.frame?.signals['vehicle.odometer']))
  return (
    <Card title={kind + ' history'}>
      {exportable && <Exports data={entries.map((e) => ({ date: e.date, ...e.data }))} name={kind} />}
      {!entries.length && <p>No entries recorded on this device.</p>}
      {entries.map((e) => {
        const due = Boolean(
          (e.data.dueDate && String(e.data.dueDate) <= new Date().toISOString().slice(0, 10)) ||
          (e.data.dueKm && odo !== null && odo >= +e.data.dueKm),
        )
        return (
          <div className="log" key={e.id}>
            <small>
              {new Date(e.date).toLocaleString()} {due && <span className="warn">· Reminder due</span>}
            </small>
            <div>
              {Object.entries(e.data)
                .filter(([, v]) => v !== '')
                .map(([k, v]) => (
                  <span key={k}>
                    {k} <b>{v}</b>
                  </span>
                ))}
            </div>
          </div>
        )
      })}
    </Card>
  )
}
function AddEntry({ maintenance = false }: { maintenance?: boolean }) {
  const kind = maintenance ? 'Maintenance' : 'Refuel'
  const [message, setMessage] = useState('')
  return (
    <Card title={maintenance ? 'Record service' : 'Add refueling'}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const data: Entry['data'] = {}
          new FormData(e.currentTarget).forEach((v, k) => (data[k] = String(v)))
          record(kind, data)
          e.currentTarget.reset()
          setMessage('Saved locally')
        }}
      >
        <div className="formgrid">
          {maintenance ? (
            <label className="field">
              Service
              <select name="service">
                {[
                  'Engine oil',
                  'Air filter',
                  'Oil filter',
                  'Fuel filter',
                  'Spark plugs',
                  'Coolant',
                  'Tires',
                  'Brakes',
                  'Other',
                ].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          ) : (
            <label className="field">
              Liters
              <input name="liters" type="number" min=".01" step=".01" required />
            </label>
          )}
          <label className="field">
            Date
            <input
              name="date"
              type="date"
              required
              defaultValue={new Date().toISOString().slice(0, 10)}
            />
          </label>
          <label className="field">
            Odometer (km)
            <input name="km" type="number" required min="0" />
          </label>
          <label className="field">
            Expense (BRL)
            <input name="BRL" type="number" required step=".01" min="0" />
          </label>
          {maintenance && (
            <>
              <label className="field">
                Remind on
                <input name="dueDate" type="date" />
              </label>
              <label className="field">
                Remind at (km)
                <input name="dueKm" type="number" min="0" />
              </label>
            </>
          )}
        </div>
        <label className="field">
          Notes
          <input name="notes" maxLength={180} />
        </label>
        <div className="actions">
          <button className="primary">Save {maintenance ? 'service' : 'refuel'}</button>
          <small role="status">{message}</small>
        </div>
        {maintenance && (
          <p>
            Choose your own intervals using service records. Mileage reminders compare against the
            current source, including simulated mileage.
          </p>
        )}
      </form>
    </Card>
  )
}
function Alerts() {
  const { prefs } = useStore()
  return (
    <Card title="Temperature alert">
      <label>
        <input
          type="checkbox"
          checked={prefs.alert}
          onChange={(e) => settings({ alert: e.target.checked })}
        />{' '}
        Enable personal threshold
      </label>
      <label className="field">
        Coolant limit · {prefs.limit} °C
        <input
          type="range"
          min="40"
          max="140"
          value={prefs.limit}
          onChange={(e) => settings({ limit: +e.target.value })}
        />
      </label>
      <p>Experimental display rule. No Ford operating limit has been verified.</p>
    </Card>
  )
}
function Settings() {
  const { prefs, source } = useStore(),
    [url, setUrl] = useState(prefs.url),
    [error, setError] = useState('')
  return (
    <div className="cards">
      <Card title="Telemetry source">
        <p>Current input · {source}</p>
        <label className="field">
          WebSocket address
          <input value={url} onChange={(e) => setUrl(e.target.value)} spellCheck={false} />
        </label>
        <div className="actions">
          <button onClick={() => changeSource('Simulation')}>Simulation</button>
          <button
            className="primary"
            onClick={() => {
              try {
                const u = new URL(url)
                if (
                  !['ws:', 'wss:'].includes(u.protocol) ||
                  u.username ||
                  u.password ||
                  u.hash ||
                  u.search
                )
                  throw Error()
                if (location.protocol === 'https:' && u.protocol === 'ws:') {
                  setError('Use WSS on HTTPS or run the dashboard locally for a bench connection.')
                  return
                }
                settings({ url: u.href })
                setError('')
                changeSource('WebSocket')
              } catch {
                setError('Use ws:// or wss:// with no credentials or query string.')
              }
            }}
          >
            Connect
          </button>
        </div>
        <p role="status">
          {error ||
            'Connect only to a trusted local gateway. Replay is available in Telemetry Inspector.'}
        </p>
        <Row name="Vehicle">{prefs.vehicle}</Row>
        <Row name="ECU">Unconfirmed</Row>
      </Card>
      <Card title="Display">
        <label className="field">
          Cockpit units
          <select value={prefs.units} onChange={(e) => settings({ units: e.target.value })}>
            <option>Metric</option>
            <option>Imperial</option>
          </select>
        </label>
        <label className="field">
          Theme
          <select value={prefs.theme} onChange={(e) => settings({ theme: e.target.value })}>
            <option>Midnight</option>
            <option>Graphite</option>
          </select>
        </label>
        <label className="field">
          Brightness · {prefs.brightness}%
          <input
            type="range"
            min={35}
            max={100}
            value={prefs.brightness}
            onChange={(e) => settings({ brightness: +e.target.value })}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={prefs.animations}
            onChange={(e) => settings({ animations: e.target.checked })}
          />{' '}
          Interface transitions
        </label>
        <p>Engineering screens and exported samples retain their original metric units.</p>
      </Card>
      <Alerts />
      <Card title="Sensor watchlist">
        <p>Choose readings to pin on Hardware. This only changes the local display.</p>
        <div className="toggles">
          {[
            'engine.rpm',
            'engine.coolant_temperature',
            'vehicle.speed',
            'engine.oil_pressure',
            'electrical.battery_voltage',
            'climate.inside',
            'fuel.level',
            'vehicle.tire_fl',
          ].map((k) => (
            <button
              key={k}
              aria-pressed={prefs.watched.includes(k)}
              onClick={() =>
                settings({
                  watched: prefs.watched.includes(k)
                    ? prefs.watched.filter((v) => v !== k)
                    : [...prefs.watched, k],
                })
              }
            >
              {title(k)}
            </button>
          ))}
        </div>
      </Card>
    </div>
  )
}
function Scene({ d, initial = 'Exterior', big = false }: { d: Signals; initial?: View; big?: boolean }) {
  const [view, setView] = useState<View>(initial)
  return (
    <Card title="Vehicle inspection" wide={big}>
      <div className="actions">
        {(big ? views : (['Engine', 'Thermal', 'X-Ray'] as const)).map((v) => (
          <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>
            {v}
          </button>
        ))}
      </div>
      <div className={'scene' + (big ? ' big' : '')}>
        <Suspense fallback={null}>
          <Twin data={d} view={view} interactive />
        </Suspense>
      </div>
      <p>
        Drag to orbit · Pinch or scroll to zoom. Stylized geometry and illustrative thermal colors.
        Engine view lifts the hood for inspection.
      </p>
    </Card>
  )
}
function Hardware() {
  const { prefs, frame, source, link, hz, loss, errors, count } = useStore(),
    [details, setDetails] = useState(''),
    [busy, setBusy] = useState(false)
  useEffect(() => {
    setDetails('')
  }, [source])
  async function refresh() {
    setBusy(true)
    try {
      const u = new URL(prefs.url)
      u.protocol = u.protocol === 'wss:' ? 'https:' : 'http:'
      const info = await Promise.all(
        ['info', 'health', 'capabilities'].map(async (path) => {
          const res = await fetch(new URL('/' + path, u), {
            signal: AbortSignal.timeout(3000),
            credentials: 'omit',
            redirect: 'error',
          })
          if (!res.ok) throw Error()
          return [path, await res.json()]
        }),
      )
      setDetails(JSON.stringify(Object.fromEntries(info), null, 2).slice(0, 6000))
    } catch {
      setDetails('Gateway metadata unavailable. Check network access and HTTP endpoints.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="cards">
      <Card title="Gateway health">
        <Row name="Transport">
          {source} · {link}
        </Row>
        <Row name="Frame source">{frame?.source ?? '—'}</Row>
        <Row name="Received">{count} frames</Row>
        <Row name="Rate · last 2 s">{link === 'Connected' ? hz : 0} Hz</Row>
        <Row name="Invalid frames">{errors}</Row>
        <Row name="Sequence gaps">{loss}</Row>
        <Row name="Signal entries">{Object.keys(frame?.signals ?? empty).length}</Row>
        <Readings keys={ids('gateway')} />
        {source === 'WebSocket' && (
          <>
            <button className="outline" onClick={refresh} disabled={busy}>
              Read gateway metadata
            </button>
            <pre>{details}</pre>
          </>
        )}
      </Card>
      <Card title="Watched sensors">
        <Readings
          keys={
            prefs.watched.length
              ? prefs.watched
              : [
                  'engine.rpm',
                  'engine.coolant_temperature',
                  'vehicle.speed',
                  'electrical.battery_voltage',
                  'engine.oil_pressure',
                ]
          }
        />
        <p>Configure the watchlist in Settings.</p>
        <h3>Reported capabilities</h3>
        <p>
          {Object.keys(frame?.signals ?? empty)
            .filter((k) => usable(frame?.signals[k]) !== null)
            .map(title)
            .join(' · ') || 'No usable signals'}
        </p>
      </Card>
    </div>
  )
}
export function Page({ page, go }: { page: string; go: (name: string) => void }) {
  const { frame, trip, history } = useStore(),
    d = frame?.signals ?? empty
  const numeric = (...groups: string[]) =>
    catalog
      .filter((s) => s.type === 'number' && (!groups.length || groups.includes(s.id.split('.')[0])))
      .map((s) => s.id)
  const temp = 'engine.coolant_temperature'
  if (page === 'Telemetry Inspector')
    return (
      <Inspector
        frame={frame}
        onReplay={(frames) => {
          changeSource('Replay', frames)
          go('Cockpit')
        }}
      />
    )
  if (page === 'Settings') return <Settings />
  if (page === 'Hardware') return <Hardware />
  const active = usable(d['diagnostic.active']),
    trend = numberValue(d['cooling.trend'])
  return (
    <div className="cards">
      {page === 'Engine' && (
        <>
          <div className="stack">
            <Trend options={numeric('engine')} initial="engine.rpm" />
            <Card title="Engine state">
              <Readings
                keys={['engine.state', 'engine.load', 'engine.throttle', 'engine.accelerator']}
              />
            </Card>
          </div>
          <Card title="Powertrain signals">
            <Readings
              keys={ids('engine').filter(
                (i) =>
                  !['engine.state', 'engine.load', 'engine.throttle', 'engine.accelerator'].includes(i),
              )}
            />
          </Card>
        </>
      )}
      {page === 'Cooling' && (
        <>
          <div className="stack">
            <Trend options={[temp, ...numeric('cooling')]} initial={temp} />
            <Alerts />
          </div>
          <div className="stack">
            <Card title="Cooling circuit">
              <Readings keys={[temp, ...ids('cooling')]} />
              <p>
                Experimental trend ·{' '}
                {trend === null
                  ? 'Unavailable'
                  : trend > 0
                    ? 'Rising'
                    : trend < 0
                      ? 'Falling'
                      : 'Stable'}
                . A rise alone does not indicate a fault.
              </p>
            </Card>
            <Scene d={d} initial="Thermal" />
          </div>
        </>
      )}
      {page === 'Electrical' && (
        <>
          <div className="stack">
            <Trend options={numeric('electrical')} initial="electrical.battery_voltage" />
            <Card title="Switches and climate">
              <Readings
                keys={[
                  ...ids('vehicle').filter((k) => byId.get(k)?.type === 'boolean'),
                  ...ids('climate'),
                ]}
              />
            </Card>
          </div>
          <Card title="Charging and lighting">
            <Readings keys={ids('electrical')} />
          </Card>
        </>
      )}
      {page === 'Fuel' && (
        <>
          <div className="stack">
            <Trend options={numeric('fuel')} initial="fuel.instant" />
            <AddEntry />
          </div>
          <div className="stack">
            <Card title="Fuel and efficiency">
              <Readings keys={ids('fuel')} />
              <p>
                Simulated volume, range and costs use demo coefficients. Refueling records stay separate.
              </p>
            </Card>
            <Log kind="Refuel" />
          </div>
        </>
      )}
      {page === 'Digital Twin' && (
        <>
          <Scene d={d} big />
          <Card title="Body and wheels">
            <Readings keys={ids('vehicle')} />
          </Card>
          <Card title="Lighting">
            <Readings keys={ids('electrical')} />
          </Card>
        </>
      )}
      {page === 'Diagnostics' && (
        <>
          <div className="stack">
            <Card title="Diagnostic trouble codes">
              <Readings keys={ids('diagnostic')} />
              {Array.isArray(active) && active.some((code) => code === 'P0300') && (
                <p className="warn">
                  P0300 · Random or multiple misfire. Preserve the freeze frame and ask a qualified
                  technician to investigate before drawing conclusions.
                </p>
              )}
              <p>
                Read-only display. Confirm descriptions against documentation for the identified ECU. No
                code clearing or component activation.
              </p>
            </Card>
            <Card title="ECU identification">
              <Row name="Installed module">Unconfirmed</Row>
              <Row name="Candidates">IAW 4AFR / 4CFR</Row>
              <Row name="Protocol">Unknown</Row>
              <Row name="Evidence">
                {frame?.source ?? 'Unavailable'} · #{frame?.sequence ?? '—'}
              </Row>
              <Row name="Time">{frame?.timestamp ?? '—'}</Row>
            </Card>
          </div>
          <Log kind="Event" exportable />
        </>
      )}
      {page === 'Trips' && (
        <>
          <div className="stack">
            <Card title="Trip recorder">
              <div className="actions">
                <button className="primary" onClick={toggleTrip}>
                  {trip ? (
                    <>
                      <Square />
                      Finish trip
                    </>
                  ) : (
                    <>
                      <Play />
                      Start trip
                    </>
                  )}
                </button>
              </div>
              {trip && (
                <>
                  <Row name="Distance">{trip.distance.toFixed(2)} km</Row>
                  <Row name="Sampled time">{Math.floor(trip.duration)} s</Row>
                  <Row name="Peak coolant">{trip.peak ?? '—'} °C</Row>
                  <Row name="Estimated fuel">
                    {trip.consumed ? trip.consumed.toFixed(3) + ' L' : '—'}
                  </Row>
                </>
              )}
              <p>
                Distance and fuel are estimates integrated from available speed and economy. Only valid
                speed intervals count. Source changes finish the current trip.
              </p>
            </Card>
            <Trend options={numeric('vehicle', 'fuel')} initial="vehicle.speed" />
          </div>
          <Log kind="Trip" exportable />
        </>
      )}
      {page === 'Maintenance' && (
        <>
          <AddEntry maintenance />
          <Log kind="Maintenance" exportable />
        </>
      )}
      {page === 'Analytics' && (
        <>
          <Trend options={numeric()} initial="engine.rpm" analysis />
          <div className="stack">
            <CompareTrips />
            <Card title="History window">
              <Row name="Local points">{history.length} / 1,800</Row>
              <p>
                One sample per second when available. Comparisons use the current transport and source.
                Trip rows include source, km, seconds, average km/h, estimated liters and peak °C.
              </p>
            </Card>
            <Log kind="Trip" exportable />
            <Log kind="Event" />
          </div>
        </>
      )}
    </div>
  )
}
