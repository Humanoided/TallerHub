import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { api } from '../api/tallerhubApi.js'
import { useAuth } from '../contexts/AuthContext.jsx'
import { useTallerHub } from '../contexts/TallerHubContext.jsx'
import { useToast } from '../contexts/ToastContext.jsx'
import { useConfirm } from '../contexts/ConfirmContext.jsx'

import Button from '../components/ui/Button.jsx'
import Badge from '../components/ui/Badge.jsx'
import Skeleton from '../components/ui/Skeleton.jsx'

import { formatDateTime } from '../utils/format.js'
import { buildEventIcs, downloadIcs } from '../utils/calendar.js'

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

export default function EventDetailPage() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const { currentUser } = useAuth()
  const { addToast } = useToast()
  const { confirm } = useConfirm()

  const {
    events,
    myReservations,
    createReservation,
    publishEvent,
    cancelEvent,
    getEventImages,
    listReservationsByEvent
  } = useTallerHub()

  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [images, setImages] = useState([])
  const [reservedCount, setReservedCount] = useState(null)

  const isOrganizer = currentUser?.role === 'ORGANIZER' || currentUser?.role === 'ADMIN'
  const canSeeMyReservations = currentUser?.role === 'ATTENDEE' || currentUser?.role === 'ADMIN'

  // Nota: Conservamos historial. Una reserva CANCELLED no debería bloquear que el usuario reserve de nuevo.
  const myReservation = useMemo(() => {
    return (myReservations || []).find((r) => String(r.event?.id) === String(eventId)) || null
  }, [myReservations, eventId])

  const myActiveReservation = useMemo(() => {
    if (!myReservation) return null
    return myReservation.status === 'CANCELLED' ? null : myReservation
  }, [myReservation])

  const myCancelledReservation = useMemo(() => {
    if (!myReservation) return null
    return myReservation.status === 'CANCELLED' ? myReservation : null
  }, [myReservation])

  const canReserve = useMemo(() => {
    if (!currentUser) return false
    if (currentUser.role !== 'ATTENDEE') return false
    if (!event) return false
    if (event.status !== 'PUBLISHED') return false
    if (myActiveReservation) return false

    // Si conocemos el conteo de reservas y la capacidad, deshabilitamos cuando está lleno.
    if (
      typeof reservedCount === 'number' &&
      Number.isFinite(Number(event.capacity)) &&
      reservedCount >= Number(event.capacity)
    ) {
      return false
    }

    return true
  }, [currentUser, event, myActiveReservation, reservedCount])

  useEffect(() => {
    const fromList = (events || []).find((e) => String(e.id) === String(eventId)) || null
    if (fromList) setEvent(fromList)

    setLoading(true)
    setError(null)

    api
      .getEvent(eventId)
      .then((data) => setEvent(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [eventId, events])

  useEffect(() => {
    if (!eventId) return
    getEventImages(eventId)
      .then((imgs) => setImages(imgs || []))
      .catch(() => setImages([]))
  }, [eventId, getEventImages])

  useEffect(() => {
    if (!eventId) return
    listReservationsByEvent(eventId)
      .then((list) => {
        const count = (list || []).filter((r) => r.status === 'CONFIRMED' || r.status === 'CHECKED_IN').length
        setReservedCount(count)
      })
      .catch(() => setReservedCount(null))
  }, [eventId, listReservationsByEvent, myReservations])

  const cover = useMemo(() => {
    return images.find((i) => i.cover || i.isCover) || images[0] || null
  }, [images])

  function handleAddToCalendar() {
    if (!event) return
    try {
      const location = [event.venue, event.address, event.city].filter(Boolean).join(' • ')
      const url = `${window.location.origin}/events/${event.id}`

      const ics = buildEventIcs({
        uid: `event-${event.id}@tallerhub.local`,
        title: event.title,
        description: event.description,
        location,
        startAt: event.startAt,
        endAt: event.endAt,
        url
      })

      downloadIcs(`tallerhub_event_${event.id}.ics`, ics)
      addToast('Archivo .ics generado ✅', 'success')
    } catch (err) {
      addToast(err.message || 'No se pudo generar el .ics', 'error')
    }
  }

  async function handleCopyShareLink() {
    try {
      const url = `${window.location.origin}/events/${eventId}`
      await navigator.clipboard.writeText(url)
      addToast('Link copiado ✅', 'success')
    } catch {
      addToast('No se pudo copiar el link', 'error')
    }
  }

  async function handleReserve() {
    if (!currentUser) {
      navigate('/login', { state: { from: { pathname: `/events/${eventId}` } } })
      return
    }

    try {
      await createReservation({ eventId: Number(eventId) })
      addToast('Reserva creada ✅ Revisa tu QR en "Mis reservas".', 'success')
    } catch (err) {
      addToast(err.message, 'error')
    }
  }

  async function handlePublish() {
    try {
      await publishEvent(Number(eventId))
      addToast('Evento publicado ✅', 'success')
    } catch (err) {
      addToast(err.message, 'error')
    }
  }

  async function handleCancel() {
    const ok = await confirm({
      title: 'Cancelar evento',
      message: '¿Seguro que deseas cancelar este evento? Esta acción afectará a los asistentes.',
      confirmText: 'Cancelar',
      cancelText: 'Volver',
      variant: 'danger'
    })
    if (!ok) return
    try {
      await cancelEvent(Number(eventId))
      addToast('Evento cancelado ⚠️', 'info')
    } catch (err) {
      addToast(err.message, 'error')
    }
  }

  if (loading && !event) {
    return (
      <div className="container page">
        <div className="card">
          <Skeleton height={220} />
          <div style={{ padding: 16 }}>
            <Skeleton height={26} style={{ marginBottom: 10 }} />
            <Skeleton height={16} style={{ marginBottom: 8 }} />
            <Skeleton height={16} style={{ width: '70%' }} />
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container page">
        <div className="alert alert-danger">
          <strong>Error:</strong> {error}
        </div>
        <Button variant="secondary" onClick={() => navigate('/events')}>Volver</Button>
      </div>
    )
  }

  if (!event) {
    return (
      <div className="container page">
        <div className="alert alert-warning">Evento no encontrado</div>
        <Button variant="secondary" onClick={() => navigate('/events')}>Volver</Button>
      </div>
    )
  }

  const isOwner = isOrganizer && String(event.organizer?.id) === String(currentUser?.id)

  return (
    <div className="container page">
      <div className="breadcrumbs">
        <Link to="/events" className="link">Eventos</Link>
        <span className="muted">/</span>
        <span className="muted">Detalle</span>
      </div>

      <section className="event-detail">
        <div className="event-detail-cover">
          {cover?.url ? (
            <img src={cover.url} alt={cover.altText || event.title} />
          ) : (
            <div className="event-detail-cover-placeholder" aria-hidden="true">{event.title.slice(0, 1).toUpperCase()}</div>
          )}
        </div>

        <div className="event-detail-content">
          <div className="event-detail-top">
            <h1 className="h2">{event.title}</h1>
            <Badge variant={statusVariant(event.status)}>{event.status}</Badge>
          </div>

          <div className="event-detail-meta">
            <div><strong>Fecha:</strong> {formatDateTime(event.startAt)} – {formatDateTime(event.endAt)}</div>
            <div><strong>Lugar:</strong> {event.venue}{event.address ? ` • ${event.address}` : ''}</div>
            <div><strong>Ciudad:</strong> {event.city}</div>
            <div><strong>Capacidad:</strong> {event.capacity}</div>
            {typeof reservedCount === 'number' && (
              <div><strong>Reservas:</strong> {reservedCount} / {event.capacity}</div>
            )}
            {event.category?.name && <div><strong>Categoría:</strong> {event.category.name}</div>}
          </div>

          {event.description && (
            <div className="event-detail-desc">
              <h2 className="h3">Descripción</h2>
              <p>{event.description}</p>
            </div>
          )}

          <div className="event-detail-actions">
            {myActiveReservation ? (
              <div className="alert alert-info">
                Ya tienes una reserva activa para este evento. Estado: <strong>{myActiveReservation.status}</strong>.
                {canSeeMyReservations ? (
                  <> Ve a <Link className="link" to="/my">Mis reservas</Link>.</>
                ) : null}
              </div>
            ) : myCancelledReservation ? (
              <div className="alert alert-warning">
                Tu reserva anterior está <strong>CANCELLED</strong>. Puedes reservar de nuevo si aún hay cupo.
              </div>
            ) : null}

            {!currentUser ? (
              <Button onClick={() => navigate('/login', { state: { from: { pathname: `/events/${eventId}` } } })}>Inicia sesión para reservar</Button>
            ) : currentUser.role !== 'ATTENDEE' ? (
              <div className="alert alert-warning">
                Tu rol es <strong>{currentUser.role}</strong>. Solo los asistentes pueden reservar.
              </div>
            ) : (
              <Button disabled={!canReserve} onClick={handleReserve} title={!canReserve ? 'No disponible' : 'Reservar'}>
                {myCancelledReservation ? 'Reservar de nuevo' : 'Reservar cupo'}
              </Button>
            )}

            <div className="event-detail-aux-actions">
              <Button variant="secondary" onClick={handleAddToCalendar}>Agregar a calendario (.ics)</Button>
              <Button variant="ghost" onClick={handleCopyShareLink}>Copiar link</Button>
            </div>

            {isOwner && (
              <div className="event-detail-owner-actions">
                <Button variant="secondary" onClick={() => navigate(`/organizer/events/${event.id}/edit`)}>Editar en Panel</Button>
                <Button variant="secondary" onClick={() => navigate(`/organizer/events/${event.id}/attendees`)}>Asistentes</Button>
                <Button variant="secondary" onClick={() => navigate(`/organizer/events/${event.id}/images`)}>Imágenes</Button>
                {event.status === 'DRAFT' && <Button onClick={handlePublish}>Publicar</Button>}
                {event.status !== 'CANCELLED' && <Button variant="danger" onClick={handleCancel}>Cancelar evento</Button>}
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="event-detail-gallery">
              <h2 className="h3">Galería</h2>
              <div className="gallery">
                {images.map((img) => (
                  <a key={img.id} href={img.url} target="_blank" rel="noreferrer" className="gallery-item">
                    <img src={img.url} alt={img.altText || 'imagen'} />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
