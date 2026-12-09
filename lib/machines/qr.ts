import { resolveAppBaseUrl } from '@/lib/app-url'

export function scanUrl(code: string, incoming: Pick<Headers, 'get'>): string | null {
  const base = resolveAppBaseUrl(process.env, incoming)
  return base && /^[a-f0-9]{32}$/.test(code) ? new URL('/m/' + code, base).href : null
}

export const demoMachineSerial = 'DEMO-SYNTHETIC-001'
export const demoDashboardPath = '/demo-dashboard'

export function demoDashboardUrl(incoming: Pick<Headers, 'get'>): string | null {
  const origin = resolveAppBaseUrl(process.env, incoming)
  return origin ? new URL(demoDashboardPath, origin).href : null
}
