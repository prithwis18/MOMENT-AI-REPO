'use server'

import { redirect } from 'next/navigation'
import { requireIdentity, textField, uuid } from '@/lib/machines/server'

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

export async function patientCaseAction(form: FormData) {
  const machine = textField(form, 'machine', 36)
  if (!uuid.test(machine)) redirect('/reports')
  const path = '/reports?unit=' + machine
  const { supabase } = await requireIdentity(path)
  const table = supabase.from('patient_research_cases')
  const action = form.get('operation')
  if (action === 'create') {
    const optional = (key: string) => textField(form, key, 2000) || null
    const name = textField(form, 'full_name', 120)
    const code = textField(form, 'study_code', 48)
    const age = textField(form, 'age_years', 3)
    const weight = textField(form, 'weight_kg', 6)
    const group = textField(form, 'blood_group', 3)
    const condition = textField(form, 'condition_notes', 2000)
    if (!name || !/^[a-z0-9_-]{1,48}$/i.test(code) || !/^\d{1,3}$/.test(age) || Number(age) > 130 ||
      !/^\d{1,3}(\.\d{1,2})?$/.test(weight) || Number(weight) <= 0 || Number(weight) > 500 ||
      (group && !bloodGroups.includes(group)) || !condition) redirect(path + '&message=patient-invalid')
    const { data, error } = await table.insert({ machine_id: machine, full_name: name, study_code: code,
      age_years: Number(age), weight_kg: Number(weight), blood_group: group || null, condition_notes: condition,
      medical_history: optional('medical_history'), medications: optional('medications'), allergies: optional('allergies') }).select('id').single()
    if (error || !data) redirect(path + '&message=patient-failed')
    redirect('/reports/patients/' + data.id)
  }
  const id = textField(form, 'patient', 36)
  if (!uuid.test(id) || (action !== 'start' && action !== 'stop')) redirect(path)
  const patientPath = '/reports/patients/' + id
  const { error, data } = await supabase.rpc('record_patient_case', { p_machine: machine, p_case: id, p_start: action === 'start' })
  if (error || !data) redirect(patientPath + '?message=' + (error?.code === '23505' ? 'already-recording' : 'record-failed'))
  redirect(patientPath)
}
