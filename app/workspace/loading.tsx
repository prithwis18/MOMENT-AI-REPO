import { Shell } from '@/components/layout/shell'

export default function Loading() {
  return <Shell>
    <div className="intro"><h1>Research workspace</h1><p role="status">Loading your workspace…</p></div>
    <div className="research-grid" aria-hidden="true">
      <div className="card workspace-skeleton"><span/><span/><span/></div>
      <div className="card workspace-skeleton"><span/><span/></div>
    </div>
  </Shell>
}
