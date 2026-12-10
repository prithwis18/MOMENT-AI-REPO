import { deviceVolume, parseReadingTelemetry } from './contracts'

export const benchProjectionVersion = 'bench-constant-rate-v1'

export function projectBenchVolume(reading: { recorded_at: string; volume_ml: number; telemetry: unknown }, minutes: number, now: number) {
  const age = now - Date.parse(reading.recorded_at)
  const volume = deviceVolume(reading)
  const telemetry = parseReadingTelemetry(reading.telemetry)
  if (!Number.isFinite(age) || age < 0 || age > 60_000 || volume === null || !telemetry ||
    telemetry.esp32?.system_fault || telemetry.rate_ml_min === null || telemetry.remaining_capacity_g === null) return null
  const increase = Math.min(telemetry.rate_ml_min * minutes, telemetry.remaining_capacity_g / 1.055)
  return Math.round((volume + increase) * 100) / 100
}
