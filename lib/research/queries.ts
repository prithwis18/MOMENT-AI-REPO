import type { SupabaseClient } from '@supabase/supabase-js'
import { READING_PAGE_SIZE, SESSION_PAGE_SIZE } from './validation'
import { throwWriteError } from './write-errors'

export type ResearchSession = {
  id: string
  research_code: string
  created_at: string
}

export type ResearchReading = {
  id: string
  session_id: string
  observed_at: string
  recorded_at: string
  volume_ml: number
  source: 'simulated'
}

const SESSION_FIELDS = 'id,research_code,created_at'
const READING_FIELDS = 'id,session_id,observed_at,recorded_at,volume_ml,source'

export async function listSessions(client: SupabaseClient, page: number) {
  const offset = (page - 1) * SESSION_PAGE_SIZE
  const { data, error } = await client.from('research_sessions').select(SESSION_FIELDS)
    .order('created_at', { ascending: false }).order('id', { ascending: false })
    .range(offset, offset + SESSION_PAGE_SIZE)
    .returns<ResearchSession[]>()
  if (error) throw new Error('Session list unavailable')
  return { items: data.slice(0, SESSION_PAGE_SIZE), next_page: data.length > SESSION_PAGE_SIZE ? page + 1 : null }
}

export async function findSession(client: SupabaseClient, id: string) {
  const { data, error } = await client.from('research_sessions').select(SESSION_FIELDS)
    .eq('id', id).maybeSingle<ResearchSession>()
  if (error) throw new Error('Session unavailable')
  return data
}

export async function listReadings(client: SupabaseClient, sessionId: string, page: number) {
  const offset = (page - 1) * READING_PAGE_SIZE
  const { data, error } = await client.from('research_readings').select(READING_FIELDS)
    .eq('session_id', sessionId).order('observed_at', { ascending: false }).order('id', { ascending: false })
    .range(offset, offset + READING_PAGE_SIZE)
    .returns<ResearchReading[]>()
  if (error) throw new Error('Readings unavailable')
  return { items: data.slice(0, READING_PAGE_SIZE), next_page: data.length > READING_PAGE_SIZE ? page + 1 : null }
}

export async function createSession(client: SupabaseClient, input: Pick<ResearchSession, 'id' | 'research_code'>) {
  const { data, error } = await client.from('research_sessions').insert(input).select(SESSION_FIELDS).single<ResearchSession>()
  if (!error) return { item: data, created: true }
  if (error.code !== '23505') throwWriteError(error.code, 'Session write failed')
  const existing = await findSession(client, input.id)
  return existing?.research_code === input.research_code ? { item: existing, created: false } : null
}

export async function addReading(client: SupabaseClient, sessionId: string, input: {
  id: string; volume_ml: number; observed_at?: string
}) {
  const { data, error } = await client.from('research_readings').insert({ ...input, session_id: sessionId })
    .select(READING_FIELDS).single<ResearchReading>()
  if (!error) return { item: data, created: true }
  if (error.code !== '23505') throwWriteError(error.code, 'Reading write failed')
  const existing = await client.from('research_readings').select(READING_FIELDS)
    .eq('session_id', sessionId).eq('id', input.id).maybeSingle<ResearchReading>()
  if (existing.error) throw new Error('Reading lookup failed')
  const row = existing.data
  if (row?.volume_ml !== input.volume_ml) return null
  if (input.observed_at && Date.parse(row.observed_at) !== Date.parse(input.observed_at)) return null
  return { item: row, created: false }
}
