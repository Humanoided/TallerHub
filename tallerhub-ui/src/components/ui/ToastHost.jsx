import React from 'react'
import { useToast } from '../../contexts/ToastContext.jsx'

export default function ToastHost() {
  const { toasts, removeToast } = useToast()

  return (
    <div className="toast-host" aria-live="polite" aria-relevant="additions">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.type}`}>
          <div className="toast-message">{t.message}</div>
          <button className="icon-btn" type="button" onClick={() => removeToast(t.id)} aria-label="Cerrar">✕</button>
        </div>
      ))}
    </div>
  )
}
