import Link from 'next/link'
import { Shell } from '@/components/layout/shell'
import { Reports } from '@/components/reports/reports'
import { ReportForm } from '@/components/reports/machine-report-form'
import { accountProfile, displayTime, requireIdentity, uuid } from '@/lib/machines/server'

export default async function Page({ searchParams }: { searchParams: Promise<{ session?: string; unit?: string; message?: string }> }) {
  const identity = await requireIdentity('/reports')
  const { session, unit, message } = await searchParams
  const { supabase } = identity
  const [machines, profile] = await Promise.all([
    supabase.from('machines').select('id,name,serial').order('created_at').order('id').limit(100),
    accountProfile(identity),
  ])
  const machine = unit && uuid.test(unit) ? machines.data?.find(item => item.id === unit) : machines.data?.[0]
  const reports = machine ? await supabase.from('machine_reports').select('id,title,summary,created_at')
    .eq('machine_id', machine.id).order('created_at', { ascending: false }).limit(100) : null
  const writable = profile && !profile.is_demo
  return <Shell><Reports key={typeof session === 'string' ? session : 'default'} initialId={typeof session === 'string' ? session : undefined}/>
    <div className="dashboard">
      <section className="card machine-stack"><h2 className="card-title">Saved machine reports</h2>
        {machines.error || reports?.error ? <p role="alert">Saved reports are unavailable.</p> : <>
          {(machines.data?.length ?? 0) > 1 && <nav className="machine-links" aria-label="Report machine">
            {machines.data?.map(item => <Link key={item.id} className="research-link" aria-current={item.id === machine?.id ? 'page' : undefined}
              href={'/reports?unit=' + item.id}>{item.serial}</Link>)}
          </nav>}
          {!reports?.data?.length && <p>No saved reports for this machine.</p>}
          {message && <p role="status">{message === 'saved' ? 'Report saved.' : 'The report could not be saved.'}</p>}
          {machine && reports?.data?.map(item => <article key={item.id} className="machine-card">
            <Link className="research-link" href={'/machines/' + machine.id + '/reports/' + item.id}>{profile?.is_demo && item.title === 'Synthetic simulation report' ? 'Sample machine report' : item.title}</Link>
            <p>{displayTime(item.created_at)}</p>
            {writable && <details><summary>Edit report</summary><ReportForm id={machine.id} item={item}/></details>}
          </article>)}
          {machine && writable && <details><summary>Add report</summary><ReportForm id={machine.id}/></details>}
        </>}
      </section>
    </div>
  </Shell>
}
