import React from 'react'
import Spinner from './Spinner.jsx'

export default function FullPageLoader({ label = 'Cargando...' }) {
  return (
    <div className="fullpage-loader">
      <Spinner size={28} />
      <div className="fullpage-loader-label">{label}</div>
    </div>
  )
}
