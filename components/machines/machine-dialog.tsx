'use client'

import Image from 'next/image'
import { Dialog } from '@base-ui/react/dialog'
import type { ReactNode } from 'react'

export function MachineDialog({ label, title, children }: { label: string; title: string; children: ReactNode }) {
  return <Dialog.Root>
    <Dialog.Trigger className="control-button secondary">{label}</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Backdrop className="palette-backdrop"/>
      <Dialog.Popup className="palette machine-dialog">
        <div className="machine-heading"><Dialog.Title className="card-title">{title}</Dialog.Title><Dialog.Close className="control-button secondary">Close</Dialog.Close></div>
        {children}
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
}

export function QuickAccessQr({ src }: { src: string }) {
  return <MachineDialog label="Quick access QR" title="Quick access QR">
    <Image src={src} width={256} height={256} alt="Scan to open this machine" unoptimized/>
  </MachineDialog>
}

export function DemoDashboardQr({ src }: { src: string }) {
  return <MachineDialog label="Demo Dashboard QR" title="Demo Dashboard QR">
    <p className="chart-subtitle">Scan to open the read-only Demo Dashboard.</p>
    <Image src={src} width={256} height={256} alt="Scan to open the Demo Dashboard" unoptimized/>
  </MachineDialog>
}
