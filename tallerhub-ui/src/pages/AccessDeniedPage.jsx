import React from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/ui/Button.jsx'

export default function AccessDeniedPage() {
  const navigate = useNavigate()

  return (
    <div className="container page">
      <div className="card" style={{ padding: 18 }}>
        <h1 className="h2">Acceso denegado</h1>
        <p className="muted">
          No tienes permisos para ver esta sección. Si crees que es un error, inicia sesión con una cuenta
          con rol <strong>ORGANIZER</strong>.
        </p>
        <div className="row">
          <Button onClick={() => navigate('/login')}>Ir a Login</Button>
          <Button variant="secondary" onClick={() => navigate('/events')}>Volver a eventos</Button>
        </div>
      </div>
    </div>
  )
}
