/**
 * Convierte un Date a formato ISO_LOCAL_DATE_TIME (sin zona)
 * Ej: 2026-04-27T14:03:00
 *
 * Esto encaja bien con LocalDateTime en Spring Boot.
 */
export function toIsoLocalDateTime(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null

  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  const ss = String(date.getSeconds()).padStart(2, '0')

  return `${y}-${m}-${d}T${hh}:${mm}:${ss}`
}

export function addDays(date, days) {
  const base = date instanceof Date ? new Date(date.getTime()) : new Date()
  base.setDate(base.getDate() + Number(days || 0))
  return base
}
