import Link from 'next/link'
import { AddResearchReading } from '@/components/sessions/research-forms'
import { ResearchPagination } from '@/components/sessions/research-pagination'
import { WorkspaceLayout, WorkspaceMessage } from '@/components/sessions/workspace-layout'
import { ResearchObservations } from '@/components/reports/research-observations'
import { loadResearchReport, workspaceIdentity } from '@/lib/research/pages'
import { dateTime } from '@/lib/research/format'
import { pageNumber } from '@/lib/research/validation'

export default async function SessionDetails({ params, searchParams }: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ page?: string; created?: string }>
}) {
  const { id } = await params
  const query = await searchParams
  const page = pageNumber(query.page) ?? 1
  const path = '/workspace/' + encodeURIComponent(id)
  const identity = await workspaceIdentity(path + '?page=' + page)
  if (identity.status !== 'signed-in') return <WorkspaceMessage status={identity.status}/>
  const result = await loadResearchReport(identity.supabase, id, page)
  if (result.status !== 'ready') return <WorkspaceMessage status={result.status}/>
  const { session, readings } = result

  return <WorkspaceLayout>
    <div className="intro"><h1>{session.research_code}</h1>
      <p className="intro-sub">Created <time dateTime={session.created_at}>{dateTime(session.created_at)}</time></p>
      {query.created === '1' && <p role="status">Session created.</p>}
    </div>
    <div className="research-grid">
      <section className="card research-panel">
        <div className="research-toolbar">
          <h2 className="card-title">Simulated volume</h2>
          <Link className="research-link" href={path + '/report?page=' + page}>Open report</Link>
        </div>
        <ResearchObservations id={session.id} readings={readings.items}/>
        <ResearchPagination path={path} page={page} next={readings.next_page}/>
      </section>
      <AddResearchReading sessionId={session.id}/>
    </div>
  </WorkspaceLayout>
}
