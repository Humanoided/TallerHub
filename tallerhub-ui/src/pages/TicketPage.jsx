import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { api } from '../api/tallerhubApi.js'
import { useToast } from '../contexts/ToastContext.jsx'

import Button from '../components/ui/Button.jsx'
import Badge from '../components/ui/Badge.jsx'
import Skeleton from '../components/ui/Skeleton.jsx'
import QRCode from '../components/ui/QRCode.jsx'

import { formatDateTime } from '../utils/format.js'

function statusVariant(status) {
  switch (status) {
    case 'CONFIRMED':
      return 'success'
    case 'CHECKED_IN':
      return 'brand'
    case 'CANCELLED':
      return 'danger'
    default:
      return 'neutral'
  }
}

export default function TicketPage() {
  const { reservationId } = useParams()
  const navigate = useNavigate()
  const { addToast } = useToast()

  const [reservation, setReservation] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const data = await api.getReservation(reservationId)
      setReservation(data)
    } catch (err) {
      setError(err.message)
      setReservation(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!reservationId) return
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reservationId])

  const status = reservation?.status || '—'
  const variant = useMemo(() => statusVariant(status), [status])

  async function copyToken() {
    try {
      await navigator.clipboard.writeText(reservation?.qrToken || '')
      addToast('QR Token copiado ✅', 'success')
    } catch {
      addToast('No se pudo copiar. Copia manualmente el código.', 'error')
    }
  }

  function printTicket() {
    window.print()
  }

  return (
    <div className="container page">
      <section className="panel">
        <div className="panel-header" style={{ marginTop: 0 }}>
          <div>
            <h1 className="h2">Ticket / Reserva</h1>
            <div className="muted">Evidencia de la entidad <strong>Reservation</strong> + QR Token.</div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Button variant="secondary" onClick={() => navigate(-1)}>Volver</Button>
            <Button variant="secondary" onClick={load} disabled={loading}>{loading ? 'Cargando…' : 'Refrescar'}</Button>
            <Button onClick={printTicket} disabled={!reservation || loading}>Imprimir</Button>
          </div>
        </div>

        {loading ? (
          <div className="card" style={{ padding: 16 }}>
            <Skeleton height={18} style={{ marginBottom: 10 }} />
            <Skeleton height={18} style={{ marginBottom: 10 }} />
            <Skeleton height={220} />
          </div>
        ) : error ? (
          <div className="alert alert-danger">
            <strong>Error:</strong> {error}
          </div>
        ) : reservation ? (
          <div className="ticket-grid">
            <div className="card" style={{ padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
                <div style={{ fontWeight: 900, fontSize: 16 }}>Reserva #{reservation.id}</div>
                <Badge variant={variant}>{status}</Badge>
              </div>

              <div style={{ height: 12 }} />

              <div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>QR</div>
              <div style={{ display: 'grid', placeItems: 'center' }}>
                <QRCode value={reservation.qrToken} size={240} />
              </div>

              <div style={{ height: 12 }} />

              <div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>QR Token</div>
              <div className="reservation-card-qr-row">
                <code className="code" style={{ flex: 1, wordBreak: 'break-all' }}>{reservation.qrToken}</code>
                <Button variant="secondary" size="sm" onClick={copyToken}>Copiar</Button>
              </div>

              <div className="panel-separator" />

              <div className="muted" style={{ fontSize: 13 }}>Usuario</div>
              <div style={{ fontWeight: 900 }}>{reservation.user?.name}</div>
              <div className="muted" style={{ fontSize: 13 }}>{reservation.user?.email}</div>

              <div style={{ height: 12 }} />

              <div className="muted" style={{ fontSize: 13 }}>Evento</div>
              <div style={{ fontWeight: 900 }}>{reservation.event?.title}</div>
              <div className="muted" style={{ fontSize: 13 }}>{reservation.event?.city} • {reservation.event?.venue}</div>

              <div style={{ height: 12 }} />

              <div className="muted" style={{ fontSize: 13 }}>Horario</div>
              <div style={{ fontWeight: 800 }}>{formatDateTime(reservation.event?.startAt)}</div>
              <div className="muted" style={{ fontSize: 13 }}>{formatDateTime(reservation.event?.endAt)}</div>

              <div className="panel-separator" />

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Link className="btn btn-primary btn-md" to={`/events/${reservation.event?.id}`}>Ver evento</Link>
                <Link className="btn btn-secondary btn-md" to="/my">Mis reservas</Link>
              </div>
            </div>

            <div className="card" style={{ padding: 16 }}>
              <h2 className="h3" style={{ marginTop: 0 }}>Cómo se usa</h2>
              <ol className="muted" style={{ margin: 0, paddingLeft: 18 }}>
                <li>Presenta este QR al ingresar al evento.</li>
                <li>El organizador lo valida en <strong>Panel → Asistentes & Check-in</strong>.</li>
                <li>El sistema cambia a <strong>CHECKED_IN</strong> cuando se registra el ingreso.</li>
              </ol>

              <div className="panel-separator" />

              <h2 className="h3" style={{ marginTop: 0 }}>Estados</h2>
              <ul className="muted" style={{ margin: 0, paddingLeft: 18 }}>
                <li><strong>CONFIRMED</strong>: reserva activa.</li>
                <li><strong>CANCELLED</strong>: se liberó el cupo.</li>
                <li><strong>CHECKED_IN</strong>: ingreso registrado.</li>
              </ul>

              <div className="panel-separator" />

              <div className="muted" style={{ fontSize: 13 }}>
                Nota: en una versión 100% industrial, el ticket podría incluir firma digital y un QR con payload cifrado.
              </div>
            </div>
          </div>
        ) : (
          <div className="alert alert-warning">No se encontró la reserva.</div>
        )}
      </section>
    </div>
  )
}
