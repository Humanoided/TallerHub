import React from 'react'

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n))
}

export default function ProgressBar({ value = 0, label }) {
  const pct = clamp(Number(value) || 0, 0, 100)
  return (
    <div className="progress">
      <div className="progress-top">
        {label ? <div className="progress-label">{label}</div> : <div />}
        <div className="progress-value">{pct.toFixed(0)}%</div>
      </div>
      <div className="progress-track" aria-hidden="true">
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
