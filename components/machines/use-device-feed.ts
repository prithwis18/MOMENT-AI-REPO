'use client'

import { useEffect, useRef, useState } from 'react'
import { feedStatus, LIVE_FRESH_MS, LIVE_OFFLINE_MS, LIVE_POLL_INTERVAL_MS, mergeReadings, receiptTime, type FeedSnapshot } from '@/lib/integrations/live-feed'

export function useDeviceFeed({ machineId, initial, patientId, enabled = true, limit = 50 }: {
  machineId: string; initial: FeedSnapshot; patientId?: string; enabled?: boolean; limit?: number
}) {
  const [feed, setFeed] = useState(initial)
  const [interrupted, setInterrupted] = useState(false)
  const [denied, setDenied] = useState(false)
  const [now, setNow] = useState(initial.serverTime)
  const clockOffset = useRef(0)
  const cursor = useRef(initial.readings[0]?.recorded_at)
  const latest = feed.readings[0]

  useEffect(() => {
    if (!enabled || initial.endedAt) return
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout>
    let running = false
    let stopped = false
    async function poll() {
      if (running || stopped || controller.signal.aborted) return
      clearTimeout(timer)
      running = true
      const started = Date.now()
      try {
        const query = new URLSearchParams()
        if (cursor.current) query.set('since', cursor.current)
        if (patientId) query.set('patient', patientId)
        const response = await fetch('/api/machines/' + machineId + '/feed?' + query, {
          cache: 'no-store', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(4500)]),
        })
        if (controller.signal.aborted) return
        if (response.status === 401 || response.status === 404) {
          stopped = true
          setDenied(true)
          setFeed({ readings: [], verifiedAt: null, serverTime: Date.now() })
          return
        }
        if (!response.ok) throw new Error('Feed unavailable')
        const next: FeedSnapshot = await response.json()
        if (controller.signal.aborted) return
        clockOffset.current = next.serverTime - Date.now()
        if (!cursor.current || next.readings[0]?.recorded_at > cursor.current) setNow(next.serverTime)
        setInterrupted(false)
        if (next.endedAt) stopped = true
        if (next.readings[0] && (!cursor.current || next.readings[0].recorded_at > cursor.current)) cursor.current = next.readings[0].recorded_at
        setFeed(previous => {
          const readings = mergeReadings(previous.readings, next.readings, limit)
          return readings === previous.readings && previous.verifiedAt === next.verifiedAt &&
            previous.endedAt === next.endedAt ? previous : { ...next, readings }
        })
      } catch {
        if (!controller.signal.aborted) {
          setInterrupted(true)
          setNow(Date.now() + clockOffset.current)
        }
      } finally {
        running = false
        if (!stopped && !controller.signal.aborted) {
          timer = setTimeout(poll, Math.max(0, LIVE_POLL_INTERVAL_MS - (Date.now() - started)))
        }
      }
    }
    const wake = () => { if (!document.hidden) void poll() }
    const disconnect = () => { setInterrupted(true); setNow(Date.now() + clockOffset.current) }
    timer = setTimeout(poll, Math.max(0, LIVE_POLL_INTERVAL_MS - (Date.now() - initial.serverTime)))
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('online', wake)
    window.addEventListener('offline', disconnect)
    return () => {
      controller.abort()
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', wake)
      window.removeEventListener('online', wake)
      window.removeEventListener('offline', disconnect)
    }
  }, [enabled, initial.endedAt, initial.serverTime, limit, machineId, patientId])

  useEffect(() => {
    if (!enabled || !latest) return
    const receipt = receiptTime(latest)
    const updateAge = () => setNow(Date.now() + clockOffset.current)
    const fresh = setTimeout(updateAge, Math.max(0, receipt + LIVE_FRESH_MS + 1 - (Date.now() + clockOffset.current)))
    const offline = setTimeout(updateAge, Math.max(0, receipt + LIVE_OFFLINE_MS + 1 - (Date.now() + clockOffset.current)))
    return () => { clearTimeout(fresh); clearTimeout(offline) }
  }, [enabled, latest])

  return { readings: feed.readings, status: feedStatus(latest, feed.verifiedAt, now, interrupted), denied, now, endedAt: feed.endedAt }
}
