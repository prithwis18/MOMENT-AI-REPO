import { Shell } from '@/components/layout/shell'
import { LiveOverview } from '@/components/overview/live-overview'
export default async function Page({ searchParams }: { searchParams: Promise<{ unit?: string }> }) {
  return <Shell><LiveOverview path="/overview" unit={(await searchParams).unit}/></Shell>
}
