// Synthetic demonstration data only. These values do not represent real measurements.
export const demo = {
  session: 'MNT-0248', date: 'Monday, 7 December', threshold: 500,
  volume: 342, projection: 526, rate: 12.4, elapsedMinutes: 102,
  quality: 96.2, confidence: 0.78,
  channels: [
    { name: 'Load cell', value: '1.42', unit: 'kg', tone: 'sky' },
    { name: 'Optical 680 nm', value: '0.84', unit: 'a.u.', tone: 'coral' },
    { name: 'Optical 940 nm', value: '0.79', unit: 'a.u.', tone: 'lavender' },
  ],
  events: [
    { minute: -26, time: '15:12', label: 'Baseline captured', tone: 'sky' },
    { minute: -12, time: '15:26', label: 'Rate increased', tone: 'amber' },
    { minute: 0, time: '15:38', label: 'Forecast updated', tone: 'lavender' },
  ],
  history: [36, 48, 63, 79, 95, 121, 139, 157, 182, 201, 231, 255, 285, 310, 342],
  forecast: [342, 390, 433, 479, 526],
  diagnostics: { quality: 96.2, sampleRate: 20, snr: 28.4, noiseFloor: '0.6', noiseUnit: 'g', lastSample: '15:42:08' },
  sensorDetails: [
    { label: 'LOAD MEASUREMENT', range: [0.4, 1.6], ticks: [0.5, 1, 1.5], stream: [0.52, 0.55, 0.54, 0.6, 0.63, 0.62, 0.68, 0.71, 0.7, 0.76, 0.79, 0.81, 0.8, 0.86, 0.9, 0.92, 0.95, 0.99, 1.01, 1.04, 1.08, 1.1, 1.13, 1.17, 1.2, 1.22, 1.27, 1.3, 1.33, 1.35, 1.39, 1.42], trace: [35, 40, 38, 47, 43, 54, 50, 57, 54, 62, 58, 68, 64, 71, 69, 75] },
    { label: 'OPTICAL ABSORBANCE · 680 NM', range: [0.6, 0.9], ticks: [0.65, 0.75, 0.85], stream: [0.71, 0.73, 0.72, 0.74, 0.73, 0.75, 0.76, 0.75, 0.77, 0.76, 0.78, 0.77, 0.79, 0.78, 0.8, 0.79, 0.8, 0.81, 0.8, 0.82, 0.81, 0.82, 0.83, 0.82, 0.83, 0.82, 0.84, 0.83, 0.84, 0.83, 0.85, 0.84], trace: [55, 49, 57, 51, 60, 55, 63, 58, 64, 60, 67, 61, 69, 65, 71, 67] },
    { label: 'OPTICAL ABSORBANCE · 940 NM', range: [0.6, 0.9], ticks: [0.65, 0.75, 0.85], stream: [0.68, 0.69, 0.69, 0.7, 0.7, 0.71, 0.7, 0.72, 0.72, 0.73, 0.72, 0.73, 0.74, 0.74, 0.75, 0.74, 0.75, 0.76, 0.75, 0.76, 0.77, 0.76, 0.77, 0.77, 0.78, 0.77, 0.78, 0.78, 0.79, 0.78, 0.79, 0.79], trace: [42, 47, 43, 50, 48, 55, 51, 58, 55, 61, 58, 64, 61, 66, 63, 69] },
  ],
  prediction: {
    horizon: 15, band: 46,
    signals: [{ name: 'Load cell trend', weight: 0.42 }, { name: '680 nm slope', weight: 0.31 }, { name: '940 nm slope', weight: 0.19 }, { name: 'Rate of change', weight: 0.08 }],
    history: [
      { id: 'P-0248-06', time: '15:38', projected: 526 },
      { id: 'P-0248-05', time: '15:28', projected: 492 },
      { id: 'P-0248-04', time: '15:18', projected: 458 },
      { id: 'P-0248-03', time: '15:08', projected: 421 },
      { id: 'P-0248-02', time: '14:58', projected: 389 },
    ],
  },
}
export type SessionStatus = 'Simulating' | 'Complete' | 'Review' | 'Archived'
export type SessionRecord = { id: string; date: string; started: string; duration: string; peak: number; status: SessionStatus; channels: number; curve: number[] }
function sessionCurve(peak: number, phase: number) {
  return Array.from({ length: 15 }, (_, i) => {
    const t = i / 14
    const wobble = i > 0 && i < 14 ? Math.sin(i * 1.7 + phase) * peak * 0.015 : 0
    return Math.round(peak * (0.1 + 0.9 * Math.pow(t, 1.15)) + wobble)
  })
}
export const sessions: SessionRecord[] = [
  { id: 'MNT-0248', date: '7 Dec 2026', started: '14:00', duration: '01:42', peak: 342, status: 'Simulating', channels: 3, curve: demo.history },
  { id: 'MNT-0247', date: '4 Dec 2026', started: '09:18', duration: '01:06', peak: 396, status: 'Archived', channels: 3, curve: sessionCurve(396, 0.4) },
  { id: 'MNT-0246', date: '3 Dec 2026', started: '13:42', duration: '01:23', peak: 455, status: 'Complete', channels: 3, curve: sessionCurve(455, 1.1) },
  { id: 'MNT-0245', date: '2 Dec 2026', started: '10:05', duration: '00:49', peak: 287, status: 'Review', channels: 2, curve: sessionCurve(287, 2.3) },
  { id: 'MNT-0244', date: '30 Nov 2026', started: '15:27', duration: '01:11', peak: 368, status: 'Complete', channels: 3, curve: sessionCurve(368, 3.2) },
  { id: 'MNT-0243', date: '27 Nov 2026', started: '08:54', duration: '00:58', peak: 412, status: 'Archived', channels: 3, curve: sessionCurve(412, 4.6) },
]
export const models = {
  r2: 0.84,
  measured: demo.history,
  model: [40, 52, 60, 82, 99, 116, 141, 163, 176, 207, 225, 260, 279, 318, 336],
  baselines: [
    { name: 'Example model', value: 0.84, tone: 'lavender' },
    { name: 'Linear baseline', value: 0.72, tone: 'muted' },
    { name: 'Persistence baseline', value: 0.68, tone: 'muted' },
  ],
}
export const calibrationChannels = [
  { name: 'Load cell', tone: 'sky', baseline: '1.420', unit: 'kg' },
  { name: 'Optical 680 nm', tone: 'coral', baseline: '0.842', unit: 'a.u.' },
  { name: 'Optical 940 nm', tone: 'lavender', baseline: '0.791', unit: 'a.u.' },
]
export const navigation = [
  { label: 'Dashboard', href: '/' }, { label: 'Sensors', href: '/sensors' },
  { label: 'Predictions', href: '/predictions' }, { label: 'Sessions', href: '/sessions' },
  { label: 'Reports', href: '/reports' }, { label: 'Models', href: '/models' },
  { label: 'Calibration', href: '/calibration' }, { label: 'Machine', href: '/machine' }, { label: 'Settings', href: '/settings' },
  { label: 'About', href: '/about' },
]
export function momentAt(offset: number, tick: number) {
  const position = Math.max(0, Math.min(1, (offset + 59) / 59))
  const point = position * (demo.history.length - 1)
  const index = Math.floor(point)
  const volume = demo.history[index] + ((demo.history[Math.min(index + 1, demo.history.length - 1)] - demo.history[index]) * (point - index))
  const liveAdjustment = offset === 0 ? Math.round(Math.sin(tick * 0.7) * 2) : 0
  return { volume: Math.round(volume + liveAdjustment), projection: Math.round(volume + (demo.projection - demo.volume) * position + liveAdjustment), rate: Math.round((6.2 + 6.2 * position + (offset === 0 ? Math.sin(tick * .7) * .1 : 0)) * 10) / 10, elapsedMinutes: Math.round(demo.elapsedMinutes + offset), quality: Math.round((94 + 2.2 * position) * 10) / 10, confidence: Math.round((.64 + .14 * position) * 100) / 100 }
}
