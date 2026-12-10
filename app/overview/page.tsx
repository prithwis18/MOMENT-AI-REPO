import { Shell } from '@/components/layout/shell'
import { LiveOverview } from '@/components/overview/live-overview'
import { DashboardSkeleton } from '@/components/overview/dashboard-skeleton'
import { Suspense } from 'react'
export default async function Page({ searchParams }: { searchParams: Promise<{ unit?: string }> }) {
  return <Shell><Suspense fallback={<DashboardSkeleton/>}><LiveOverview path="/overview" unit={(await searchParams).unit}/></Suspense></Shell>
}
