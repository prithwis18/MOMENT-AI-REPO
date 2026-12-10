import { randomUUID } from 'node:crypto'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Shell } from '@/components/layout/shell'
import { MachineMessage } from '@/components/machines/forms'
import { SubmitButton } from '@/components/machines/submit-button'
import { deviceMeasurements, staffMeasurements } from '@/lib/integrations/observations'
import { accountProfile, displayTime, requireIdentity, uuid } from '@/lib/machines/server'
import { observationAction } from '../../observation-actions'

export default async function Observations({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ message?: string }>
}) {
  const { id } = await params
  if (!uuid.test(id)) notFound()
  const identity = await requireIdentity('/machines/' + id + '/observations')
  const { supabase } = identity
  const [profile, machine, permissions] = await Promise.all([
    accountProfile(identity),
    supabase.from('machines').select('name').eq('id', id).maybeSingle(),
    supabase.from('machine_observation_viewers').select('viewer_id').eq('machine_id', id),
  ])
  const owner = Boolean(machine.data && profile && !profile.is_demo)
  const allowed = owner || permissions.data?.some(row => row.viewer_id === identity.id)
  const { message } = await searchParams
  const records = allowed ? await supabase.from('machine_observations').select('*').eq('machine_id', id)
    .order('measurement_time_utc', { ascending: false }).order('id', { ascending: false }).limit(50) : null

  return <Shell><section className="machine-stack">
    <header className="intro machine-heading"><div><h1>Research observations</h1>{owner && <p className="intro-sub">{machine.data?.name}</p>}</div>
      {owner && <Link className="control-button secondary" href={'/machines/' + id}>Machine overview</Link>}
    </header>
    <p className="chart-subtitle">Bench and approved research use. Saved observations show measurement time and source. Clinical PPH prediction is unavailable.</p>
    <MachineMessage message={message}/>
    {!allowed && <section className="card machine-stack"><p>Observation access is unavailable. Share your account ID with the machine owner to request access.</p>
      <code>{identity.id}</code></section>}
    {allowed && <section className="card machine-stack"><div className="machine-heading"><h2 className="card-title">Recent observations</h2>
      <a className="control-button secondary" href={'/machines/' + id + '/observations'}>Refresh</a></div>
      {records?.error ? <p role="alert">Observations could not be loaded.</p> : !records?.data?.length ? <p>No observations recorded.</p> :
        records.data.map((row, index) => <details className="machine-card" key={row.id} open={index === 0}><summary>{row.study_id} · {displayTime(row.measurement_time_utc)} · {row.device_fault === true ? 'Device fault' : row.device_fault === false ? 'ESP32 snapshot' : 'Staff entry'}</summary>
          <Link className="research-link" href={'/machines/' + id + '/observations/' + row.id}>Open patient research report</Link>
          <dl className="machine-metadata">
            <div><dt>Site code</dt><dd>{row.site_code}</dd></div><div><dt>Birth time</dt><dd>{displayTime(row.birth_time_utc)}</dd></div>
            {[...staffMeasurements, ...deviceMeasurements].map(([key, label, unit]) => <div key={key}><dt>{label}</dt><dd>{row[key] == null ? 'Unavailable' : `${row[key]} ${unit}`}</dd></div>)}
            <div><dt>Intervention</dt><dd>{row.intervention_code ? `${row.intervention_code} · ${displayTime(row.intervention_time_utc)}` : 'None recorded'}</dd></div>
          </dl>
        </details>)}
    </section>}
    {owner && <>
      <section className="card machine-stack"><h2 className="card-title">Record observation</h2>
        <form className="machine-form" action={observationAction}>
          <input type="hidden" name="machine" value={id}/><input type="hidden" name="operation" value="record"/>
          <input type="hidden" name="request_id" value={randomUUID()}/>
          <label>Pseudonymous study ID<input name="study_id" maxLength={48} pattern="[a-zA-Z0-9_\-]+" required/></label>
          <label>Site code<input name="site_code" maxLength={48} pattern="[a-zA-Z0-9_\-]+" required/></label>
          <label>Birth time (IST)<input name="birth_time_ist" type="datetime-local" step="1" required/></label>
          <label>Measurement time (IST, optional)<input name="measurement_time_ist" type="datetime-local" step="1"/></label>
          <label><input type="checkbox" name="attach_device"/> Attach the latest ESP32 reading and its receipt time</label>
          {staffMeasurements.map(([key, label, unit]) => <label key={key}>{label} ({unit})<input name={key} type="number" min={key === 'reference_blood_loss_ml' ? 0 : 1} max={key === 'reference_blood_loss_ml' ? 99999.99 : 400} step={key === 'reference_blood_loss_ml' ? '0.01' : '1'}/></label>)}
          <label>Intervention code<input name="intervention_code" maxLength={48} pattern="[a-zA-Z0-9_\-]+"/></label>
          <label>Intervention time (IST)<input name="intervention_time_ist" type="datetime-local" step="1"/></label>
          <SubmitButton>Save observation</SubmitButton>
        </form>
      </section>
      <section className="card machine-stack"><h2 className="card-title">Staff viewing access</h2>
        <p className="chart-subtitle">Share this page with authorized staff and add their signed-in account ID for read-only access.</p>
        {permissions.error && <p role="alert">Staff access could not be loaded.</p>}
        <form className="machine-form" action={observationAction}>
          <input type="hidden" name="machine" value={id}/><input type="hidden" name="operation" value="grant"/>
          <label>Staff account ID<input name="viewer_id" required maxLength={36}/></label><SubmitButton>Grant viewing access</SubmitButton>
        </form>
        {permissions.data?.map(({ viewer_id }) => <form key={viewer_id} className="machine-form" action={observationAction}>
          <input type="hidden" name="machine" value={id}/><input type="hidden" name="operation" value="revoke"/>
          <input type="hidden" name="viewer_id" value={viewer_id}/><code>{viewer_id}</code><SubmitButton>Revoke access</SubmitButton>
        </form>)}
      </section>
    </>}
  </section></Shell>
}
