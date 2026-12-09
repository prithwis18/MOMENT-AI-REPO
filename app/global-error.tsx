'use client'

import ErrorState from '@/components/layout/error-state'

export default function GlobalError(props: { error: Error; retry: () => void }) {
  return <html lang="en"><body><ErrorState {...props}/></body></html>
}
