import { researchIdentity } from '@/lib/supabase/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { ResearchWriteLimit } from './write-errors'

export function json(data: object, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export function apiError(error: string, status: number) {
  return json({ error }, status)
}

export async function researchApi(operation: (client: SupabaseClient) => Promise<Response>) {
  try {
    const identity = await researchIdentity()
    if (identity.status === 'unconfigured') return apiError('Supabase setup is required.', 503)
    if (identity.status === 'unavailable') return apiError('Sign-in verification is temporarily unavailable.', 503)
    if (identity.status === 'expired') return apiError('Your session expired. Sign in again to continue.', 401)
    if (identity.status === 'signed-out') return apiError('Sign in to access your research workspace.', 401)
    return await operation(identity.supabase)
  } catch (error) {
    if (error instanceof ResearchWriteLimit) {
      return Response.json({ error: 'Too many changes. Wait a minute and try again.' }, {
        status: 429,
        headers: { 'Cache-Control': 'private, no-store', 'Retry-After': '60' },
      })
    }
    console.warn('[moment] Research data request failed')
    return apiError('The research database could not complete this request. Try again.', 503)
  }
}

export async function readJson(request: Request): Promise<unknown> {
  // JSON content-type avoids cross-site HTML form submissions with session cookies.
  if (!/^application\/json\s*(?:;|$)/i.test(request.headers.get('content-type') ?? '')) return null
  const origin = request.headers.get('origin')
  if (request.headers.get('sec-fetch-site') === 'cross-site' || (origin && origin !== new URL(request.url).origin)) return null
  try {
    const reader = request.body?.getReader()
    if (!reader) return null
    const decoder = new TextDecoder('utf-8', { fatal: true })
    let size = 0
    let text = ''
    while (true) {
      const next = await reader.read()
      if (next.done) break
      size += next.value.byteLength
      if (size > 4096) {
        await reader.cancel()
        return null
      }
      text += decoder.decode(next.value, { stream: true })
    }
    return JSON.parse(text + decoder.decode())
  } catch {
    return null
  }
}
