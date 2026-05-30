import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'

import Modal from '../components/ui/Modal.jsx'
import Button from '../components/ui/Button.jsx'

/**
 * ConfirmContext
 *
 * Reemplaza window.confirm() por un modal global, bonito y controlado.
 *
 * Ejemplo:
 *   const { confirm } = useConfirm()
 *   const ok = await confirm({
 *     title: 'Eliminar evento',
 *     message: 'Esto eliminará el evento. ¿Deseas continuar?',
 *     confirmText: 'Eliminar',
 *     cancelText: 'Cancelar',
 *     variant: 'danger',
 *     dangerous: true
 *   })
 */

const ConfirmContext = createContext(null)

export function ConfirmProvider({ children }) {
  const resolverRef = useRef(null)

  const [state, setState] = useState({
    open: false,
    title: 'Confirmar',
    message: '',
    confirmText: 'Confirmar',
    cancelText: 'Cancelar',
    variant: 'primary',
    dangerous: false
  })

  const confirm = useCallback((opts = {}) => {
    const next = {
      open: true,
      title: opts.title || 'Confirmar',
      message: opts.message || '',
      confirmText: opts.confirmText || 'Confirmar',
      cancelText: opts.cancelText || 'Cancelar',
      variant: opts.variant || 'primary',
      dangerous: Boolean(opts.dangerous)
    }

    setState(next)

    return new Promise((resolve) => {
      resolverRef.current = resolve
    })
  }, [])

  const close = useCallback((result) => {
    setState((s) => ({ ...s, open: false }))
    if (resolverRef.current) {
      resolverRef.current(Boolean(result))
      resolverRef.current = null
    }
  }, [])

  const value = useMemo(() => ({ confirm }), [confirm])

  const confirmVariant =
    state.variant === 'danger' ? 'danger' : state.variant === 'secondary' ? 'secondary' : 'primary'

  return (
    <ConfirmContext.Provider value={value}>
      {children}

      <Modal
        open={state.open}
        title={state.title}
        onClose={() => close(false)}
        footer={
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <Button variant="ghost" onClick={() => close(false)}>
              {state.cancelText}
            </Button>
            <Button variant={confirmVariant} onClick={() => close(true)}>
              {state.confirmText}
            </Button>
          </div>
        }
      >
        <div className="confirm-body">
          {state.message ? <p style={{ marginTop: 0 }}>{state.message}</p> : null}
          {state.dangerous ? (
            <div className="alert alert-danger" style={{ marginTop: 12 }}>
              <strong>Acción irreversible:</strong> revisa antes de confirmar.
            </div>
          ) : null}
        </div>
      </Modal>
    </ConfirmContext.Provider>
  )
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext)
  if (!ctx) throw new Error('useConfirm debe usarse dentro de ConfirmProvider')
  return ctx
}
