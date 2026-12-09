import type { Metadata, Viewport } from 'next'
import { connection } from 'next/server'
import localFont from 'next/font/local'
import './globals.css'
import './pages.css'
import { SessionProvider } from '@/components/layout/session-context'
import { SystemStatusProvider } from '@/components/layout/system-status'
import { MotionProvider } from '@/components/layout/motion-provider'
import { supabaseConfig } from '@/lib/supabase/config'

const manrope = localFont({ src: './fonts/manrope.woff2', weight: '200 800', display: 'swap', variable: '--font-manrope' })
const geist = localFont({ src: './fonts/geist.woff2', weight: '100 900', display: 'swap', variable: '--font-display' })
export const metadata:Metadata = { title:'MOMENT AI', description:'A synthetic research demonstration of blood-loss monitoring.' }
export const viewport:Viewport = { viewportFit:'cover', colorScheme:'light dark', themeColor:[{media:'(prefers-color-scheme: light)',color:'#EDF8FA'},{media:'(prefers-color-scheme: dark)',color:'#0B0D0E'}] }
export default async function RootLayout({children}:{children:React.ReactNode}) { if (process.env.NODE_ENV === 'production') await connection(); return <html lang="en" className="bg-background" suppressHydrationWarning><body className={`${manrope.variable} ${geist.variable} font-sans`}><MotionProvider><SystemStatusProvider enabled={Boolean(process.env.MOMENT_INTEGRATION_STATUS_URL)}><SessionProvider syncAccount={Boolean(supabaseConfig())}>{children}</SessionProvider></SystemStatusProvider></MotionProvider></body></html> }
