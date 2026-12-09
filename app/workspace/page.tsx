import Link from 'next/link'
import { CreateResearchSession } from '@/components/sessions/research-forms'
import { ResearchPagination } from '@/components/sessions/research-pagination'
import { WorkspaceLayout, WorkspaceMessage } from '@/components/sessions/workspace-layout'
import { workspaceIdentity } from '@/lib/research/pages'
import { listSessions } from '@/lib/research/queries'
import { pageNumber } from '@/lib/research/validation'
import { dateTime } from '@/lib/research/format'

export default async function Workspace({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = pageNumber((await searchParams).page) ?? 1
  const identity = await workspaceIdentity(page === 1 ? '/workspace' : '/workspace?page=' + page)
  if (identity.status !== 'signed-in') return <WorkspaceMessage status={identity.status}/>
  const sessions = await listSessions(identity.supabase, page).catch(() => null)
  if (!sessions) return <WorkspaceMessage status="unavailable"/>

  return <WorkspaceLayout>
    <div className="intro"><h1>Research workspace</h1></div>
    <div className="research-grid">
      <section className="card research-panel">
        <h2 className="card-title">Saved sessions</h2>
        {sessions.items.length === 0 && <p>{page === 1 ? 'Create a session to start recording simulated readings.' : 'There are no sessions on this page.'}</p>}
        <ul className="research-list">
          {sessions.items.map(session => <li key={session.id}>
            <Link className="research-link" href={'/workspace/' + session.id}>{session.research_code}</Link>
            <time dateTime={session.created_at}>{dateTime(session.created_at)}</time>
            <Link className="research-link" href={'/workspace/' + session.id + '/report'} aria-label={'Report for ' + session.research_code}>Report</Link>
          </li>)}
        </ul>
        <ResearchPagination path="/workspace" page={page} next={sessions.next_page}/>
      </section>
      <CreateResearchSession/>
    </div>
  </WorkspaceLayout>
}
