import { apiError, json, readJson, researchApi } from '@/lib/research/api'
import { addReading, findSession, listReadings } from '@/lib/research/queries'
import { isUuid, pageNumber, parseReading } from '@/lib/research/validation'

type Context = { params: Promise<{ id: string }> }

export async function GET(request: Request, { params }: Context) {
  return researchApi(async client => {
    const { id } = await params
    if (!isUuid(id)) return apiError('Invalid session ID.', 400)
    const page = pageNumber(new URL(request.url).searchParams.get('page'))
    if (!page) return apiError('Use a positive page number.', 400)
    if (!await findSession(client, id)) return apiError('Session not found.', 404)
    return json(await listReadings(client, id, page))
  })
}

export async function POST(request: Request, { params }: Context) {
  return researchApi(async client => {
    const { id } = await params
    if (!isUuid(id)) return apiError('Invalid session ID.', 400)
    if (!await findSession(client, id)) return apiError('Session not found.', 404)
    const input = parseReading(await readJson(request))
    if (input.error) return apiError(input.error, 400)
    const result = await addReading(client, id.toLowerCase(), input.value)
    if (!result) return apiError('This submission ID is already in use.', 409)
    return json({ item: result.item }, result.created ? 201 : 200)
  })
}
