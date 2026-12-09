import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { sessionStatusLabel } from '@/components/sessions/status-chip'
import { sessions } from '@/data/demo'
import Image from 'next/image'
import { SessionChart } from '@/components/sessions/session-chart'
import { PrintButton } from './print-button'
import Link from 'next/link'
import { ResearchObservations } from '@/components/reports/research-observations'
import { loadResearchReport, workspaceIdentity } from '@/lib/research/pages'
import { dateTime } from '@/lib/research/format'
import { isUuid, pageNumber } from '@/lib/research/validation'

export async function generateMetadata({ params }: { params: Promise<{ session: string }> }): Promise<Metadata> {
  const { session } = await params
  return { title: isUuid(session) ? 'Research report | MOMENT AI' : `${session} report | MOMENT AI`, robots: { index: false } }
}

function PrintHeader({ print = true }: { print?: boolean }) {
  return <header className="print-header">
    <div className="brand"><Image src="/brand/moment-logo.webp" alt="" width={325} height={540} unoptimized className="print-brand-logo"/><span className="wordmark">MOMENT <span className="brand-accent">AI</span></span></div>
    {print && <PrintButton/>}
  </header>
}

async function PrivateReport({ id, units, page }: { id: string; units: 'mL' | 'L'; page: number }) {
  const identity = await workspaceIdentity('/print/' + id + '?units=' + units + '&page=' + page)
  const result = identity.status === 'signed-in' ? await loadResearchReport(identity.supabase, id, page) : identity
  if (result.status !== 'ready') {
    const message = result.status === 'missing' ? 'This session is unavailable in your research workspace.'
      : result.status === 'unconfigured' ? 'Supabase setup is required to open saved reports.'
        : 'The research report is temporarily unavailable. Refresh to try again.'
    return <main className="print-page"><PrintHeader print={false}/><h1>Research report</h1><p role="status">{message}</p>
      <Link className="research-link" href="/workspace">Back to saved sessions</Link>
    </main>
  }

  return <main className="print-page">
    <PrintHeader/>
    <p className="print-provenance">Example readings. Research use only.</p>
    <h1>Research report · {result.session.research_code}</h1>
    <p>Session created <time dateTime={result.session.created_at}>{dateTime(result.session.created_at)}</time></p>
    <section className="print-chart">
      <h2>Volume ({units}) · History page {page}</h2>
      <ResearchObservations id={id} readings={result.readings.items} printableUnits={units}/>
    </section>
    <Link className="research-link screen-only" href={'/workspace/' + id + '/report?page=' + page}>Back to report</Link>
  </main>
}

export default async function PrintReport({ params, searchParams }: { params: Promise<{ session: string }>; searchParams: Promise<{ units?: string; page?: string }> }) {
  const { session: id } = await params
  const query = await searchParams
  const units = query.units === 'L' ? 'L' : 'mL'
  if (isUuid(id)) return <PrivateReport id={id} units={units} page={pageNumber(query.page) ?? 1}/>
  const formatVolume = (value: number) => units === 'L' ? (value / 1000).toFixed(3) : String(value)
  const session = sessions.find(item => item.id === id)
  if (!session) notFound()
  const facts = [
    { label: 'Date', value: session.date }, { label: 'Started', value: session.started },
    { label: 'Duration', value: `${session.duration} hr` }, { label: 'Peak', value: `${formatVolume(session.peak)} ${units}` },
    { label: 'Channels', value: String(session.channels) }, { label: 'Status', value: sessionStatusLabel(session.status) },
  ]
  return <main className="print-page">
    <PrintHeader/>
    <p className="print-provenance">Example readings. Research use only.</p>
    <h1>Session report · {session.id}</h1>
    <section className="print-chart"><h2>Volume ({units})</h2><SessionChart id={`print-${session.id}`} values={session.curve} startLabel={session.started} endLabel={session.status === 'Simulating' ? 'Latest sample' : 'End'} units={units} printable label={`${session.id} example volume over the session, peak ${formatVolume(session.peak)} ${units}`}/></section>
    <dl className="print-facts">{facts.map(fact => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}</dl>
  </main>
}
