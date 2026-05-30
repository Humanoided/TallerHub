import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { useAuth } from '../contexts/AuthContext.jsx'
import { useTallerHub } from '../contexts/TallerHubContext.jsx'
import { useToast } from '../contexts/ToastContext.jsx'
import { useConfirm } from '../contexts/ConfirmContext.jsx'

import ReservationCard from '../components/reservations/ReservationCard.jsx'
import Button from '../components/ui/Button.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import TextInput from '../components/ui/TextInput.jsx'
import SelectInput from '../components/ui/SelectInput.jsx'
import Modal from '../components/ui/Modal.jsx'
import QRCode from '../components/ui/QRCode.jsx'
import Pagination from '../components/ui/Pagination.jsx'

import { useDebounce } from '../hooks/useDebounce.js'

export default function MyReservationsPage() {
  const navigate = useNavigate()
  const { currentUser } = useAuth()
  const { addToast } = useToast()
  const { confirm } = useConfirm()
  const { myReservations, loading, refreshMyReservations, cancelReservation } = useTallerHub()

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [qrModal, setQrModal] = useState({ open: false, reservation: null })
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(6)

  const q = useDebounce(search, 200)

  const filtered = useMemo(() => {
    const text = q.trim().toLowerCase()
    return [...(myReservations || [])]
      .filter((r) => {
        if (status && r.status !== status) return false
        if (text) {
          const hay = `${r.event?.title || ''} ${r.event?.city || ''} ${r.event?.venue || ''}`.toLowerCase()
          if (!hay.includes(text)) return false
        }
        return true
      })
      .sort((a, b) => String(b.id).localeCompare(String(a.id)))
  }, [myReservations, q, status])

  React.useEffect(() => {
    setPage(1)
  }, [q, status, pageSize])

  const total = filtered.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const safePage = Math.max(1, Math.min(page, totalPages))

  const paged = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, safePage, pageSize])

  async function handleCancel(reservationId) {
    const ok = await confirm({
      title: 'Cancelar reserva',
      message: '¿Seguro que deseas cancelar esta reserva?',
      confirmText: 'Cancelar reserva',
      cancelText: 'Volver',
      variant: 'danger'
    })

    if (!ok) return

    try {
      await cancelReservation(reservationId)
      addToast('Reserva cancelada', 'info')
    } catch (err) {
      addToast(err.message, 'error')
    }
  }

  async function handleCopyQr(qrToken) {
    try {
      await navigator.clipboard.writeText(qrToken)
      addToast('QR Token copiado ✅', 'success')
    } catch {
      addToast('No se pudo copiar. Copia manualmente el código.', 'error')
    }
  }

  function handleViewQr(reservation) {
    setQrModal({ open: true, reservation })
  }

  return (
    <div className="container page">
      <section className="panel">
        <div className="panel-header">
          <div>
            <h1 className="h2">Mis reservas</h1>
            <div className="muted">Usuario: {currentUser?.email}</div>
          </div>
          <Button variant="secondary" onClick={() => refreshMyReservations()} disabled={loading.myReservations}>
            {loading.myReservations ? 'Cargando...' : 'Refrescar'}
          </Button>
        </div>

        <div className="card card-form" style={{ marginTop: 12 }}>
          <div className="filters-grid">
            <TextInput
              label="Buscar"
              value={search}
              onChange={setSearch}
              placeholder="Busca por título, ciudad o venue..."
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
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="Aún no tienes reservas"
            description="Explora eventos y reserva un cupo para ver tu QR aquí."
            actionLabel="Ver eventos"
            onAction={() => navigate('/events')}
          />
        ) : (
          <div className="stack">
            {paged.map((r) => (
              <ReservationCard
                key={r.id}
                reservation={r}
                onCancel={handleCancel}
                onCopyQr={handleCopyQr}
                onViewQr={handleViewQr}
              />
            ))}

            {total > 0 && (
              <Pagination
                page={safePage}
                pageSize={pageSize}
                total={total}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                pageSizeOptions={[3, 6, 9, 12]}
              />
            )}
          </div>
        )}
      </section>

      <Modal
        open={qrModal.open}
        title="Tu QR de reserva"
        onClose={() => setQrModal({ open: false, reservation: null })}
      >
        {qrModal.reservation ? (
          <div style={{ display: 'grid', gap: 14 }}>
            <div>
              <div className="muted" style={{ marginBottom: 4 }}>Evento</div>
              <div style={{ fontWeight: 700 }}>{qrModal.reservation.event?.title}</div>
              <div className="muted">Reserva #{qrModal.reservation.id} • Estado: {qrModal.reservation.status}</div>
            </div>

            <div style={{ display: 'grid', placeItems: 'center' }}>
              <QRCode value={qrModal.reservation.qrToken} size={220} />
            </div>

            <div>
              <div className="muted" style={{ marginBottom: 6 }}>QR Token</div>
              <div className="reservation-card-qr-row">
                <code className="code" style={{ flex: 1 }}>{qrModal.reservation.qrToken}</code>
                <Button variant="secondary" size="sm" onClick={() => handleCopyQr(qrModal.reservation.qrToken)}>Copiar</Button>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
