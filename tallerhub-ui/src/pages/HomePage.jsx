import React, { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import { useAuth } from '../contexts/AuthContext.jsx'
import { useTallerHub } from '../contexts/TallerHubContext.jsx'
import { useDebounce } from '../hooks/useDebounce.js'
import EventCard from '../components/events/EventCard.jsx'
import Button from '../components/ui/Button.jsx'
import SelectInput from '../components/ui/SelectInput.jsx'
import TextInput from '../components/ui/TextInput.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import Skeleton from '../components/ui/Skeleton.jsx'
import Pagination from '../components/ui/Pagination.jsx'

const DEFAULT_CITY_SUGGESTIONS = [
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

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n))
}

function normalizeSort(sort) {
  const allowed = new Set(['start_asc', 'start_desc', 'title_asc', 'title_desc', 'capacity_desc', 'capacity_asc'])
  return allowed.has(sort) ? sort : 'start_asc'
}

export default function HomePage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { currentUser } = useAuth()
  const { events, categories, loading, lastError, refreshEvents } = useTallerHub()

  const isOrganizer = currentUser?.role === 'ORGANIZER' || currentUser?.role === 'ADMIN'

  const [search, setSearch] = useState(() => searchParams.get('q') || '')
  const [city, setCity] = useState(() => searchParams.get('city') || '')
  const [categoryId, setCategoryId] = useState(() => searchParams.get('category') || '')
  const [showAll, setShowAll] = useState(() => searchParams.get('all') === '1')
  const [sort, setSort] = useState(() => normalizeSort(searchParams.get('sort') || 'start_asc'))
  const [page, setPage] = useState(() => {
    const p = Number(searchParams.get('page') || 1)
    return Number.isFinite(p) && p > 0 ? p : 1
  })
  const [pageSize, setPageSize] = useState(() => {
    const s = Number(searchParams.get('pageSize') || 12)
    return Number.isFinite(s) && s > 0 ? s : 12
  })

  const q = useDebounce(search, 200)

  // Sync state -> URL params (para compartir enlaces y mantener trazabilidad)
  React.useEffect(() => {
    const next = new URLSearchParams()
    if (search.trim()) next.set('q', search.trim())
    if (city) next.set('city', city)
    if (categoryId) next.set('category', categoryId)
    if (isOrganizer && showAll) next.set('all', '1')
    if (sort && sort !== 'start_asc') next.set('sort', sort)
    if (page && page !== 1) next.set('page', String(page))
    if (pageSize && pageSize !== 12) next.set('pageSize', String(pageSize))
    setSearchParams(next, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, city, categoryId, showAll, sort, page, pageSize, isOrganizer])

  // City list should match what user can actually see.
  // If dataset is small, we add a friendly list of suggestions (industry UX).
  const cityOptions = useMemo(() => {
    const visibleEvents = (events || []).filter((e) => {
      if (!isOrganizer && e.status !== 'PUBLISHED') return false
      if (isOrganizer && !showAll && e.status !== 'PUBLISHED') return false
      return true
    })

    const visibleCities = new Set(visibleEvents.map((e) => e?.city).filter(Boolean))
    const all = new Set(visibleCities)

    if (visibleCities.size < 5) {
      DEFAULT_CITY_SUGGESTIONS.forEach((c) => all.add(c))
    }

    const values = Array.from(all).filter(Boolean).sort((a, b) => a.localeCompare(b))
    return [{ value: '', label: 'Todas las ciudades' }, ...values.map((v) => ({ value: v, label: v }))]
  }, [events, isOrganizer, showAll])

  const categoryOptions = useMemo(() => {
    return [
      { value: '', label: 'Todas las categorías' },
      ...(categories || []).map((c) => ({ value: String(c.id), label: c.name }))
    ]
  }, [categories])

  const filtered = useMemo(() => {
    const text = q.trim().toLowerCase()

    const list = (events || [])
      .filter((e) => {
        if (!isOrganizer && e.status !== 'PUBLISHED') return false
        if (isOrganizer && !showAll && e.status !== 'PUBLISHED') return false
        if (city && e.city !== city) return false
        if (categoryId) {
          const cid = e.category?.id ? String(e.category.id) : ''
          if (cid !== categoryId) return false
        }
        if (text) {
          const hay = `${e.title || ''} ${e.description || ''} ${e.venue || ''} ${e.city || ''}`.toLowerCase()
          if (!hay.includes(text)) return false
        }
        return true
      })

    const sorted = [...list]
    switch (sort) {
      case 'start_desc':
        sorted.sort((a, b) => String(b.startAt).localeCompare(String(a.startAt)))
        break
      case 'title_asc':
        sorted.sort((a, b) => String(a.title || '').localeCompare(String(b.title || '')))
        break
      case 'title_desc':
        sorted.sort((a, b) => String(b.title || '').localeCompare(String(a.title || '')))
        break
      case 'capacity_desc':
        sorted.sort((a, b) => Number(b.capacity || 0) - Number(a.capacity || 0))
        break
      case 'capacity_asc':
        sorted.sort((a, b) => Number(a.capacity || 0) - Number(b.capacity || 0))
        break
      case 'start_asc':
      default:
        sorted.sort((a, b) => String(a.startAt).localeCompare(String(b.startAt)))
        break
    }

    return sorted
  }, [events, q, city, categoryId, isOrganizer, showAll, sort])

  const total = filtered.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const safePage = clamp(page, 1, totalPages)

  const paged = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, safePage, pageSize])

  function handleChangeFilter(setter) {
    return (value) => {
      setter(value)
      setPage(1)
    }
  }

  return (
    <div className="container page">
      <section className="hero">
        <div>
          <h1 className="h1">Explora talleres y gestiona reservas</h1>
          <p className="muted">
            TallerHub conecta organizadores con asistentes: publica eventos, reserva cupos y realiza check-in.
          </p>
        </div>
        <div className="hero-actions">
          {!currentUser ? (
            <Button onClick={() => navigate('/login')}>Iniciar sesión</Button>
          ) : (
            <Button variant="secondary" onClick={() => navigate('/my')}>Ver mis reservas</Button>
          )}
          {isOrganizer && (
            <Button onClick={() => navigate('/organizer')}>Ir al panel</Button>
          )}
        </div>
      </section>

      <section className="filters">
        <div className="filters-grid">
          <TextInput
            label="Buscar"
            value={search}
            onChange={handleChangeFilter(setSearch)}
            placeholder="React, Java, Spring, diseño..."
          />
          <SelectInput label="Ciudad" value={city} onChange={handleChangeFilter(setCity)} options={cityOptions} />
          <SelectInput label="Categoría" value={categoryId} onChange={handleChangeFilter(setCategoryId)} options={categoryOptions} />
          <SelectInput
            label="Orden"
            value={sort}
            onChange={handleChangeFilter((v) => setSort(normalizeSort(v)))}
            options={[
              { value: 'start_asc', label: 'Fecha (próximos primero)' },
              { value: 'start_desc', label: 'Fecha (más recientes primero)' },
              { value: 'title_asc', label: 'Título (A → Z)' },
              { value: 'title_desc', label: 'Título (Z → A)' },
              { value: 'capacity_desc', label: 'Capacidad (mayor → menor)' },
              { value: 'capacity_asc', label: 'Capacidad (menor → mayor)' }
            ]}
          />
        </div>

        <div className="filters-actions">
          <Button variant="secondary" onClick={() => refreshEvents()} disabled={loading.events}>
            {loading.events ? 'Actualizando...' : 'Refrescar'}
          </Button>

          {isOrganizer && (
            <label className="toggle">
              <input
                type="checkbox"
                id="showAll"
                name="showAll"
                checked={showAll}
                onChange={(e) => {
                  setShowAll(e.target.checked)
                  setPage(1)
                }}
              />
              <span>Mostrar también DRAFT/CANCELLED</span>
            </label>
          )}
        </div>

        {lastError && (
          <div className="alert alert-warning">
            <strong>Atención:</strong> {lastError}
          </div>
        )}
      </section>

      <section className="grid">
        {loading.events && events.length === 0 ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card">
              <Skeleton height={140} />
              <div style={{ padding: 14 }}>
                <Skeleton height={18} style={{ marginBottom: 10 }} />
                <Skeleton height={14} style={{ marginBottom: 8 }} />
                <Skeleton height={14} style={{ width: '70%' }} />
              </div>
            </div>
          ))
        ) : paged.length === 0 ? (
          <EmptyState
            title="No encontramos eventos"
            description="Prueba cambiando los filtros o refrescando la lista."
            actionLabel="Refrescar"
            onAction={() => refreshEvents()}
          />
        ) : (
          paged.map((event) => <EventCard key={event.id} event={event} />)
        )}
      </section>

      {total > 0 && (
        <Pagination
          page={safePage}
          pageSize={pageSize}
          total={total}
          onPageChange={(p) => setPage(clamp(p, 1, totalPages))}
          onPageSizeChange={(s) => {
            setPageSize(s)
            setPage(1)
          }}
        />
      )}
    </div>
  )
}
