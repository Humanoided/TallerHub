import React, { useEffect, useMemo, useState } from 'react'

import { useTallerHub } from '../../contexts/TallerHubContext.jsx'
import { useToast } from '../../contexts/ToastContext.jsx'
import { useConfirm } from '../../contexts/ConfirmContext.jsx'

import Button from '../ui/Button.jsx'
import TextInput from '../ui/TextInput.jsx'
import SelectInput from '../ui/SelectInput.jsx'
import Badge from '../ui/Badge.jsx'
import Skeleton from '../ui/Skeleton.jsx'

function isValidHttpUrl(value) {
  return /^https?:\/\//i.test(String(value || '').trim())
}

export default function EventImagesManager({ eventId }) {
  const { addToast } = useToast()
  const { confirm } = useConfirm()

  const {
    getEventImages,
    createEventImage,
    updateEventImage,
    deleteEventImage,
    setCoverImage
  } = useTallerHub()

  const [images, setImages] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const [form, setForm] = useState({
    url: '',
    altText: '',
    cover: false,
    sortOrder: 0
  })

  const [errors, setErrors] = useState({})

  const sorted = useMemo(() => {
    return [...(images || [])].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
  }, [images])

  const coverId = useMemo(() => {
    const c = (images || []).find((i) => i.cover || i.isCover)
    return c?.id || null
  }, [images])

  async function refresh() {
    if (!eventId) return
    setLoading(true)
    try {
      const list = await getEventImages(eventId)
      setImages(list || [])
    } catch (err) {
      addToast(err.message, 'error')
      setImages([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId])

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  function validate() {
    const next = {}
    if (!form.url.trim()) next.url = 'URL obligatoria'
    else if (!isValidHttpUrl(form.url)) next.url = 'Debe iniciar con http:// o https://'

    const order = Number(form.sortOrder)
    if (!Number.isFinite(order) || order < 0) next.sortOrder = 'sortOrder debe ser >= 0'

    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleAdd(e) {
    e.preventDefault()
    if (!validate()) return

    setBusy(true)
    try {
      await createEventImage({
        eventId: Number(eventId),
        url: form.url.trim(),
        altText: form.altText.trim() || null,
        cover: Boolean(form.cover),
        sortOrder: Number(form.sortOrder)
      })

      addToast('Imagen agregada ✅', 'success')
      setForm({ url: '', altText: '', cover: false, sortOrder: 0 })
      setErrors({})
      await refresh()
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
      addToast('Portada actualizada ✅', 'success')
      await refresh()
    } catch (err) {
      addToast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete(id) {
    const ok = await confirm({
      title: 'Eliminar imagen',
      message: '¿Seguro que deseas eliminar esta imagen? Esta acción no se puede deshacer.',
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      variant: 'danger',
      dangerous: true
    })

    if (!ok) return

    setBusy(true)
    try {
      await deleteEventImage(id)
      addToast('Imagen eliminada', 'info')
      await refresh()
    } catch (err) {
      addToast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleInlineSave(id, changes) {
    // Validaciones rápidas
    if (changes.url && !isValidHttpUrl(changes.url)) {
      addToast('URL inválida (http/https)', 'error')
      return
    }

    if (changes.sortOrder != null) {
      const n = Number(changes.sortOrder)
      if (!Number.isFinite(n) || n < 0) {
        addToast('sortOrder debe ser >= 0', 'error')
        return
      }
    }

    setBusy(true)
    try {
      await updateEventImage(id, changes)
      addToast('Imagen actualizada ✅', 'success')
      await refresh()
    } catch (err) {
      addToast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2 className="h2">Imágenes del evento</h2>
          <div className="muted">Administra galería, portada y orden.</div>
        </div>
        <Button variant="secondary" onClick={refresh} disabled={loading || busy}>
          {loading ? 'Cargando...' : 'Refrescar'}
        </Button>
      </div>

      <div className="card card-form">
        <form onSubmit={handleAdd} className="form-grid">
          <div className="form-grid-2">
            <TextInput
              label="URL de la imagen"
              value={form.url}
              onChange={(v) => setField('url', v)}
              placeholder="https://..."
              error={errors.url}
              required
            />
            <TextInput
              label="Alt text"
              value={form.altText}
              onChange={(v) => setField('altText', v)}
              placeholder="Opcional (accesibilidad)"
            />
          </div>

          <div className="form-grid-2">
            <TextInput
              label="Orden (sortOrder)"
              type="number"
              value={String(form.sortOrder)}
              onChange={(v) => setField('sortOrder', v)}
              error={errors.sortOrder}
            />
            <SelectInput
              label="¿Es portada?"
              value={form.cover ? 'yes' : 'no'}
              onChange={(v) => setField('cover', v === 'yes')}
              options={[
                { value: 'no', label: 'No' },
                { value: 'yes', label: 'Sí (cover)' }
              ]}
              hint="Solo una imagen puede ser portada"
            />
          </div>

          <div className="form-actions">
            <Button type="submit" disabled={busy}>{busy ? 'Guardando...' : 'Agregar imagen'}</Button>
          </div>
        </form>
      </div>

      {loading ? (
        <div className="grid">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card" style={{ padding: 14 }}>
              <Skeleton height={140} style={{ borderRadius: 12 }} />
              <Skeleton height={14} style={{ marginTop: 10 }} />
              <Skeleton height={14} style={{ marginTop: 8, width: '70%' }} />
            </div>
          ))}
        </div>
      ) : sorted.length === 0 ? (
        <div className="alert alert-info">
          No hay imágenes todavía. Agrega la primera con el formulario.
        </div>
      ) : (
        <div className="grid">
          {sorted.map((img) => (
            <ImageCard
              key={img.id}
              image={img}
              isCover={Boolean(img.cover || img.isCover)}
              coverId={coverId}
              busy={busy}
              onSetCover={handleSetCover}
              onDelete={handleDelete}
              onSave={handleInlineSave}
            />
          ))}
        </div>
      )}
    </section>
  )
}

function ImageCard({ image, isCover, busy, onSetCover, onDelete, onSave }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState({
    url: image.url || '',
    altText: image.altText || '',
    sortOrder: image.sortOrder ?? 0
  })

  useEffect(() => {
    setDraft({
      url: image.url || '',
      altText: image.altText || '',
      sortOrder: image.sortOrder ?? 0
    })
  }, [image.id, image.url, image.altText, image.sortOrder])

  function setField(key, value) {
    setDraft((d) => ({ ...d, [key]: value }))
  }

  async function save() {
    await onSave?.(image.id, {
      url: draft.url,
      altText: draft.altText,
      sortOrder: Number(draft.sortOrder)
    })
    setEditing(false)
  }

  return (
    <div className="card image-card">
      <div className="image-card-preview">
        {image.url ? <img src={image.url} alt={image.altText || 'imagen'} /> : null}
        {isCover ? <div className="image-card-cover">PORTADA</div> : null}
      </div>

      <div className="image-card-body">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="muted">#{image.id}</div>
          {isCover ? <Badge variant="brand">Cover</Badge> : <Badge variant="neutral">Gallery</Badge>}
        </div>

        {editing ? (
          <div className="stack" style={{ marginTop: 10 }}>
            <TextInput label="URL" value={draft.url} onChange={(v) => setField('url', v)} />
            <TextInput label="Alt text" value={draft.altText} onChange={(v) => setField('altText', v)} />
            <TextInput
              label="sortOrder"
              type="number"
              value={String(draft.sortOrder)}
              onChange={(v) => setField('sortOrder', v)}
            />
          </div>
        ) : (
          <div className="stack" style={{ marginTop: 10, gap: 6 }}>
            <div className="muted" style={{ fontSize: 12 }}>Orden: {image.sortOrder ?? 0}</div>
            {image.altText ? <div className="muted" style={{ fontSize: 12 }}>Alt: {image.altText}</div> : null}
            <a href={image.url} target="_blank" rel="noreferrer" className="link" style={{ fontSize: 12 }}>
              Ver original
            </a>
          </div>
        )}

        <div className="row" style={{ marginTop: 12, justifyContent: 'space-between' }}>
          {!isCover ? (
            <Button variant="secondary" size="sm" onClick={() => onSetCover?.(image.id)} disabled={busy}>
              Hacer portada
            </Button>
          ) : (
            <Button variant="secondary" size="sm" disabled>
              Es portada
            </Button>
          )}

          {editing ? (
            <>
              <Button variant="ghost" size="sm" onClick={() => setEditing(false)} disabled={busy}>Cancelar</Button>
              <Button size="sm" onClick={save} disabled={busy}>Guardar</Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => setEditing(true)} disabled={busy}>Editar</Button>
              <Button variant="danger" size="sm" onClick={() => onDelete?.(image.id)} disabled={busy}>Eliminar</Button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
