import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Shell } from '@/components/layout/shell'
import { LiveDeviceRecords } from '@/components/machines/live-device-records'
import { SubmitButton } from '@/components/machines/submit-button'
import { inPatientWindow } from '@/lib/integrations/live-feed'
import { displayTime, requireIdentity, uuid } from '@/lib/machines/server'
import { patientCaseAction } from '../../patient-actions'

export default async function PatientCase({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ message?: string }>
}) {
  const { id } = await params
  if (!uuid.test(id)) notFound()
  const { supabase } = await requireIdentity('/reports/patients/' + id)
  const { data: patient, error } = await supabase.from('patient_research_cases').select('*').eq('id', id).maybeSingle()
  if (error) throw new Error('Could not load patient research record')
  if (!patient) notFound()
  const { message } = await searchParams
  const active = Boolean(patient.started_at && !patient.ended_at)
  const scope = supabase.from('machine_readings').select('id,recorded_at,volume_ml,telemetry')
    .eq('machine_id', patient.machine_id).eq('source', 'device')
  const [records, machine] = await Promise.all([
    patient.started_at ? scope.gte('recorded_at', patient.started_at)
      .lt('recorded_at', patient.ended_at ?? new Date().toISOString()).order('recorded_at', { ascending: false }).limit(50) : null,
    active ? supabase.from('machines').select('connection_verified_at').eq('id', patient.machine_id).maybeSingle() : null,
  ])
  const patientReadings = (records?.data ?? []).filter(row => inPatientWindow(row, patient.started_at, patient.ended_at))
  const details = [
    ['Name', patient.full_name], ['Age', `${patient.age_years} years`], ['Weight', `${patient.weight_kg} kg`],
    ['Blood group', patient.blood_group], ['Current condition', patient.condition_notes],
    ['Medical history', patient.medical_history], ['Medication', patient.medications], ['Allergies', patient.allergies],
  ]
  return <Shell>
    <div className="intro"><h1>Patient research · {patient.study_code}</h1><Link className="research-link" href={'/reports?unit=' + patient.machine_id}>Back to reports</Link></div>
    <section className="card machine-stack"><h2 className="card-title">Patient details</h2>
      <dl className="machine-metadata">{details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || 'Unavailable'}</dd></div>)}</dl>
    </section>
    <section className="card machine-stack"><h2 className="card-title">Device records</h2>
      {patient.started_at && <p>Started {displayTime(patient.started_at)}{patient.ended_at ? ` · Ended ${displayTime(patient.ended_at)}` : ' · Recording'}</p>}
      {message && <p role="alert">{message === 'already-recording' ? 'This machine is already recording for another patient.' : 'Could not change recording status.'}</p>}
      {!patient.ended_at && <form action={patientCaseAction} className="machine-form">
        <input type="hidden" name="machine" value={patient.machine_id}/><input type="hidden" name="patient" value={patient.id}/>
        <input type="hidden" name="operation" value={active ? 'stop' : 'start'}/>
        <SubmitButton>{active ? 'Stop recording' : 'Start recording'}</SubmitButton>
      </form>}
      {patient.started_at && <LiveDeviceRecords key={id + '-' + active} machineId={patient.machine_id} patientId={id} enabled={active}
        initial={{ readings: patientReadings, verifiedAt: machine?.data?.connection_verified_at ?? null, serverTime: Date.now() }} failed={Boolean(records?.error)}/>}
    </section>
  </Shell>
}
