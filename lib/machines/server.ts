import { redirect } from 'next/navigation'
import { researchIdentity } from '@/lib/supabase/server'
import { loginLink } from '@/lib/supabase/redirects'

export const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function requireIdentity(path: string) {
  const identity = await researchIdentity()
  if (identity.status === 'expired') redirect(loginLink(path, true))
  if (identity.status === 'signed-out') redirect(loginLink(path))
  if (identity.status !== 'signed-in') {
    console.warn('[moment] Protected machine request: ' + identity.status)
    throw new Error('Machine access is temporarily unavailable.')
  }
  return identity
}

export async function accountProfile(identity: Awaited<ReturnType<typeof requireIdentity>>) {
  const { data } = await identity.supabase.from('profiles').select('display_name,is_demo,created_at').eq('id', identity.id).maybeSingle()
  return data
}

export function textField(form: FormData, key: string, max: number) {
  const value = String(form.get(key) ?? '').trim()
  return value.length <= max ? value : ''
}

export function displayTime(value: string | null | undefined) {
  return value ? new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'medium', timeZone: 'Asia/Kolkata' }).format(new Date(value)) + ' IST' : '—'
}
