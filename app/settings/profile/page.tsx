import { PendingSubmit } from '@/components/ui/pending-submit'
import Link from 'next/link'
import { Shell } from '@/components/layout/shell'
import { MachineMessage } from '@/components/machines/forms'
import { accountProfile, displayTime, requireIdentity } from '@/lib/machines/server'
import { profileAction } from './actions'
import { signOut } from '@/app/auth/actions'

export default async function Profile({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const identity = await requireIdentity('/settings/profile')
  const [profile, { data }] = await Promise.all([accountProfile(identity), identity.supabase.auth.getUser()])
  const user = data.user
  const demo = profile?.is_demo
  const email = profile && !demo ? user?.email : null
  return <Shell><section className="machine-stack"><header className="intro"><Link className="research-link" href="/settings">Settings</Link><h1>Account profile</h1></header><div className="card machine-stack">
    <MachineMessage message={(await searchParams).message}/>
    {!profile ? <p role="alert">Profile information is unavailable.</p> : <dl className="machine-metadata">

      <div><dt>Name</dt><dd>{profile.display_name || (demo ? 'Demo viewer' : email?.split('@')[0]) || 'Account member'}</dd></div>

      <div><dt>Account type</dt><dd>{demo ? 'Demo account - Read-only' : user?.app_metadata?.moment_main_account === true ? 'Main Account' : 'Normal'}</dd></div>
      {email && <><dt>Email</dt><dd>{email} · {user?.email_confirmed_at ? 'Verified' : 'Unverified'}</dd></>}

      <div><dt>Created</dt><dd>{displayTime(profile.created_at)}</dd></div>

      <div><dt>Last sign-in</dt><dd>{displayTime(user?.last_sign_in_at)}</dd></div>

      <div><dt>Account ID</dt><dd>{identity.id.slice(0, 8)}</dd></div>
    </dl>}
    {profile && !demo && <>
      <form action={profileAction} className="machine-form"><input type="hidden" name="operation" value="name"/><label>Display name<input name="name" maxLength={80} required defaultValue={profile.display_name ?? email?.split('@')[0]}/></label><PendingSubmit className="control-button secondary">Save display name</PendingSubmit></form>
      <details><summary>Change password</summary><form action={profileAction} className="machine-form"><input type="hidden" name="operation" value="password"/>
        <label>Current password<input type="password" name="current" required autoComplete="current-password"/></label>
        <label>New password<input type="password" name="password" required minLength={8} maxLength={72} autoComplete="new-password"/></label>
        <label>Confirm new password<input type="password" name="confirmPassword" required minLength={8} maxLength={72} autoComplete="new-password"/></label><PendingSubmit className="control-button secondary">Update password</PendingSubmit>
      </form></details>
      <details><summary>Delete account</summary><form action={profileAction} className="machine-form"><input type="hidden" name="operation" value="delete"/><p>This permanently deletes your account and its machine data.</p>
        <label>Current password<input type="password" name="current" required autoComplete="current-password"/></label><label>Type DELETE to confirm<input name="confirmation" required pattern="DELETE" autoComplete="off"/></label><PendingSubmit className="control-button secondary">Permanently delete account</PendingSubmit>
      </form></details>
    </>}
    <form action={signOut}><PendingSubmit className="control-button secondary">Sign out</PendingSubmit></form>
  </div></section></Shell>
}
