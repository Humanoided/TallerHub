import React, { useState } from 'react'
import TextInput from '../ui/TextInput.jsx'
import Button from '../ui/Button.jsx'

export default function CheckInForm({ onCheckIn }) {
  const [qrToken, setQrToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)

    if (!qrToken.trim()) {
      setError('El QR Token es obligatorio')
      return
    }

    setLoading(true)
    try {
      await onCheckIn?.(qrToken.trim())
      setQrToken('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="checkin">
      <TextInput
        label="Check-in por QR Token"
        value={qrToken}
        onChange={setQrToken}
        placeholder="Pega aquí el token..."
        error={error}
      />
      <Button type="submit" disabled={loading}>{loading ? 'Validando...' : 'Hacer check-in'}</Button>
    </form>
  )
}
