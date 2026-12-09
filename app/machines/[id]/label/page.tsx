import Link from 'next/link'
import Image from 'next/image'
import { headers } from 'next/headers'
import { isLocalAppUrl } from '@/lib/app-url'
import { notFound } from 'next/navigation'
import { requireIdentity, uuid } from '@/lib/machines/server'
import { scanUrl } from '@/lib/machines/qr'
import { MachinePrintButton } from '@/components/machines/print-button'
export default async function Label({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const path = '/machines/' + id
  const identity = await requireIdentity(path)
  if (!uuid.test(id)) notFound()
  const { data } = await identity.supabase.from('machines').select('name,serial,public_code').eq('id', id).maybeSingle()
  if (!data) notFound()
  const url = scanUrl(data.public_code, await headers())
  return <main className="account-page"><article className="account-panel"><Link className="machine-print-hide" href={'/machine?unit=' + id + '&tab=settings'}>Back to machine</Link>
    <p>MOMENT AI</p><h1>{data.name === 'Synthetic Demo Unit' ? 'Machine' : data.name}</h1><p>Serial: {data.serial}</p>
    {url ? <><Image src={path + '/qr'} width={220} height={220} alt="Machine sign-in QR code" unoptimized/>{isLocalAppUrl(url) && <p className="machine-print-hide">This QR works only on your local network. Do not print it.</p>}<MachinePrintButton/></> : <p>QR codes are unavailable until APP_BASE_URL is configured.</p>}
  </article></main>
}
