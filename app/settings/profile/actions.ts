'use server'
import { redirect } from 'next/navigation'
import { accountProfile, requireIdentity, textField } from '@/lib/machines/server'
import { signOut } from '@/app/auth/actions'

const path = '/settings/profile'
export async function profileAction(form: FormData) {
  const identity = await requireIdentity(path)
  const profile = await accountProfile(identity)
  if (!profile || profile.is_demo) redirect(path + '?message=readonly')
  const { supabase } = identity
  const operation = form.get('operation')
  if (operation === 'name') {
    const display_name = textField(form, 'name', 80)
    if (!display_name) redirect(path + '?message=failed')
    const { error } = await supabase.from('profiles').update({ display_name }).eq('id', identity.id).select('id').single()
    if (error) redirect(path + '?message=failed')
  } else if (operation === 'password' || operation === 'delete') {
    const { data } = await supabase.auth.getUser()
    const email = data.user?.email
    const current = String(form.get('current') ?? '')
    if (!email || !current || Buffer.byteLength(current, 'utf8') > 72) redirect(path + '?message=failed')
    if (operation === 'delete' && form.get('confirmation') !== 'DELETE') redirect(path + '?message=failed')
    const password = String(form.get('password') ?? '')
    if (operation === 'password' && (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72 || password === current || password !== form.get('confirmPassword'))) redirect(path + '?message=failed')
    const verified = await supabase.auth.signInWithPassword({ email, password: current })
    if (verified.error || verified.data.user?.id !== identity.id) redirect(path + '?message=failed')
    if (operation === 'delete') {
      const { error } = await supabase.rpc('delete_own_moment_account')
      if (error) redirect(path + '?message=failed')
      await signOut()
    } else {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) redirect(path + '?message=failed')
    }
  } else redirect(path + '?message=failed')
  redirect(path + '?message=saved')
}
