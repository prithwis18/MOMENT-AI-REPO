'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { offlineStatus, unknownStatus, type IntegrationStatus } from '@/lib/integration-status'

const StatusContext = createContext(offlineStatus)

export function SystemStatusProvider({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const [status, setStatus] = useState(enabled ? unknownStatus : offlineStatus)
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout>
    async function refresh() {
      try {
        const response = await fetch('/api/system-status', { signal: controller.signal })
        if (!response.ok) throw new Error('Status unavailable')
        const next: IntegrationStatus = await response.json()
        if (!controller.signal.aborted) setStatus(next)
      } catch {
        if (!controller.signal.aborted) setStatus(unknownStatus)
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(refresh, 10000)
      }
    }
    void refresh()
    return () => { controller.abort(); clearTimeout(timer) }
  }, [enabled])
  return <StatusContext.Provider value={status}>{children}</StatusContext.Provider>
}

export function useSystemStatus() {
  return useContext(StatusContext)
}

export function SystemStatusIndicator() {
  const status = useSystemStatus()
  const active = status.hardware === 'connected'
  const label = active ? 'ESP32 connected' : status.hardware === 'reconnecting' ? 'ESP32 reconnecting' :
    status.available ? 'ESP32 offline' : 'Status unavailable'
  return <Link href="/about#system-status" className="system-status" data-connected={active}
    aria-label={'System status: ' + label}><i aria-hidden="true"/>{label}</Link>
}
