export const THRESHOLD_MIN = 100
export const THRESHOLD_MAX = 1000

export type ThemePreference = 'light' | 'dark' | 'system'
export type Units = 'mL' | 'L'
export type Preferences = {
  threshold: number
  units: Units
  themePreference: ThemePreference
  notifications: boolean
}

export function parsePreferences(value: unknown): Preferences | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const input = value as Record<string, unknown>
  if (Object.keys(input).length !== 4) return null
  const { threshold, units, themePreference, notifications } = input
  if (typeof threshold !== 'number' || !Number.isInteger(threshold)
    || threshold < THRESHOLD_MIN || threshold > THRESHOLD_MAX
    || (units !== 'mL' && units !== 'L')
    || (themePreference !== 'light' && themePreference !== 'dark' && themePreference !== 'system')
    || typeof notifications !== 'boolean') return null
  return { threshold, units, themePreference, notifications }
}
