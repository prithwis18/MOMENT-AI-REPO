import { offlineStatus, parseIntegrationStatus, unknownStatus } from '@/lib/integration-status'

export async function GET() {
  const endpoint = process.env.MOMENT_INTEGRATION_STATUS_URL
  let status = endpoint ? unknownStatus : offlineStatus
  if (endpoint) {
    try {
      const url = new URL(endpoint)
      if (url.protocol === 'https:' && !url.username && !url.password) {
        const response = await fetch(url, { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(2500) })
        if (response.ok) status = parseIntegrationStatus(await response.json())
      }
    } catch {
      // An unavailable integration cannot confirm an active connection.
    }
  }
  return Response.json(status, { headers: { 'Cache-Control': 'no-store' } })
}
