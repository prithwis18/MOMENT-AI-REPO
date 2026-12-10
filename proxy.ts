import { boundedSupabaseFetch, withinSessionBudget } from '@/lib/supabase/bounded-fetch'
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { resolveAppBaseUrl } from '@/lib/app-url'
import { supabaseConfig } from '@/lib/supabase/config'
import { authCookieNeedsRefresh } from '@/lib/supabase/refresh-hint'

export async function proxy(request: NextRequest) {
  const config = supabaseConfig()
  const pendingCookies: Parameters<NextResponse['cookies']['set']>[] = []
  let acceptingCookies = true
  let diagnostics: 'expired' | 'unavailable' | undefined
  const pathname = request.nextUrl.pathname
  if (request.method === 'POST' && !pathname.startsWith('/api/')) {
    const origin = request.headers.get('origin')
    const trustedProxy = process.env.APP_TRUST_PROXY === '1' || process.env.VERCEL === '1'
    const proxyOrigin = trustedProxy ? resolveAppBaseUrl(process.env, request.headers) : null
    // NextURL normalizes loopback IPs to localhost, but browsers preserve the address in Origin.
    const host = request.headers.get('host')
    const localOrigin = process.env.NODE_ENV === 'development' && host &&
      /^(?:127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host)
      ? request.nextUrl.protocol + '//' + host
      : null
    if (request.headers.get('sec-fetch-site') === 'cross-site' || !origin ||
      (origin !== request.nextUrl.origin && origin !== proxyOrigin && origin !== localOrigin)) {
      return new NextResponse('Action request origin is not allowed.', { status: 403, headers: { 'Cache-Control': 'private, no-store' } })
    }
  }
  const needsSession = pathname === '/' || /^\/(?:overview|demo-dashboard|login|forgot-password|verify-email|reset-password|machine|machines|m|reports|settings|workspace|api\/sessions|api\/preferences|auth|print)(?:\/|$)/.test(pathname) || /^\/api\/machines\/[^/]+\/predict$/.test(pathname)
  if (config && needsSession && pathname !== '/auth/confirm') {
    const cookieBase = 'sb-' + new URL(config.url).hostname.split('.')[0] + '-auth-token'
    const cookies = request.cookies.getAll()
    const previouslySignedIn = cookies.some(({ name }) => name === cookieBase || name.startsWith(cookieBase + '.'))
    const protectedRead = request.method === 'GET' && (pathname === '/' ||
      /^\/(?:overview|machine|machines|m|reports|settings|workspace|print)(?:\/|$)/.test(pathname))
    if (!protectedRead || (previouslySignedIn && authCookieNeedsRefresh(cookies, cookieBase))) try {
      const supabase = createServerClient(config.url, config.key, {
        global: { fetch: boundedSupabaseFetch },
        cookieOptions: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' },
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll: (entries) => {
            if (!acceptingCookies) return
            entries.forEach(({ name, value, options }) => {
              request.cookies.set(name, value)
              pendingCookies.push([name, value, options])
            })
          },
        },
      })
      const verified = await withinSessionBudget(supabase.auth.getClaims())
      acceptingCookies = false
      const { data, error } = verified ?? {}
      if (!verified) diagnostics = 'unavailable'
      else if (error && (error.name === 'AuthRetryableFetchError' || (error.status ?? 0) >= 500)) diagnostics = 'unavailable'
      else if (!data?.claims && previouslySignedIn) diagnostics = 'expired'
    } catch {
      diagnostics = 'unavailable'
    }
  }
  const requestHeaders = new Headers(request.headers)
  requestHeaders.delete('x-moment-session-state')
  if (diagnostics) requestHeaders.set('x-moment-session-state', diagnostics)
  requestHeaders.delete('x-nonce')
  requestHeaders.delete('content-security-policy')
  let policy: string | undefined
  if (process.env.NODE_ENV === 'production' && !pathname.startsWith('/api/')) {
    const nonce = Buffer.from(crypto.randomUUID()).toString('base64')
    policy = ["default-src 'self'", "base-uri 'self'", "object-src 'none'", "frame-ancestors 'none'", "form-action 'self'", "img-src 'self' data: blob:", "font-src 'self'", "connect-src 'self'", "script-src 'self' 'nonce-" + nonce + "' 'strict-dynamic'", "style-src 'self' 'unsafe-inline'"].join('; ')
    requestHeaders.set('x-nonce', nonce)
    requestHeaders.set('content-security-policy', policy)
  }
  const response = NextResponse.next({ request: { headers: requestHeaders } })
  if (policy) response.headers.set('Content-Security-Policy', policy)
  pendingCookies.forEach(args => response.cookies.set(...args))
  response.headers.set('Cache-Control', 'private, no-store')
  return response
}

export const config = {
  matcher: ['/((?!_next/|favicon.ico|.*\\.).*)'],
}
