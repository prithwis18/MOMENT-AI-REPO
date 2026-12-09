'use server'
import { redirect } from 'next/navigation'
import { accountProfile, requireIdentity, textField, uuid } from '@/lib/machines/server'

export async function machineAction(form: FormData) {
  const id = textField(form, 'machine', 36)
  const operation = textField(form, 'operation', 24)
  const create = operation === 'create'
  const path = '/machine?unit=' + id
  if (!create && !uuid.test(id)) redirect('/')
  const identity = await requireIdentity('/machine')
  const { supabase } = identity
  const profile = await accountProfile(identity)
  if (!profile || profile.is_demo) redirect(create ? '/machine?message=readonly' : path + '&message=readonly')
  const requestId = textField(form, 'requestId', 36)
  const tab = textField(form, 'tab', 20)
  const resultPath = operation === 'report' ? '/reports?unit=' + id : path + '&tab=' + encodeURIComponent(tab)
  const fail = () => redirect(create ? '/machine?message=failed' : resultPath + '&message=failed')
  if (!uuid.test(requestId)) fail()
  if (create || operation === 'edit') {
    const name = textField(form, 'name', 80)
    const serial = textField(form, 'serial', 64)
    const location = textField(form, 'location', 120) || null
    if (!name || !serial) fail()
    const values = { name, serial, location }
    const result = create
      ? await supabase.from('machines').insert({ id: requestId, ...values }).select('id').single()
      : await supabase.from('machines').update(values).eq('id', id).select('id').single()
    if (result.error || !result.data) fail()
    redirect('/machine?unit=' + result.data?.id + (create ? '' : '&tab=settings&message=saved'))
  }
  if (operation === 'delete' && form.get('confirm') === 'on') {
    const result = await supabase.from('machines').delete().eq('id', id).select('id').single()
    if (result.error) fail()
    redirect('/?message=deleted')
  }
  if (operation === 'rotate' && form.get('confirm') === 'on') {
    const result = await supabase.from('machines').update({ public_code: '' }).eq('id', id).select('id').single()
    if (result.error) fail()
    redirect(path + '&tab=settings&message=saved')
  }

  const record = textField(form, 'record', 36)
  if (record && !uuid.test(record)) fail()
  if (operation === 'report') {
    const title = textField(form, 'title', 100)
    const summary = textField(form, 'summary', 2000)
    if (!title || !summary) fail()
    const table = supabase.from('machine_reports')
    const result = await (record ? table.update({ title, summary }).eq('id', record).eq('machine_id', id) : table.insert({ id: requestId, machine_id: id, title, summary })).select('id').single()
    if (result.error) fail()
  } else if (operation === 'calibrate') {
    const result = textField(form, 'result', 8)
    const notes = textField(form, 'notes', 2000) || null
    const next_due_at = textField(form, 'due', 10) || null
    if (String(form.get('notes') ?? '').trim().length > 2000 || String(form.get('due') ?? '').trim().length > 10) fail()
    if (!['pass', 'fail', 'adjusted'].includes(result) || (next_due_at && !/^\d{4}-\d{2}-\d{2}$/.test(next_due_at))) fail()
    const table = supabase.from('calibration_records')
    const values = { result, notes, next_due_at }
    const response = await (record ? table.update(values).eq('id', record).eq('machine_id', id) : table.insert({ id: requestId, machine_id: id, ...values })).select('id').single()
    if (response.error) fail()
  } else if (operation === 'simulate') {
    const volume = textField(form, 'volume', 5)
    if (!/^\d{1,5}$/.test(volume) || Number(volume) > 10000) fail()
    const { error } = await supabase.from('machine_readings').insert({ id: requestId, machine_id: id, volume_ml: Number(volume) })
    if (error) fail()
  } else fail()
  redirect(resultPath + '&message=saved')
}
