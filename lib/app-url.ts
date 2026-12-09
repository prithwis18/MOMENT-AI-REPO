type ForwardedHeaders = Pick<Headers, 'get'>

export function resolveAppBaseUrl(env: NodeJS.ProcessEnv = process.env, headers?: ForwardedHeaders): string | null {
  const configured = httpOrigin(env.APP_BASE_URL)
  if (configured) return configured
  const hosted = env.VERCEL_PROJECT_PRODUCTION_URL?.trim()
  const production = hosted && httpOrigin('https://' + hosted)
  if (production) return production

  if (env.NODE_ENV === 'development') return 'http://localhost:3000'
  if (env.NODE_ENV !== 'production' || (env.APP_TRUST_PROXY !== '1' && env.VERCEL !== '1')) return null

  const host = headers?.get('x-forwarded-host')
  const protocol = headers?.get('x-forwarded-proto')
  if (!host || !/^(?:[a-z0-9.-]+|\[[0-9a-f:.]+\])(?::[0-9]+)?$/i.test(host)) return null
  if (protocol !== 'https' && protocol !== 'http') return null
  return httpOrigin(protocol + '://' + host)
}

function httpOrigin(value?: string): string | null {
  if (!value || !/^https?:\/\/[^/?#\\\s]+\/?$/i.test(value.trim())) return null
  try {
    const url = new URL(value.trim())
    return url.username || url.password ? null : url.origin
  } catch {
    return null
  }
}

export function isLocalAppUrl(origin: string): boolean {
  const host = new URL(origin).hostname.toLowerCase().replace(/\.$/, '')
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) return true
  if (host.startsWith('[')) {
    const address = host.slice(1, -1)
    if (address === '::' || address === '::1' || /^(?:f[cd]|fe[89ab])/.test(address)) return true
    const mapped = /^::ffff:([a-f0-9]{1,4}):[a-f0-9]{1,4}$/.exec(address)
    if (!mapped) return false
    const prefix = Number.parseInt(mapped[1], 16)
    return isLocalIpv4(prefix >> 8, prefix & 255)
  }
  const ipv4 = /^(\d+)\.(\d+)\.\d+\.\d+$/.exec(host)
  return !!ipv4 && isLocalIpv4(Number(ipv4[1]), Number(ipv4[2]))
}

function isLocalIpv4(a: number, b: number) {
  return a === 0 || a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 169 && b === 254) || (a === 100 && b >= 64 && b <= 127)
}
