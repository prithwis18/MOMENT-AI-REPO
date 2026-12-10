import { offlineStatus, unknownStatus } from '@/lib/integration-status'
import { researchIdentity } from '@/lib/supabase/server'
import { demoMachineSerial } from '@/lib/machines/qr'
import { benchFlowVersion } from '@/lib/integrations/bench-flow-model'
import { feedStatus } from '@/lib/integrations/live-feed'

export async function GET() {
  const reply = (status: typeof unknownStatus) => Response.json(status, { headers: { 'Cache-Control': 'private, no-store' } })
  const identity = await researchIdentity()
  if (identity.status !== 'signed-in') return reply(unknownStatus)
  const reading = await identity.supabase.from('machine_readings')
    .select('id,volume_ml,recorded_at,telemetry,machines!inner(connection_verified_at,serial)')
    .neq('machines.serial', demoMachineSerial).not('machines.connection_verified_at', 'is', null)
    .eq('source', 'device').order('recorded_at', { ascending: false }).limit(1).maybeSingle()
  if (reading.error) return reply(unknownStatus)
  if (!reading.data) return reply(offlineStatus)
  const machine = Array.isArray(reading.data.machines) ? reading.data.machines[0] : reading.data.machines
  const hardware = feedStatus(machine?.connection_verified_at ?? null, Date.now())
  const connected = hardware === 'Live'
  const telemetry = reading.data?.telemetry
  return reply({ hardware: connected ? 'connected' : hardware === 'Reconnecting' ? 'reconnecting' : 'offline', available: true,
    modelVersion: connected && telemetry && Object.hasOwn(telemetry, 'optical_flow_score') ? benchFlowVersion : null })
}
