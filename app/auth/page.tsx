import { redirect } from 'next/navigation'
import { workspaceDestination } from '@/lib/supabase/redirects'
export default async function AccountPage({ searchParams }: { searchParams: Promise<{ mode?: string; next?: string; error?: string; signedout?: string }> }) {
  const query = await searchParams
  const url = new URLSearchParams({ next: workspaceDestination(query.next) })
  if (query.signedout === '1') url.set('signedout', '1')
  if (query.error) url.set('error', 'link')
  if (query.mode === 'login' || !query.mode) url.set('mode', 'login')
  const route = query.mode === 'recover' ? '/forgot-password' : query.mode === 'reset' ? '/reset-password' : '/login'
  redirect(route + '?' + url.toString())
}
