import Link from 'next/link'
import { RefreshReadings } from '@/components/machines/refresh-readings'
import { Chip } from '@/components/ui/controls'
import { deviceReadingStatus } from '@/lib/integrations/live-overview'
import { parseReadingTelemetry } from '@/lib/integrations/contracts'
import { benchFlowScore, benchFlowVersion } from '@/lib/integrations/bench-flow-model'
import { displayTime, requireIdentity, uuid } from '@/lib/machines/server'
import { demoMachineSerial } from '@/lib/machines/qr'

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
  const [feed, saved, alerts] = selected ? await Promise.all([
    supabase.from('machine_readings').select('id,volume_ml,recorded_at,telemetry').eq('machine_id', selected.id).eq('source', 'device')
      .order('recorded_at', { ascending: false }).order('id', { ascending: false }).limit(30),
    supabase.from('machine_observations').select('measurement_time_utc,esp32_net_mass_g,esp32_rate_ml_min,device_fault')
      .eq('machine_id', selected.id).not('device_fault', 'is', null).order('measurement_time_utc', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('machine_readings').select('id,volume_ml,recorded_at,telemetry').eq('machine_id', selected.id).eq('source', 'device')
      .in('telemetry->>warning_stage', ['1', '2', '3']).order('recorded_at', { ascending: false }).limit(20),
  ]) : [null, null, null]
  const latest = feed?.data?.[0]
  const snapshot = saved?.data
  const status = machines.error || feed?.error ? 'Feed unavailable' : deviceReadingStatus(selected?.connection_verified_at ?? null, latest?.recorded_at ?? null, Date.now())
  const current = parseReadingTelemetry(latest?.telemetry)
  const opticalScore = benchFlowScore(current?.delta_660_adc, current?.delta_940_adc)

  return <>
    <RefreshReadings/>
    <div className="intro"><p>Bench monitoring</p><h1>Overview</h1></div>
    <div className="dashboard">
      <section className="card machine-stack">
        <div className="machine-heading"><h2 className="card-title">Device feed</h2><Chip tone={status === 'Live (verified)' ? 'sage' : 'amber'}>{status}</Chip></div>
        {selected ? <><p className="chart-subtitle">{selected.name}</p>
          <div><p className="eyebrow">ESTIMATED COLLECTED FLUID</p><div className="hero-number"><span className="display-number">{latest?.volume_ml ?? '—'}</span>{latest && <span className="hero-unit">mL</span>}</div></div>
          <p className="chart-subtitle">{latest ? `Last device receipt · ${displayTime(latest.recorded_at)}` : 'No authenticated device readings yet.'}</p>
          <div className="machine-links"><Link className="control-button secondary" href={'/machines/' + selected.id}>Machine details</Link><Link className="control-button secondary" href={'/machines/' + selected.id + '/observations'}>Research observations</Link></div>
        </> : <p className="chart-subtitle">{machines.error ? 'Machine records could not be loaded.' : 'Register a machine to view device readings.'}</p>}
      </section>
      {selected && <div className="stats">
        <section className="card stat"><h2 className="stat-label">Estimated flow rate</h2><div className="stat-number">{current?.rate_ml_min ?? '—'}{current?.rate_ml_min != null && <span className="stat-unit">mL/min</span>}</div></section>
        <section className="card stat"><h2 className="stat-label">Session time</h2><div className="stat-number">{current ? Math.floor(current.session_elapsed_ms / 1000) : '—'}{current && <span className="stat-unit">s</span>}</div></section>
        <section className="card stat"><h2 className="stat-label">Net mass</h2><div className="stat-number">{current?.net_mass_g ?? '—'}{current && <span className="stat-unit">g</span>}</div></section>
        <section className="card stat"><h2 className="stat-label">Remaining capacity</h2><div className="stat-number">{current?.remaining_capacity_g ?? '—'}{current?.remaining_capacity_g != null && <span className="stat-unit">g</span>}</div></section>
        <section className="card stat"><h2 className="stat-label">Warning stage</h2><div className="stat-number">{current?.warning_stage ?? '—'}</div></section>
        <section className="card stat"><h2 className="stat-label">660 nm optical delta</h2><div className="stat-number">{current?.delta_660_adc ?? '—'}</div></section>
        <section className="card stat"><h2 className="stat-label">940 nm optical delta</h2><div className="stat-number">{current?.delta_940_adc ?? '—'}</div></section>
      </div>}
      {selected && <div className="row-split">
        <section className="card machine-stack"><h2 className="card-title">Bench warning history</h2>
          {alerts?.error ? <p className="chart-subtitle">Warning history could not be loaded.</p> : !alerts?.data?.length ? <p className="chart-subtitle">No device warning readings recorded.</p> :
            <ul>{alerts.data.map(row => <li key={row.id}>{displayTime(row.recorded_at)} · Stage {parseReadingTelemetry(row.telemetry)?.warning_stage ?? '—'} · {row.volume_ml} mL</li>)}</ul>}
        </section>
        <section className="card machine-stack"><h2 className="card-title">Optical bench model</h2>
          <p className="chart-subtitle">{opticalScore === null ? 'Flow score unavailable for the current reading.' : `Flow score ${opticalScore.toFixed(4)} · ${benchFlowVersion}`}</p>
        </section>
      </div>}
      {selected && <div className="row-split">
        <section className="card"><h2 className="card-title">Device volume trend</h2><VolumeHistory readings={[...(feed?.data ?? [])].reverse()}/></section>
        <section className="card machine-stack"><h2 className="card-title">Latest saved USB snapshot</h2>
          <p className="chart-subtitle">{snapshot ? displayTime(snapshot.measurement_time_utc) : saved?.error ? 'Saved snapshots are unavailable.' : 'No USB snapshot saved.'}</p>
          <dl className="machine-metadata">
            <div><dt>Net mass</dt><dd>{snapshot?.esp32_net_mass_g == null ? 'Unavailable' : `${snapshot.esp32_net_mass_g} g`}</dd></div>
            <div><dt>Estimated flow rate</dt><dd>{snapshot?.esp32_rate_ml_min == null ? 'Unavailable' : `${snapshot.esp32_rate_ml_min} mL/min`}</dd></div>
            <div><dt>Device fault</dt><dd>{snapshot ? snapshot.device_fault ? 'Detected' : 'No fault recorded' : 'Unavailable'}</dd></div>
            <div><dt>PPH prediction</dt><dd>Unavailable</dd></div>
          </dl>
        </section>
      </div>}
    </div>
  </>
}
