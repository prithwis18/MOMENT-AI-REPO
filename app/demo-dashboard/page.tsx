import { redirect } from 'next/navigation'
import { DemoDashboardEntry } from '@/components/auth/demo-dashboard-entry'
import { researchIdentity } from '@/lib/supabase/server'

export const metadata = { title: 'Demo Dashboard | MOMENT AI', robots: { index: false, follow: false } }

export default async function DemoDashboardPage() {
  const identity = await researchIdentity()
  if (identity.status === 'signed-in') redirect('/')
  return <main className="account-page"><section className="account-panel">
    <h1>Demo Dashboard</h1>
    {identity.status === 'signed-out' || identity.status === 'expired'
      ? <DemoDashboardEntry/>
      : <p role="alert">Account verification is temporarily unavailable.</p>}
  </section></main>
}
