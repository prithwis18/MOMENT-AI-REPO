import { Shell } from '@/components/layout/shell'
import { MachineSection } from '@/components/machines/machine-section'
import { requireIdentity } from '@/lib/machines/server'

export default async function Machine({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string; message?: string }> }) {
  const { id } = await params
  const path = '/machines/' + id
  const identity = await requireIdentity(path)
  return <Shell><MachineSection id={id} path={path} identity={identity} query={await searchParams}/></Shell>
}
