import React, { useEffect, useMemo, useState } from 'react'

import Button from '../components/ui/Button.jsx'

const formatter = new Intl.NumberFormat('es-CO')

function formatValue(value, suffix = '') {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'number') return `${formatter.format(value)}${suffix}`
  return `${value}${suffix}`
}

function KpiCard({ label, value, suffix, hint, icon }) {
  return (
    <article className="analytics-kpi card">
      <div className="analytics-kpi-icon" aria-hidden="true">{icon}</div>
      <div>
        <p className="analytics-kpi-label">{label}</p>
        <strong className="analytics-kpi-value">{formatValue(value, suffix)}</strong>
        {hint && <p className="analytics-kpi-hint">{hint}</p>}
      </div>
    </article>
  )
}

function ChartCard({ chart }) {
  return (
    <article className="analytics-chart card">
      <div className="analytics-chart-header">
        <div>
          <h3 className="h3">{chart.title}</h3>
          <p className="muted">Tipo: {chart.type}</p>
        </div>
      </div>
      <div className="analytics-chart-image-wrap">
        <img className="analytics-chart-image" src={chart.image} alt={chart.title} loading="lazy" />
      </div>
      <div className="analytics-conclusion">
        <strong>Conclusión:</strong> {chart.conclusion}
      </div>
    </article>
  )
}

