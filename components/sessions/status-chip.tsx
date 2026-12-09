import type { SessionStatus } from '@/data/demo'
import { Chip, type ChipTone } from '@/components/ui/controls'

const statusTone: Record<SessionStatus, ChipTone> = { Simulating: 'sage', Complete: 'sky', Review: 'amber', Archived: 'neutral' }

export function StatusChip({ status }: { status: SessionStatus }) {
  return <Chip tone={statusTone[status]}>{status}</Chip>
}
