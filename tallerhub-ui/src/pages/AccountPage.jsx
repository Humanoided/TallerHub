import React, { useState } from 'react'
import { Link } from 'react-router-dom'

import { useAuth } from '../contexts/AuthContext.jsx'
import { useToast } from '../contexts/ToastContext.jsx'

import Button from '../components/ui/Button.jsx'
import TextInput from '../components/ui/TextInput.jsx'

export default function AccountPage() {
  const { currentUser, updateProfile, resetDemo } = useAuth()
  const { addToast } = useToast()

  const [name, setName] = useState(currentUser?.name || '')
  const [busy, setBusy] = useState(false)

  async function save() {
    const value = name.trim()
    if (!value) {
      addToast('El nombre no puede estar vacío', 'error')
      return
    }

    setBusy(true)
    try {
      await updateProfile({ name: value })
      addToast('Perfil actualizado ✅', 'success')
    } catch (err) {
      addToast(err.message || 'No se pudo actualizar', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="container page">
      <section className="panel">
        <div className="panel-header" style={{ marginTop: 0 }}>
          <div>
            <h1 className="h2">Mi cuenta</h1>
            <div className="muted">Perfil básico + acceso rápido a sesiones.</div>
          </div>
          <div className="row">
            <Button variant="secondary" onClick={() => { resetDemo(); addToast('Demo reiniciado', 'info') }} disabled={busy}>Reset demo</Button>
          </div>
        </div>

        <div className="card card-form">
          <div className="form-grid">
            <TextInput label="Nombre" value={name} onChange={setName} placeholder="Tu nombre" />
            <TextInput label="Correo" value={currentUser?.email || ''} onChange={() => {}} disabled />
            <TextInput label="Rol" value={currentUser?.role || ''} onChange={() => {}} disabled />
            <TextInput label="ID" value={String(currentUser?.id || '')} onChange={() => {}} disabled />
          </div>

          <div className="form-actions">
            <Button onClick={save} disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</Button>
            <Link className="link" to="/sessions">Ver sesiones</Link>
          </div>

          <div className="muted" style={{ fontSize: 13, marginTop: 10 }}>
            Tip: si estás probando el módulo de sesiones, el login crea un refresh token automático.
          </div>
        </div>
      </section>
    </div>
  )
}
