'use client'

import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { usePathname } from 'next/navigation'
import { demo, momentAt } from '@/data/demo'
import { parsePreferences, THRESHOLD_MAX, THRESHOLD_MIN, type Preferences, type ThemePreference, type Units } from '@/lib/preferences'
import { useMediaQuery } from '@/components/ui/use-media-query'

export { THRESHOLD_MAX, THRESHOLD_MIN }
export type { ThemePreference, Units }
const defaults: Preferences = { threshold: demo.threshold, units: 'mL', themePreference: 'system', notifications: false }
const keys = { threshold: 'moment-threshold', units: 'moment-units', theme: 'moment-theme', notifications: 'moment-notifications' }
const quickThemeKey = 'moment-quick-theme'

type AccountState = 'browser' | 'loading' | 'account' | 'unavailable'

type DisplayState = Preferences & {
  theme: 'light' | 'dark'
  accountState: AccountState
  toggleTheme: () => void
  toggleUnits: () => void
  setThemePreference: (value: ThemePreference) => void
  setUnits: (value: Units) => void
  setThreshold: (value: number) => void
  setNotifications: (value: boolean) => void
  formatVolume: (value: number) => string
  savePreferences: (reset?: boolean) => Promise<void>
}

function readBrowser(): Preferences {
  try {
    return parsePreferences({
      threshold: Number(localStorage.getItem(keys.threshold) ?? defaults.threshold),
      units: localStorage.getItem(keys.units) ?? defaults.units,
      themePreference: localStorage.getItem(keys.theme) ?? defaults.themePreference,
      notifications: localStorage.getItem(keys.notifications) === 'true',
    }) ?? defaults
  } catch {
    return defaults
  }
}

function withQuickTheme(preferences: Preferences): Preferences {
  try {
    const choice = localStorage.getItem(quickThemeKey)
    if (choice === 'light' || choice === 'dark') return { ...preferences, themePreference: choice }
  } catch { /* Storage may be disabled. */ }
  return preferences
}

function writeBrowser(preferences: Preferences) {
  localStorage.setItem(keys.threshold, String(preferences.threshold))
  localStorage.setItem(keys.units, preferences.units)
  localStorage.setItem(keys.theme, preferences.themePreference)
  localStorage.setItem(keys.notifications, String(preferences.notifications))
}

const DisplayContext = createContext<DisplayState | null>(null)
const DemoContext = createContext<{ offset: number; setOffset: (value: number) => void; moment: ReturnType<typeof momentAt> } | null>(null)

function DemoProvider({ active, children }: { active: boolean; children: React.ReactNode }) {
  const [offset, setOffset] = useState(0)
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!active) return
    const timer = window.setInterval(() => setTick(previous => previous + 1), 4000)
    return () => window.clearInterval(timer)
  }, [active])
  const value = useMemo(() => ({ offset, setOffset, moment: momentAt(offset, tick) }), [offset, tick])
  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>
}

export function SessionProvider({ children, syncAccount }: { children: React.ReactNode; syncAccount: boolean }) {
  const pathname = usePathname()
  const onAuthPage = ['/auth', '/login', '/demo-dashboard', '/forgot-password', '/verify-email', '/reset-password'].includes(pathname)
  const onPrintPage = pathname.startsWith('/print/')
  const shouldSync = syncAccount && !onAuthPage && !onPrintPage
  const [preferences, setPreferences] = useState(defaults)
  const [accountState, setAccountState] = useState<AccountState>(shouldSync ? 'loading' : 'browser')
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')
  const theme = preferences.themePreference === 'system' ? (systemDark ? 'dark' : 'light') : preferences.themePreference

  useEffect(() => {
    const local = withQuickTheme(readBrowser())
    setPreferences(local)
    if (!shouldSync) {
      setAccountState('browser')
      return
    }
    const controller = new AbortController()
    setAccountState('loading')
    void (async () => {
      try {
        const response = await fetch('/api/preferences', { signal: controller.signal })
        if (controller.signal.aborted) return
        if (response.status === 401) {
          setAccountState('browser')
          return
        }
        if (!response.ok) throw new Error('Preferences unavailable')
        const { preferences: remote } = await response.json()
        if (controller.signal.aborted) return
        const parsed = parsePreferences(remote)
        if (remote !== null && !parsed) throw new Error('Invalid preferences response')
        setPreferences(withQuickTheme(parsed ?? readBrowser()))
        setAccountState('account')
      } catch {
        if (!controller.signal.aborted) setAccountState('unavailable')
      }
    })()
    return () => controller.abort()
  }, [shouldSync])

  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])

  const value = useMemo<DisplayState>(() => {
    function update(patch: Partial<Preferences>) {
      setPreferences(previous => ({ ...previous, ...patch }))
    }
    function quickUpdate(patch: Partial<Preferences>) {
      update(patch)
      if (accountState === 'browser') {
        try { writeBrowser({ ...readBrowser(), ...patch }) } catch { /* Storage may be disabled. */ }
      }
    }
    return {
      ...preferences, theme, accountState,
      setThreshold: threshold => update({ threshold: Math.min(THRESHOLD_MAX, Math.max(THRESHOLD_MIN, Math.round(threshold))) }),
      setThemePreference: themePreference => update({ themePreference }),
      setUnits: units => update({ units }),
      setNotifications: notifications => update({ notifications }),
      toggleTheme: () => {
        const themePreference = theme === 'light' ? 'dark' : 'light'
        update({ themePreference })
        try { localStorage.setItem(quickThemeKey, themePreference) } catch { /* Storage may be disabled. */ }
      },
      toggleUnits: () => quickUpdate({ units: preferences.units === 'mL' ? 'L' : 'mL' }),
      formatVolume: volume => preferences.units === 'mL' ? String(Math.round(volume)) : (volume / 1000).toFixed(3),
      async savePreferences(reset) {
        const next = reset ? defaults : preferences
        if (accountState === 'account') {
          const response = await fetch('/api/preferences', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(next),
          })
          if (response.status === 429) throw new Error('Too many changes. Wait a minute and try again.')
          if (response.status === 401) throw new Error('Sign in again to save your account preferences.')
          if (!response.ok) throw new Error('Account preferences could not be saved. Try again.')
        } else if (accountState === 'browser') {
          writeBrowser(next)
        } else {
          throw new Error('Preferences are unavailable. Reload to try again.')
        }
        try { localStorage.removeItem(quickThemeKey) } catch { /* Storage may be disabled. */ }
        if (reset) setPreferences(next)
      },
    }
  }, [preferences, theme, accountState])

  return <DisplayContext.Provider value={value}>
    <DemoProvider active={pathname === '/' || pathname === '/predictions'}>{children}</DemoProvider>
  </DisplayContext.Provider>
}

export function useSession() {
  const context = useContext(DisplayContext)
  if (!context) throw new Error('Session provider missing')
  return context
}

export function useDemo() {
  const context = useContext(DemoContext)
  if (!context) throw new Error('Demo provider missing')
  return context
}
