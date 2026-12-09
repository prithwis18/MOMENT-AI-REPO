import { AccountFields } from '@/components/auth/login-panel'
import { workspaceDestination } from '@/lib/supabase/redirects'

export default async function ResetPassword({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return <main className="account-page"><section className="account-panel"><AccountFields mode="reset" next={workspaceDestination((await searchParams).next)}/></section></main>
}
