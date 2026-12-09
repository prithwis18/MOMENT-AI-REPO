export const SESSION_PAGE_SIZE = 25
export const READING_PAGE_SIZE = 100

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(value)
}

export function pageNumber(value: unknown) {
  if (value == null) return 1
  if (typeof value !== 'string' || !/^[1-9]\d{0,5}$/.test(value)) return null
  return Number(value)
}

function fields(input: unknown, allowed: string[]): Record<string, unknown> | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  if (Object.keys(input).some(key => !allowed.includes(key))) return null
  return input as Record<string, unknown>
}

export function parseSession(input: unknown) {
  const body = fields(input, ['id', 'research_code'])
  if (!body || !isUuid(body.id)) return { error: 'Supply an id as a UUID for safe retries.' } as const
  const research_code = typeof body.research_code === 'string' ? body.research_code.trim().toUpperCase() : ''
  if (!/^[A-Z0-9][A-Z0-9-]{2,31}$/.test(research_code)) {
    return { error: 'Use a synthetic research code with 3–32 letters, numbers or hyphens.' } as const
  }
  return { value: { id: body.id.toLowerCase(), research_code } } as const
}

export function parseReading(input: unknown, now = Date.now()) {
  const body = fields(input, ['id', 'volume_ml', 'observed_at'])
  if (!body || !isUuid(body.id)) return { error: 'Supply an id as a UUID for safe retries.' } as const
  const volume_ml = body.volume_ml
  if (typeof volume_ml !== 'number' || !Number.isInteger(volume_ml) || volume_ml < 0 || volume_ml > 10000) {
    return { error: 'Enter a whole-number volume between 0 and 10,000 mL.' } as const
  }

  let observed_at: string | undefined
  if (body.observed_at !== undefined) {
    const inputTime = body.observed_at
    const match = typeof inputTime === 'string' && inputTime.match(
      /^(\d{4})-(\d\d)-(\d\d)T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/,
    )
    if (!match) return { error: 'Use an ISO 8601 timestamp with a timezone.' } as const
    const year = Number(match[1])
    const month = Number(match[2])
    const day = Number(match[3])
    const time = Date.parse(inputTime as string)
    const maxDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
    if (month < 1 || month > 12 || day < 1 || day > maxDay
      || !Number.isFinite(time) || time < Date.UTC(2000, 0, 1) || time > now + 300000) {
      return { error: 'Choose a valid time from 2000 onward and no more than five minutes ahead.' } as const
    }
    observed_at = new Date(time).toISOString()
  }

  return { value: { id: body.id.toLowerCase(), volume_ml, observed_at } } as const
}
