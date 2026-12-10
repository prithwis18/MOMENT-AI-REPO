export const deviceMeasurements = [
  ['esp32_net_mass_g', 'ESP32 net mass', 'g'],
  ['esp32_estimated_ml', 'ESP32 estimated collected fluid', 'mL'],
  ['esp32_rate_ml_min', 'ESP32 estimated flow rate', 'mL/min'],
] as const

export const staffMeasurements = [
  ['reference_blood_loss_ml', 'Reference blood loss', 'mL'],
  ['heart_rate_bpm', 'Heart rate', 'bpm'],
  ['systolic_bp_mmhg', 'Systolic blood pressure', 'mmHg'],
  ['diastolic_bp_mmhg', 'Diastolic blood pressure', 'mmHg'],
] as const

export function parseBenchSnapshot(input: string) {
  try {
    const row = JSON.parse(input)
    if (row?.schema_version !== 1 || row.development_stage !== 'BENCH_TESTING' ||
      row.clinical_validation !== false || typeof row.system_fault !== 'boolean' ||
      (!row.system_fault && (!Number.isInteger(row.session_number) || row.session_number <= 0))) return null
    const values = [row.net_weight_g, row.estimated_fluid_ml, row.estimated_fluid_rate_ml_min]
    if (!values.every(value => value === null || (Number.isFinite(value) && Math.abs(value) <= 1_000_000))) return null
    if (!row.system_fault && (values[0] === null || values[1] === null || values[1] < 0 || (values[2] !== null && values[2] < 0))) return null
    return {
      esp32_net_mass_g: row.system_fault ? null : values[0] as number | null,
      esp32_estimated_ml: row.system_fault ? null : values[1] as number | null,
      esp32_rate_ml_min: row.system_fault ? null : values[2] as number | null,
      device_fault: row.system_fault as boolean,
    }
  } catch { return null }
}

function utcTime(value: string, kolkata = false) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(value)) throw new Error('Invalid UTC time')
  const date = new Date(value + 'Z')
  if (!Number.isFinite(date.valueOf()) || date.toISOString().slice(0, value.length) !== value) throw new Error('Invalid UTC time')
  return new Date(date.valueOf() - (kolkata ? 330 * 60_000 : 0)).toISOString()
}

export function parseObservation(form: FormData, receiptTime?: string, now = new Date().toISOString()) {
  const field = (key: string) => String(form.get(key) ?? '').trim()
  const code = (key: string, required: boolean) => {
    const value = field(key)
    if (!value && !required) return null
    if (!/^[a-z0-9_-]{1,48}$/i.test(value)) throw new Error('Invalid code')
    return value
  }
  const eventTime = (name: string) => field(name + '_ist') ? utcTime(field(name + '_ist'), true) : utcTime(field(name + '_utc'))
  const birth_time_utc = eventTime('birth_time')
  const measurement_time_utc = receiptTime ?? (field('measurement_time_ist') || field('measurement_time_utc') ? eventTime('measurement_time') : now)
  const intervention_code = code('intervention_code', false)
  const intervention_time_utc = field('intervention_time_ist') || field('intervention_time_utc') ? eventTime('intervention_time') : null
  if (birth_time_utc > measurement_time_utc || Boolean(intervention_code) !== Boolean(intervention_time_utc) ||
    (intervention_time_utc && (intervention_time_utc < birth_time_utc || intervention_time_utc > measurement_time_utc))) throw new Error('Invalid event order')

  const staff = Object.fromEntries(staffMeasurements.map(([key]) => {
    const value = field(key)
    if (!value) return [key, null]
    if (!/^\d{1,5}(?:\.\d{1,2})?$/.test(value)) throw new Error('Invalid measurement')
    const number = Number(value)
    if (key !== 'reference_blood_loss_ml' && (number <= 0 || number > 400 || !Number.isInteger(number))) throw new Error('Invalid vital sign')
    return [key, number]
  }))
  if (staff.systolic_bp_mmhg !== null && staff.diastolic_bp_mmhg !== null && staff.diastolic_bp_mmhg > staff.systolic_bp_mmhg) throw new Error('Invalid BP order')
  const rawSnapshot = field('bench_snapshot')
  const snapshot = rawSnapshot && rawSnapshot.length <= 1024 ? parseBenchSnapshot(rawSnapshot) : null
  if (rawSnapshot && !snapshot) throw new Error('Invalid bench snapshot')
  return { study_id: code('study_id', true), site_code: code('site_code', true), birth_time_utc,
    measurement_time_utc, intervention_code, intervention_time_utc, ...staff,
    ...(snapshot ?? { esp32_net_mass_g: null, esp32_estimated_ml: null, esp32_rate_ml_min: null, device_fault: null }) }
}
