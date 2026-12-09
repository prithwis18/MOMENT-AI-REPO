import Link from 'next/link'
import { AccountFields } from '@/components/auth/login-panel'
import { workspaceDestination } from '@/lib/supabase/redirects'

export default async function ForgotPassword({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const params = await searchParams
  const next = workspaceDestination(params.next)
  return <main className="account-page"><section className="account-panel">
    {params.error && <p role="alert">This link has expired. Request a new one.</p>}
    <AccountFields mode="recover" next={next}/>
    <Link href={'/login?mode=login&next=' + encodeURIComponent(next)}>Back to sign in</Link>
  </section></main>
}
