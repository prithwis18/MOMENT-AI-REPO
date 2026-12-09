import { Shell } from '@/components/layout/shell'
import { LiveOverview } from '@/components/overview/live-overview'

export default async function Home({ searchParams }: { searchParams: Promise<{ unit?: string }> }) {
  return <Shell><LiveOverview path="/" unit={(await searchParams).unit}/></Shell>
}
