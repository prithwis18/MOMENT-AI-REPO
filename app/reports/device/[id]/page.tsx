import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Shell } from '@/components/layout/shell'
import { LiveDeviceRecords } from '@/components/machines/live-device-records'
import { requireIdentity, uuid } from '@/lib/machines/server'

export default async function DeviceRecordsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!uuid.test(id)) notFound()
  const { supabase } = await requireIdentity('/reports/device/' + id)
  const [machine, records] = await Promise.all([
    supabase.from('machines').select('name,connection_verified_at').eq('id', id).maybeSingle(),
    supabase.from('machine_readings').select('id,recorded_at,volume_ml,telemetry')
      .eq('machine_id', id).eq('source', 'device').order('recorded_at', { ascending: false }).limit(50),
  ])
  if (machine.error) throw new Error('Could not load machine')
  if (!machine.data) notFound()
  return <Shell><div className="intro"><h1>Device live records</h1><p>{machine.data.name}</p></div>
    <section className="card machine-stack"><Link className="research-link" href={'/reports?unit=' + id}>Back to reports</Link>
      <LiveDeviceRecords key={id} machineId={id} initial={{ readings: records.data ?? [], verifiedAt: machine.data.connection_verified_at, serverTime: Date.now() }}
        failed={Boolean(records.error)}/></section>
  </Shell>
}
