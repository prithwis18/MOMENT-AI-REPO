import { notFound, redirect } from 'next/navigation'
import { Shell } from '@/components/layout/shell'
import { MachineSection, machineFields } from '@/components/machines/machine-section'
import { accountProfile, requireIdentity, uuid } from '@/lib/machines/server'
import { Fields, MachineMessage } from '@/components/machines/forms'
import { SubmitButton } from '@/components/machines/submit-button'
import { machineAction } from '@/app/machines/actions'
import { demoMachineSerial } from '@/lib/machines/qr'

export default async function MachinePage({ searchParams }: { searchParams: Promise<{ unit?: string; tab?: string; message?: string }> }) {
  const identity = await requireIdentity('/machine')
  const profile = await accountProfile(identity)
  const query = await searchParams
  if (query.unit && !uuid.test(query.unit)) notFound()
  if (query.tab === 'reports') redirect(query.unit ? '/reports?unit=' + query.unit : '/reports')
  const selection = identity.supabase.from('machines').select(machineFields).neq('serial', demoMachineSerial)
  const result = query.unit ? await selection.eq('id', query.unit).maybeSingle()
    : await selection.order('connection_verified_at', { ascending: false, nullsFirst: false }).order('created_at').order('id').limit(1).maybeSingle()
  if (query.unit && !result.data && !result.error) notFound()
  return <Shell>{profile && !profile.is_demo && <section className="card machine-stack">
    <details><summary>Register ESP32 machine</summary>
      <form className="machine-form" action={machineAction}>
        <Fields operation="create" tab="settings"/>
        <label>Machine name<input name="name" required maxLength={80}/></label>
        <label>Serial number<input name="serial" required maxLength={64}/></label>
        <label>Location<input name="location" maxLength={120}/></label>
        <SubmitButton>Register machine</SubmitButton>
      </form>
    </details>
    {!query.unit && <MachineMessage message={query.message}/>}
  </section>}{result.data
    ? <MachineSection id={result.data.id} path={'/machine?unit=' + result.data.id} identity={identity} selectedMachine={result.data} query={query} standalone/>
    : <section className="card"><h1 className="card-title">Machine</h1><p className="chart-subtitle">{result.error ? 'The machine could not be loaded.' : 'No machine is assigned to this account.'}</p></section>}
  </Shell>
}
