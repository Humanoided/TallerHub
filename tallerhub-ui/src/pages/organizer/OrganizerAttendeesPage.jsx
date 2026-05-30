import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { api } from '../../api/tallerhubApi.js'
import { useTallerHub } from '../../contexts/TallerHubContext.jsx'
import { useToast } from '../../contexts/ToastContext.jsx'

import Button from '../../components/ui/Button.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Skeleton from '../../components/ui/Skeleton.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import TextInput from '../../components/ui/TextInput.jsx'
import SelectInput from '../../components/ui/SelectInput.jsx'
import Pagination from '../../components/ui/Pagination.jsx'
import ProgressBar from '../../components/ui/ProgressBar.jsx'
import CheckInForm from '../../components/reservations/CheckInForm.jsx'

import { downloadTextFile, toCsv } from '../../utils/download.js'

function statusVariant(status) {
  switch (status) {
    case 'CHECKED_IN':
      return 'success'
    case 'CONFIRMED':
      return 'brand'
    case 'CANCELLED':
      return 'danger'
    default:
      return 'neutral'
  }
}

export default function OrganizerAttendeesPage() {
  const navigate = useNavigate()
  const { eventId } = useParams()
  const { addToast } = useToast()
  const { listReservationsByEvent, checkInByQr } = useTallerHub()

  const [event, setEvent] = useState(null)
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const [evt, res] = await Promise.all([
        api.getEvent(eventId),
        listReservationsByEvent(eventId)
      ])
      setEvent(evt)
      setReservations(res || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId])

  const stats = useMemo(() => {
    const total = reservations.length
    const confirmed = reservations.filter((r) => r.status === 'CONFIRMED').length
    const checkedIn = reservations.filter((r) => r.status === 'CHECKED_IN').length
    const cancelled = reservations.filter((r) => r.status === 'CANCELLED').length
    const capacity = event?.capacity || 0
    const used = confirmed + checkedIn
    const occupancy = capacity > 0 ? (used / capacity) * 100 : 0
    const checkinRate = used > 0 ? (checkedIn / used) * 100 : 0
    return { total, confirmed, checkedIn, cancelled, capacity, used, occupancy, checkinRate }
  }, [reservations, event])

  const filtered = useMemo(() => {
    const text = search.trim().toLowerCase()
    return [...reservations]
      .filter((r) => {
        if (status && r.status !== status) return false
        if (text) {
          const hay = `${r.user?.name || ''} ${r.user?.email || ''} ${r.qrToken || ''}`.toLowerCase()
          if (!hay.includes(text)) return false
        }
        return true
      })
      .sort((a, b) => String(b.id).localeCompare(String(a.id)))
  }, [reservations, status, search])

  React.useEffect(() => {
    setPage(1)
  }, [status, search, pageSize])

  const total = filtered.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const safePage = Math.max(1, Math.min(page, totalPages))
  const paged = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, safePage, pageSize])

  async function handleCheckIn(qrToken) {
    try {
      await checkInByQr(qrToken)
      addToast('Check-in realizado ✅', 'success')
      await load()
    } catch (err) {
      addToast(err.message, 'error')
      throw err
    }
  }

  function exportCsv() {
    const rows = [
      ['reservation_id', 'status', 'user_id', 'user_name', 'user_email', 'qr_token']
    ]
    for (const r of reservations) {
      rows.push([
        r.id,
        r.status,
        r.user?.id,
        r.user?.name,
        r.user?.email,
        r.qrToken
      ])
    }
    const csv = toCsv(rows)
    downloadTextFile(`attendees_event_${eventId}.csv`, csv, 'text/csv;charset=utf-8')
  }

  function exportJson() {
    const json = JSON.stringify(reservations, null, 2)
    downloadTextFile(`attendees_event_${eventId}.json`, json, 'application/json;charset=utf-8')
  }

  return (
    <section className="panel">
      <div className="panel-header" style={{ marginTop: 0 }}>
        <div>
          <h1 className="h2">Asistentes & Check-in</h1>
          <div className="muted">
            {event ? (
              <>
                Evento: <strong>{event.title}</strong> • <Link className="link" to={`/events/${event.id}`}>Ver público</Link>
              </>
            ) : (
              'Cargando evento...'
            )}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Button variant="secondary" onClick={() => navigate(-1)}>Volver</Button>
          <Button variant="secondary" onClick={load} disabled={loading}>{loading ? 'Cargando...' : 'Refrescar'}</Button>
          <Button variant="ghost" onClick={exportCsv} disabled={loading || reservations.length === 0}>Export CSV</Button>
          <Button variant="ghost" onClick={exportJson} disabled={loading || reservations.length === 0}>Export JSON</Button>
        </div>
      </div>

      {error && (
        <div className="alert alert-warning">
          <strong>Error:</strong> {error}
        </div>
      )}

      {loading ? (
        <div className="card" style={{ padding: 16 }}>
          <Skeleton height={18} style={{ marginBottom: 10 }} />
          <Skeleton height={18} style={{ marginBottom: 10 }} />
          <Skeleton height={18} />
        </div>
      ) : (
        <div className="grid" style={{ marginTop: 12 }}>
          <div className="card stat-card">
            <div className="muted">Total reservas</div>
            <div className="stat-value">{stats.total}</div>
          </div>
          <div className="card stat-card">
            <div className="muted">CONFIRMED</div>
            <div className="stat-value">{stats.confirmed}</div>
          </div>
          <div className="card stat-card">
            <div className="muted">CHECKED_IN</div>
            <div className="stat-value">{stats.checkedIn}</div>
          </div>
          <div className="card stat-card">
            <div className="muted">CANCELLED</div>
            <div className="stat-value">{stats.cancelled}</div>
          </div>
          <div className="card stat-card">
            <div className="muted">Ocupación</div>
            <div className="stat-value">{stats.used} / {stats.capacity}</div>
          </div>
        </div>
      )}

      {loading ? null : (
        <div className="card" style={{ padding: 16, marginTop: 12 }}>
          <ProgressBar value={stats.occupancy} label="Ocupación" />
          <div style={{ height: 12 }} />
          <ProgressBar value={stats.checkinRate} label="Tasa de check-in" />
        </div>
      )}

      <div className="panel-separator" />

      <div className="card" style={{ padding: 16 }}>
        <CheckInForm onCheckIn={handleCheckIn} />
      </div>

      <div style={{ height: 12 }} />

      {loading ? null : (
        <div className="card card-form">
          <div className="filters-grid">
            <TextInput
              label="Buscar"
              value={search}
              onChange={setSearch}
              placeholder="Nombre, email o token..."
            />
            <SelectInput
              label="Estado"
              value={status}
              onChange={setStatus}
              options={[
                { value: '', label: 'Todos' },
                { value: 'CONFIRMED', label: 'CONFIRMED' },
                { value: 'CHECKED_IN', label: 'CHECKED_IN' },
                { value: 'CANCELLED', label: 'CANCELLED' }
              ]}
            />
          </div>
        </div>
      )}

      {loading ? null : reservations.length === 0 ? (
        <EmptyState
          title="Aún no hay asistentes"
          description="Cuando alguien reserve, aparecerá aquí."
          actionLabel="Volver a eventos"
          onAction={() => navigate('/organizer/events')}
        />
      ) : (
        <div className="card" style={{ padding: 0 }}>
          <div className="table" style={{ '--cols': '90px 1fr 1.4fr 140px 2fr' }}>
            <div className="table-row table-head">
              <div>ID</div>
              <div>Usuario</div>
              <div>Email</div>
              <div>Estado</div>
              <div>QR</div>
            </div>
            {paged.map((r) => (
              <div key={r.id} className="table-row">
                <div>#{r.id}</div>
                <div>{r.user?.name || '—'}</div>
                <div className="muted">{r.user?.email || '—'}</div>
                <div><Badge variant={statusVariant(r.status)}>{r.status}</Badge></div>
                <div className="qr-inline">
                  <code className="code" style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.qrToken}</code>
                  <button
                    className="linklike"
                    onClick={() => navigator.clipboard?.writeText(r.qrToken).then(() => addToast('Copiado ✅', 'success')).catch(() => addToast('No se pudo copiar', 'error'))}
                  >
                    Copiar
                  </button>
                </div>
              </div>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="alert alert-info" style={{ margin: 12 }}>
              No hay reservas para este filtro.
            </div>
          ) : (
            <div style={{ padding: 12 }}>
              <Pagination
                page={safePage}
                pageSize={pageSize}
                total={total}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                pageSizeOptions={[5, 10, 20, 50]}
              />
            </div>
          )}
        </div>
      )}
    </section>
  )
}
