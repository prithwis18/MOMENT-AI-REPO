export function volumeScale(threshold: number) {
  const max = Math.max(600, Math.ceil((threshold + 1) / 200) * 200)
  const ticks = Array.from({ length: max / 200 + 1 }, (_, i) => i * 200)
  return { max, ticks }
}
