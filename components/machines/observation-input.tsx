'use client'

import { useState } from 'react'
import { deviceMeasurements, parseBenchSnapshot } from '@/lib/integrations/observations'

type BenchPort = {
  open(options: { baudRate: number }): Promise<void>
  close(): Promise<void>
  readable: ReadableStream<Uint8Array> | null
  writable: WritableStream<Uint8Array> | null
}

export function ObservationInput() {
  const [snapshot, setSnapshot] = useState('')
  const [measurementTime, setMeasurementTime] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const reading = snapshot ? parseBenchSnapshot(snapshot) : null

  async function capture() {
    const serial = (navigator as Navigator & { serial?: { requestPort(): Promise<BenchPort> } }).serial
    if (!serial) { setMessage('Use a browser with Web Serial support to capture over USB.'); return }
    setSnapshot('')
    setMessage('')
    setBusy(true)
    let port: BenchPort | undefined
    let reader: ReadableStreamDefaultReader<Uint8Array> | undefined
    let writer: WritableStreamDefaultWriter<Uint8Array> | undefined
    let opened = false
    let timeout: ReturnType<typeof setTimeout> | undefined
    try {
      port = await serial.requestPort()
      await port.open({ baudRate: 115200 })
      opened = true
      reader = port.readable?.getReader()
      writer = port.writable?.getWriter()
      if (!reader || !writer) throw new Error('USB streams unavailable')
      const activeReader = reader
      const activeWriter = writer
      timeout = setTimeout(() => {
        void activeReader.cancel().catch(() => {})
        void activeWriter.abort().catch(() => {})
      }, 3500)
      await writer.write(new TextEncoder().encode('TELEMETRY\n'))
      const decoder = new TextDecoder()
      let buffer = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const lines = (buffer + decoder.decode(value, { stream: true })).split('\n')
        buffer = (lines.pop() ?? '').slice(-2048)
        for (const line of lines) {
          const candidate = line.trim()
          if (candidate.length > 1024) continue
          const parsed = parseBenchSnapshot(candidate)
          if (!parsed) continue
          setSnapshot(candidate)
          setMeasurementTime(new Date().toISOString().slice(0, 19))
          setMessage(parsed.device_fault ? 'Device fault captured. Sensor values are unavailable.' : 'ESP32 snapshot captured.')
          return
        }
      }
      setMessage('No usable snapshot. Arm the ESP32 and close other serial monitors, then retry.')
    } catch {
      setMessage('USB capture failed. Check the cable, port permission, and serial monitor.')
    } finally {
      clearTimeout(timeout)
      reader?.releaseLock()
      writer?.releaseLock()
      if (opened) await port?.close().catch(() => {})
      setBusy(false)
    }
  }

  return <>
    <label>Measurement time (UTC)<input type="datetime-local" step="1" name="measurement_time_utc" required value={measurementTime} onChange={event => {
      setMeasurementTime(event.target.value)
      setSnapshot('')
      setMessage('')
    }}/></label>
    <input type="hidden" name="bench_snapshot" value={snapshot}/>
    <button type="button" className="control-button secondary" disabled={busy} onClick={capture}>{busy ? 'Reading ESP32…' : 'Capture ESP32 over USB'}</button>
    {message && <p role="status">{message}</p>}
    {reading && <dl className="machine-metadata">{deviceMeasurements.map(([key, label, unit]) =>
      <div key={key}><dt>{label}</dt><dd>{reading[key] === null ? 'Unavailable' : `${reading[key]} ${unit}`}</dd></div>
    )}</dl>}
  </>
}
