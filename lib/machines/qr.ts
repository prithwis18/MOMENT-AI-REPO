import { resolveAppBaseUrl } from '@/lib/app-url'

export function scanUrl(code: string, incoming: Pick<Headers, 'get'>): string | null {
  const base = resolveAppBaseUrl(process.env, incoming)
  return base && /^[a-f0-9]{32}$/.test(code) ? new URL('/m/' + code, base).href : null
}
