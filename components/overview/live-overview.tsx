import { requireIdentity, uuid } from '@/lib/machines/server'
import { demoMachineSerial } from '@/lib/machines/qr'
import { DeviceDashboard } from './device-dashboard'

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
  if (!selected) return <><div className="intro"><p>Bench monitoring</p><h1>Overview</h1></div>
    <section className="card"><p>{machines.error ? 'Machine records could not be loaded.' : 'Register a machine to view device readings.'}</p></section></>
  return <DeviceDashboard key={selected.id} machine={selected} initial={{ readings: feed?.data ?? [], verifiedAt: selected.connection_verified_at, serverTime: Date.now() }}
    warningHistory={alerts?.data ?? []} warningFailed={Boolean(alerts?.error)}/>
}
