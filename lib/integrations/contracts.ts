export type SensorReading = { reading_id: string; volume_ml: number }
export type SensorReceipt = SensorReading & { machine_id: string; recorded_at: string; source: 'device'; duplicate: boolean }
export type PredictionRequest = { horizon_minutes: number }
export type PredictionResponse = {
  machine_id: string
  model_version: string
  generated_at: string
  horizon_minutes: number
  predicted_volume_ml: number
}
export type IntegrationErrorCode = 'UNAUTHORIZED' | 'FORBIDDEN' | 'INVALID_INPUT' | 'PAYLOAD_TOO_LARGE' | 'RATE_LIMITED' | 'READING_CONFLICT' | 'UNAVAILABLE' | 'MODEL_NOT_CONNECTED'
export type IntegrationError = { error: { code: IntegrationErrorCode; message: string } }

const idFormat = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null
}

export function parseSensorReading(value: unknown): SensorReading | null {
  const row = record(value)
  if (!row || Object.keys(row).length !== 2 || typeof row.reading_id !== 'string' || !idFormat.test(row.reading_id) ||
    typeof row.volume_ml !== 'number' || !Number.isInteger(row.volume_ml) || row.volume_ml < 0 || row.volume_ml > 10_000) return null
  return { reading_id: row.reading_id, volume_ml: row.volume_ml }
}

export function parsePredictionRequest(value: unknown): PredictionRequest | null {
  const row = record(value)
  if (!row || Object.keys(row).length !== 1 || typeof row.horizon_minutes !== 'number' ||
    !Number.isInteger(row.horizon_minutes) || row.horizon_minutes < 1 || row.horizon_minutes > 60) return null
  return { horizon_minutes: row.horizon_minutes }
}
