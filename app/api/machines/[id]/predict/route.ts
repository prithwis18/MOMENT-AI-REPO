import { parsePredictionRequest } from '@/lib/integrations/contracts'
import { integrationError, limitedIntegrationJson } from '@/lib/integrations/http'
import { researchIdentity } from '@/lib/supabase/server'
import { uuid } from '@/lib/machines/server'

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
  const { data, error } = await identity.supabase.from('machines').select('id').eq('id', id).maybeSingle()
  if (error) return integrationError(503, 'UNAVAILABLE', 'Machine verification is temporarily unavailable.')
  if (!data) return denied()
  const body = await limitedIntegrationJson(request)
  if (body.status === 'oversized') return integrationError(413, 'PAYLOAD_TOO_LARGE', 'Payload exceeds 1024 bytes.')
  if (body.status !== 'valid' || !parsePredictionRequest(body.value)) return integrationError(400, 'INVALID_INPUT', 'Send an integer horizon_minutes from 1 to 60.')
  return integrationError(501, 'MODEL_NOT_CONNECTED', 'Model not connected.')
}
