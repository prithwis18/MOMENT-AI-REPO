'use client'

import type { ComponentProps, ReactElement, ReactNode } from 'react'
import { motion } from 'framer-motion'
import { useReducedMotion } from '@/components/layout/motion-provider'
import { duration, ease } from '@/lib/motion'
import { Menu } from '@base-ui/react/menu'
import { Popover as BasePopover } from '@base-ui/react/popover'
import { Switch } from '@base-ui/react/switch'
import { Toggle as BaseToggle } from '@base-ui/react/toggle'
import { ToggleGroup } from '@base-ui/react/toggle-group'
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip'

export type ChipTone = 'sage' | 'lavender' | 'amber' | 'sky' | 'neutral'

export function Chip({ tone = 'sage', children }: { tone?: ChipTone; children: ReactNode }) {
  return <span className={`chip ${tone}`}><span className="dot" style={{ '--tone': `var(--${tone === 'neutral' ? 'muted' : tone})` } as React.CSSProperties}/>{children}</span>
}

export function SegmentedControl({ label, options, value, onChange }: { label: string; options: { value: string; label: string }[]; value: string; onChange: (value: string) => void }) {
  return <ToggleGroup className="segmented-control" aria-label={label} value={[value]} onValueChange={next => { if (next[0]) onChange(next[0]) }}>{options.map(option => <BaseToggle className="segmented-item" key={option.value} value={option.value}>{option.label}</BaseToggle>)}</ToggleGroup>
}

export function Toggle(props: ComponentProps<typeof Switch.Root>) {
  return <Switch.Root {...props} className="toggle"><Switch.Thumb className="toggle-thumb"/></Switch.Root>
}

export function Tooltip({ label, children }: { label: string; children: ReactElement }) {
  return <BaseTooltip.Provider><BaseTooltip.Root><BaseTooltip.Trigger render={children}/><BaseTooltip.Portal><BaseTooltip.Positioner sideOffset={8}><BaseTooltip.Popup className="control-tooltip">{label}</BaseTooltip.Popup></BaseTooltip.Positioner></BaseTooltip.Portal></BaseTooltip.Root></BaseTooltip.Provider>
}

export function Popover({ trigger, title, children }: { trigger: ReactElement; title: string; children: ReactNode }) {
  return <BasePopover.Root><BasePopover.Trigger render={trigger}/><BasePopover.Portal><BasePopover.Positioner className="control-positioner" sideOffset={8} align="end"><BasePopover.Popup className="control-popover"><BasePopover.Title className="control-popover-title">{title}</BasePopover.Title><BasePopover.Description className="control-popover-description">{children}</BasePopover.Description></BasePopover.Popup></BasePopover.Positioner></BasePopover.Portal></BasePopover.Root>
}

export function Dropdown({ label, items }: { label: string; items: { label: string; onSelect: () => void }[] }) {
  return <Menu.Root><Menu.Trigger className="control-button secondary">{label} <span aria-hidden="true">⌄</span></Menu.Trigger><Menu.Portal><Menu.Positioner className="control-positioner" sideOffset={8} align="start"><Menu.Popup className="control-menu">{items.map(item => <Menu.Item className="control-menu-item" key={item.label} onClick={item.onSelect}>{item.label}</Menu.Item>)}</Menu.Popup></Menu.Positioner></Menu.Portal></Menu.Root>
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  const reduced = useReducedMotion()
  return <motion.div className="empty-state" initial={{ opacity: 0, y: reduced ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: duration.base, ease }}><h2 className="card-title">{title}</h2><p>{description}</p></motion.div>
}
