'use client'

import { MotionConfig } from 'framer-motion'
import { useReducedMotion } from '@/components/layout/motion-provider'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Moon, Sun, UserRound } from 'lucide-react'
import { navigation } from '@/data/demo'
import { Button } from '@/components/ui/button'
import { NavigationHint } from '@/components/ui/navigation-hint'
import Image from 'next/image'
import { Tooltip } from '@/components/ui/controls'
import { routeShortcuts } from '@/data/navigation-shortcuts'
import { SystemStatusIndicator } from './system-status'
import { useSession } from './session-context'

const CommandPalette = dynamic(() => import('./command-palette').then(module => module.CommandPalette), { ssr: false })

function Brand() {
  return <Link href="/" className="brand" aria-label="MOMENT AI home"><Image src="/brand/moment-logo.webp" alt="" width={325} height={540} unoptimized className="brand-logo" priority/><span className="wordmark">MOMENT <span className="brand-accent">AI</span></span></Link>
}

function Frame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { theme, toggleTheme } = useSession()
  const [palette, setPalette] = useState(false)
  const [paletteLoaded, setPaletteLoaded] = useState(false)
  const chord = useRef(0)
  const isActive = (href: string) => pathname === href ||
    (href === '/' && ['/overview', '/predictions'].includes(pathname)) ||
    (href === '/machine' && (pathname.startsWith('/machines/') || pathname.startsWith('/m/'))) ||
    (href === '/sessions' && pathname.startsWith('/workspace/'))
  const renderNavigation = () => navigation.map(item => <Link key={item.href} href={item.href}
    className={isActive(item.href) ? 'active' : ''} aria-current={isActive(item.href) ? 'page' : undefined}>{item.label}<NavigationHint/></Link>)
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setPaletteLoaded(true); setPalette(true); chord.current = 0; return }
      if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing || event.keyCode === 229 || palette) return
      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return
      const key = event.key.toLowerCase()
      if (chord.current && Date.now() - chord.current < 1500) {
        chord.current = 0
        const index = routeShortcuts.indexOf(key)
        if (index !== -1) { event.preventDefault(); router.push(navigation[index].href); return }
      }
      chord.current = key === 'g' ? Date.now() : 0
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [router, palette])
  return <div className="shell"><a className="skip-link" href="#main">Skip to content</a><header className="topbar"><Brand/><nav className="nav" aria-label="Main navigation">{renderNavigation()}</nav><div className="header-actions"><Link href="/workspace" className="research-link" aria-current={pathname.startsWith('/workspace') ? 'page' : undefined}>Workspace</Link><Tooltip label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}><Button variant="icon" onClick={toggleTheme} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}>{theme === 'light' ? <Moon size={17}/> : <Sun size={17}/>}</Button></Tooltip><Link href="/settings/profile" className="control-button icon" aria-label="Account profile"><UserRound size={17}/></Link></div></header><div className="system-bar"><SystemStatusIndicator/></div><main className="page" id="main" tabIndex={-1}>{children}</main><nav className="mobile-nav" aria-label="Mobile navigation">{renderNavigation()}</nav>{paletteLoaded && <CommandPalette open={palette} onOpenChange={setPalette}/>}</div>
}
export function Shell({ children }: { children: React.ReactNode }) { const reduced = useReducedMotion(); return <MotionConfig reducedMotion={reduced ? "always" : "never"}><Frame>{children}</Frame></MotionConfig> }
