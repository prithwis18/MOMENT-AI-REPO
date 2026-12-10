'use client'

import Link from 'next/link'
import type { KeyboardEvent } from 'react'

import { machineTabs } from '@/lib/machines/tabs'
import { NavigationHint } from '@/components/ui/navigation-hint'

export function MachineTabs({ active, links }: { active: string; links: Record<string, string> }) {
  function moveFocus(event: KeyboardEvent<HTMLAnchorElement>, index: number) {
    const count = machineTabs.length
    const target = {
      ArrowRight: (index + 1) % count,
      ArrowLeft: (index + count - 1) % count,
      Home: 0,
      End: count - 1,
    }[event.key]
    if (event.key === ' ') {
      event.preventDefault()
      event.currentTarget.click()
    } else if (target !== undefined) {
      event.preventDefault()
      event.currentTarget.parentElement?.querySelectorAll<HTMLAnchorElement>('[role="tab"]')[target]?.focus()
    }
  }
  return <div className="machine-tabs" role="tablist" aria-label="Machine sections">
    {machineTabs.map(({ id, label }, index) => <Link key={id} role="tab" id={'machine-tab-' + id}
      href={links[id]} scroll={false} aria-selected={active === id} aria-controls={'machine-panel-' + id}
      tabIndex={active === id ? 0 : -1} onKeyDown={event => moveFocus(event, index)}>{label}<NavigationHint/></Link>)}
  </div>
}
