'use client'

import { Dialog } from '@base-ui/react/dialog'
import { MotionConfig, motion } from 'framer-motion'
import { useReducedMotion } from '@/components/layout/motion-provider'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Moon, Sun, UserRound } from 'lucide-react'
import { navigation } from '@/data/demo'
import { Button } from '@/components/ui/button'
import Image from 'next/image'
import { Tooltip } from '@/components/ui/controls'
import { routeShortcuts } from '@/data/navigation-shortcuts'
import { SystemStatusIndicator } from './system-status'
import { useSession } from './session-context'

const CommandPalette = dynamic(() => import('./command-palette').then(module => module.CommandPalette), { ssr: false })

let returnMobileNavFocus = false

function Brand() {
  return <Link href="/" className="brand" aria-label="MOMENT AI home"><Image src="/brand/moment-logo.webp" alt="" width={325} height={540} unoptimized className="brand-logo" priority/><span className="wordmark">MOMENT <span className="brand-accent">AI</span></span></Link>
}

function Frame({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion()
  const pathname = usePathname()
  const router = useRouter()
  const { theme, toggleTheme } = useSession()
  const [more, setMore] = useState(false)
  const [palette, setPalette] = useState(false)
  const [paletteLoaded, setPaletteLoaded] = useState(false)
  const chord = useRef(0)
  const moreTrigger = useRef<HTMLButtonElement>(null)
  const moreItems = navigation.slice(4)
  const matchesMore = (href: string) => pathname === href || pathname.startsWith(href + '/') || (href === '/machine' && pathname.startsWith('/machines/'))
  useEffect(() => {
    if (!returnMobileNavFocus) return
    returnMobileNavFocus = false
    moreTrigger.current?.focus({ preventScroll: true })
  }, [pathname])
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setPaletteLoaded(true); setPalette(true); chord.current = 0; return }
      if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing || event.keyCode === 229 || palette || more) return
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
  }, [router, palette, more])
  return <div className="shell"><a className="skip-link" href="#main">Skip to content</a><header className="topbar"><Brand/><nav className="nav" aria-label="Main navigation">{navigation.map(item => <Link key={item.href} href={item.href} prefetch={false} className={(pathname === item.href || (item.href === '/machine' && pathname.startsWith('/machines/'))) ? 'active' : ''} aria-current={(pathname === item.href || (item.href === '/' && pathname.startsWith('/machines/'))) ? 'page' : undefined}>{item.label}</Link>)}</nav><div className="header-actions"><Link href="/workspace" className="research-link" aria-current={pathname.startsWith('/workspace') ? 'page' : undefined}>Workspace</Link><Tooltip label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}><Button variant="icon" onClick={toggleTheme} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}>{theme === 'light' ? <Moon size={17}/> : <Sun size={17}/>}</Button></Tooltip><Link href="/settings/profile" className="control-button icon" aria-label="Account profile"><UserRound size={17}/></Link></div></header><div className="system-bar"><SystemStatusIndicator/></div><main className="page" id="main" tabIndex={-1}>{children}</main><nav className="mobile-nav" aria-label="Mobile navigation">{navigation.slice(0, 4).map(item => <Link key={item.href} href={item.href} prefetch={false} className={(pathname === item.href || (item.href === '/' && pathname.startsWith('/machines/'))) ? 'active' : ''} aria-current={(pathname === item.href || (item.href === '/' && pathname.startsWith('/machines/'))) ? 'page' : undefined}>{item.label === 'Predictions' ? 'Predict' : item.label}</Link>)}<Dialog.Root open={more} onOpenChange={setMore}><Dialog.Trigger ref={moreTrigger} className={moreItems.some(item => matchesMore(item.href)) ? "active" : ""}>More</Dialog.Trigger><Dialog.Portal><Dialog.Backdrop className="sheet-backdrop"/><Dialog.Popup className="more-sheet mobile-more-sheet" render={<motion.div drag={reduced ? false : 'y'} dragConstraints={{top:0,bottom:0}} dragElastic={{top:0,bottom:0.7}} onDragEnd={(_,info) => { if (info.offset.y > 120) setMore(false) }}/>}><div className="sheet-heading"><Dialog.Title>More</Dialog.Title><Dialog.Close className="sheet-close" aria-label="Close menu">×</Dialog.Close></div><div className="sheet-links">{moreItems.map(item => <Link onNavigate={() => { if (pathname !== item.href) returnMobileNavFocus = true; setMore(false) }} href={item.href} prefetch={false} key={item.href} aria-current={matchesMore(item.href) ? "page" : undefined}>{item.label}</Link>)}</div></Dialog.Popup></Dialog.Portal></Dialog.Root></nav>{paletteLoaded && <CommandPalette open={palette} onOpenChange={setPalette}/>}</div>
}
export function Shell({ children }: { children: React.ReactNode }) { const reduced = useReducedMotion(); return <MotionConfig reducedMotion={reduced ? "always" : "never"}><Frame>{children}</Frame></MotionConfig> }
