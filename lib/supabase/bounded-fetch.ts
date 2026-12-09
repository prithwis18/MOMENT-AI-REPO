export async function boundedSupabaseFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const timeout = new AbortController()
  const existingSignal = init?.signal ?? (input instanceof Request ? input.signal : undefined)
  const signal = existingSignal ? AbortSignal.any([existingSignal, timeout.signal]) : timeout.signal
  const timer = setTimeout(() => timeout.abort(), 8000)
  try {
    return await fetch(input, { ...init, signal })
  } catch (error) {
    if (timeout.signal.aborted) return new Response(null, { status: 504 })
    throw error
  } finally { clearTimeout(timer) }
}
export async function withinSessionBudget<T>(verify: Promise<T>): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([verify, new Promise<null>(resolve => {
      timer = setTimeout(() => resolve(null), 4500)
    })])
  } finally {
    if (timer) clearTimeout(timer)
  }
}
