import React from 'react'
import { Link } from 'react-router-dom'
import Button from '../ui/Button.jsx'
import Badge from '../ui/Badge.jsx'
import { formatDateTime } from '../../utils/format.js'

function statusVariant(status) {
  switch (status) {
    case 'CONFIRMED':
      return 'success'
    case 'CANCELLED':
      return 'danger'
    case 'CHECKED_IN':
      return 'brand'
    default:
      return 'neutral'
  }
}

export default function ReservationCard({ reservation, onCancel, onCopyQr, onViewQr }) {
  const event = reservation.event

  return (
    <article className="reservation-card">
      <div className="reservation-card-main">
        <div className="reservation-card-top">
          <h3 className="reservation-card-title">
            <Link to={`/events/${event.id}`} className="link">{event.title}</Link>
          </h3>
          <Badge variant={statusVariant(reservation.status)}>{reservation.status}</Badge>
        </div>

        <div className="reservation-card-meta">
          <div>{formatDateTime(event.startAt)} • {event.city}</div>
          <div className="muted">Venue: {event.venue}</div>
        </div>

        <div className="reservation-card-qr">
          <div className="muted">QR Token</div>
          <div className="reservation-card-qr-row">
            <code className="code">{reservation.qrToken}</code>
            <Button variant="secondary" size="sm" onClick={() => onCopyQr?.(reservation.qrToken)}>Copiar</Button>
            <Button variant="ghost" size="sm" onClick={() => onViewQr?.(reservation)}>Ver</Button>
          </div>
        </div>

        {(reservation.cancelledAt || reservation.checkedInAt) && (
          <div className="reservation-card-meta">
            {reservation.cancelledAt && <div className="muted">Cancelado: {formatDateTime(reservation.cancelledAt)}</div>}
            {reservation.checkedInAt && <div className="muted">Check-in: {formatDateTime(reservation.checkedInAt)}</div>}
          </div>
        )}
      </div>

      <div className="reservation-card-actions">
        <Link className="btn btn-secondary btn-sm" to={`/ticket/${reservation.id}`}>
          Ticket
        </Link>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onViewQr?.(reservation)}
        >
          Ver QR
        </Button>
        <Button
          variant="danger"
          size="sm"
          disabled={reservation.status !== 'CONFIRMED'}
          onClick={() => onCancel?.(reservation.id)}
          title={reservation.status !== 'CONFIRMED' ? 'Solo puedes cancelar reservas confirmadas' : 'Cancelar reserva'}
        >
          Cancelar
        </Button>
      </div>
    </article>
  )
}
