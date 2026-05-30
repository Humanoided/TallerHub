import React, { useEffect, useMemo, useState } from 'react'
import TextInput from '../ui/TextInput.jsx'
import TextArea from '../ui/TextArea.jsx'
import SelectInput from '../ui/SelectInput.jsx'
import Button from '../ui/Button.jsx'
import { toApiLocalDateTime } from '../../utils/format.js'

const CITY_SUGGESTIONS = [
  'Medellín',
  'Bogotá',
  'Cali',
  'Barranquilla',
  'Cartagena',
  'Bucaramanga',
  'Pereira',
  'Manizales',
  'Santa Marta',
  'Cúcuta',
  'Ibagué',
  'Villavicencio',
  'Remoto'
]

function toInputDateTime(value) {
  if (!value) return ''
  // "YYYY-MM-DDTHH:mm:ss" -> "YYYY-MM-DDTHH:mm"
  return String(value).slice(0, 16)
}

export default function EventForm({
  mode = 'create',
  initialEvent,
  categories,
  onCancel,
  onSubmit,
  submitLabel,
  disabled = false
}) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    venue: '',
    address: '',
    city: '',
    startAt: '',
    endAt: '',
    capacity: 20,
    status: 'DRAFT',
    categoryId: '',
    coverUrl: ''
  })

  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!initialEvent) return
    setForm({
      title: initialEvent.title || '',
      description: initialEvent.description || '',
      venue: initialEvent.venue || '',
      address: initialEvent.address || '',
      city: initialEvent.city || '',
      startAt: toInputDateTime(initialEvent.startAt),
      endAt: toInputDateTime(initialEvent.endAt),
      capacity: initialEvent.capacity ?? 20,
      status: initialEvent.status || 'DRAFT',
      categoryId: initialEvent.category?.id ? String(initialEvent.category.id) : '',
      coverUrl: ''
    })
  }, [initialEvent])

  const categoryOptions = useMemo(() => {
    return [
      { value: '', label: 'Sin categoría' },
      ...(categories || []).map((c) => ({ value: String(c.id), label: c.name }))
    ]
  }, [categories])

  const cityDatalistId = 'th-city-suggestions'

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  function validate() {
    const next = {}

    if (!form.title.trim()) next.title = 'Título obligatorio'
    if (!form.venue.trim()) next.venue = 'Lugar (venue) obligatorio'
    if (!form.city.trim()) next.city = 'Ciudad obligatoria'
    if (!form.startAt) next.startAt = 'Fecha/hora de inicio obligatoria'
    if (!form.endAt) next.endAt = 'Fecha/hora de fin obligatoria'

    const cap = Number(form.capacity)
    if (!Number.isFinite(cap) || cap <= 0) next.capacity = 'Capacidad debe ser > 0'

    if (form.startAt && form.endAt) {
      const s = new Date(form.startAt)
      const e = new Date(form.endAt)
      if (e <= s) next.endAt = 'La fecha de fin debe ser mayor a la de inicio'
    }

    if (form.coverUrl && !/^https?:\/\//i.test(form.coverUrl.trim())) {
      next.coverUrl = 'La URL de portada debe iniciar con http:// o https://'
    }

    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (disabled) return
    if (!validate()) return

    setSaving(true)
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        venue: form.venue.trim(),
        address: form.address.trim() || null,
        city: form.city.trim(),
        startAt: toApiLocalDateTime(form.startAt),
        endAt: toApiLocalDateTime(form.endAt),
        capacity: Number(form.capacity),
        status: form.status
      }

      if (form.categoryId) {
        payload.category = { id: Number(form.categoryId) }
      } else {
        payload.category = null
      }

      // IMPORTANT: onSubmit must exist; otherwise user would feel "nothing happens".
      if (!onSubmit) {
        // eslint-disable-next-line no-console
        console.warn('EventForm: onSubmit is missing')
        return
      }

      await onSubmit({ payload, coverUrl: form.coverUrl.trim() || null })
    } finally {
      setSaving(false)
    }
  }

  const isBusy = saving || disabled

  return (
    <form onSubmit={handleSubmit} className="form-grid">
      <div className="form-grid-2">
        <TextInput
          label="Título"
          value={form.title}
          onChange={(v) => setField('title', v)}
          placeholder="Ej: Taller de React"
          error={errors.title}
          required
          disabled={isBusy}
        />

        <SelectInput
          label="Categoría"
          value={form.categoryId}
          onChange={(v) => setField('categoryId', v)}
          options={categoryOptions}
          hint="Opcional"
          disabled={isBusy}
        />
      </div>

      <TextArea
        label="Descripción"
        value={form.description}
        onChange={(v) => setField('description', v)}
        placeholder="¿De qué trata el evento?"
        hint="Opcional"
        disabled={isBusy}
      />

      <div className="form-grid-2">
        <TextInput
          label="Lugar (venue)"
          value={form.venue}
          onChange={(v) => setField('venue', v)}
          placeholder="Campus / Online"
          error={errors.venue}
          required
          disabled={isBusy}
        />

        <TextInput
          label="Dirección"
          value={form.address}
          onChange={(v) => setField('address', v)}
          placeholder="Opcional"
          disabled={isBusy}
        />
      </div>

      <div className="form-grid-2">
        <TextInput
          label="Ciudad"
          value={form.city}
          onChange={(v) => setField('city', v)}
          placeholder="Escribe cualquier ciudad (ej: Bogotá)"
          error={errors.city}
          required
          list={cityDatalistId}
          disabled={isBusy}
          hint="Puedes escribir cualquier ciudad. También tienes sugerencias."
        />

        <TextInput
          label="Capacidad"
          type="number"
          value={String(form.capacity)}
          onChange={(v) => setField('capacity', v)}
          error={errors.capacity}
          required
          min={1}
          disabled={isBusy}
        />
      </div>

      <datalist id={cityDatalistId}>
        {CITY_SUGGESTIONS.map((c) => (
          <option value={c} key={c} />
        ))}
      </datalist>

      <div className="form-grid-2">
        <TextInput
          label="Inicio"
          type="datetime-local"
          value={form.startAt}
          onChange={(v) => setField('startAt', v)}
          error={errors.startAt}
          required
          disabled={isBusy}
        />

        <TextInput
          label="Fin"
          type="datetime-local"
          value={form.endAt}
          onChange={(v) => setField('endAt', v)}
          error={errors.endAt}
          required
          disabled={isBusy}
        />
      </div>

      <div className="form-grid-2">
        <SelectInput
          label="Estado"
          value={form.status}
          onChange={(v) => setField('status', v)}
          options={[
            { value: 'DRAFT', label: 'DRAFT (borrador)' },
            { value: 'PUBLISHED', label: 'PUBLISHED (publicado)' },
            { value: 'CANCELLED', label: 'CANCELLED (cancelado)' }
          ]}
          hint={mode === 'create' ? 'Puedes crear en DRAFT y luego publicar' : ''}
          disabled={isBusy}
        />

        <TextInput
          label="Portada (URL)"
          value={form.coverUrl}
          onChange={(v) => setField('coverUrl', v)}
          placeholder="https://..."
          hint="Opcional. Si la agregas se guarda como imagen de portada."
          error={errors.coverUrl}
          disabled={isBusy}
        />
      </div>

      <div className="form-actions">
        <Button variant="ghost" type="button" onClick={onCancel} disabled={isBusy}>Cancelar</Button>
        <Button type="submit" disabled={isBusy}>{saving ? 'Guardando...' : (submitLabel || 'Guardar')}</Button>
      </div>
    </form>
  )
}
