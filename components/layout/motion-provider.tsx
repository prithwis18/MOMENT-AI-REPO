'use client'

import { createContext, useContext, type ReactNode } from 'react'
import { useMediaQuery } from '@/components/ui/use-media-query'

const ReducedMotionContext = createContext(false)

export function MotionProvider({ children }: { children: ReactNode }) {
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  return <ReducedMotionContext.Provider value={reduced}>
    {children}
  </ReducedMotionContext.Provider>
}

export function useReducedMotion() {
  return useContext(ReducedMotionContext)
}
