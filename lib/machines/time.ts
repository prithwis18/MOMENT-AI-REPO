const kolkataTime = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium', timeStyle: 'medium', timeZone: 'Asia/Kolkata',
})

export function displayTime(value: string | null | undefined) {
  return value ? kolkataTime.format(new Date(value)) + ' IST' : '—'
}
