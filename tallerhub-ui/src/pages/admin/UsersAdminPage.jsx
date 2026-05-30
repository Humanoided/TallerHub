import React, { useEffect, useMemo, useState } from 'react'

import { api } from '../../api/tallerhubApi.js'
import { useToast } from '../../contexts/ToastContext.jsx'
import { useConfirm } from '../../contexts/ConfirmContext.jsx'

import Button from '../../components/ui/Button.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Modal from '../../components/ui/Modal.jsx'
import TextInput from '../../components/ui/TextInput.jsx'
import SelectInput from '../../components/ui/SelectInput.jsx'
import Skeleton from '../../components/ui/Skeleton.jsx'

function roleVariant(role) {
  switch (role) {
    case 'ADMIN':
      return 'danger'
    case 'ORGANIZER':
      return 'brand'
    case 'ATTENDEE':
      return 'neutral'
    default:
      return 'neutral'
  }
}

const roleOptions = [
  { value: 'ATTENDEE', label: 'ATTENDEE' },
  { value: 'ORGANIZER', label: 'ORGANIZER' },
  { value: 'ADMIN', label: 'ADMIN' }
]

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase()
}

export default function UsersAdminPage() {
  const { addToast } = useToast()
  const { confirm } = useConfirm()

  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')

  const [modal, setModal] = useState({
    open: false,
    mode: 'create',
    user: null
  })

  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'ATTENDEE',
    password: ''
  })

  function openCreate() {
    setForm({ name: '', email: '', role: 'ATTENDEE', password: '' })
    setModal({ open: true, mode: 'create', user: null })
  }

  function openEdit(user) {
    setForm({
      name: user?.name || '',
      email: user?.email || '',
      role: user?.role || 'ATTENDEE',
      password: ''
    })
    setModal({ open: true, mode: 'edit', user })
  }

  function closeModal() {
    setModal({ open: false, mode: 'create', user: null })
  }

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const data = await api.listUsers()
      setUsers(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message)
      setUsers([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return [...users]
      .filter((u) => {
        if (role && u.role !== role) return false
        if (q) {
          const hay = `${u.name || ''} ${u.email || ''} ${u.role || ''}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => String(a.id).localeCompare(String(b.id)))
  }, [users, search, role])

  function validate() {
    const name = form.name.trim()
    const email = normalizeEmail(form.email)

    if (!name) return 'El nombre es obligatorio'
    if (!email || !email.includes('@')) return 'El email no es válido'

    if (modal.mode === 'create') {
      if (!form.password || form.password.length < 4) return 'La contraseña debe tener mínimo 4 caracteres'
    }

    return null
  }

  async function save() {
    const errMsg = validate()
    if (errMsg) {
      addToast(errMsg, 'error')
      return
    }

    setBusy(true)
    try {
      const payload = {
        name: form.name.trim(),
        email: normalizeEmail(form.email),
        role: form.role
      }

      // Backend usa passwordHash. En modo demo lo mandamos "tal cual".
      if (modal.mode === 'create') {
        payload.passwordHash = form.password
        await api.createUser(payload)
        addToast('Usuario creado ✅', 'success')
      } else {
        if (form.password) payload.passwordHash = form.password
        await api.updateUser(modal.user.id, payload)
        addToast('Usuario actualizado ✅', 'success')
      }

      closeModal()
      await load()
    } catch (err) {
      addToast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  async function remove(user) {
    const ok = await confirm({
      title: 'Eliminar usuario',
      message: `Vas a eliminar a ${user.name} (${user.email}). Esta acción no se puede deshacer.`,
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      variant: 'danger',
      dangerous: true
    })
    if (!ok) return

    setBusy(true)
    try {
      await api.deleteUser(user.id)
      addToast('Usuario eliminado', 'info')
      await load()
    } catch (err) {
      addToast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="container page">
      <section className="panel">
        <div className="panel-header" style={{ marginTop: 0 }}>
          <div>
            <h1 className="h2">Admin • Usuarios</h1>
            <div className="muted">CRUD de usuarios (modelo <strong>User</strong>). Para demo / administración.</div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Button variant="secondary" onClick={load} disabled={loading || busy}>{loading ? 'Cargando…' : 'Refrescar'}</Button>
            <Button onClick={openCreate} disabled={busy}>+ Crear usuario</Button>
          </div>
        </div>

        {error ? (
          <div className="alert alert-warning">
            <strong>Error:</strong> {error}
          </div>
        ) : null}

        <div className="card card-form" style={{ marginTop: 12 }}>
          <div className="filters-grid">
            <TextInput label="Buscar" value={search} onChange={setSearch} placeholder="Nombre, email o rol..." />
            <SelectInput
              label="Rol"
              value={role}
              onChange={setRole}
              options={[{ value: '', label: 'Todos' }, ...roleOptions]}
            />
          </div>
        </div>

        <div style={{ height: 12 }} />

        {loading ? (
          <div className="card" style={{ padding: 16 }}>
            <Skeleton height={18} style={{ marginBottom: 10 }} />
            <Skeleton height={18} style={{ marginBottom: 10 }} />
            <Skeleton height={18} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="alert alert-info">No hay usuarios para este filtro.</div>
        ) : (
          <div className="card" style={{ padding: 0 }}>
            <div className="table" style={{ '--cols': '90px 1fr 1.6fr 140px 240px' }}>
              <div className="table-row table-head">
                <div>ID</div>
                <div>Nombre</div>
                <div>Email</div>
                <div>Rol</div>
                <div style={{ textAlign: 'right' }}>Acciones</div>
              </div>

              {filtered.map((u) => (
                <div key={u.id} className="table-row">
                  <div style={{ fontWeight: 900 }}>#{u.id}</div>
                  <div style={{ fontWeight: 700 }}>{u.name}</div>
                  <div className="muted">{u.email}</div>
                  <div><Badge variant={roleVariant(u.role)}>{u.role}</Badge></div>
                  <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                    <Button variant="secondary" size="sm" onClick={() => openEdit(u)} disabled={busy}>Editar</Button>
                    <Button variant="danger" size="sm" onClick={() => remove(u)} disabled={busy}>Eliminar</Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <Modal
        open={modal.open}
        title={modal.mode === 'create' ? 'Crear usuario' : 'Editar usuario'}
        onClose={closeModal}
        footer={
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <Button variant="ghost" onClick={closeModal} disabled={busy}>Cancelar</Button>
            <Button onClick={save} disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</Button>
          </div>
        }
      >
        <div className="stack">
          <TextInput label="Nombre" value={form.name} onChange={(v) => setForm((s) => ({ ...s, name: v }))} placeholder="Nombre completo" />
          <TextInput label="Email" value={form.email} onChange={(v) => setForm((s) => ({ ...s, email: v }))} placeholder="correo@dominio.com" />
          <SelectInput label="Rol" value={form.role} onChange={(v) => setForm((s) => ({ ...s, role: v }))} options={roleOptions} />
          <TextInput
            label={modal.mode === 'create' ? 'Contraseña' : 'Nueva contraseña (opcional)'}
            value={form.password}
            onChange={(v) => setForm((s) => ({ ...s, password: v }))}
            placeholder={modal.mode === 'create' ? 'Mínimo 4 caracteres' : 'Déjala vacía para no cambiar'}
            type="password"
          />
          <div className="muted" style={{ fontSize: 13 }}>
            Nota: el backend guarda <strong>passwordHash</strong> en modo demo. En una versión industrial se guardaría un hash real.
          </div>
        </div>
      </Modal>
    </div>
  )
}
