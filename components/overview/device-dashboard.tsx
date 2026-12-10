'use client'

import Link from 'next/link'
import { Suspense, use } from 'react'
import { Chip } from '@/components/ui/controls'
import { deviceVolume, parseReadingTelemetry } from '@/lib/integrations/contracts'
import { benchFlowScore, benchFlowVersion } from '@/lib/integrations/bench-flow-model'
import { displayTime } from '@/lib/machines/time'
import { mergeReadings, type FeedSnapshot, type LiveReading } from '@/lib/integrations/live-feed'
import { projectBenchVolume } from '@/lib/integrations/bench-projection'
import { useDeviceFeed } from '@/components/machines/use-device-feed'
type PlotReading = { value: number | null; recorded_at: string }

function DeviceHistory({ readings, label, unit }: { readings: PlotReading[]; label: string; unit: string }) {
  const values = readings.flatMap(row => row.value === null ? [] : [row.value])
  if (values.length < 2) return <p className="chart-subtitle">The trend appears after two valid device readings.</p>
  const first = Date.parse(readings[0].recorded_at)
  const last = Date.parse(readings[readings.length - 1].recorded_at)
  const upper = Math.max(1, ...values)
  let previous: PlotReading | undefined
  const path = readings.map((row, index) => {
    const disconnected = previous?.value == null || Date.parse(row.recorded_at) - Date.parse(previous.recorded_at) > 15_000
    previous = row
    if (row.value === null) return ''
    const fraction = first === last ? index / (readings.length - 1) : (Date.parse(row.recorded_at) - first) / (last - first)
    return `${disconnected ? 'M' : 'L'}${43 + fraction * 620},${165 - row.value / upper * 145}`
  }).join(' ')
  return <div className="chart-area"><svg viewBox="0 0 700 195" role="img" aria-label={label}>
    <line x1="43" y1="165" x2="663" y2="165" stroke="var(--line)"/>
    <line x1="43" y1="20" x2="663" y2="20" stroke="var(--line)"/>
    <text x="4" y="24" fill="var(--muted)" fontSize="12">{Number(upper.toFixed(1))} {unit}</text>
    <text x="4" y="169" fill="var(--muted)" fontSize="12">0</text>
    <path d={path} fill="none" stroke="var(--sky)" strokeWidth="3" strokeLinejoin="round"/>
    <text x="43" y="188" fill="var(--muted)" fontSize="12">{displayTime(readings[0].recorded_at)}</text>
    <text x="663" y="188" textAnchor="end" fill="var(--muted)" fontSize="12">{displayTime(readings[readings.length - 1].recorded_at)}</text>
  </svg></div>
}

function WarningHistory({ archive, readings }: { archive: Promise<LiveReading[] | null>; readings: LiveReading[] }) {
  const history = use(archive)
  const warnings = mergeReadings(history ?? [], readings.filter(row => (parseReadingTelemetry(row.telemetry)?.warning_stage ?? 0) > 0), 20)
  if (!warnings.length) return <p className="chart-subtitle">{history ? 'No device warning readings recorded.' : 'Warning history could not be loaded.'}</p>
  return <ul>{warnings.map(row => <li key={row.id}>{displayTime(row.recorded_at)} · Stage {parseReadingTelemetry(row.telemetry)?.warning_stage ?? '—'} · {deviceVolume(row) ?? '—'} mL</li>)}</ul>
}

