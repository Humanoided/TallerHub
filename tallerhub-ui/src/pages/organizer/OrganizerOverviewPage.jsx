import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { useAuth } from '../../contexts/AuthContext.jsx'
import { useTallerHub } from '../../contexts/TallerHubContext.jsx'

import Button from '../../components/ui/Button.jsx'
import Skeleton from '../../components/ui/Skeleton.jsx'
import Badge from '../../components/ui/Badge.jsx'

function statusVariant(status) {
  switch (status) {
    case 'PUBLISHED':
      return 'success'
    case 'DRAFT':
      return 'neutral'
    case 'CANCELLED':
      return 'danger'
    default:
      return 'neutral'
  }
}

export default function OrganizerOverviewPage() {
  const navigate = useNavigate()
  const { currentUser } = useAuth()
  const { listOrganizerEvents } = useTallerHub()

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  async function load() {
    if (!currentUser?.id) return
    setLoading(true)
    setError(null)
    try {
      const data = await listOrganizerEvents(currentUser.id)
      setItems(data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id])

  const stats = useMemo(() => {
    const total = items.length
    const published = items.filter((e) => e.status === 'PUBLISHED').length
    const draft = items.filter((e) => e.status === 'DRAFT').length
    const cancelled = items.filter((e) => e.status === 'CANCELLED').length

    const now = new Date()
    const upcoming = items.filter((e) => e.status === 'PUBLISHED' && new Date(e.startAt) > now).length
    const cities = new Set(items.map((e) => e.city).filter(Boolean)).size
    return { total, published, draft, cancelled, upcoming, cities }
  }, [items])

  const latest = useMemo(() => {
    return [...items]
      .sort((a, b) => String(b.startAt).localeCompare(String(a.startAt)))
      .slice(0, 5)
  }, [items])

  return (
    <section className="panel">
      <div className="panel-header" style={{ marginTop: 0 }}>
        <div>
          <h1 className="h2">Overview</h1>
          <div className="muted">Vista rápida de tu actividad como organizador.</div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Button variant="secondary" onClick={load}>Refrescar</Button>
          <Button onClick={() => navigate('/organizer/events/new')}>+ Nuevo evento</Button>
        </div>
      </div>

      {error && (
        <div className="alert alert-warning">
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className="grid" style={{ marginTop: 12 }}>
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card" style={{ padding: 16 }}>
              <Skeleton height={18} style={{ marginBottom: 8 }} />
              <Skeleton height={28} style={{ width: '60%' }} />
            </div>
          ))
        ) : (
          <>
            <div className="card stat-card">
              <div className="muted">Total eventos</div>
              <div className="stat-value">{stats.total}</div>
            </div>
            <div className="card stat-card">
              <div className="muted">Publicados</div>
              <div className="stat-value">{stats.published}</div>
            </div>
            <div className="card stat-card">
              <div className="muted">Borradores</div>
              <div className="stat-value">{stats.draft}</div>
            </div>
            <div className="card stat-card">
              <div className="muted">Cancelados</div>
              <div className="stat-value">{stats.cancelled}</div>
            </div>
            <div className="card stat-card">
              <div className="muted">Próximos (publicados)</div>
              <div className="stat-value">{stats.upcoming}</div>
            </div>
            <div className="card stat-card">
              <div className="muted">Ciudades</div>
              <div className="stat-value">{stats.cities}</div>
            </div>
          </>
        )}
      </div>

      <div className="panel-separator" />

      <div className="panel-header" style={{ marginTop: 0 }}>
        <div>
          <h2 className="h3">Últimos eventos</h2>
          <div className="muted">Accesos directos al detalle del panel.</div>
        </div>
        <Button variant="secondary" onClick={() => navigate('/organizer/events')}>Ver todos</Button>
      </div>

      {loading ? (
        <div className="card" style={{ padding: 16 }}><Skeleton height={18} /></div>
      ) : latest.length === 0 ? (
        <div className="card" style={{ padding: 16 }}>
          <div className="muted">Aún no has creado eventos. Crea uno desde <Link className="link" to="/organizer/events/new">aquí</Link>.</div>
        </div>
      ) : (
        <div className="card" style={{ padding: 0 }}>
          <div className="table">
            <div className="table-row table-head">
              <div>Título</div>
              <div>Ciudad</div>
              <div>Estado</div>
              <div>Acción</div>
            </div>
            {latest.map((e) => (
              <div key={e.id} className="table-row">
                <div style={{ fontWeight: 700 }}>{e.title}</div>
                <div>{e.city}</div>
                <div><Badge variant={statusVariant(e.status)}>{e.status}</Badge></div>
                <div>
                  <Link className="link" to={`/organizer/events/${e.id}/attendees`}>Ver asistentes</Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
