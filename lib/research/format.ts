export function dateTime(value: string) {
  return new Date(value).toISOString().slice(0, 19).replace('T', ' ') + ' UTC'
}

export function chartTime(value: string) {
  return new Date(value).toISOString().slice(5, 16).replace('T', ' ') + ' UTC'
}

export function researchVolume(value: number, units: 'mL' | 'L') {
  return units === 'L' ? (value / 1000).toFixed(3) : String(value)
}
