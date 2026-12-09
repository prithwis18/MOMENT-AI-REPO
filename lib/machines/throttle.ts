const attempts = new Map<string, { count: number; until: number }>()

export function permit(key: string, limit: number, windowMs: number) {
  const now = Date.now()
  for (const [id, bucket] of attempts) if (bucket.until <= now) attempts.delete(id)
  const bucket = attempts.get(key)
  if (bucket) {
    if (bucket.count >= limit) return false
    bucket.count += 1
    return true
  }
  if (attempts.size >= 2048) return false
  attempts.set(key, { count: 1, until: now + windowMs })
  return true
}
