export function deviceReadingStatus(verifiedAt: string | null, recordedAt: string | null, now: number) {
  if (!verifiedAt || !recordedAt) return 'Waiting for device'
  const confirmed = Date.parse(verifiedAt)
  const recorded = Date.parse(recordedAt)
  if (!Number.isFinite(confirmed) || !Number.isFinite(recorded) || confirmed < recorded || confirmed > now || recorded > now) return 'Waiting for device'
  return now - recorded <= 60_000 ? 'Live (verified)' : 'Stale reading'
}
