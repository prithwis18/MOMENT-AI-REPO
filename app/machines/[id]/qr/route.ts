import QRCode from 'qrcode'
import { researchIdentity } from '@/lib/supabase/server'
import { scanUrl } from '@/lib/machines/qr'
import { uuid } from '@/lib/machines/server'

export const runtime = 'nodejs'
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const privateHeaders = { 'Cache-Control': 'private, no-store' }
  const identity = await researchIdentity()
  const { id } = await params
  if (identity.status !== 'signed-in' || !uuid.test(id)) return new Response('Machine unavailable', { status: 404, headers: privateHeaders })
  const { data } = await identity.supabase.from('machines').select('public_code').eq('id', id).maybeSingle()
  if (!data) return new Response('Machine unavailable', { status: 404, headers: privateHeaders })
  const url = scanUrl(data.public_code, request.headers)
  if (!url) return new Response('QR code unavailable. Configure APP_BASE_URL.', { status: 503, headers: privateHeaders })
  const result = await QRCode.toBuffer(url, { width: 320, margin: 3, errorCorrectionLevel: 'M' })
  const download = new URL(request.url).searchParams.get('download') === '1'
  return new Response(new Uint8Array(result), { headers: { ...privateHeaders, 'Content-Type': 'image/png', 'Content-Disposition': (download ? 'attachment' : 'inline') + '; filename="moment-machine.png"' } })
}
