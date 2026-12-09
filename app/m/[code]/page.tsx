import { redirect } from 'next/navigation'
import { requireIdentity } from '@/lib/machines/server'
import { permit } from '@/lib/machines/throttle'
import Link from 'next/link'

export default async function Scan({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const valid = /^[a-f0-9]{32}$/.test(code)
  const identity = await requireIdentity(valid ? '/m/' + code : '/')
  if (valid && permit('qr:' + identity.id, 30, 60000)) {
    const { data } = await identity.supabase.from('machines').select('id').eq('public_code', code).maybeSingle()
    if (data) redirect('/machine?unit=' + data.id)
  }
  return <main className="account-page"><section className="account-panel"><h1>Machine unavailable</h1><p>{"Machine not found or you don't have access"}</p><Link href="/">Back to dashboard</Link></section></main>
}
