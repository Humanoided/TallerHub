import React from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/ui/Button.jsx'

export default function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <div className="container page">
      <div className="card" style={{ padding: 18 }}>
        <h1 className="h2">404</h1>
        <p className="muted">La página que buscas no existe.</p>
        <Button variant="secondary" onClick={() => navigate('/events')}>Ir a eventos</Button>
      </div>
    </div>
  )
}
