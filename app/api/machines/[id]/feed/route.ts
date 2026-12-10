import { privateHeaders } from '@/lib/integrations/http'
import { uuid } from '@/lib/machines/server'
import { demoMachineSerial } from '@/lib/machines/qr'
import { researchIdentity } from '@/lib/supabase/server'
import { inPatientWindow } from '@/lib/integrations/live-feed'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const deny = (status: number) => new Response(null, { status, headers: privateHeaders })
  const { id } = await params
  const query = new URL(request.url).searchParams
  const patient = query.get('patient')
  const since = query.get('since')
  if (!uuid.test(id) || (patient && !uuid.test(patient)) ||
    (since && (since.length > 40 || !Number.isFinite(Date.parse(since))))) return deny(400)
  const identity = await researchIdentity()
  if (identity.status === 'signed-out' || identity.status === 'expired') return deny(401)
  if (identity.status !== 'signed-in') return deny(503)
  const { supabase } = identity
  // Validate the patient window on every request. The client never supplies the interval.
  const patientCase = patient ? await supabase.from('patient_research_cases').select('started_at,ended_at')
    .eq('id', patient).eq('machine_id', id).maybeSingle() : null
  if (patientCase?.error) return deny(503)
  if (patient && !patientCase?.data?.started_at) return deny(404)
  let readings = supabase.from('machine_readings')
    .select('id,recorded_at,volume_ml,telemetry,machines!inner(connection_verified_at,serial)')
    .neq('machines.serial', demoMachineSerial)
    .eq('machine_id', id).eq('source', 'device')
  if (since) readings = readings.gte('recorded_at', new Date(Date.parse(since) - 2000).toISOString())
  if (patientCase?.data?.started_at) readings = readings.gte('recorded_at', patientCase.data.started_at)
  if (patientCase?.data?.ended_at) readings = readings.lt('recorded_at', patientCase.data.ended_at)
  const feed = await readings.order('recorded_at', { ascending: false }).order('id', { ascending: false }).limit(30)
  if (feed.error) return deny(503)
  const embedded = feed.data[0]?.machines
  let verifiedAt = (Array.isArray(embedded) ? embedded[0] : embedded)?.connection_verified_at ?? null
  if (!feed.data.length) {
    const owner = await supabase.from('machines').select('connection_verified_at').eq('id', id).neq('serial', demoMachineSerial).maybeSingle()
    if (owner.error) return deny(503)
    if (!owner.data) return deny(404)
    verifiedAt = owner.data.connection_verified_at
  }
  const window = patientCase?.data
  const rows = feed.data.filter(row => !window?.started_at || inPatientWindow(row, window.started_at, window.ended_at))
    .map(({ id: readingId, recorded_at, volume_ml, telemetry }) => ({ id: readingId, recorded_at, volume_ml, telemetry }))
  return Response.json({ readings: rows, verifiedAt, serverTime: Date.now(), ...(window && { endedAt: window.ended_at }) }, { headers: privateHeaders })
}
