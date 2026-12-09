import { apiError, json, readJson, researchApi } from '@/lib/research/api'
import { findSession } from '@/lib/research/queries'
import { isUuid, parseSession } from '@/lib/research/validation'

type Context = { params: Promise<{ id: string }> }

export async function GET(_: Request, { params }: Context) {
  return researchApi(async client => {
    const { id } = await params
    if (!isUuid(id)) return apiError('Invalid session ID.', 400)
    const item = await findSession(client, id)
    return item ? json({ item }) : apiError('Session not found.', 404)
  })
}

export async function PATCH(request: Request, { params }: Context) {
  return researchApi(async client => {
    const { id } = await params
    const body = await readJson(request)
    if (!isUuid(id) || !body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length !== 1 || !('research_code' in body)) {
      return apiError('Supply a valid session ID and research code.', 400)
    }
    const parsed = parseSession({ id, research_code: body.research_code })
    if (parsed.error) return apiError(parsed.error, 400)
    const { data, error } = await client.from('research_sessions').update({ research_code: parsed.value.research_code })
      .eq('id', id).select('id,research_code,created_at').maybeSingle()
    if (error) throw error
    return data ? json({ item: data }) : apiError('Session not found or edit unavailable.', 404)
  })
}

export async function DELETE(request: Request, { params }: Context) {
  return researchApi(async client => {
    const { id } = await params
    const body = await readJson(request)
    if (!isUuid(id) || !body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length !== 1 || !('confirm' in body) || body.confirm !== true) {
      return apiError('Supply a valid session ID and confirm deletion.', 400)
    }
    const { data, error } = await client.from('research_sessions').delete().eq('id', id).select('id').maybeSingle()
    if (error) throw error
    return data ? json({ deleted: true }) : apiError('Session not found or deletion unavailable.', 404)
  })
}
