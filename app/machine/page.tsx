import { notFound, redirect } from 'next/navigation'
import { Shell } from '@/components/layout/shell'
import { MachineSection, machineFields } from '@/components/machines/machine-section'
import { requireIdentity, uuid } from '@/lib/machines/server'

export default async function MachinePage({ searchParams }: { searchParams: Promise<{ unit?: string; tab?: string; message?: string }> }) {
  const identity = await requireIdentity('/machine')
  const query = await searchParams
  if (query.unit && !uuid.test(query.unit)) notFound()
  if (query.tab === 'reports') redirect(query.unit ? '/reports?unit=' + query.unit : '/reports')
  const selection = identity.supabase.from('machines').select(machineFields)
  const result = query.unit ? await selection.eq('id', query.unit).maybeSingle()
    : await selection.order('created_at').order('id').limit(1).maybeSingle()
  if (query.unit && !result.data && !result.error) notFound()
  return <Shell>{result.data
    ? <MachineSection id={result.data.id} path={'/machine?unit=' + result.data.id} identity={identity} selectedMachine={result.data} query={query} standalone/>
    : <section className="card"><h1 className="card-title">Machine</h1><p className="chart-subtitle">{result.error ? 'The machine could not be loaded.' : 'No machine is assigned to this account.'}</p></section>}
  </Shell>
}
