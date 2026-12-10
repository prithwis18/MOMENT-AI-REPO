import Link from 'next/link'
import { RefreshReadings } from '@/components/machines/refresh-readings'
import { Chip } from '@/components/ui/controls'
import { deviceReadingStatus } from '@/lib/integrations/live-overview'
import { deviceVolume, parseReadingTelemetry } from '@/lib/integrations/contracts'
import { benchFlowScore, benchFlowVersion } from '@/lib/integrations/bench-flow-model'
import { displayTime, requireIdentity, uuid } from '@/lib/machines/server'
import { demoMachineSerial } from '@/lib/machines/qr'
import { projectBenchVolume } from '@/lib/integrations/bench-projection'

type PlotReading = { id: string; volume_ml: number; recorded_at: string }

function VolumeHistory({ readings }: { readings: PlotReading[] }) {
  if (readings.length < 2) return <p className="chart-subtitle">The trend appears after two device readings.</p>
  const first = Date.parse(readings[0].recorded_at)
  const last = Date.parse(readings[readings.length - 1].recorded_at)
  const upper = Math.max(1, ...readings.map(row => row.volume_ml))
  const points = readings.map((row, index) => {
    const fraction = first === last ? index / (readings.length - 1) : (Date.parse(row.recorded_at) - first) / (last - first)
    return `${43 + fraction * 620},${165 - row.volume_ml / upper * 145}`
  }).join(' ')
  return <div className="chart-area"><svg viewBox="0 0 700 195" role="img" aria-label="Recent device-received estimated fluid volume in millilitres">
    <line x1="43" y1="165" x2="663" y2="165" stroke="var(--line)"/>
    <line x1="43" y1="20" x2="663" y2="20" stroke="var(--line)"/>
    <text x="4" y="24" fill="var(--muted)" fontSize="12">{upper}</text>
    <text x="4" y="169" fill="var(--muted)" fontSize="12">0</text>
    <polyline points={points} fill="none" stroke="var(--sky)" strokeWidth="3" strokeLinejoin="round"/>
    <text x="43" y="188" fill="var(--muted)" fontSize="12">{displayTime(readings[0].recorded_at)}</text>
    <text x="663" y="188" textAnchor="end" fill="var(--muted)" fontSize="12">{displayTime(readings[readings.length - 1].recorded_at)}</text>
  </svg></div>
}

