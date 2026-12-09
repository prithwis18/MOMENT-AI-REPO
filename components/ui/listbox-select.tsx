'use client'

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Check, ChevronDown } from 'lucide-react'

type Option = { value: string; label: string }

export function ListboxSelect({ label, options, value, onChange }: { label: string; options: Option[]; value: string; onChange: (value: string) => void }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const selectedIndex = Math.max(0, options.findIndex(option => option.value === value))

  useEffect(() => {
    if (!open) return
    listRef.current?.focus()
    const onPointerDown = (event: PointerEvent) => { if (!rootRef.current?.contains(event.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  useEffect(() => { if (open) document.getElementById(`${id}-option-${active}`)?.scrollIntoView({ block: 'nearest' }) }, [open, active, id])

  function openAt(index: number) { setActive(index); setOpen(true) }
  function close() { setOpen(false); buttonRef.current?.focus() }
  function choose(index: number) { onChange(options[index].value); close() }

  function onButtonKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openAt(selectedIndex) }
    else if (event.key === 'ArrowUp') { event.preventDefault(); openAt(Math.max(0, selectedIndex - 1)) }
  }

  function onListKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    const last = options.length - 1
    switch (event.key) {
      case 'ArrowDown': event.preventDefault(); setActive(index => Math.min(last, index + 1)); break
      case 'ArrowUp': event.preventDefault(); setActive(index => Math.max(0, index - 1)); break
      case 'Home': event.preventDefault(); setActive(0); break
      case 'End': event.preventDefault(); setActive(last); break
      case 'Enter': case ' ': event.preventDefault(); choose(active); break
      case 'Escape': event.preventDefault(); close(); break
      case 'Tab': setOpen(false); break
      default: {
        const match = options.findIndex(option => option.label.toLowerCase().startsWith(event.key.toLowerCase()))
        if (event.key.length === 1 && match !== -1) setActive(match)
      }
    }
  }

  return <div className="listbox" ref={rootRef}>
    <button ref={buttonRef} type="button" className="listbox-button" aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}-list`} aria-label={`${label}: ${options[selectedIndex].label}`} onClick={() => open ? setOpen(false) : openAt(selectedIndex)} onKeyDown={onButtonKeyDown}>
      <span>{options[selectedIndex].label}</span><ChevronDown size={14} aria-hidden="true"/>
    </button>
    {open && <ul ref={listRef} id={`${id}-list`} className="listbox-list" role="listbox" tabIndex={-1} aria-label={label} aria-activedescendant={`${id}-option-${active}`} onKeyDown={onListKeyDown}>
      {options.map((option, index) => <li key={option.value} id={`${id}-option-${index}`} role="option" aria-selected={index === selectedIndex} data-active={index === active || undefined} className="listbox-option" onPointerMove={() => setActive(index)} onClick={() => choose(index)}>
        {option.label}{index === selectedIndex && <Check size={14} aria-hidden="true"/>}
      </li>)}
    </ul>}
  </div>
}
