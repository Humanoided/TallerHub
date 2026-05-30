import React, { createContext, useCallback, useContext, useMemo, useState } from 'react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const addToast = useCallback((message, type = 'info', timeoutMs = 3500) => {
    const id = crypto?.randomUUID?.() ?? String(Date.now())
    const toast = { id, message, type }
    setToasts((prev) => [toast, ...prev].slice(0, 4))

    if (timeoutMs > 0) {
      window.setTimeout(() => removeToast(id), timeoutMs)
    }

    return id
  }, [removeToast])

  const value = useMemo(() => ({ toasts, addToast, removeToast }), [toasts, addToast, removeToast])

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast debe usarse dentro de ToastProvider')
  return ctx
}
