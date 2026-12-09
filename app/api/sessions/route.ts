import { apiError, json, readJson, researchApi } from '@/lib/research/api'
import { createSession, listSessions } from '@/lib/research/queries'
import { pageNumber, parseSession } from '@/lib/research/validation'

export async function GET(request: Request) {
  return researchApi(async client => {
    const page = pageNumber(new URL(request.url).searchParams.get('page'))
    if (!page) return apiError('Use a positive page number.', 400)
    return json(await listSessions(client, page))
  })
}

export async function POST(request: Request) {
  return researchApi(async client => {
    const input = parseSession(await readJson(request))
    if (input.error) return apiError(input.error, 400)
    const result = await createSession(client, input.value)
    if (!result) return apiError('This submission ID is already in use.', 409)
    return json({ item: result.item }, result.created ? 201 : 200)
  })
}
