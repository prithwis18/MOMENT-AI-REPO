import { Shell } from '@/components/layout/shell'
import { Reports } from '@/components/reports/reports'
import { requireIdentity } from '@/lib/machines/server'

export default async function Page({ searchParams }: { searchParams: Promise<{ session?: string | string[] }> }) {
  await requireIdentity('/reports')
  const { session } = await searchParams
  return <Shell><Reports key={typeof session === 'string' ? session : 'default'} initialId={typeof session === 'string' ? session : undefined}/></Shell>
}
