'use client'

import { useLinkStatus } from 'next/link'

export function NavigationHint() {
  const { pending } = useLinkStatus()
  return pending ? <span className="navigation-hint" aria-label="Loading"/> : null
}
