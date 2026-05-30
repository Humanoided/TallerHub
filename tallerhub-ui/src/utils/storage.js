export function safeJsonParse(value, fallback = null) {
  if (value == null) return fallback
  try {
    return JSON.parse(value)
  } catch {
    return fallback
  }
}

export function safeJsonStringify(value) {
  try {
    return JSON.stringify(value)
  } catch {
    return ''
  }
}
