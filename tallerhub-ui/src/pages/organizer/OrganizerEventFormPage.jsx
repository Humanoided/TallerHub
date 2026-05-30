import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { useTallerHub } from '../../contexts/TallerHubContext.jsx'
import { useToast } from '../../contexts/ToastContext.jsx'

import { api } from '../../api/tallerhubApi.js'

import EventForm from '../../components/events/EventForm.jsx'
import Button from '../../components/ui/Button.jsx'
import Skeleton from '../../components/ui/Skeleton.jsx'

export default function OrganizerEventFormPage() {
  const navigate = useNavigate()
  const { eventId } = useParams()
  const { categories, loading: globalLoading, createEvent, updateEvent, createCoverImage, refreshEvents } = useTallerHub()
  const { addToast } = useToast()

  const mode = eventId ? 'edit' : 'create'

  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    let mounted = true

    if (!eventId) {
      setEvent(null)
      return
    }

    setLoading(true)
    setError(null)

    api.getEvent(eventId)
      .then((data) => {
        if (!mounted) return
        setEvent(data)
      })
      .catch((err) => {
        if (!mounted) return
        setError(err.message || 'No se pudo cargar el evento')
      })
      .finally(() => {
        if (!mounted) return
        setLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [eventId])

  const title = useMemo(() => (mode === 'create' ? 'Crear evento' : 'Editar evento'), [mode])

  async function handleSubmit({ payload, coverUrl }) {
    setError(null)

    try {
      if (mode === 'create') {
        const created = await createEvent(payload)
        if (coverUrl) {
          try {
            await createCoverImage({
              eventId: created.id,
              url: coverUrl,
              altText: `Portada de ${created.title}`
            })
          } catch (imgErr) {
            // No bloqueamos la creación del evento por un fallo de imagen.
            addToast(
              imgErr?.message
                ? `Evento creado, pero la portada falló: ${imgErr.message}`
                : 'Evento creado, pero no se pudo guardar la portada',
              'warning'
            )
          }
        }
        await refreshEvents().catch(() => {})
        addToast('Evento creado ✅', 'success')
        navigate('/organizer/events', { replace: true })
        return
      }

      const id = Number(eventId)
      if (!Number.isFinite(id)) {
        throw new Error('ID de evento inválido')
      }

      const updated = await updateEvent(id, payload)
      if (coverUrl) {
        try {
          await createCoverImage({
            eventId: updated.id,
            url: coverUrl,
            altText: `Portada de ${updated.title}`
          })
        } catch (imgErr) {
          addToast(
            imgErr?.message
              ? `Cambios guardados, pero la portada falló: ${imgErr.message}`
              : 'Cambios guardados, pero no se pudo actualizar la portada',
            'warning'
          )
        }
      }
      await refreshEvents().catch(() => {})
      addToast('Evento actualizado ✅', 'success')
      navigate('/organizer/events', { replace: true })
    } catch (err) {
      const msg = err?.message || 'No se pudo guardar el evento'
      setError(msg)
      addToast(msg, 'error')
    }
  }

  return (
    <section className="panel">
      <div className="panel-header" style={{ marginTop: 0 }}>
        <div>
          <h1 className="h2">{title}</h1>
          <div className="muted">Completa la información. Luego puedes publicar el evento desde la lista.</div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Button variant="secondary" onClick={() => navigate(-1)}>Volver</Button>
          <Button variant="ghost" onClick={() => navigate('/organizer/events')}>Ir a lista</Button>
        </div>
      </div>

      {error && (
        <div className="alert alert-warning">
          <strong>Error:</strong> {error}
        </div>
      )}

      {mode === 'edit' && loading ? (
        <div className="card" style={{ padding: 16 }}>
          <Skeleton height={18} style={{ marginBottom: 10 }} />
          <Skeleton height={18} style={{ marginBottom: 10 }} />
          <Skeleton height={18} />
        </div>
      ) : (
        <EventForm
          mode={mode}
          initialEvent={event}
          categories={categories}
          onCancel={() => navigate('/organizer/events')}
          onSubmit={handleSubmit}
          submitLabel={mode === 'create' ? 'Crear evento' : 'Guardar cambios'}
          disabled={globalLoading.events}
        />
      )}
    </section>
  )
}
