'use client'

import { animate, useMotionValue } from 'framer-motion'
import { useReducedMotion } from '@/components/layout/motion-provider'
import { useEffect, useRef, useState } from 'react'
import { ease } from '@/lib/motion'

export function AnimatedNumber({ value, format = Math.round }: { value: number; format?: (value: number) => string | number }) {
  const reduceMotion = useReducedMotion()
  const number = useMotionValue(0)
  const [display, setDisplay] = useState(value)
  const first = useRef(true)
  useEffect(() => {
    if (reduceMotion) { number.set(value); setDisplay(value); first.current = false; return }
    const controls = animate(number, value, { duration: first.current ? 1 : 0.25, ease, onUpdate: setDisplay })
    first.current = false
    return () => controls.stop()
  }, [value, number, reduceMotion])
  return <span className="animated-number"><span aria-hidden="true" className="animated-number-placeholder">{format(value)}</span><span className="animated-number-value">{format(display)}</span></span>
}
