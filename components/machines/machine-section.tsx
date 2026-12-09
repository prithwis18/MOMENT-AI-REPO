import Link from 'next/link'
import Image from 'next/image'
import { headers } from 'next/headers'
import { isLocalAppUrl } from '@/lib/app-url'
import { SubmitButton } from '@/components/machines/submit-button'
import { scanUrl } from '@/lib/machines/qr'
import { notFound } from 'next/navigation'
import { Chip, EmptyState } from '@/components/ui/controls'
import { DeviceKeyControls } from './device-key-controls'
import { MachineDialog, QuickAccessQr } from './machine-dialog'
import { MachineTabs } from './machine-tabs'
import { machineTabs } from '@/lib/machines/tabs'
import { Fields, MachineForm, MachineMessage } from '@/components/machines/forms'
import { machineAction } from '@/app/machines/actions'
import { RefreshReadings } from './refresh-readings'
import { deviceReadingStatus } from '@/lib/integrations/live-overview'
import { accountProfile, displayTime, requireIdentity, uuid } from '@/lib/machines/server'


export const machineFields = 'id,name,serial,location,public_code,connection_verified_at,created_at'
type MachineRecord = { id: string; name: string; serial: string; location: string | null; public_code: string; connection_verified_at: string | null; created_at: string }

function ReportForm({ id, item }: { id: string; item?: { id: string; title: string; summary: string } }) {
  return <form className="machine-form" action={machineAction}><Fields machine={id} tab="reports" operation="report" record={item?.id}/>
    <label>Title<input required name="title" maxLength={100} defaultValue={item?.title}/></label>
    <label>Summary<textarea required name="summary" maxLength={2000} defaultValue={item?.summary}/></label>
    <SubmitButton>{item ? 'Save report' : 'Add report'}</SubmitButton>
  </form>
}
function CalibrationForm({ id, item }: { id: string; item?: { id: string; result: string; notes: string | null; next_due_at: string | null } }) {
  return <form className="machine-form" action={machineAction}><Fields machine={id} tab="calibration" operation="calibrate" record={item?.id}/>
    <label>Result<select name="result" defaultValue={item?.result}><option value="pass">Pass</option><option value="fail">Fail</option><option value="adjusted">Adjusted</option></select></label>
    <label>Next due date<input type="date" name="due" defaultValue={item?.next_due_at ?? ''}/></label>
    <label>Notes<textarea name="notes" maxLength={2000} defaultValue={item?.notes ?? ''}/></label>
    <SubmitButton>{item ? 'Save calibration' : 'Save record'}</SubmitButton>
  </form>
}

