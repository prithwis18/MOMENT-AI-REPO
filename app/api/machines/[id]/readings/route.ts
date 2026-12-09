import { parseSensorReading, type SensorReceipt } from '@/lib/integrations/contracts'
import { integrationError, limitedIntegrationJson, privateHeaders } from '@/lib/integrations/http'
import { createDeviceIngestClient, deviceKeyHash } from '@/lib/integrations/device-server'
import { uuid } from '@/lib/machines/server'

export const runtime = 'nodejs'

const unauthorized = () => integrationError(401, 'UNAUTHORIZED', 'Device authorization failed.')

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const authorization = request.headers.get('authorization') ?? ''
  const key = /^Bearer (mdev_[A-Za-z0-9_-]{43})$/.exec(authorization)?.[1]
  if (!key || !uuid.test(id)) return unauthorized()
  const body = await limitedIntegrationJson(request)
  if (body.status === 'oversized') return integrationError(413, 'PAYLOAD_TOO_LARGE', 'Payload exceeds 1024 bytes.')
  const reading = body.status === 'valid' ? parseSensorReading(body.value) : null
  if (!reading) return integrationError(400, 'INVALID_INPUT', 'Send a UUID reading_id, integer volume_ml between 0 and 10000, and valid optional telemetry.')
  const client = createDeviceIngestClient()
  if (!client) return integrationError(503, 'UNAVAILABLE', 'Device ingestion is temporarily unavailable.')
  try {
    const { data, error } = await client.rpc('ingest_machine_device_reading', {
      p_machine: id, p_hash: deviceKeyHash(key), p_reading: reading.reading_id, p_volume: reading.volume_ml,
      ...(reading.telemetry ? { p_telemetry: reading.telemetry } : {}),
    })
    if (error) throw new Error('Device ingest RPC failed')
    if (data?.status === 'unauthorized') return unauthorized()
    if (data?.status === 'limited') return integrationError(429, 'RATE_LIMITED', 'Reading limit reached. Wait before retrying.')
    if (data?.status === 'conflict') return integrationError(409, 'READING_CONFLICT', 'The reading identifier cannot be reused with these values.')
    if (!['created', 'duplicate'].includes(data?.status) || typeof data?.recorded_at !== 'string') throw new Error('Device ingest response invalid')
    const receipt: SensorReceipt = { ...reading, machine_id: id, recorded_at: data.recorded_at, source: 'device', duplicate: data.status === 'duplicate' }
    return Response.json(receipt, { status: receipt.duplicate ? 200 : 201, headers: privateHeaders })
  } catch {
    console.warn('[device-ingest] Reading could not be stored')
    return integrationError(503, 'UNAVAILABLE', 'Device ingestion is temporarily unavailable.')
  }
}
