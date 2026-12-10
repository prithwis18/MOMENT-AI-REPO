import { redirect } from 'next/navigation'

export default function Page() {
  redirect('/machine?tab=calibration')
}
