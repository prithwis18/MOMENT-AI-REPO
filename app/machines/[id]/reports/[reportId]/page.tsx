import Link from 'next/link'
import { PatientDetails } from '@/components/reports/reports'
import { notFound } from 'next/navigation'
import { accountProfile, displayTime, requireIdentity, uuid } from '@/lib/machines/server'
import { MachinePrintButton } from '@/components/machines/print-button'
export default async function Report({ params }: { params: Promise<{ id: string; reportId: string }> }) {
  const { id, reportId } = await params
  const path = '/machines/' + id
  const identity = await requireIdentity(path + '/reports/' + reportId)
  if (!uuid.test(id) || !uuid.test(reportId)) notFound()
  const [profile, { data }] = await Promise.all([accountProfile(identity), identity.supabase.from('machine_reports').select('title,summary,created_at').eq('machine_id', id).eq('id', reportId).maybeSingle()])
  if (!data) notFound()
  return <main className="account-page"><article className="account-panel">
    <Link className="machine-print-hide" href={'/reports?unit=' + id}>Back to reports</Link>
    <p>MOMENT AI · Machine report</p><h1>{profile?.is_demo && data.title === 'Synthetic simulation report' ? 'Sample machine report' : data.title}</h1><p>{profile?.is_demo ? "Example report. Research use only." : "Research-use report. Clinical validation has not been established."}</p>
    <p>{displayTime(data.created_at)}</p><p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{profile?.is_demo && data.summary === 'Synthetic demonstration only. No patient data or physical device measurements.' ? 'Example notes. No patient information or device measurements.' : data.summary}</p><PatientDetails/><MachinePrintButton/>
  </article></main>
}
