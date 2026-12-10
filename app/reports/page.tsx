import Link from 'next/link'
import { Shell } from '@/components/layout/shell'
import { demoMachineSerial } from '@/lib/machines/qr'
import { ReportForm } from '@/components/reports/machine-report-form'
import { accountProfile, displayTime, requireIdentity, uuid } from '@/lib/machines/server'
import { RefreshReadings } from '@/components/machines/refresh-readings'
import { deviceVolume, parseReadingTelemetry } from '@/lib/integrations/contracts'

export default async function Page({ searchParams }: { searchParams: Promise<{ unit?: string; message?: string }> }) {
  const identity = await requireIdentity('/reports')
  const { unit, message } = await searchParams
  const { supabase } = identity
  const [machines, profile] = await Promise.all([
    supabase.from('machines').select('id,name,serial').neq('serial', demoMachineSerial)
      .order('connection_verified_at', { ascending: false, nullsFirst: false }).order('created_at').order('id').limit(100),
    accountProfile(identity),
  ])
  const machine = unit && uuid.test(unit) ? machines.data?.find(item => item.id === unit) : machines.data?.[0]
  const reports = machine ? await supabase.from('machine_reports').select('id,title,summary,created_at')
    .eq('machine_id', machine.id).order('created_at', { ascending: false }).limit(100) : null
  const readings = machine ? await supabase.from('machine_readings').select('id,recorded_at,volume_ml,telemetry')
    .eq('machine_id', machine.id).eq('source', 'device').order('recorded_at', { ascending: false }).limit(50) : null
  const writable = profile && !profile.is_demo
  return <Shell>
    <RefreshReadings/>
    <div className="dashboard">
      <section className="card machine-stack">
        <div className="machine-heading"><h1 className="card-title">Live device records</h1>{machine && <Link className="research-link" href={'/machines/' + machine.id + '/observations'}>Patient research observations</Link>}</div>
        {readings?.error ? <p role="alert">Device records could not be loaded.</p> : !readings?.data?.length ? <p>No device records yet.</p> :
          <div className="table-wrap"><table className="data-table"><thead><tr><th scope="col">Received (IST)</th><th scope="col">Volume (mL)</th><th scope="col">Mass (g)</th><th scope="col">Flow (mL/min)</th><th scope="col">Status</th></tr></thead>
            <tbody>{readings.data.map(row => {
              const telemetry = parseReadingTelemetry(row.telemetry)
              return <tr key={row.id}><td>{displayTime(row.recorded_at)}</td><td>{deviceVolume(row) ?? '—'}</td><td>{telemetry?.net_mass_g ?? '—'}</td><td>{telemetry?.rate_ml_min ?? '—'}</td><td>{telemetry?.esp32?.system_fault ? 'Fault' : deviceVolume(row) === null ? 'Status only' : 'Measured'}</td></tr>
            })}</tbody></table></div>}
      </section>
      <section className="card machine-stack"><h2 className="card-title">Saved machine reports</h2>
        {machines.error || reports?.error ? <p role="alert">Saved reports are unavailable.</p> : <>
          {(machines.data?.length ?? 0) > 1 && <nav className="machine-links" aria-label="Report machine">
            {machines.data?.map(item => <Link key={item.id} className="research-link" aria-current={item.id === machine?.id ? 'page' : undefined}
              href={'/reports?unit=' + item.id}>{item.serial}</Link>)}
          </nav>}
          {!reports?.data?.length && <p>No saved reports for this machine.</p>}
          {message && <p role="status">{message === 'saved' ? 'Report saved.' : 'The report could not be saved.'}</p>}
          {machine && reports?.data?.map(item => <article key={item.id} className="machine-card">
            <Link className="research-link" href={'/machines/' + machine.id + '/reports/' + item.id}>{profile?.is_demo && item.title === 'Synthetic simulation report' ? 'Sample machine report' : item.title}</Link>
            <p>{displayTime(item.created_at)}</p>
            {writable && <details><summary>Edit report</summary><ReportForm id={machine.id} item={item}/></details>}
          </article>)}
          {machine && writable && <details><summary>Add report</summary><ReportForm id={machine.id}/></details>}
        </>}
      </section>
    </div>
  </Shell>
}
