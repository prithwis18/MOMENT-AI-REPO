'use client'

import Link from 'next/link'
import { useSession } from '@/components/layout/session-context'

export function ResearchPrintLink({ id, page }: { id: string; page: number }) {
  const { units } = useSession()
  return <Link className="research-button" href={'/print/' + id + '?units=' + units + '&page=' + page}>
    Open printable report
  </Link>
}
