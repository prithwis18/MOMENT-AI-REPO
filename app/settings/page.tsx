import Link from 'next/link'
import { Shell } from '@/components/layout/shell'
import { Settings } from '@/components/settings/settings'
import { accountProfile, requireIdentity } from '@/lib/machines/server'
import { Chip } from '@/components/ui/controls'

export default async function Page() {
  const profile = await accountProfile(await requireIdentity('/settings'))
  return <Shell><Settings accountActions={<div className="settings-profile-actions"><Link className="control-button secondary" href="/settings/profile">Profile</Link>{profile?.is_demo && <Chip tone="lavender">Demo account</Chip>}</div>}/></Shell>
}
