'use client'

import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cn } from '@/lib/utils'

export function Button({ className, variant = 'primary', ...props }: ButtonPrimitive.Props & { variant?: 'primary' | 'secondary' | 'icon' | 'ghost' }) {
  return <ButtonPrimitive {...props} className={cn('control-button', variant, typeof className === 'string' ? className : undefined)} />
}
