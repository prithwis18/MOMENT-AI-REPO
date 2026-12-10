export const LIVE_POLL_INTERVAL_MS = 5_000
export const LIVE_FRESH_MS = 9_000
export const LIVE_OFFLINE_MS = 15_000

export type LiveReading = { id: string; recorded_at: string; volume_ml: number; telemetry: unknown }
export type FeedSnapshot = { readings: LiveReading[]; verifiedAt: string | null; serverTime: number; endedAt?: string | null }
export type FeedStatus = 'Live' | 'Reconnecting' | 'Offline'

export function receiptTime(reading: LiveReading) {
  const receipt = Date.parse(reading.recorded_at)
  const telemetry = reading.telemetry as { transport?: unknown; device_unix_time_s?: unknown } | null
  const sampled = telemetry?.device_unix_time_s
  return telemetry?.transport === 'wifi' && typeof sampled === 'number' && Number.isFinite(sampled)
    ? Math.min(receipt, sampled * 1000) : receipt
}

export function feedStatus(reading: LiveReading | undefined, verifiedAt: string | null, now: number, interrupted = false): FeedStatus {
  if (!reading || !verifiedAt || !(Date.parse(verifiedAt) >= Date.parse(reading.recorded_at))) return 'Offline'
  const age = now - receiptTime(reading)
  if (!Number.isFinite(age) || age < 0 || age > LIVE_OFFLINE_MS) return 'Offline'
  return interrupted || age > LIVE_FRESH_MS ? 'Reconnecting' : 'Live'
}

export function mergeReadings(current: LiveReading[], incoming: LiveReading[], limit: number) {
  const known = new Set(current.map(row => row.id))
  const added = incoming.filter(row => {
    if (known.has(row.id)) return false
    known.add(row.id)
    return true
  })
  if (!added.length) return current
  return [...current, ...added].sort((a, b) => b.recorded_at.localeCompare(a.recorded_at) || b.id.localeCompare(a.id)).slice(0, limit)
}

export function inPatientWindow(reading: LiveReading, startedAt: string, endedAt: string | null) {
  const start = Date.parse(startedAt)
  const end = endedAt ? Date.parse(endedAt) : Infinity
  const receipt = Date.parse(reading.recorded_at)
  return receipt >= start && receipt < end && receiptTime(reading) >= start
}
