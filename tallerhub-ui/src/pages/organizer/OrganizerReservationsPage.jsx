import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { useAuth } from '../../contexts/AuthContext.jsx'
import { useTallerHub } from '../../contexts/TallerHubContext.jsx'
import { useToast } from '../../contexts/ToastContext.jsx'

import Button from '../../components/ui/Button.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Skeleton from '../../components/ui/Skeleton.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import TextInput from '../../components/ui/TextInput.jsx'
import SelectInput from '../../components/ui/SelectInput.jsx'
import Pagination from '../../components/ui/Pagination.jsx'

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

/**
 * Vista global para ORGANIZER: reservas/asistentes de TODOS sus eventos.
 *
 * Motivación: "Mis reservas" no tiene sentido para organizer si no reserva cupos.
 * En su lugar, este panel muestra las reservas de sus eventos.
 */
export default function OrganizerReservationsPage() {
  const navigate = useNavigate()
  const { currentUser } = useAuth()
  const { addToast } = useToast()
  const { listOrganizerEvents, listMyEventReservations, checkInByQr } = useTallerHub()

  const [events, setEvents] = useState([])
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [eventId, setEventId] = useState('')
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  async function load() {
    if (!currentUser?.id) return
    setLoading(true)
    setError(null)
    try {
      const [myEvents, myRes] = await Promise.all([
        listOrganizerEvents(currentUser.id),
        listMyEventReservations()
      ])
      setEvents(myEvents || [])
      setReservations(myRes || [])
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

  const eventOptions = useMemo(() => {
    const base = [{ value: '', label: 'Todos mis eventos' }]
    const opts = [...(events || [])]
      .sort((a, b) => String(a.title).localeCompare(String(b.title)))
      .map((e) => ({ value: String(e.id), label: `${e.title} (#${e.id})` }))
    return base.concat(opts)
  }, [events])

  const filtered = useMemo(() => {
    const text = search.trim().toLowerCase()
    const wantedEventId = eventId ? String(eventId) : ''

    return [...reservations]
      .filter((r) => {
        if (wantedEventId && String(r.event?.id) !== wantedEventId) return false
        if (status && r.status !== status) return false
        if (text) {
          const hay = `${r.event?.title || ''} ${r.user?.name || ''} ${r.user?.email || ''} ${r.qrToken || ''}`
            .toLowerCase()
          if (!hay.includes(text)) return false
        }
        return true
      })
      .sort((a, b) => String(b.id).localeCompare(String(a.id)))
  }, [reservations, eventId, status, search])

  const stats = useMemo(() => {
    const total = filtered.length
    const confirmed = filtered.filter((r) => r.status === 'CONFIRMED').length
    const checkedIn = filtered.filter((r) => r.status === 'CHECKED_IN').length
    const cancelled = filtered.filter((r) => r.status === 'CANCELLED').length
    return { total, confirmed, checkedIn, cancelled }
  }, [filtered])

  useEffect(() => {
    setPage(1)
  }, [eventId, status, search, pageSize])

  const total = filtered.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const safePage = Math.max(1, Math.min(page, totalPages))
  const paged = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, safePage, pageSize])

  async function handleQuickCheckIn(qrToken) {
    try {
      await checkInByQr(qrToken)
      addToast('Check-in realizado ✅', 'success')
      await load()
    } catch (err) {
      addToast(err.message, 'error')
    }
  }

  function exportCsv() {
    const rows = [
      ['reservation_id', 'status', 'event_id', 'event_title', 'user_id', 'user_name', 'user_email', 'qr_token']
    ]
    for (const r of filtered) {
      rows.push([
        r.id,
        r.status,
        r.event?.id,
        r.event?.title,
        r.user?.id,
        r.user?.name,
        r.user?.email,
        r.qrToken
      ])
    }
    downloadTextFile('reservas_mis_eventos.csv', toCsv(rows), 'text/csv;charset=utf-8')
  }

  function exportJson() {
    downloadTextFile('reservas_mis_eventos.json', JSON.stringify(filtered, null, 2), 'application/json;charset=utf-8')
  }

  return (
    <section className="panel">
      <div className="panel-header" style={{ marginTop: 0 }}>
        <div>
          <h1 className="h2">Reservas de mis eventos</h1>
          <div className="muted">Vista global de asistentes para todos tus eventos.</div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Button variant="secondary" onClick={() => navigate('/organizer')}>Volver</Button>
          <Button variant="secondary" onClick={load} disabled={loading}>{loading ? 'Cargando...' : 'Refrescar'}</Button>
          <Button variant="ghost" onClick={exportCsv} disabled={loading || filtered.length === 0}>Export CSV</Button>
          <Button variant="ghost" onClick={exportJson} disabled={loading || filtered.length === 0}>Export JSON</Button>
        </div>
      </div>

      {error && (
        <div className="alert alert-warning">
          <strong>Error:</strong> {error}
        </div>
      )}

      {loading ? (
        <div className="grid" style={{ marginTop: 12 }}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card" style={{ padding: 16 }}>
              <Skeleton height={18} style={{ marginBottom: 8 }} />
              <Skeleton height={28} style={{ width: '60%' }} />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid" style={{ marginTop: 12 }}>
          <div className="card stat-card">
            <div className="muted">Total</div>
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
        </div>
      )}

      <div className="panel-separator" />

      {loading ? null : (
        <div className="card card-form">
          <div className="filters-grid">
            <SelectInput
              label="Evento"
              value={eventId}
              onChange={setEventId}
              options={eventOptions}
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
            <TextInput
              label="Buscar"
              value={search}
              onChange={setSearch}
              placeholder="Evento, nombre, email o token..."
            />
          </div>

          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <SelectInput
              label="Por página"
              value={String(pageSize)}
              onChange={(v) => setPageSize(Number(v) || 10)}
              options={[10, 20, 50].map((n) => ({ value: String(n), label: String(n) }))}
            />
          </div>
        </div>
      )}

      {loading ? null : filtered.length === 0 ? (
        <EmptyState
          title="Sin reservas"
          description="Aún no hay reservas (o los filtros no coinciden)."
          actionLabel="Ir a Mis eventos"
          onAction={() => navigate('/organizer/events')}
        />
      ) : (
        <div className="card" style={{ padding: 0 }}>
          <div className="table" style={{ '--cols': '90px 1.4fr 1fr 1.2fr 140px 1.2fr' }}>
            <div className="table-row table-head">
              <div>ID</div>
              <div>Evento</div>
              <div>Usuario</div>
              <div>Email</div>
              <div>Estado</div>
              <div>Acciones</div>
            </div>

            {paged.map((r) => (
              <div key={r.id} className="table-row">
                <div style={{ fontWeight: 700 }}>#{r.id}</div>
                <div>
                  <div style={{ fontWeight: 700 }}>{r.event?.title || '—'}</div>
                  <div className="muted" style={{ fontSize: 12 }}>
                    <Link className="link" to={`/events/${r.event?.id}`}>Ver público</Link>
                    {r.event?.id ? (
                      <>
                        {' '}•{' '}
                        <Link className="link" to={`/organizer/events/${r.event.id}/attendees`}>Asistentes</Link>
                      </>
                    ) : null}
                  </div>
                </div>
                <div>{r.user?.name || '—'}</div>
                <div>{r.user?.email || '—'}</div>
                <div><Badge variant={statusVariant(r.status)}>{r.status}</Badge></div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {r.status === 'CONFIRMED' ? (
                    <Button size="sm" onClick={() => handleQuickCheckIn(r.qrToken)} title={`QR: ${r.qrToken}`}>Check-in</Button>
                  ) : (
                    <span className="muted" style={{ fontSize: 12 }} title={`QR: ${r.qrToken}`}>—</span>
                  )}
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => navigator.clipboard.writeText(r.qrToken).then(() => addToast('QR copiado ✅', 'success'))}
                  >
                    Copiar QR
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div style={{ padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div className="muted">Mostrando {paged.length} de {total}</div>
            <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </div>
      )}
    </section>
  )
}
