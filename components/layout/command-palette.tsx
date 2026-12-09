'use client'

import { Dialog } from '@base-ui/react/dialog'
import { motion } from 'framer-motion'
import { snappy } from '@/lib/motion'
import { Search } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { navigation } from '@/data/demo'
import { useSession } from './session-context'

import { routeShortcuts } from '@/data/navigation-shortcuts'

type Item = { label: string; shortcut?: string; run: () => void }
export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter()
  const { toggleTheme, toggleUnits, units } = useSession()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)
  const resultsRef = useRef<HTMLDivElement>(null)
  const pages: Item[] = navigation.map((item, index) => ({ label: item.label, shortcut: routeShortcuts[index], run: () => router.push(item.href) }))
  const actions: Item[] = [
    ...[{ label: 'Workspace', href: '/workspace' }, { label: 'Profile', href: '/settings/profile' }, { label: 'Account settings', href: '/settings' }, { label: 'Predictions', href: '/predictions' }].map(item => ({ label: item.label, run: () => router.push(item.href) })),
    { label: 'Toggle theme', run: toggleTheme },
    { label: `Switch units to ${units === 'mL' ? 'L' : 'mL'}`, run: toggleUnits },
  ]
  const filter = (item: Item) => item.label.toLowerCase().includes(query.trim().toLowerCase())
  const filteredPages = pages.filter(filter), filteredActions = actions.filter(filter)
  const items = [...filteredPages, ...filteredActions]
  const active = Math.min(selected, Math.max(0, items.length - 1))
  useEffect(() => { if (open) resultsRef.current?.querySelector('.palette-item.selected')?.scrollIntoView({ block: 'nearest' }) }, [active, open])
  function run(item: Item) { item.run(); onOpenChange(false); setQuery(''); setSelected(0) }
  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); if (items.length) setSelected(current => (current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length) }
    if (event.key === 'Enter' && !event.nativeEvent.isComposing && event.keyCode !== 229 && items[active]) { event.preventDefault(); run(items[active]) }
  }
  function row(item: Item, index: number) { return <button key={item.label} type="button" className={`palette-item${index === active ? ' selected' : ''}`} onMouseEnter={() => setSelected(index)} onClick={() => run(item)}>{index === active && <motion.span className="palette-highlight" layoutId="palette-highlight" transition={snappy}/>}<span className="palette-item-content">{item.label}</span>{item.shortcut && <span className="palette-shortcut"><kbd>G</kbd><kbd>{item.shortcut.toUpperCase()}</kbd></span>}</button> }
  return <Dialog.Root open={open} onOpenChange={next => { onOpenChange(next); if (!next) { setQuery(''); setSelected(0) } }}><Dialog.Portal><Dialog.Backdrop className="palette-backdrop"/><Dialog.Popup className="palette" onKeyDown={handleKeyDown}><Dialog.Title className="sr-only">Command palette</Dialog.Title><div className="palette-search"><Search size={19} aria-hidden="true"/><input autoFocus placeholder="Search pages and actions..." aria-label="Search pages and actions" value={query} onChange={event => { setQuery(event.target.value); setSelected(0) }}/><kbd>ESC</kbd></div><div ref={resultsRef} className="palette-results">{filteredPages.length > 0 && <div className="palette-group"><p>Pages</p>{filteredPages.map((item, index) => row(item, index))}</div>}{filteredActions.length > 0 && <div className="palette-group"><p>Actions</p>{filteredActions.map((item, index) => row(item, filteredPages.length + index))}</div>}{items.length === 0 && <p className="palette-empty">No matching pages or actions.</p>}</div><div className="palette-footer"><span><kbd>↑</kbd> <kbd>↓</kbd> to navigate</span><span><kbd>↵</kbd> to select</span></div></Dialog.Popup></Dialog.Portal></Dialog.Root>
}
