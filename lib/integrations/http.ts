import type { IntegrationErrorCode } from './contracts'

export const privateHeaders = { 'Cache-Control': 'private, no-store' }

export function integrationError(status: number, code: IntegrationErrorCode, message: string) {
  return Response.json({ error: { code, message } }, {
    status, headers: status === 429 ? { ...privateHeaders, 'Retry-After': '60' } : privateHeaders,
  })
}

export async function limitedIntegrationJson(request: Request): Promise<{ status: 'valid'; value: unknown } | { status: 'invalid' | 'oversized' }> {
  if (!/^application\/json\s*(?:;|$)/i.test(request.headers.get('content-type') ?? '')) return { status: 'invalid' }
  if (Number(request.headers.get('content-length')) > 1024) return { status: 'oversized' }
  const reader = request.body?.getReader()
  if (!reader) return { status: 'invalid' }
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let size = 0
  let text = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > 1024) {
        void reader.cancel().catch(() => {})
        return { status: 'oversized' }
      }
      text += decoder.decode(value, { stream: true })
    }
    return { status: 'valid', value: JSON.parse(text + decoder.decode()) }
  } catch { return { status: 'invalid' } } finally { reader.releaseLock() }
}