export function DeviceDashboard({ machine, initial, warningHistory }: {
  machine: { id: string; name: string }; initial: FeedSnapshot; warningHistory: Promise<LiveReading[] | null>
}) {
  const { readings, status, denied, now, stale, feedUnavailable, lastReceipt } = useDeviceFeed({ machineId: machine.id, initial, limit: 30 })
  const latest = readings[0]
  const current = parseReadingTelemetry(latest?.telemetry)
  const device = current?.esp32
  const volume = latest ? deviceVolume(latest) : null
  const history: PlotReading[] = []
  const flow: PlotReading[] = []
  let lastUptime = device?.uptime_ms ?? Infinity
  for (const row of readings) {
    const telemetry = parseReadingTelemetry(row.telemetry)
    const sample = telemetry?.esp32
    if (device && (!sample || sample.session_number !== device.session_number || sample.uptime_ms > lastUptime)) break
    if (sample) lastUptime = sample.uptime_ms
    const value = sample ? sample.volume_ml : row.volume_ml
    history.push({ recorded_at: row.recorded_at, value })
    flow.push({ recorded_at: row.recorded_at, value: value === null ? null : telemetry?.rate_ml_min ?? null })
  }
  history.reverse()
  flow.reverse()
  const rates = flow.flatMap(row => row.value === null ? [] : [row.value])
  const deviceScore = current !== null && Object.hasOwn(current, 'optical_flow_score')
  const opticalScore = deviceScore ? current?.optical_flow_score : benchFlowScore(current?.delta_660_adc, current?.delta_940_adc)
  const projection = latest && status === 'Live' && !stale
    ? Array.from({ length: 6 }, (_, point) => projectBenchVolume(latest, point, now))
    : []
  const upper = Math.max(1, ...projection.map(value => value ?? 0))

  return <>
    <div className="intro"><p>Bench monitoring</p><h1>Overview</h1></div>
    <div className="dashboard">
      <section className="card machine-stack">
        <div className="machine-heading"><h2 className="card-title">Device feed</h2><Chip tone={status === 'Live' ? 'sage' : 'amber'}>{status}</Chip></div>
        <p className="chart-subtitle">{machine.name}</p>
          <div><p className="eyebrow">ESTIMATED COLLECTED FLUID</p><div className="hero-number"><span className="display-number">{volume ?? '—'}</span>{volume !== null && <span className="hero-unit">mL</span>}</div></div>
          <p className="chart-subtitle">{lastReceipt ? <>Last device receipt · <time dateTime={lastReceipt}>{displayTime(lastReceipt)}</time></> : 'No authenticated device readings yet.'}</p>
          <div className="machine-links"><Link className="control-button secondary" href={'/machines/' + machine.id + '?tab=sensors'}>Machine sensors</Link><Link className="control-button secondary" href={'/reports?unit=' + machine.id}>Reports</Link><a className="control-button secondary" href="#bench-projection">Bench projection</a></div>
        {denied && <p role="alert">Sign in again to reopen this device feed.</p>}
        {feedUnavailable && !denied && <p className="chart-subtitle">Browser feed unavailable. Retrying automatically.</p>}
        {latest && (stale || status !== 'Live') && <p className="chart-subtitle">Stale measurement. Showing the last received reading.</p>}
      </section>
      <div className="stats">
        <section className="card stat"><h2 className="stat-label">Estimated flow rate</h2><div className="stat-number">{current?.rate_ml_min ?? '—'}{current?.rate_ml_min != null && <span className="stat-unit">mL/min</span>}</div></section>
        <section className="card stat"><h2 className="stat-label">Session time</h2><div className="stat-number">{current?.session_elapsed_ms == null ? '—' : Math.floor(current.session_elapsed_ms / 1000)}{current?.session_elapsed_ms != null && <span className="stat-unit">s</span>}</div></section>
        <section className="card stat"><h2 className="stat-label">Net mass</h2><div className="stat-number">{current?.net_mass_g ?? '—'}{current?.net_mass_g != null && <span className="stat-unit">g</span>}</div></section>
        <section className="card stat"><h2 className="stat-label">Remaining capacity</h2><div className="stat-number">{current?.remaining_capacity_g ?? '—'}{current?.remaining_capacity_g != null && <span className="stat-unit">g</span>}</div></section>
        <section className="card stat"><h2 className="stat-label">Warning stage</h2><div className="stat-number">{current?.warning_stage ?? '—'}</div></section>
      </div>
      <div className="row-split">
        <section className="card machine-stack"><h2 className="card-title">Bench warning history</h2>
          {!denied && <Suspense fallback={<p className="chart-subtitle" role="status">Loading warning history…</p>}>
            <WarningHistory archive={warningHistory} readings={readings}/>
          </Suspense>}
        </section>
        <section className="card machine-stack"><h2 className="card-title">Optical bench model</h2>
          <p className="chart-subtitle">{opticalScore == null ? 'Optical Model Unavailable' : `Flow score ${opticalScore.toFixed(4)} · ${benchFlowVersion} · ${deviceScore ? 'ESP32' : 'Server'}`}</p>
        </section>
      </div>
      <section className="card machine-stack" id="bench-projection">
        <h2 className="card-title">Five-minute bench volume projection</h2>
        <p className="chart-subtitle">Constant-rate bench baseline. A validated prediction interval is unavailable.</p>
        {projection[0] == null ? <p className="chart-subtitle">Waiting for a current volume, flow rate and remaining capacity.</p> : <>
          <p className="chart-subtitle">If the current bench flow continues, estimated volume reaches {projection[5]} mL within five minutes.</p>
          <div className="chart-area"><svg viewBox="0 0 700 195" role="img" aria-label="Projected bench volume in millilitres over five minutes">
            <line x1="50" y1="165" x2="665" y2="165" stroke="var(--line)"/>
            <line x1="50" y1="20" x2="665" y2="20" stroke="var(--line)"/>
            <text x="5" y="24" fill="var(--muted)" fontSize="12">{upper} mL</text>
            <text x="5" y="169" fill="var(--muted)" fontSize="12">0 mL</text>
            <polyline points={projection.map((value, minute) => `${50 + minute * 123},${165 - (value ?? 0) / upper * 145}`).join(' ')} fill="none" stroke="var(--sky)" strokeWidth="3" strokeDasharray="7 5"/>
            <text x="50" y="187" fill="var(--muted)" fontSize="12">Now</text>
            <text x="665" y="187" textAnchor="end" fill="var(--muted)" fontSize="12">+5 min</text>
          </svg></div>
        </>}
      </section>
      <div className="row-split">
        <section className="card"><h2 className="card-title">Device volume trend</h2><DeviceHistory readings={history} label="Estimated collected fluid in millilitres over time" unit="mL"/></section>
        <section className="card"><h2 className="card-title">Device flow trend</h2>
          {rates.length > 0 && <p className="chart-subtitle">Recent average {(rates.reduce((sum, rate) => sum + rate, 0) / rates.length).toFixed(1)} mL/min · Peak {Math.max(...rates).toFixed(1)} mL/min</p>}
          <DeviceHistory readings={flow} label="Observed bench flow rate in millilitres per minute over time" unit="mL/min"/>
        </section>
        <section className="card machine-stack"><h2 className="card-title">ESP32 status</h2>
          {!device ? <p className="chart-subtitle">Waiting for ESP32 status telemetry.</p> :
          <dl className="machine-metadata">
            <div><dt>Session</dt><dd>{device.session_number ?? 'Idle'}</dd></div>
            <div><dt>Uptime</dt><dd>{Math.floor(device.uptime_ms / 1000)} s</dd></div>
            <div><dt>Calibration</dt><dd>{device.calibration_valid ? 'Ready' : 'Setup required'}</dd></div>
            <div><dt>Capacity</dt><dd>{device.near_capacity ? 'Near limit' : 'Below warning limit'}</dd></div>
            <div><dt>Device fault</dt><dd>{device.system_fault ? 'Detected' : 'Clear'}</dd></div>
            <div><dt>Buzzer</dt><dd>{device.buzzer_active ? 'Active' : 'Off'}</dd></div>
            <div><dt>OLED</dt><dd>{device.oled_online ? 'Online' : 'Offline'}</dd></div>
            {current?.transport && <div><dt>Connection</dt><dd>{current.transport === 'wifi' ? 'Wi-Fi' : 'USB'}</dd></div>}
            {current?.device_unix_time_s && <div><dt>ESP32 time</dt><dd>{displayTime(new Date(current.device_unix_time_s * 1000).toISOString())}</dd></div>}
          </dl>}
        </section>
      </div>
    </div>
  </>
}
