import Link from 'next/link'
import { Shell } from '@/components/layout/shell'
import { demoMachineSerial } from '@/lib/machines/qr'
import { ReportForm } from '@/components/reports/machine-report-form'
import { accountProfile, displayTime, requireIdentity, uuid } from '@/lib/machines/server'
import { SubmitButton } from '@/components/machines/submit-button'
import { patientCaseAction } from './patient-actions'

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
  const [reports, patients] = machine ? await Promise.all([
    supabase.from('machine_reports').select('id,title,summary,created_at')
      .eq('machine_id', machine.id).order('created_at', { ascending: false }).limit(100),
    supabase.from('patient_research_cases').select('id,study_code,started_at,ended_at,created_at')
      .eq('machine_id', machine.id).order('created_at', { ascending: false }).limit(100),
  ]) : [null, null]
  const writable = profile && !profile.is_demo
  return <Shell>
    <div className="intro"><h1>Reports</h1></div>
    <div className="dashboard">
      <section className="card machine-stack">
        <div className="machine-heading"><h2 className="card-title">Patient research</h2>{machine && <Link className="research-link" href={'/machines/' + machine.id + '/observations'}>Research observations</Link>}</div>
        {message === 'patient-invalid' && <p role="alert">Check the patient details and try again.</p>}
        {message === 'patient-failed' && <p role="alert">Could not create the patient record. Check whether the study code already exists.</p>}
        {patients?.error ? <p role="alert">Patient records are unavailable.</p> : <>
          {!patients?.data?.length && <p>No patient records for this machine.</p>}
          {patients?.data?.map(patient => <div className="machine-card machine-heading" key={patient.id}>
            <Link className="research-link" href={'/reports/patients/' + patient.id}>{patient.study_code}</Link>
            <span className="chart-subtitle">{patient.ended_at ? 'Complete' : patient.started_at ? 'Recording' : 'Ready to record'}</span>
          </div>)}
          {machine && writable && <details><summary>Add patient</summary>
            <form className="machine-form" action={patientCaseAction}>
              <input type="hidden" name="operation" value="create"/><input type="hidden" name="machine" value={machine.id}/>
              <label>Patient name<input name="full_name" required maxLength={120}/></label>
              <label>Study code<input name="study_code" required maxLength={48}/></label>
              <label>Age (years)<input name="age_years" type="number" required min={0} max={130}/></label>
              <label>Weight (kg)<input name="weight_kg" type="number" required min={0.01} max={500} step="0.01"/></label>
              <label>Blood group<select name="blood_group"><option value="">Unknown</option>{['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(group => <option key={group}>{group}</option>)}</select></label>
              <label>Current condition<textarea name="condition_notes" required maxLength={2000}/></label>
              <label>Relevant medical history<textarea name="medical_history" maxLength={2000}/></label>
              <label>Current medication<textarea name="medications" maxLength={2000}/></label>
              <label>Allergies<textarea name="allergies" maxLength={2000}/></label>
              <SubmitButton>Save patient record</SubmitButton>
            </form>
          </details>}
        </>}
      </section>
      {machine && <section className="card machine-stack"><h2 className="card-title">Device live records</h2><Link className="research-link" href={'/reports/device/' + machine.id}>Open device records</Link></section>}
      <section className="card machine-stack"><h2 className="card-title">Saved machine reports</h2>
        {machines.error || reports?.error ? <p role="alert">Saved reports are unavailable.</p> : <>
          {(machines.data?.length ?? 0) > 1 && <nav className="machine-links" aria-label="Report machine">
            {machines.data?.map(item => <Link key={item.id} className="research-link" aria-current={item.id === machine?.id ? 'page' : undefined}
              href={'/reports?unit=' + item.id}>{item.serial}</Link>)}
          </nav>}
          {!reports?.data?.length && <p>No saved reports for this machine.</p>}
          {(message === 'saved' || message === 'failed') && <p role="status">{message === 'saved' ? 'Report saved.' : 'The report could not be saved.'}</p>}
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
