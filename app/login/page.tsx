import { LoginPanel } from '@/components/auth/login-panel'
import { workspaceDestination } from '@/lib/supabase/redirects'

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; mode?: string; error?: string; signedout?: string }> }) {
  const params = await searchParams
  return <LoginPanel next={workspaceDestination(params.next)} signIn={params.mode !== 'signup'} message={params.error === 'expired' ? 'Your session expired. Sign in again to continue.' : params.error ? 'The account request could not be completed.' : params.signedout ? 'You have signed out.' : undefined}/>
}
