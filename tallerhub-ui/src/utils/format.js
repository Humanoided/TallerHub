export function formatDateTime(isoLike) {
  if (!isoLike) return ''
  const date = new Date(isoLike)
  if (Number.isNaN(date.getTime())) return String(isoLike)
  return new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date)
}

export function toApiLocalDateTime(dateTimeLocalInput) {
  // input: "YYYY-MM-DDTHH:mm" (from <input type="datetime-local">)
  // output: "YYYY-MM-DDTHH:mm:00"
  if (!dateTimeLocalInput) return null
  return dateTimeLocalInput.length === 16 ? `${dateTimeLocalInput}:00` : dateTimeLocalInput
}

export function clampText(text, max = 140) {
  if (!text) return ''
  if (text.length <= max) return text
  return text.slice(0, max).trim() + '…'
}
