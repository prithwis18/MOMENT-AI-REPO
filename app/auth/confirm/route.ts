import { NextResponse, type NextRequest } from 'next/server'
import { createServerSupabase } from '@/lib/supabase/server'
import { workspaceDestination } from '@/lib/supabase/redirects'

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const next = workspaceDestination(params.get('next'))
  const token = params.get('token_hash')
  const type = params.get('type')
  const code = params.get('code')
  const recovery = type === 'recovery' || params.get('flow') === 'recovery'
  const supabase = await createServerSupabase()

  if (supabase && !params.has('error') && !params.has('error_code')) {
    const result = token && (type === 'email' || type === 'recovery')
      ? await supabase.auth.verifyOtp({ token_hash: token, type })
      : code ? await supabase.auth.exchangeCodeForSession(code) : null
    if (result?.data.session && !result.error) {
      if (!recovery) return localRedirect(next)
      const { data } = await supabase.auth.getClaims()
      const sessionId = data?.claims?.session_id
      if (typeof sessionId === 'string') {
        const response = localRedirect('/reset-password?next=' + encodeURIComponent(next))
        response.cookies.set('moment-recovery', sessionId, {
          httpOnly: true, sameSite: 'lax', secure: request.nextUrl.protocol === 'https:', path: '/', maxAge: 600,
        })
        return response
      }
    }
  }

  return localRedirect((recovery ? '/forgot-password?error=link&next=' : '/login?error=link&mode=login&next=') + encodeURIComponent(next))
}

function localRedirect(path: string) {
  const response = new NextResponse(null, { status: 303, headers: { Location: path } })
  response.headers.set('Cache-Control', 'private, no-store')
  response.headers.set('Referrer-Policy', 'no-referrer')
  return response
}
