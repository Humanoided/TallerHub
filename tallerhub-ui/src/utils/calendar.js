function toUtcIcsDate(dateLike) {
  const d = new Date(dateLike)
  if (Number.isNaN(d.getTime())) return null
  const iso = d.toISOString() // YYYY-MM-DDTHH:mm:ss.sssZ
  return iso.replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z') // YYYYMMDDTHHMMSSZ
}

function escapeIcsText(value) {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
}

/**
 * Genera un archivo .ics básico para Calendar.
 * - Usamos UTC para evitar problemas de zona.
 */
export function buildEventIcs({ uid, title, description, location, startAt, endAt, url }) {
  const dtStart = toUtcIcsDate(startAt)
  const dtEnd = toUtcIcsDate(endAt)
  const dtStamp = toUtcIcsDate(new Date())

  if (!dtStart || !dtEnd) {
    throw new Error('No se pudo generar el .ics: fechas inválidas')
  }

  const safeUid = uid || `tallerhub-${Date.now()}@tallerhub.local`
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TallerHub//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${escapeIcsText(safeUid)}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcsText(title)}`,
    location ? `LOCATION:${escapeIcsText(location)}` : null,
    description ? `DESCRIPTION:${escapeIcsText(description)}` : null,
    url ? `URL:${escapeIcsText(url)}` : null,
    'END:VEVENT',
    'END:VCALENDAR'
  ].filter(Boolean)

  // RFC5545 recomienda CRLF
  return lines.join('\r\n') + '\r\n'
}

export function downloadIcs(filename, content) {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' })
  const href = URL.createObjectURL(blob)

  const a = document.createElement('a')
  a.href = href
  a.download = filename || 'tallerhub_event.ics'
  document.body.appendChild(a)
  a.click()
  a.remove()

  setTimeout(() => URL.revokeObjectURL(href), 500)
}
