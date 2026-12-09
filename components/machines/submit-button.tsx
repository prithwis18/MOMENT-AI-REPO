'use client'
import { useFormStatus } from 'react-dom'
export function SubmitButton({ children, primary = false }: { children: React.ReactNode; primary?: boolean }) {
  const { pending } = useFormStatus()
  return <button className={primary ? 'control-button primary' : 'control-button secondary'} disabled={pending}>{pending ? 'Saving…' : children}</button>
}
