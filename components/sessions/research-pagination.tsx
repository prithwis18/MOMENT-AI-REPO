import Link from 'next/link'

export function ResearchPagination({ path, page, next }: { path: string; page: number; next: number | null }) {
  if (page === 1 && !next) return null
  return <nav className="research-links" aria-label="History pages">
    {page > 1 && <Link href={path + '?page=' + (page - 1)}>Newer</Link>}
    <span>Page {page}</span>
    {next && <Link href={path + '?page=' + next}>Older</Link>}
  </nav>
}
