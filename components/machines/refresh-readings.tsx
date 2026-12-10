'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useTransition } from 'react'

export function RefreshReadings() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  useEffect(() => {
    if (pending) return
    const refresh = () => {
      if (document.visibilityState === 'visible') startTransition(() => router.refresh())
    }
    const timer = window.setInterval(refresh, 4000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [pending, router, startTransition])
  return null
}
