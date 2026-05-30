import React, { useEffect, useMemo, useState } from 'react'

import { api } from '../../api/tallerhubApi.js'
import { useToast } from '../../contexts/ToastContext.jsx'
import { useConfirm } from '../../contexts/ConfirmContext.jsx'

import Button from '../../components/ui/Button.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Skeleton from '../../components/ui/Skeleton.jsx'
import TextInput from '../../components/ui/TextInput.jsx'
import SelectInput from '../../components/ui/SelectInput.jsx'

import { formatDateTime } from '../../utils/format.js'

function tokenStatus(token) {
  if (token?.revokedAt) return { label: 'REVOKED', variant: 'danger' }
  const exp = token?.expiresAt ? new Date(token.expiresAt) : null
  if (exp && exp.getTime && exp.getTime() < Date.now()) return { label: 'EXPIRED', variant: 'warning' }
  return { label: 'ACTIVE', variant: 'success' }
}

export default function SessionsAdminPage() {
  const { addToast } = useToast()
  const { confirm } = useConfirm()

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const data = await api.listRefreshTokens()
      setItems(data || [])
    } catch (err) {
      setError(err.message)
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return [...items]
      .filter((t) => {
        const st = tokenStatus(t).label
        if (status && st !== status) return false
        if (!q) return true
        const userEmail = t.user?.email || ''
        const userName = t.user?.name || ''
        const hay = `${t.id} ${userEmail} ${userName} ${t.userAgent || ''} ${t.ipAddress || ''}`.toLowerCase()
        return hay.includes(q)
      })
      .sort((a, b) => Number(b.id) - Number(a.id))
  }, [items, search, status])

  async function handleRevoke(id) {
    const ok = await confirm({
      title: 'Revocar sesión',
      message: '¿Revocar esta sesión?',
      confirmText: 'Revocar',
      cancelText: 'Cancelar',
      variant: 'danger'
    })
    if (!ok) return

    try {
      await api.revokeRefreshToken(id)
      addToast('Sesión revocada ✅', 'success')
      await load()
    } catch (err) {
      addToast(err.message || 'No se pudo revocar', 'error')
    }
  }

  async function handleDelete(id) {
    const ok = await confirm({
      title: 'Eliminar registro',
      message: '¿Eliminar definitivamente este registro de sesión?',
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      variant: 'danger'
    })
    if (!ok) return

    try {
      await api.deleteRefreshToken(id)
      addToast('Registro eliminado', 'info')
      await load()
    } catch (err) {
      addToast(err.message || 'No se pudo eliminar', 'error')
    }
  }

  return (
    <div className="container page">
      <section className="panel">
        <div className="panel-header" style={{ marginTop: 0 }}>
          <div>
            <h1 className="h2">Sesiones (Admin)</h1>
            <div className="muted">Vista global de refresh tokens (todas las sesiones del sistema).</div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Button variant="secondary" onClick={load} disabled={loading}>{loading ? 'Cargando...' : 'Refrescar'}</Button>
          </div>
        </div>

        {error && (
          <div className="alert alert-warning">
            <strong>Error:</strong> {error}
          </div>
        )}

        <div className="card card-form">
          <div className="filters-grid">
            <TextInput
              label="Buscar"
              value={search}
              onChange={setSearch}
              placeholder="Email, nombre o user-agent..."
            />
            <SelectInput
              label="Estado"
              value={status}
              onChange={setStatus}
              options={[
                { value: '', label: 'Todos' },
                { value: 'ACTIVE', label: 'ACTIVE' },
                { value: 'EXPIRED', label: 'EXPIRED' },
                { value: 'REVOKED', label: 'REVOKED' }
              ]}
            />
          </div>
        </div>

        {loading ? (
          <div className="card" style={{ padding: 16 }}>
            <Skeleton height={18} style={{ marginBottom: 10 }} />
            <Skeleton height={18} style={{ marginBottom: 10 }} />
            <Skeleton height={18} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="card" style={{ padding: 16 }}>
            <div className="muted">No hay sesiones para este filtro.</div>
          </div>
        ) : (
          <div className="card" style={{ padding: 0 }}>
            <div className="table" style={{ '--cols': '80px 160px 1.2fr 1.6fr 180px 180px 1fr' }}>
              <div className="table-row table-head">
                <div>ID</div>
                <div>Estado</div>
                <div>Usuario</div>
                <div>User-Agent</div>
                <div>Expira</div>
                <div>Revocada</div>
                <div>Acciones</div>
              </div>

              {filtered.map((t) => {
                const st = tokenStatus(t)
                return (
                  <div key={t.id} className="table-row">
                    <div>#{t.id}</div>
                    <div><Badge variant={st.variant}>{st.label}</Badge></div>
                    <div>
                      <div style={{ fontWeight: 800 }}>{t.user?.name || '—'}</div>
                      <div className="muted" style={{ fontSize: 13 }}>{t.user?.email || '—'}</div>
                    </div>
                    <div className="muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.userAgent || '—'}</div>
                    <div className="muted">{t.expiresAt ? formatDateTime(t.expiresAt) : '—'}</div>
                    <div className="muted">{t.revokedAt ? formatDateTime(t.revokedAt) : '—'}</div>
                    <div className="table-actions">
                      {!t.revokedAt ? (
                        <button className="linklike linklike-danger" onClick={() => handleRevoke(t.id)}>Revocar</button>
                      ) : null}
                      <button className="linklike linklike-danger" onClick={() => handleDelete(t.id)}>Eliminar</button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        <div className="card" style={{ padding: 16 }}>
          <h2 className="h3">Por qué esto suma a nivel industria</h2>
          <div className="muted" style={{ lineHeight: 1.5 }}>
            Un administrador normalmente puede detectar sesiones sospechosas, revocar accesos y auditar actividad.
            Aquí lo dejamos implementado como parte del proyecto integrador.
          </div>
        </div>
      </section>
    </div>
  )
}
