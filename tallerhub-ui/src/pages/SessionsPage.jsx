import React, { useEffect, useMemo, useState } from 'react'

import { api } from '../api/tallerhubApi.js'
import { useAuth } from '../contexts/AuthContext.jsx'
import { useToast } from '../contexts/ToastContext.jsx'
import { useConfirm } from '../contexts/ConfirmContext.jsx'

import Button from '../components/ui/Button.jsx'
import Badge from '../components/ui/Badge.jsx'
import Skeleton from '../components/ui/Skeleton.jsx'

import { formatDateTime } from '../utils/format.js'

// Nota: en esta versión "pro" las sesiones se crean en el backend al hacer login
// y se rotan automáticamente cuando se llama /api/auth/refresh.

function computeStatus(token) {
  const now = Date.now()
  const expires = token?.expiresAt ? new Date(token.expiresAt).getTime() : null
  const revoked = Boolean(token?.revokedAt)

  if (revoked) return 'REVOKED'
  if (expires && expires < now) return 'EXPIRED'
  return 'ACTIVE'
}

function statusVariant(status) {
  switch (status) {
    case 'ACTIVE':
      return 'success'
    case 'EXPIRED':
      return 'warning'
    case 'REVOKED':
      return 'danger'
    default:
      return 'neutral'
  }
}

export default function SessionsPage() {
  const { currentUser } = useAuth()
  const { addToast } = useToast()
  const { confirm } = useConfirm()

  const [tokens, setTokens] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function load() {
    if (!currentUser?.id) return
    setLoading(true)
    setError(null)
    try {
      const data = await api.listMyRefreshTokens()
      setTokens(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message)
      setTokens([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id])

  const stats = useMemo(() => {
    const total = tokens.length
    const active = tokens.filter((t) => computeStatus(t) === 'ACTIVE').length
    const revoked = tokens.filter((t) => computeStatus(t) === 'REVOKED').length
    const expired = tokens.filter((t) => computeStatus(t) === 'EXPIRED').length
    return { total, active, revoked, expired }
  }, [tokens])

  // No "createSession" manual: las sesiones se crean al autenticarse.

  async function revoke(token) {
    const ok = await confirm({
      title: 'Revocar sesión',
      message: `Vas a revocar la sesión #${token.id}. Esto marca revokedAt y deja el token inválido.`,
      confirmText: 'Revocar',
      cancelText: 'Cancelar',
      variant: 'danger',
      dangerous: true
    })
    if (!ok) return

    setBusy(true)
    try {
      await api.revokeRefreshToken(token.id)
      addToast('Sesión revocada ✅', 'success')
      await load()
    } catch (err) {
      addToast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  async function remove(token) {
    const ok = await confirm({
      title: 'Eliminar sesión',
      message: `Vas a eliminar la sesión #${token.id}. Recomendado solo para limpieza en desarrollo.`,
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      variant: 'danger',
      dangerous: true
    })
    if (!ok) return

    setBusy(true)
    try {
      await api.deleteRefreshToken(token.id)
      addToast('Sesión eliminada', 'info')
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
            <h1 className="h2">Sesiones</h1>
            <div className="muted">
              Gestión de sesiones (Refresh Tokens) creada automáticamente por el backend.
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Button variant="secondary" onClick={load} disabled={loading || busy}>
              {loading ? 'Cargando…' : 'Refrescar'}
            </Button>
          </div>
        </div>

        {error ? (
          <div className="alert alert-warning">
            <strong>Error:</strong> {error}
          </div>
        ) : null}

        <div className="grid" style={{ marginTop: 12 }}>
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="card stat-card">
                <Skeleton height={16} style={{ marginBottom: 8 }} />
                <Skeleton height={28} style={{ width: '60%' }} />
              </div>
            ))
          ) : (
            <>
              <div className="card stat-card">
                <div className="muted">Total</div>
                <div className="stat-value">{stats.total}</div>
              </div>
              <div className="card stat-card">
                <div className="muted">Activas</div>
                <div className="stat-value">{stats.active}</div>
              </div>
              <div className="card stat-card">
                <div className="muted">Expiradas</div>
                <div className="stat-value">{stats.expired}</div>
              </div>
              <div className="card stat-card">
                <div className="muted">Revocadas</div>
                <div className="stat-value">{stats.revoked}</div>
              </div>
            </>
          )}
        </div>

        <div className="panel-separator" />

        {loading ? (
          <div className="card" style={{ padding: 16 }}>
            <Skeleton height={18} style={{ marginBottom: 10 }} />
            <Skeleton height={18} style={{ marginBottom: 10 }} />
            <Skeleton height={18} />
          </div>
        ) : tokens.length === 0 ? (
          <div className="alert alert-info">
            No hay sesiones todavía. Inicia sesión para que el backend cree una sesión.
          </div>
        ) : (
          <div className="card" style={{ padding: 0 }}>
            <div className="table" style={{ '--cols': '90px 1fr 140px 2fr 260px' }}>
              <div className="table-row table-head">
                <div>ID</div>
                <div>Expira</div>
                <div>Estado</div>
                <div>User Agent</div>
                <div style={{ textAlign: 'right' }}>Acciones</div>
              </div>

              {tokens
                .slice()
                .sort((a, b) => String(b.id).localeCompare(String(a.id)))
                .map((t) => {
                  const status = computeStatus(t)
                  const isRevoked = status === 'REVOKED'

                  return (
                    <div key={t.id} className="table-row">
                      <div style={{ fontWeight: 900 }}>#{t.id}</div>
                      <div>{formatDateTime(t.expiresAt)}</div>
                      <div><Badge variant={statusVariant(status)}>{status}</Badge></div>
                      <div className="muted" style={{ maxWidth: 420, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {t.userAgent || '—'}
                      </div>
                      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                        {!isRevoked ? (
                          <Button variant="secondary" size="sm" onClick={() => revoke(t)} disabled={busy}>
                            Revocar
                          </Button>
                        ) : (
                          <Button variant="secondary" size="sm" disabled>
                            Revocada
                          </Button>
                        )}
                        <Button variant="danger" size="sm" onClick={() => remove(t)} disabled={busy}>
                          Eliminar
                        </Button>
                      </div>
                    </div>
                  )
                })}
            </div>

            <div className="table-actions" style={{ padding: 12 }}>
              <div className="muted" style={{ fontSize: 13 }}>
                En una versión industrial, estas sesiones se integrarían a un login real (JWT + refresh tokens).
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
