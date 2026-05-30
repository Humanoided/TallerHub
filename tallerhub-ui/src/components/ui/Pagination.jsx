import React, { useMemo } from 'react'
import Button from './Button.jsx'

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n))
}

function buildPageItems(current, total) {
  // Muestra: 1 ... (c-2) (c-1) c (c+1) (c+2) ... total
  const items = []
  const push = (v) => items.push(v)

  if (total <= 7) {
    for (let i = 1; i <= total; i++) push(i)
    return items
  }

  push(1)

  const start = Math.max(2, current - 2)
  const end = Math.min(total - 1, current + 2)

  if (start > 2) push('...')

  for (let i = start; i <= end; i++) push(i)

  if (end < total - 1) push('...')

  push(total)

  return items
}

export default function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [6, 9, 12]
}) {
  const totalPages = Math.max(1, Math.ceil((total || 0) / (pageSize || 1)))
  const safePage = clamp(page || 1, 1, totalPages)

  const items = useMemo(() => buildPageItems(safePage, totalPages), [safePage, totalPages])

  const from = total === 0 ? 0 : (safePage - 1) * pageSize + 1
  const to = Math.min(total, safePage * pageSize)

  return (
    <div className="pagination">
      <div className="pagination-left">
        <div className="pagination-info">
          Mostrando <strong>{from}</strong>–<strong>{to}</strong> de <strong>{total}</strong>
        </div>
      </div>

      <div className="pagination-center" role="navigation" aria-label="Paginación">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPageChange?.(safePage - 1)}
          disabled={safePage <= 1}
        >
          ◀
        </Button>

        {items.map((it, idx) => {
          if (it === '...') {
            return (
              <span key={`dots-${idx}`} className="pagination-ellipsis" aria-hidden="true">
                …
              </span>
            )
          }

          const num = Number(it)
          const active = num === safePage

          return (
            <button
              key={num}
              className={`page-btn ${active ? 'active' : ''}`}
              type="button"
              onClick={() => onPageChange?.(num)}
              aria-current={active ? 'page' : undefined}
            >
              {num}
            </button>
          )
        })}

        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPageChange?.(safePage + 1)}
          disabled={safePage >= totalPages}
        >
          ▶
        </Button>
      </div>

      <div className="pagination-right">
        {onPageSizeChange ? (
          <label className="page-size">
            <span className="muted">Por página</span>
            <select
              className="select"
              id="pageSize"
              name="pageSize"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
            >
              {pageSizeOptions.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
    </div>
  )
}
