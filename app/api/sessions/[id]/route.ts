import { apiError, json, researchApi } from '@/lib/research/api'
import { findSession } from '@/lib/research/queries'
import { isUuid } from '@/lib/research/validation'

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  return researchApi(async client => {
    const { id } = await params
    if (!isUuid(id)) return apiError('Invalid session ID.', 400)
    const item = await findSession(client, id)
    return item ? json({ item }) : apiError('Session not found.', 404)
  })
}