function DataTable({ title, rows, columns, empty = 'Sin datos para mostrar.' }) {
  const visibleRows = rows || []
  return (
    <section className="analytics-table-card card">
      <div className="analytics-section-head">
        <h3 className="h3">{title}</h3>
        <span className="event-card-chip">{visibleRows.length} registros</span>
      </div>
      {visibleRows.length === 0 ? (
        <p className="muted">{empty}</p>
      ) : (
        <div className="analytics-table-wrap">
          <table className="analytics-table">
            <thead>
              <tr>
                {columns.map((column) => <th key={column.key}>{column.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row, index) => (
                <tr key={row.id ?? `${title}-${index}`}>
                  {columns.map((column) => (
                    <td key={column.key}>{column.render ? column.render(row) : formatValue(row[column.key])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function FilterCard({ item }) {
  return (
    <article className="analytics-filter card">
      <div className="analytics-filter-top">
        <strong>{item.question}</strong>
        <span className="event-card-chip">{item.recordCount} filas</span>
      </div>
      <code className="analytics-query">{item.query}</code>
      {item.sample?.length > 0 && (
        <p className="muted">Muestra: {item.sample.slice(0, 3).map((row) => row.title || row.event_title || row.id).join(' • ')}</p>
      )}
    </article>
  )
}

export default function AnalyticsDashboardPage() {
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    async function loadDashboard() {
      setLoading(true)
      setError('')
      try {
        const response = await fetch(`/analytics/dashboard.json?ts=${Date.now()}`, { cache: 'no-store' })
        if (!response.ok) throw new Error('No se encontró public/analytics/dashboard.json. Ejecuta el pipeline de Python.')
        const data = await response.json()
        if (!cancelled) setDashboard(data)
      } catch (err) {
        if (!cancelled) setError(err.message || 'No se pudo cargar el dashboard.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    loadDashboard()
    return () => { cancelled = true }
  }, [reloadKey])

  const kpis = dashboard?.kpis || {}
  const topOccupancy = useMemo(() => dashboard?.summaries?.eventOccupancy?.slice(0, 6) || [], [dashboard])
  const eventsByCity = useMemo(() => dashboard?.summaries?.eventsByCity?.slice(0, 8) || [], [dashboard])
  const reservationsByStatus = useMemo(() => dashboard?.summaries?.reservationsByStatus || [], [dashboard])

  if (loading) {
    return (
      <div className="page">
        <div className="container">
          <div className="card analytics-loading">Cargando dashboard analítico...</div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page">
        <div className="container stack">
          <section className="hero">
            <div>
              <h1 className="h1">Dashboard analítico</h1>
              <p className="muted">No fue posible cargar los resultados del pipeline.</p>
            </div>
            <Button onClick={() => setReloadKey((value) => value + 1)}>Reintentar</Button>
          </section>
          <div className="alert alert-warning">
            {error}
            <br />
            Ejecuta desde la raíz: <code>python analytics/run_pipeline.py</code>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page analytics-page">
      <div className="container stack">
        <section className="hero analytics-hero">
          <div>
            <p className="eyebrow">Entrega final • Integración de datos</p>
            <h1 className="h1">Dashboard analítico TallerHub</h1>
            <p className="muted">{dashboard.flow}</p>
            <div className="row analytics-meta">
              <span className="event-card-chip">Generado: {dashboard.generatedAt}</span>
              <span className="event-card-chip">Fuente: {dashboard.source}</span>
              <span className="event-card-chip">Endpoints: {dashboard.endpointsConsumed?.length || 0}</span>
            </div>
          </div>
          <div className="hero-actions">
            <Button variant="secondary" onClick={() => setReloadKey((value) => value + 1)}>Refrescar dashboard</Button>
            <a className="btn btn-primary btn-md" href="/analytics/dashboard.json" target="_blank" rel="noreferrer">Ver JSON</a>
          </div>
        </section>

        <section>
          <div className="analytics-section-head">
            <div>
              <h2 className="h2">Indicadores KPI</h2>
              <p className="muted">Resumen ejecutivo generado con Pandas a partir de la API.</p>
            </div>
          </div>
          <div className="analytics-kpi-grid">
            <KpiCard icon="📅" label="Eventos totales" value={kpis.totalEvents} hint={`${formatValue(kpis.publishedEvents)} publicados`} />
            <KpiCard icon="🎟️" label="Reservas activas" value={kpis.activeReservations} hint={`${formatValue(kpis.totalReservations)} reservas totales`} />
            <KpiCard icon="✅" label="Tasa de check-in" value={kpis.checkinRate} suffix="%" hint={`${formatValue(kpis.checkedInReservations)} check-ins realizados`} />
            <KpiCard icon="📈" label="Ocupación promedio" value={kpis.averageOccupancyRate} suffix="%" hint={`${formatValue(kpis.totalCapacity)} cupos disponibles`} />
            <KpiCard icon="👥" label="Asistentes registrados" value={kpis.attendees} hint="Usuarios con rol ATTENDEE" />
            <KpiCard icon="📍" label="Ciudad principal" value={kpis.topCity} hint="Mayor concentración de eventos" />
          </div>
        </section>

        <section>
          <div className="analytics-section-head">
            <div>
              <h2 className="h2">Gráficas Matplotlib</h2>
              <p className="muted">Imágenes PNG exportadas por Python e integradas en React.</p>
            </div>
          </div>
          <div className="analytics-charts-grid">
            {(dashboard.charts || []).slice(0, 6).map((chart) => <ChartCard key={chart.id} chart={chart} />)}
          </div>
        </section>

        <section>
          <div className="analytics-section-head">
            <div>
              <h2 className="h2">Filtros con query()</h2>
              <p className="muted">Cada filtro responde a una pregunta de negocio del proyecto.</p>
            </div>
          </div>
          <div className="analytics-filter-grid">
            {(dashboard.filters || []).map((item) => <FilterCard key={item.id} item={item} />)}
          </div>
        </section>

        <section className="analytics-tables-grid">
          <DataTable
            title="Eventos por ciudad"
            rows={eventsByCity}
            columns={[
              { key: 'city', label: 'Ciudad' },
              { key: 'events_count', label: 'Eventos' },
              { key: 'capacity_total', label: 'Cupos' },
              { key: 'capacity_avg', label: 'Promedio' },
            ]}
          />
          <DataTable
            title="Reservas por estado"
            rows={reservationsByStatus}
            columns={[
              { key: 'status', label: 'Estado' },
              { key: 'count', label: 'Cantidad' },
            ]}
          />
        </section>

        <DataTable
          title="Top eventos por ocupación"
          rows={topOccupancy}
          columns={[
            { key: 'title', label: 'Evento' },
            { key: 'city', label: 'Ciudad' },
            { key: 'capacity', label: 'Cupos' },
            { key: 'active_reservations', label: 'Activas' },
            { key: 'occupancy_rate', label: 'Ocupación', render: (row) => `${Math.round((row.occupancy_rate || 0) * 100)}%` },
            { key: 'available_seats', label: 'Disponibles' },
          ]}
        />
      </div>
    </div>
  )
}