export async function LiveOverview({ path, unit }: { path: '/' | '/overview'; unit?: string }) {
  const identity = await requireIdentity(path)
  const { supabase } = identity
  const machines = await supabase.from('machines').select('id,name,connection_verified_at').neq('serial', demoMachineSerial)
    .order('connection_verified_at', { ascending: false, nullsFirst: false }).order('created_at').order('id').limit(100)
  const selected = (unit && uuid.test(unit) ? machines.data?.find(machine => machine.id === unit) : undefined)
    ?? machines.data?.find(machine => machine.name.trim().toLowerCase() === 'moment esp32 bench')
    ?? machines.data?.[0]
  const [feed, alerts] = selected ? await Promise.all([
    supabase.from('machine_readings').select('id,volume_ml,recorded_at,telemetry').eq('machine_id', selected.id).eq('source', 'device')
      .order('recorded_at', { ascending: false }).order('id', { ascending: false }).limit(30),
    supabase.from('machine_readings').select('id,volume_ml,recorded_at,telemetry').eq('machine_id', selected.id).eq('source', 'device')
      .in('telemetry->>warning_stage', ['1', '2', '3']).order('recorded_at', { ascending: false }).limit(20),
  ]) : [null, null]
  const latest = feed?.data?.[0]
  const status = machines.error || feed?.error ? 'Feed unavailable' : deviceReadingStatus(selected?.connection_verified_at ?? null, latest?.recorded_at ?? null, Date.now())
  const current = parseReadingTelemetry(latest?.telemetry)
  const device = current?.esp32
  const volume = latest ? deviceVolume(latest) : null
  const history: PlotReading[] = []
  let lastUptime = device?.uptime_ms ?? Infinity
  for (const row of feed?.data ?? []) {
    const sample = parseReadingTelemetry(row.telemetry)?.esp32
    if (device && (!sample || sample.session_number !== device.session_number || sample.uptime_ms > lastUptime)) break
    if (sample) lastUptime = sample.uptime_ms
    const value = deviceVolume(row)
    if (value !== null) history.push({ ...row, volume_ml: value })
  }
  history.reverse()
  const deviceScore = current !== null && Object.hasOwn(current, 'optical_flow_score')
  const opticalScore = deviceScore ? current?.optical_flow_score : benchFlowScore(current?.delta_660_adc, current?.delta_940_adc)
  const now = Date.now()
  const projection = latest && status === 'Live (verified)'
    ? Array.from({ length: 6 }, (_, point) => projectBenchVolume(latest, point, now))
    : []
  const upper = Math.max(1, ...projection.map(value => value ?? 0))

  return <>
    <RefreshReadings/>
    <div className="intro"><p>Bench monitoring</p><h1>Overview</h1></div>
    <div className="dashboard">
      <section className="card machine-stack">
        <div className="machine-heading"><h2 className="card-title">Device feed</h2><Chip tone={status === 'Live (verified)' ? 'sage' : 'amber'}>{status}</Chip></div>
        {selected ? <><p className="chart-subtitle">{selected.name}</p>
          <div><p className="eyebrow">ESTIMATED COLLECTED FLUID</p><div className="hero-number"><span className="display-number">{volume ?? '—'}</span>{volume !== null && <span className="hero-unit">mL</span>}</div></div>
          <p className="chart-subtitle">{latest ? <>Last device receipt · <time dateTime={latest.recorded_at}>{displayTime(latest.recorded_at)}</time></> : 'No authenticated device readings yet.'}</p>
          <div className="machine-links"><Link className="control-button secondary" href={'/machines/' + selected.id}>Machine details</Link><Link className="control-button secondary" href={'/reports?unit=' + selected.id}>Live records</Link><Link className="control-button secondary" href={'/machines/' + selected.id + '/observations'}>Patient research</Link><a className="control-button secondary" href="#bench-projection">Bench projection</a></div>
        </> : <p className="chart-subtitle">{machines.error ? 'Machine records could not be loaded.' : 'Register a machine to view device readings.'}</p>}
      </section>
      {selected && <div className="stats">
        <section className="card stat"><h2 className="stat-label">Estimated flow rate</h2><div className="stat-number">{current?.rate_ml_min ?? '—'}{current?.rate_ml_min != null && <span className="stat-unit">mL/min</span>}</div></section>
        <section className="card stat"><h2 className="stat-label">Session time</h2><div className="stat-number">{current?.session_elapsed_ms == null ? '—' : Math.floor(current.session_elapsed_ms / 1000)}{current?.session_elapsed_ms != null && <span className="stat-unit">s</span>}</div></section>
        <section className="card stat"><h2 className="stat-label">Net mass</h2><div className="stat-number">{current?.net_mass_g ?? '—'}{current?.net_mass_g != null && <span className="stat-unit">g</span>}</div></section>
        <section className="card stat"><h2 className="stat-label">Remaining capacity</h2><div className="stat-number">{current?.remaining_capacity_g ?? '—'}{current?.remaining_capacity_g != null && <span className="stat-unit">g</span>}</div></section>
        <section className="card stat"><h2 className="stat-label">Warning stage</h2><div className="stat-number">{current?.warning_stage ?? '—'}</div></section>
        <section className="card stat"><h2 className="stat-label">660 nm optical delta</h2><div className="stat-number">{current?.delta_660_adc ?? '—'}</div></section>
        <section className="card stat"><h2 className="stat-label">940 nm optical delta</h2><div className="stat-number">{current?.delta_940_adc ?? '—'}</div></section>
      </div>}
      {selected && <div className="row-split">
        <section className="card machine-stack"><h2 className="card-title">Bench warning history</h2>
          {alerts?.error ? <p className="chart-subtitle">Warning history could not be loaded.</p> : !alerts?.data?.length ? <p className="chart-subtitle">No device warning readings recorded.</p> :
            <ul>{alerts.data.map(row => <li key={row.id}>{displayTime(row.recorded_at)} · Stage {parseReadingTelemetry(row.telemetry)?.warning_stage ?? '—'} · {deviceVolume(row) ?? '—'} mL</li>)}</ul>}
        </section>
        <section className="card machine-stack"><h2 className="card-title">Optical bench model</h2>
          <p className="chart-subtitle">{opticalScore == null ? 'Flow score unavailable for the current reading.' : `Flow score ${opticalScore.toFixed(4)} · ${benchFlowVersion} · ${deviceScore ? 'ESP32' : 'Server'}`}</p>
        </section>
      </div>}
      {selected && <section className="card machine-stack" id="bench-projection">
        <h2 className="card-title">Five-minute bench volume projection</h2>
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
      </section>}
      {selected && <div className="row-split">
        <section className="card"><h2 className="card-title">Device volume trend</h2><VolumeHistory readings={history}/></section>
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
      </div>}
    </div>
  </>
}
