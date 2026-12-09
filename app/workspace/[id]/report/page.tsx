import Link from 'next/link'
import { PatientDetails } from '@/components/reports/reports'
import { WorkspaceLayout, WorkspaceMessage } from '@/components/sessions/workspace-layout'
import { ResearchPagination } from '@/components/sessions/research-pagination'
import { ResearchObservations } from '@/components/reports/research-observations'
import { ResearchPrintLink } from '@/components/reports/research-print-link'
import { loadResearchReport, workspaceIdentity } from '@/lib/research/pages'
import { dateTime } from '@/lib/research/format'
import { pageNumber } from '@/lib/research/validation'

export default async function SavedReport({ params, searchParams }: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ page?: string }>
}) {
  const { id } = await params
  const page = pageNumber((await searchParams).page) ?? 1
  const sessionPath = '/workspace/' + encodeURIComponent(id)
  const path = sessionPath + '/report'
  const identity = await workspaceIdentity(path + '?page=' + page)
  if (identity.status !== 'signed-in') return <WorkspaceMessage status={identity.status}/>
  const result = await loadResearchReport(identity.supabase, id, page)
  if (result.status !== 'ready') return <WorkspaceMessage status={result.status}/>
  const { session, readings } = result

  return <WorkspaceLayout>
    <div className="intro"><h1>Research report · {session.research_code}</h1>
      <p className="intro-sub">Created <time dateTime={session.created_at}>{dateTime(session.created_at)}</time> · Example readings</p>
    </div>
    <PatientDetails sessionCode={session.research_code}/>
    <section className="card research-panel">
      <nav className="research-toolbar" aria-label="Report actions">
        <Link className="research-link" href={sessionPath + '?page=' + page}>Back to session</Link>
        <ResearchPrintLink id={session.id} page={page}/>
      </nav>
      <ResearchObservations id={session.id} readings={readings.items}/>
      <ResearchPagination path={path} page={page} next={readings.next_page}/>
    </section>
  </WorkspaceLayout>
}
