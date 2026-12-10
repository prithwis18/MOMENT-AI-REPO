import { parsePredictionRequest } from '@/lib/integrations/contracts'
import { integrationError, limitedIntegrationJson, privateHeaders } from '@/lib/integrations/http'
import { benchProjectionVersion, projectBenchVolume } from '@/lib/integrations/bench-projection'
import { researchIdentity } from '@/lib/supabase/server'
import { uuid } from '@/lib/machines/server'
import { feedStatus, readingIsFresh } from '@/lib/integrations/live-feed'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const origin = request.headers.get('origin')
  if (request.headers.get('sec-fetch-site') === 'cross-site' || (origin && origin !== new URL(request.url).origin)) {
    return integrationError(403, 'FORBIDDEN', 'Prediction request origin is not allowed.')
  }
  const { id } = await params
  const identity = await researchIdentity()
  if (identity.status === 'unavailable' || identity.status === 'unconfigured') return integrationError(503, 'UNAVAILABLE', 'Account verification is temporarily unavailable.')
  if (identity.status !== 'signed-in') return integrationError(401, 'UNAUTHORIZED', 'Sign in to request a prediction.')
  const denied = () => integrationError(404, 'FORBIDDEN', 'Machine not found or you do not have access.')
  if (!uuid.test(id)) return denied()
  const { data, error } = await identity.supabase.from('machines').select('id,connection_verified_at').eq('id', id).maybeSingle()
  if (error) return integrationError(503, 'UNAVAILABLE', 'Machine verification is temporarily unavailable.')
  if (!data) return denied()
  const body = await limitedIntegrationJson(request)
  if (body.status === 'oversized') return integrationError(413, 'PAYLOAD_TOO_LARGE', 'Payload exceeds 1024 bytes.')
  const input = body.status === 'valid' ? parsePredictionRequest(body.value) : null
  if (!input) return integrationError(400, 'INVALID_INPUT', 'Send an integer horizon_minutes from 1 to 60.')
  const latest = await identity.supabase.from('machine_readings').select('volume_ml,recorded_at,telemetry')
    .eq('machine_id', id).eq('source', 'device').order('recorded_at', { ascending: false }).limit(1).maybeSingle()
  if (latest.error) return integrationError(503, 'UNAVAILABLE', 'Device readings are temporarily unavailable.')
  const now = Date.now()
  const volume = latest.data && feedStatus(data.connection_verified_at, now) === 'Live' && readingIsFresh(latest.data, now)
    ? projectBenchVolume(latest.data, input.horizon_minutes, now) : null
  if (volume === null) return integrationError(503, 'UNAVAILABLE', 'A fresh volume, flow rate and capacity reading is required.')
  return Response.json({ machine_id: id, model_version: benchProjectionVersion, generated_at: new Date(now).toISOString(),
    predicted_volume_ml: volume }, { headers: privateHeaders })
}
