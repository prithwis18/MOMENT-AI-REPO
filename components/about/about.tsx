'use client'

import { motion } from 'framer-motion'
import Image from 'next/image'
import { fadeUp, stagger } from '@/lib/motion'
import { useSystemStatus } from '@/components/layout/system-status'

const hardwareLabels = { offline: 'Disconnected', connected: 'Connected', reconnecting: 'Reconnecting', unknown: 'Unavailable' }

export function About() {
  const status = useSystemStatus()

  return <>
    <div className="intro"><h1>About MOMENT AI</h1></div>
    <motion.div className="dashboard about-top" variants={stagger} initial="hidden" animate="visible">
      <motion.section variants={fadeUp} className="card about-logo" aria-label="MOMENT AI">
        <div className="about-logo-glow"><Image src="/brand/moment-logo.webp" alt="" width={325} height={540} unoptimized className="about-logo-image"/></div>
        <span className="wordmark">MOMENT <span className="brand-accent">AI</span></span>
      </motion.section>
      <div className="side-stats">
        <motion.section variants={fadeUp} className="card about-copy">
          <h2 className="card-title">Research use</h2>
          <p className="about-text">MOMENT AI explores maternal blood-loss monitoring through sensor visualization and forecasting.</p>
          <p className="chart-subtitle">For research use only. Do not use for clinical decisions.</p>
        </motion.section>
        <motion.section variants={fadeUp} className="card" id="system-status">
          <h2 className="card-title">System status</h2>
          <dl className="diagnostic-rows">
            <div className="diagnostic-row"><dt>Hardware</dt><dd className="detail-value">{hardwareLabels[status.hardware]}</dd></div>
            <div className="diagnostic-row"><dt>Model version</dt><dd className="detail-value">{status.modelVersion ?? (status.available ? 'No active model' : 'Unavailable')}</dd></div>
            <div className="diagnostic-row"><dt>Dashboard data</dt><dd className="detail-value">{status.hardware === 'connected' ? 'Live ESP32 readings' : status.available ? 'Waiting for a recent ESP32 reading' : 'Availability unconfirmed'}</dd></div>
          </dl>
        </motion.section>
      </div>
    </motion.div>
  </>
}
