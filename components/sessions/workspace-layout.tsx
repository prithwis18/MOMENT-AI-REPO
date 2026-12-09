import { PendingSubmit } from '@/components/ui/pending-submit'
import Link from 'next/link'
import { Shell } from '@/components/layout/shell'
import { signOut } from '@/app/auth/actions'

export function WorkspaceLayout({ children, signedIn = true }: { children: React.ReactNode; signedIn?: boolean }) {
  return <Shell>
    <nav className="research-toolbar" aria-label="Research workspace">
      <Link className="research-link" href="/workspace">Saved sessions</Link>
      <Link className="research-link" href="/sessions">Demo sessions</Link>
      {signedIn && <Link className="research-link" href="/settings">Preferences</Link>}
      {signedIn && <form action={signOut}><PendingSubmit className="research-link">Sign out</PendingSubmit></form>}
    </nav>
    {children}
  </Shell>
}

export function WorkspaceMessage({ status }: { status: 'unconfigured' | 'unavailable' | 'missing' }) {
  const messages = {
    unconfigured: 'Supabase setup is required to use saved sessions. Follow the setup steps in the project README.',
    unavailable: 'The research workspace is temporarily unavailable. Refresh to try again.',
    missing: 'This session could not be found in your research workspace.',
  }
  return <WorkspaceLayout signedIn={status !== 'unconfigured'}>
    <section className="card research-panel">
      <h1>Research workspace</h1>
      <p role={status === 'unavailable' ? 'alert' : 'status'}>{messages[status]}</p>
      <Link className="research-link" href={status === 'missing' ? '/workspace' : '/'}>
        {status === 'missing' ? 'Back to saved sessions' : 'Explore the public demo'}
      </Link>
    </section>
  </WorkspaceLayout>
}
