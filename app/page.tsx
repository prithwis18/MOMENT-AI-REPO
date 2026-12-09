import { Shell } from '@/components/layout/shell'
import { Overview } from '@/components/overview/overview'
import { requireIdentity } from '@/lib/machines/server'

export default async function Home() {
  await requireIdentity('/')
  return <Shell><Overview/></Shell>
}
