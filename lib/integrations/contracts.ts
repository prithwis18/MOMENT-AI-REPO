export type ReadingTelemetry = {
  net_mass_g: number; rate_ml_min: number | null; session_elapsed_ms: number; remaining_capacity_g: number | null
  warning_stage?: number; delta_660_adc?: number | null; delta_940_adc?: number | null
}
export type SensorReading = { reading_id: string; volume_ml: number; telemetry?: ReadingTelemetry }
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
  if (!row || Object.keys(row).some(key => !['reading_id', 'volume_ml', 'telemetry'].includes(key)) || typeof row.reading_id !== 'string' || !idFormat.test(row.reading_id) ||
    typeof row.volume_ml !== 'number' || !Number.isInteger(row.volume_ml) || row.volume_ml < 0 || row.volume_ml > 10_000) return null
  const reading = { reading_id: row.reading_id, volume_ml: row.volume_ml }
  if (!Object.hasOwn(row, 'telemetry')) return reading
  const telemetry = parseReadingTelemetry(row.telemetry)
  return telemetry ? { ...reading, telemetry } : null
}

export function parseReadingTelemetry(value: unknown): ReadingTelemetry | null {
  const row = record(value)
  const inRange = (item: unknown, min: number, max: number): item is number => typeof item === 'number' && Number.isFinite(item) && item >= min && item <= max
  if (!row || Object.keys(row).some(key => !['net_mass_g','rate_ml_min','session_elapsed_ms','remaining_capacity_g','warning_stage','delta_660_adc','delta_940_adc'].includes(key)) || !inRange(row.net_mass_g, -1000, 1000) ||
    (row.rate_ml_min !== null && !inRange(row.rate_ml_min, 0, 1_000_000)) ||
    !inRange(row.session_elapsed_ms, 0, 4_294_967_295) || !Number.isInteger(row.session_elapsed_ms) ||
    (row.remaining_capacity_g !== null && !inRange(row.remaining_capacity_g, 0, 1000))) return null
  const telemetry: ReadingTelemetry = { net_mass_g: row.net_mass_g, rate_ml_min: row.rate_ml_min, session_elapsed_ms: row.session_elapsed_ms, remaining_capacity_g: row.remaining_capacity_g }
  if (Object.hasOwn(row, 'warning_stage')) {
    if (!inRange(row.warning_stage, 0, 3) || !Number.isInteger(row.warning_stage)) return null
    telemetry.warning_stage = row.warning_stage
  }
  for (const key of ['delta_660_adc', 'delta_940_adc'] as const) {
    if (!Object.hasOwn(row, key)) continue
    if (row[key] !== null && !inRange(row[key], -4095, 4095)) return null
    telemetry[key] = row[key]
  }
  return telemetry
}

export function parsePredictionRequest(value: unknown): PredictionRequest | null {
  const row = record(value)
  if (!row || Object.keys(row).length !== 1 || typeof row.horizon_minutes !== 'number' ||
    !Number.isInteger(row.horizon_minutes) || row.horizon_minutes < 1 || row.horizon_minutes > 60) return null
  return { horizon_minutes: row.horizon_minutes }
}
