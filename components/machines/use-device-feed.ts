'use client'

import { useEffect, useRef, useState } from 'react'
import { feedStatus, LIVE_FRESH_MS, LIVE_OFFLINE_MS, LIVE_POLL_INTERVAL_MS, mergeReadings, readingIsFresh, receiptTime, type FeedSnapshot } from '@/lib/integrations/live-feed'

export function useDeviceFeed({ machineId, initial, patientId, enabled = true, limit = 50 }: {
  machineId: string; initial: FeedSnapshot; patientId?: string; enabled?: boolean; limit?: number
}) {
  const [feed, setFeed] = useState(initial)
  const [interrupted, setInterrupted] = useState(false)
  const [denied, setDenied] = useState(false)
  const [now, setNow] = useState(initial.serverTime)
  const clock = useRef<{ server: number; tick: number } | null>(null)
  const cursor = useRef(initial.readings[0]?.recorded_at)
  const verifiedAt = feed.verifiedAt
  const sample = feed.readings[0]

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
        clock.current = { server: next.serverTime, tick: performance.now() }
        setNow(next.serverTime)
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
          setNow(currentServerTime(clock.current))
        }
      } finally {
        running = false
        if (!stopped && !controller.signal.aborted) {
          timer = setTimeout(poll, Math.max(0, LIVE_POLL_INTERVAL_MS - (Date.now() - started)))
        }
      }
    }
    const wake = () => { if (!document.hidden) void poll() }
    const disconnect = () => { setInterrupted(true); setNow(currentServerTime(clock.current)) }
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
    if (!enabled) return
    const receipt = Date.parse(verifiedAt ?? '')
    const updateAge = () => setNow(currentServerTime(clock.current))
    const time = currentServerTime(clock.current)
    const deadlines = [receipt + LIVE_FRESH_MS, receipt + LIVE_OFFLINE_MS, sample ? receiptTime(sample) + LIVE_FRESH_MS : NaN]
    const timers = deadlines.filter(deadline => deadline > time).map(deadline => setTimeout(updateAge, deadline + 1 - time))
    return () => timers.forEach(clearTimeout)
  }, [enabled, sample, verifiedAt])

  return { readings: feed.readings, status: feedStatus(verifiedAt, now, interrupted),
    stale: !sample || !readingIsFresh(sample, now), feedUnavailable: interrupted,
    lastReceipt: verifiedAt, denied, now, endedAt: feed.endedAt }
}

function currentServerTime(clock: { server: number; tick: number } | null) {
  return clock ? clock.server + (performance.now() - clock.tick) : Date.now()
}
