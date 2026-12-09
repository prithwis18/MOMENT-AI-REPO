import { parsePreferences, type Preferences } from '@/lib/preferences'
import { apiError, json, readJson, researchApi } from '@/lib/research/api'
import { throwWriteError } from '@/lib/research/write-errors'

const fields = 'threshold,units,themePreference:theme_preference,notifications'

export async function GET() {
  return researchApi(async client => {
    const { data, error } = await client.from('research_preferences').select(fields).maybeSingle<Preferences>()
    if (error) throw new Error('Preferences unavailable')
    return json({ preferences: data })
  })
}

export async function PUT(request: Request) {
  return researchApi(async client => {
    const preferences = parsePreferences(await readJson(request))
    if (!preferences) return apiError('Send valid threshold, units, theme and notification preferences.', 400)
    const { threshold, units, themePreference, notifications } = preferences
    const { error } = await client.from('research_preferences')
      .upsert({ threshold, units, theme_preference: themePreference, notifications }, { onConflict: 'owner_id' })
    if (error) throwWriteError(error.code, 'Preferences write failed')
    return json({ preferences })
  })
}
