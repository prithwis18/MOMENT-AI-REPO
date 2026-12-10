export function DashboardSkeleton() {
  return <><div className="intro"><p>Bench monitoring</p><h1>Overview</h1></div>
    <section className="card machine-stack" aria-busy="true"><p role="status">Loading device feed…</p>
      <div className="workspace-skeleton" aria-hidden="true"><span/><span/></div></section>
  </>
}
