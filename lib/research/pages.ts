import { redirect } from 'next/navigation'
import { researchIdentity } from '@/lib/supabase/server'
import { loginLink } from '@/lib/supabase/redirects'
import { findSession, listReadings } from './queries'
import { isUuid } from './validation'
import type { SupabaseClient } from '@supabase/supabase-js'

export async function workspaceIdentity(path: string) {
  const identity = await researchIdentity()
  if (identity.status === 'expired') redirect(loginLink(path, true))
  if (identity.status === 'signed-out') redirect(loginLink(path))
  return identity
}

export async function loadResearchReport(client: SupabaseClient, id: string, page: number) {
  if (!isUuid(id)) return { status: 'missing' } as const
  try {
    const session = await findSession(client, id)
    if (!session) return { status: 'missing' } as const
    const readings = await listReadings(client, session.id, page)
    return { status: 'ready', session, readings } as const
  } catch {
    return { status: 'unavailable' } as const
  }
}