export async function MachineSection({ id, path, identity, query, standalone = false, selectedMachine }: { id: string; path: string; standalone?: boolean; selectedMachine?: MachineRecord; identity: Awaited<ReturnType<typeof requireIdentity>>; query: { tab?: string; message?: string } }) {
  const resource = '/machines/' + id
  if (!uuid.test(id)) notFound()
  const { supabase } = identity
  const tab = machineTabs.find(item => item.id === query.tab)?.id ?? 'overview'
  const [profile, response, reports, calibrations, readings, deviceReading] = await Promise.all([
    accountProfile(identity),
    selectedMachine ? null : supabase.from('machines').select(machineFields).eq('id', id).maybeSingle(),
    tab === 'reports' ? supabase.from('machine_reports').select('id,title,summary,created_at').eq('machine_id', id).order('created_at', { ascending: false }).limit(100) : null,
    tab === 'calibration' ? supabase.from('calibration_records').select('id,result,notes,next_due_at,calibrated_at,performed_by').eq('machine_id', id).order('calibrated_at', { ascending: false }).limit(100) : null,
    tab === 'overview' ? supabase.from('machine_readings').select('id,source,volume_ml,recorded_at').eq('machine_id', id).order('recorded_at', { ascending: false }).limit(20) : null,
    tab === 'overview' ? supabase.from('machine_readings').select('id,source,volume_ml,recorded_at').eq('machine_id', id).eq('source', 'device').order('recorded_at', { ascending: false }).limit(1).maybeSingle() : null,
  ])
  if (response?.error) throw new Error('Could not load machine')
  const machine = selectedMachine ?? response?.data
  if (!machine) notFound()
  const writable = Boolean(profile && !profile.is_demo)
  const deviceKey = writable && tab === 'details' ? await supabase.rpc('manage_machine_device_key', { p_machine: id, p_operation: 'status' }) : null
  const today = new Date().toISOString().slice(0, 10)
  const due = calibrations?.data?.[0]?.next_due_at
  const dueStatus = due ? due < today ? 'Overdue' : due === today ? 'Due today' : 'Scheduled' : 'Unscheduled'
  const qrUrl = scanUrl(machine.public_code, await headers())
  const qrImage = resource + '/qr?v=' + machine.public_code.slice(0, 8)
  const Title = standalone ? 'h1' : 'h2'
  const latest = deviceReading?.data ?? readings?.data?.[0]
  const deviceStatus = deviceReadingStatus(machine.connection_verified_at, deviceReading?.data?.recorded_at ?? null, Date.now())
  const status = readings?.error || deviceReading?.error ? 'Status unavailable'
    : deviceStatus === 'Waiting for device' && latest?.source === 'simulated' ? 'Simulated data' : deviceStatus

  return <section className="machine-stack" aria-label="Machine workspace">
    <header className="intro machine-heading"><div><Title>{machine.name}</Title><p className="intro-sub">Serial {machine.serial} &middot; {machine.location || 'Location unspecified'}</p></div><div className="machine-links">{profile?.is_demo && <Chip tone="lavender">Read-only demo</Chip>}{qrUrl && <QuickAccessQr src={qrImage}/>}</div></header>
    <MachineTabs active={tab} links={Object.fromEntries(machineTabs.map(({ id }) => [id, path + (path.includes("?") ? "&tab=" : "?tab=") + id]))}/>
    <MachineMessage message={query.message}/>
    {machineTabs.filter(item => item.id !== tab).map(item => <div key={item.id} role="tabpanel" id={'machine-panel-' + item.id} aria-labelledby={'machine-tab-' + item.id} hidden/>)}
    <div role="tabpanel" id={'machine-panel-' + tab} aria-labelledby={'machine-tab-' + tab} className="machine-stack" tabIndex={0}>
    {tab === 'overview' && <section className="card machine-stack"><div className="machine-heading"><h3 className="card-title">Live Status</h3><Chip tone={status === 'Live (verified)' ? 'sage' : status === 'Simulated data' ? 'lavender' : 'amber'}>{status}</Chip></div>
      {!profile?.is_demo && <RefreshReadings/>}
      {writable && <Link className="control-button secondary" href={resource + '/observations'}>Research observations</Link>}
      {latest ? <div><p className="chart-subtitle">Last reading &middot; {displayTime(latest.recorded_at)}</p><div className="machine-reading"><strong>{latest.volume_ml} mL</strong>{latest.source === 'simulated' && <Chip tone="lavender">Simulated</Chip>}</div></div> : <p className="chart-subtitle">No readings to display.</p>}
      {readings?.data && readings.data.length > 1 && <details><summary>Recent readings</summary><div className="table-wrap"><table className="data-table"><thead><tr><th scope="col">Time</th><th scope="col">Volume</th><th scope="col">Source</th></tr></thead><tbody>{readings.data.map(reading => <tr key={reading.id}><td>{displayTime(reading.recorded_at)}</td><td>{reading.volume_ml} mL</td><td>{reading.source === 'simulated' ? 'Simulated' : 'Device reading'}</td></tr>)}</tbody></table></div></details>}
      {writable && <form action={machineAction} className="machine-form"><Fields machine={id} operation="simulate" tab="overview"/><label>Simulated volume (mL)<input name="volume" type="number" required min={0} max={10000}/></label><SubmitButton>Record simulated reading</SubmitButton></form>}
    </section>}
    {tab === 'reports' && <section className="card machine-stack"><h3 className="card-title">Reports</h3>
      {reports?.error ? <p role="alert">Reports are unavailable.</p> : !reports?.data?.length ? <EmptyState title="No reports yet" description="Reports for this machine will appear here."/> : reports.data.map(item => <article key={item.id} className="machine-card"><Link className="research-link" href={resource + '/reports/' + item.id}>{item.title}</Link><p>{displayTime(item.created_at)}</p>{writable && <details><summary>Edit report</summary><ReportForm id={id} item={item}/></details>}</article>)}
      {writable && <details><summary>Add report</summary><ReportForm id={id}/></details>}
    </section>}
    {tab === 'calibration' && <section className="card machine-stack"><h3 className="card-title">Calibration</h3>
      {calibrations?.error ? <p role="alert">Calibration records are unavailable.</p> : !calibrations?.data?.length ? <EmptyState title="No calibration records" description="Calibration history for this machine will appear here."/> : <><div className="machine-heading"><p className="chart-subtitle">Next due: {due ?? "Unscheduled"}</p><Chip tone={dueStatus === "Overdue" ? "amber" : "sage"}>{dueStatus}</Chip></div><div className="table-wrap"><table className="data-table machine-history"><thead><tr><th scope="col">Date</th><th scope="col">Performed by</th><th scope="col">Result</th><th scope="col">Next due</th>{writable && <th scope="col">Actions</th>}</tr></thead><tbody>{calibrations.data.map(item => <tr key={item.id}><td>{displayTime(item.calibrated_at)}</td><td>{item.performed_by === identity.id ? profile?.display_name || "Account owner" : "Previous operator"}</td><td>{item.result}{item.notes && <p className="chart-subtitle">{item.notes}</p>}</td><td>{item.next_due_at ?? "Unscheduled"}{item.next_due_at && item.next_due_at <= today && <Chip tone="amber">{item.next_due_at < today ? "Overdue" : "Due today"}</Chip>}</td>{writable && <td><details><summary>Edit calibration</summary><CalibrationForm id={id} item={item}/></details></td>}</tr>)}</tbody></table></div></>}
      {writable && <details><summary>Add record</summary><CalibrationForm id={id}/></details>}
    </section>}
    {tab === 'details' && <section className="card machine-stack"><h3 className="card-title">Details / QR</h3>
      <dl className="machine-metadata"><div><dt>Machine name</dt><dd>{machine.name}</dd></div><div><dt>Serial number</dt><dd>{machine.serial}</dd></div><div><dt>Location</dt><dd>{machine.location || "Unspecified"}</dd></div><div><dt>Created</dt><dd>{displayTime(machine.created_at)}</dd></div><div><dt>Public code</dt><dd><code>{machine.public_code.slice(0, 8)}&hellip;</code></dd></div></dl>
      {qrUrl ? <div className="machine-qr">{isLocalAppUrl(qrUrl) && <p role="note" className="chart-subtitle">This QR works only on your local network. Do not print it.</p>}<p className="chart-subtitle machine-qr-address">{new URL(qrUrl).origin}</p><Image src={qrImage} width={256} height={256} alt="Machine QR code" loading="eager" unoptimized/><div className="machine-links"><a className="control-button secondary" href={resource + '/qr?download=1'}>Download PNG</a><Link className="control-button secondary" href={resource + '/label'}>Print label</Link></div></div> : <p>QR codes are unavailable until APP_BASE_URL is configured.</p>}
      {writable && <><MachineForm machine={machine}/>{deviceKey?.error ? <p className="chart-subtitle">Device key setup is unavailable.</p> : <DeviceKeyControls machineId={id} initiallyActive={deviceKey?.data === true}/>}<MachineDialog label="Regenerate QR code" title="Regenerate QR code"><p className="chart-subtitle">The old QR code will stop working.</p><form action={machineAction}><Fields machine={id} operation="rotate" tab="details"/><input type="hidden" name="confirm" value="on"/><SubmitButton>Confirm regeneration</SubmitButton></form></MachineDialog></>}
    </section>}
  </div>
  </section>
}
