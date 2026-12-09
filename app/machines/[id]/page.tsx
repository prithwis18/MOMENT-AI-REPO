import { redirect } from 'next/navigation'
import { Shell } from '@/components/layout/shell'
import { MachineSection } from '@/components/machines/machine-section'
import { requireIdentity, uuid } from '@/lib/machines/server'

export default async function Machine({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string; message?: string }> }) {
  const { id } = await params
  const path = '/machines/' + id
  const identity = await requireIdentity(path)
  const query = await searchParams
  if (query.tab === 'reports' && uuid.test(id)) redirect('/reports?unit=' + id)
  return <Shell><MachineSection id={id} path={path} identity={identity} query={query}/></Shell>
}
