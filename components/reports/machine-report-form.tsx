import { Fields } from '@/components/machines/forms'
import { SubmitButton } from '@/components/machines/submit-button'
import { machineAction } from '@/app/machines/actions'

export function ReportForm({ id, item }: { id: string; item?: { id: string; title: string; summary: string } }) {
  return <form className="machine-form" action={machineAction}><Fields machine={id} tab="reports" operation="report" record={item?.id}/>
    <label>Title<input required name="title" maxLength={100} defaultValue={item?.title}/></label>
    <label>Summary<textarea required name="summary" maxLength={2000} defaultValue={item?.summary}/></label>
    <SubmitButton>{item ? 'Save report' : 'Add report'}</SubmitButton>
  </form>
}
