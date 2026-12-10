import Link from 'next/link'
import { notFound } from 'next/navigation'
import { MachinePrintButton } from '@/components/machines/print-button'
import { deviceMeasurements, staffMeasurements } from '@/lib/integrations/observations'
import { displayTime, requireIdentity, uuid } from '@/lib/machines/server'

export default async function PatientResearchReport({ params }: {
  params: Promise<{ id: string; observationId: string }>
}) {
  const { id, observationId } = await params
  if (!uuid.test(id) || !uuid.test(observationId)) notFound()
  const path = '/machines/' + id + '/observations'
  const identity = await requireIdentity(path + '/' + observationId)
  const { data: row, error } = await identity.supabase.from('machine_observations')
    .select('*').eq('machine_id', id).eq('id', observationId).maybeSingle()
  if (error) throw new Error('Could not load the saved research observation')
  if (!row) notFound()

  return <main className="print-page">
    <header className="print-header"><h1>Patient research report</h1><MachinePrintButton/></header>
    <p>Research observation · {row.study_id}</p>
    <dl className="machine-metadata">
      <div><dt>Site</dt><dd>{row.site_code}</dd></div>
      <div><dt>Birth time</dt><dd>{displayTime(row.birth_time_utc)}</dd></div>
      <div><dt>Measurement time</dt><dd>{displayTime(row.measurement_time_utc)}</dd></div>
      <div><dt>Measurement source</dt><dd>{row.device_fault === null ? 'Staff entry' : row.device_fault ? 'ESP32 fault snapshot' : 'ESP32 snapshot and staff entry'}</dd></div>
      {[...staffMeasurements, ...deviceMeasurements].map(([key, label, unit]) =>
        <div key={key}><dt>{label}</dt><dd>{row[key] == null ? 'Unavailable' : `${row[key]} ${unit}`}</dd></div>)}
      {row.intervention_code && <div><dt>Recorded intervention</dt><dd>{row.intervention_code} · {displayTime(row.intervention_time_utc)}</dd></div>}
    </dl>
    <Link className="machine-print-hide research-link" href={path}>Back to observations</Link>
  </main>
}
