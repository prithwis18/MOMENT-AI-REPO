export type ReadingTelemetry = {
  net_mass_g: number | null; rate_ml_min: number | null; session_elapsed_ms: number | null; remaining_capacity_g: number | null
  warning_stage?: number; delta_660_adc?: number | null; delta_940_adc?: number | null
  optical_flow_score?: number | null
  transport?: 'wifi' | 'usb'
  device_unix_time_s?: number
  esp32?: {
    volume_ml: number | null; uptime_ms: number; session_number: number | null;
    calibration_valid: boolean; near_capacity: boolean; system_fault: boolean; buzzer_active: boolean; oled_online: boolean
  }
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
  if (!telemetry || (telemetry.esp32 && Math.round(telemetry.esp32.volume_ml ?? 0) !== reading.volume_ml)) return null
  return { ...reading, telemetry }
}

export function parseReadingTelemetry(value: unknown): ReadingTelemetry | null {
  const row = record(value)
  const inRange = (item: unknown, min: number, max: number): item is number => typeof item === 'number' && Number.isFinite(item) && item >= min && item <= max
  if (!row || Object.keys(row).some(key => !['net_mass_g','rate_ml_min','session_elapsed_ms','remaining_capacity_g','warning_stage','delta_660_adc','delta_940_adc','esp32','optical_flow_score','transport','device_unix_time_s'].includes(key)) ||
    (row.net_mass_g !== null && !inRange(row.net_mass_g, -1000, 1000)) ||
    (row.rate_ml_min !== null && !inRange(row.rate_ml_min, 0, 1_000_000)) ||
    (row.session_elapsed_ms !== null && (!inRange(row.session_elapsed_ms, 0, 4_294_967_295) || !Number.isInteger(row.session_elapsed_ms))) ||
    (row.remaining_capacity_g !== null && !inRange(row.remaining_capacity_g, 0, 1000))) return null
  const telemetry: ReadingTelemetry = { net_mass_g: row.net_mass_g, rate_ml_min: row.rate_ml_min, session_elapsed_ms: row.session_elapsed_ms, remaining_capacity_g: row.remaining_capacity_g }
  if (Object.hasOwn(row, 'esp32')) {
    const device = record(row.esp32)
    if (!device || Object.keys(device).length !== 8 ||
      (device.volume_ml !== null && !inRange(device.volume_ml, 0, 10_000)) ||
      !inRange(device.uptime_ms, 0, 4_294_967_295) || !Number.isInteger(device.uptime_ms) ||
      (device.session_number !== null && (!inRange(device.session_number, 1, 4_294_967_295) || !Number.isInteger(device.session_number))) ||
      typeof device.calibration_valid !== 'boolean' || typeof device.near_capacity !== 'boolean' ||
      typeof device.system_fault !== 'boolean' || typeof device.buzzer_active !== 'boolean' || typeof device.oled_online !== 'boolean' ||
      ((device.session_number === null) !== (row.session_elapsed_ms === null)) ||
      ((device.volume_ml === null) !== (row.net_mass_g === null)) ||
      (device.volume_ml === null && row.rate_ml_min !== null) ||
      (device.volume_ml !== null && (device.system_fault || !device.calibration_valid || device.session_number === null))) return null
    telemetry.esp32 = {
      volume_ml: device.volume_ml, uptime_ms: device.uptime_ms, session_number: device.session_number,
      calibration_valid: device.calibration_valid, near_capacity: device.near_capacity,
      system_fault: device.system_fault, buzzer_active: device.buzzer_active, oled_online: device.oled_online,
    }
  } else if (row.net_mass_g === null || row.session_elapsed_ms === null) return null
  if (Object.hasOwn(row, 'optical_flow_score')) {
    if (row.optical_flow_score !== null && !inRange(row.optical_flow_score, 0, 1)) return null
    telemetry.optical_flow_score = row.optical_flow_score
  }
  if (Object.hasOwn(row, 'transport')) {
    if (row.transport !== 'wifi' && row.transport !== 'usb') return null
    telemetry.transport = row.transport
  }
  if (Object.hasOwn(row, 'device_unix_time_s')) {
    if (row.transport !== 'wifi' || !inRange(row.device_unix_time_s, 1767225600, 4102444800) || !Number.isInteger(row.device_unix_time_s)) return null
    telemetry.device_unix_time_s = row.device_unix_time_s
  }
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

export function deviceVolume(row: { telemetry: unknown; volume_ml: number }): number | null {
  const details = parseReadingTelemetry(row.telemetry)?.esp32
  return details ? details.volume_ml : row.volume_ml
}
