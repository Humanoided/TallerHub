import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { api } from '../../api/tallerhubApi.js'
import { useTallerHub } from '../../contexts/TallerHubContext.jsx'
import { useToast } from '../../contexts/ToastContext.jsx'
import { useConfirm } from '../../contexts/ConfirmContext.jsx'

import Button from '../../components/ui/Button.jsx'
import TextInput from '../../components/ui/TextInput.jsx'
import SelectInput from '../../components/ui/SelectInput.jsx'
import Skeleton from '../../components/ui/Skeleton.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'

export default function OrganizerImagesPage() {
  const navigate = useNavigate()
  const { eventId } = useParams()
  const { addToast } = useToast()
  const { confirm } = useConfirm()
  const { getEventImages, createEventImage, updateEventImage, deleteEventImage, setCoverImage } = useTallerHub()

  const [event, setEvent] = useState(null)
  const [images, setImages] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const [url, setUrl] = useState('')
  const [altText, setAltText] = useState('')
  const [sortOrder, setSortOrder] = useState('0')
  const [cover, setCover] = useState(false)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const [evt, imgs] = await Promise.all([
        api.getEvent(eventId),
        getEventImages(eventId)
      ])
      setEvent(evt)
      setImages(imgs || [])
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

  const sorted = useMemo(() => {
    return [...images].sort((a, b) => {
      // Primero cover, luego sortOrder
      if (a.cover && !b.cover) return -1
      if (!a.cover && b.cover) return 1
      return Number(a.sortOrder || 0) - Number(b.sortOrder || 0)
    })
  }, [images])

  async function handleAdd(e) {
    e.preventDefault()
    const u = url.trim()
    if (!u) {
      addToast('La URL es obligatoria', 'error')
      return
    }
    setBusy(true)
    try {
      await createEventImage({
        eventId,
        url: u,
        altText: altText.trim(),
        cover,
        sortOrder: Number(sortOrder || 0)
      })
      addToast('Imagen agregada ✅', 'success')
      setUrl('')
      setAltText('')
      setSortOrder('0')
      setCover(false)
      await load()
    } catch (err) {
      addToast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleSetCover(id) {
    setBusy(true)
    try {
      await setCoverImage(id)
      addToast('Cover actualizado ✅', 'success')
      await load()
    } catch (err) {
      addToast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete(id) {
    const ok = await confirm({
      title: 'Eliminar imagen',
      message: '¿Seguro que deseas eliminar esta imagen? (No se puede deshacer)',
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      variant: 'danger'
    })
    if (!ok) return

    setBusy(true)
    try {
      await deleteEventImage(id)
      addToast('Imagen eliminada', 'info')
      await load()
    } catch (err) {
      addToast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleInlineUpdate(id, patch) {
    setBusy(true)
    try {
      await updateEventImage(id, patch)
      addToast('Imagen actualizada ✅', 'success')
      await load()
    } catch (err) {
      addToast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel">
      <div className="panel-header" style={{ marginTop: 0 }}>
        <div>
          <h1 className="h2">Imágenes del evento</h1>
          <div className="muted">
            {event ? (
              <>
                Evento: <strong>{event.title}</strong> • <Link className="link" to={`/events/${event.id}`}>Ver público</Link>
              </>
            ) : 'Cargando...'}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Button variant="secondary" onClick={() => navigate(-1)}>Volver</Button>
          <Button variant="secondary" onClick={load} disabled={loading}>{loading ? 'Cargando...' : 'Refrescar'}</Button>
        </div>
      </div>

      {error && (
        <div className="alert alert-warning">
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className="card card-form" style={{ marginTop: 12 }}>
        <form onSubmit={handleAdd}>
          <div className="form-grid">
            <TextInput
              label="URL de la imagen"
              value={url}
              onChange={setUrl}
              placeholder="https://..."
            />
            <TextInput
              label="Alt text"
              value={altText}
              onChange={setAltText}
              placeholder="Descripción corta para accesibilidad"
            />
            <TextInput
              label="Orden"
              value={sortOrder}
              onChange={setSortOrder}
              placeholder="0"
            />
            <SelectInput
              label="¿Cover?"
              value={cover ? '1' : '0'}
              onChange={(v) => setCover(v === '1')}
              options={[
                { value: '0', label: 'No' },
                { value: '1', label: 'Sí (cover)' }
              ]}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
            <Button type="submit" disabled={busy}>{busy ? 'Guardando...' : 'Agregar imagen'}</Button>
          </div>
        </form>
      </div>

      {loading ? (
        <div className="card" style={{ padding: 16, marginTop: 12 }}>
          <Skeleton height={18} style={{ marginBottom: 10 }} />
          <Skeleton height={18} style={{ marginBottom: 10 }} />
          <Skeleton height={18} />
        </div>
      ) : sorted.length === 0 ? (
        <EmptyState
          title="Sin imágenes"
          description="Agrega una imagen para mejorar la presentación del evento."
        />
      ) : (
        <div className="grid" style={{ marginTop: 12 }}>
          {sorted.map((img) => (
            <div key={img.id} className="card image-card">
              <div className="image-card-preview">
                <img src={img.url} alt={img.altText || 'Imagen del evento'} loading="lazy" />
              </div>

              <div className="image-card-body">
                <div className="image-card-row">
                  <div className="muted">ID</div>
                  <div>#{img.id}</div>
                </div>
                <div className="image-card-row">
                  <div className="muted">Cover</div>
                  <div>{img.cover ? 'Sí' : 'No'}</div>
                </div>

                <div className="image-card-row">
                  <div className="muted">Orden</div>
                  <div>
                    <input
                      className="input"
                      style={{ padding: '8px 10px' }}
                      id={`sortOrder-${img.id}`}
                      name={`sortOrder-${img.id}`}
                      defaultValue={String(img.sortOrder ?? 0)}
                      onBlur={(e) => {
                        const next = Number(e.target.value)
                        if (Number.isFinite(next) && next !== Number(img.sortOrder ?? 0)) {
                          handleInlineUpdate(img.id, { sortOrder: next })
                        }
                      }}
                    />
                  </div>
                </div>

                <div className="image-card-row" style={{ alignItems: 'start' }}>
                  <div className="muted">Alt</div>
                  <div style={{ width: '100%' }}>
                    <textarea
                      className="input"
                      rows={2}
                      id={`altText-${img.id}`}
                      name={`altText-${img.id}`}
                      defaultValue={img.altText || ''}
                      onBlur={(e) => {
                        const next = e.target.value
                        if (next !== (img.altText || '')) {
                          handleInlineUpdate(img.id, { altText: next })
                        }
                      }}
                    />
                  </div>
                </div>

                <div className="image-card-actions">
                  <Button variant="secondary" size="sm" onClick={() => handleSetCover(img.id)} disabled={busy || img.cover}>Hacer cover</Button>
                  <Button variant="danger" size="sm" onClick={() => handleDelete(img.id)} disabled={busy}>Eliminar</Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
