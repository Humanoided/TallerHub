import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { useAuth } from '../../contexts/AuthContext.jsx'
import { useTallerHub } from '../../contexts/TallerHubContext.jsx'
import { useToast } from '../../contexts/ToastContext.jsx'
import { useConfirm } from '../../contexts/ConfirmContext.jsx'

import Button from '../../components/ui/Button.jsx'
import TextInput from '../../components/ui/TextInput.jsx'
import SelectInput from '../../components/ui/SelectInput.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Skeleton from '../../components/ui/Skeleton.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'

import { formatDateTime } from '../../utils/format.js'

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

export default function OrganizerEventsPage() {
  const navigate = useNavigate()
  const { currentUser } = useAuth()
  const { addToast } = useToast()
  const { confirm } = useConfirm()
  const {
    listOrganizerEvents,
    publishEvent,
    cancelEvent,
    deleteEvent
  } = useTallerHub()

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return [...items]
      .filter((e) => {
        if (status && e.status !== status) return false
        if (q) {
          const hay = `${e.title || ''} ${e.city || ''} ${e.venue || ''}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => String(b.startAt).localeCompare(String(a.startAt)))
  }, [items, search, status])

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

  async function handlePublish(id) {
    try {
      await publishEvent(id)
      addToast('Evento publicado ✅', 'success')
      await load()
    } catch (err) {
      addToast(err.message, 'error')
    }
  }

  async function handleCancel(id) {
    const ok = await confirm({
      title: 'Cancelar evento',
      message: '¿Deseas cancelar este evento? Esta acción es visible para los asistentes.',
      confirmText: 'Cancelar',
      cancelText: 'Volver',
      variant: 'danger'
    })
    if (!ok) return

    try {
      await cancelEvent(id)
      addToast('Evento cancelado ⚠️', 'info')
      await load()
    } catch (err) {
      addToast(err.message, 'error')
    }
  }

  async function handleDelete(id) {
    const ok = await confirm({
      title: 'Eliminar evento',
      message: 'Esto eliminará el evento permanentemente (y sus reservas asociadas). ¿Continuar?',
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      variant: 'danger'
    })
    if (!ok) return

    try {
      await deleteEvent(id)
      addToast('Evento eliminado', 'info')
      await load()
    } catch (err) {
      addToast(err.message, 'error')
    }
  }

  return (
    <section className="panel">
      <div className="panel-header" style={{ marginTop: 0 }}>
        <div>
          <h1 className="h2">Mis eventos</h1>
          <div className="muted">Crea, publica y gestiona tus eventos.</div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Button variant="secondary" onClick={load} disabled={loading}>{loading ? 'Cargando...' : 'Refrescar'}</Button>
          <Button onClick={() => navigate('/organizer/events/new')}>+ Crear evento</Button>
        </div>
      </div>

      {error && (
        <div className="alert alert-warning">
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className="card card-form" style={{ marginTop: 12 }}>
        <div className="filters-grid">
          <TextInput
            label="Buscar"
            value={search}
            onChange={setSearch}
            placeholder="Filtra por título, ciudad o venue..."
          />
          <SelectInput
            label="Estado"
            value={status}
            onChange={setStatus}
            options={[
              { value: '', label: 'Todos' },
              { value: 'PUBLISHED', label: 'PUBLISHED' },
              { value: 'DRAFT', label: 'DRAFT' },
              { value: 'CANCELLED', label: 'CANCELLED' }
            ]}
          />
        </div>
      </div>

      {loading ? (
        <div className="card" style={{ padding: 16, marginTop: 12 }}>
          <Skeleton height={18} style={{ marginBottom: 10 }} />
          <Skeleton height={18} style={{ marginBottom: 10 }} />
          <Skeleton height={18} />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No hay eventos"
          description="Crea tu primer evento o ajusta los filtros."
          actionLabel="Crear evento"
          onAction={() => navigate('/organizer/events/new')}
        />
      ) : (
        <div className="card" style={{ padding: 0, marginTop: 12 }}>
          <div className="table" style={{ '--cols': '1.6fr 160px 120px 140px 2.2fr' }}>
            <div className="table-row table-head">
              <div>Título</div>
              <div>Fecha</div>
              <div>Ciudad</div>
              <div>Estado</div>
              <div>Acciones</div>
            </div>

            {filtered.map((e) => (
              <div key={e.id} className="table-row">
                <div style={{ fontWeight: 700 }}>
                  <div>{e.title}</div>
                  <div className="muted" style={{ fontSize: 13 }}>{e.venue}</div>
                </div>
                <div className="muted">{formatDateTime(e.startAt)}</div>
                <div>{e.city}</div>
                <div><Badge variant={statusVariant(e.status)}>{e.status}</Badge></div>

                <div className="table-actions">
                  <Link className="link" to={`/events/${e.id}`}>Ver</Link>
                  <button className="linklike" onClick={() => navigate(`/organizer/events/${e.id}/edit`)}>Editar</button>
                  <button className="linklike" onClick={() => navigate(`/organizer/events/${e.id}/images`)}>Imágenes</button>
                  <button className="linklike" onClick={() => navigate(`/organizer/events/${e.id}/attendees`)}>Asistentes</button>

                  {e.status === 'DRAFT' && (
                    <button className="linklike" onClick={() => handlePublish(e.id)}>Publicar</button>
                  )}
                  {e.status !== 'CANCELLED' && (
                    <button className="linklike linklike-danger" onClick={() => handleCancel(e.id)}>Cancelar</button>
                  )}
                  <button className="linklike linklike-danger" onClick={() => handleDelete(e.id)}>Eliminar</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
