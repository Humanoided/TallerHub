import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { useAuth } from '../contexts/AuthContext.jsx'
import { useToast } from '../contexts/ToastContext.jsx'
import { getBaseUrl } from '../api/http.js'

import Button from '../components/ui/Button.jsx'
import TextInput from '../components/ui/TextInput.jsx'
import SelectInput from '../components/ui/SelectInput.jsx'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { addToast } = useToast()
  const { login, register, resetDemo } = useAuth()

  const [tab, setTab] = useState('login')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  // Login
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  // Register
  const [name, setName] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [role, setRole] = useState('ATTENDEE')

  const redirectTo = location.state?.from?.pathname || '/events'

  async function handleLogin(e) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await login({ email, password })
      addToast('Sesión iniciada ✅', 'success')
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(err.message)
      addToast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleRegister(e) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await register({ name, email: regEmail, password: regPassword, role })
      addToast('Usuario creado y sesión iniciada ✅', 'success')
      navigate('/events', { replace: true })
    } catch (err) {
      setError(err.message)
      addToast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  function fillDemo(type) {
    if (type === 'organizer') {
      setEmail('organizer@tallerhub.com')
      setPassword('1234')
    } else if (type === 'admin') {
      setEmail('admin@tallerhub.com')
      setPassword('1234')
    } else {
      setEmail('attendee@tallerhub.com')
      setPassword('1234')
    }
    setTab('login')
  }

  return (
    <div className="container page auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <h1 className="h2">Bienvenido a TallerHub</h1>
          <div className="muted">Frontend React + Backend Spring Boot</div>
          <div className="muted">Backend: <code className="code">{getBaseUrl()}</code></div>
        </div>

        <div className="tabs">
          <button className={`tab ${tab === 'login' ? 'active' : ''}`} onClick={() => setTab('login')}>Login</button>
          <button className={`tab ${tab === 'register' ? 'active' : ''}`} onClick={() => setTab('register')}>Registro</button>
        </div>

        {error && (
          <div className="alert alert-danger">
            <strong>Error:</strong> {error}
          </div>
        )}

        {tab === 'login' ? (
          <form onSubmit={handleLogin} className="auth-form">
            <TextInput
              label="Correo"
              value={email}
              onChange={setEmail}
              placeholder="attendee@tallerhub.com"
              type="email"
              autoComplete="email"
              required
            />
            <TextInput
              label="Contraseña"
              value={password}
              onChange={setPassword}
              type="password"
              autoComplete="current-password"
              required
            />

            <Button type="submit" disabled={busy}>{busy ? 'Entrando...' : 'Entrar'}</Button>

            <div className="auth-demo">
              <div className="muted">Cuentas demo (Seeder del backend)</div>
              <div className="auth-demo-actions">
                <Button variant="secondary" type="button" onClick={() => fillDemo('attendee')}>Asistente</Button>
                <Button variant="secondary" type="button" onClick={() => fillDemo('organizer')}>Organizador</Button>
                <Button variant="secondary" type="button" onClick={() => fillDemo('admin')}>Admin</Button>
                <Button variant="ghost" type="button" onClick={() => { resetDemo(); addToast('Sesión cerrada', 'info') }}>Cerrar sesión</Button>
              </div>
              <div className="muted" style={{ marginTop: 6 }}>
                Nota: login con JWT (access token) + cookie HttpOnly (refresh token).
              </div>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="auth-form">
            <TextInput label="Nombre" value={name} onChange={setName} required />
            <TextInput label="Correo" type="email" value={regEmail} onChange={setRegEmail} required />
            <TextInput label="Contraseña" type="password" value={regPassword} onChange={setRegPassword} required />
            <SelectInput
              label="Rol"
              value={role}
              onChange={setRole}
              options={[
                { value: 'ATTENDEE', label: 'ATTENDEE (asistente)' },
                { value: 'ORGANIZER', label: 'ORGANIZER (organizador)' },
                // ADMIN no se permite desde registro público
              ]}
              hint="Para el proyecto: Organizer publica eventos. Attendee reserva. El rol ADMIN se crea en el seeder del backend."
            />

            <Button type="submit" disabled={busy}>{busy ? 'Creando...' : 'Crear cuenta'}</Button>

            <div className="muted">
              ¿Ya tienes cuenta? <Link className="link" to="#" onClick={() => setTab('login')}>Inicia sesión</Link>
            </div>
          </form>
        )}
      </div>

      <div className="auth-side">
        <div className="card">
          <h2 className="h3">¿Qué incluye este Front?</h2>
          <ul className="list">
            <li>React Router: rutas públicas/privadas, rutas por rol, parámetros <code className="code">:eventId</code></li>
            <li>Context API: sesión (Auth) y datos (TallerHub)</li>
            <li>Hooks: useState, useEffect, useContext, useMemo, useCallback, useNavigate, useLocation, useParams</li>
            <li>CRUD de Eventos, Categorías y Reservas consumiendo la API</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
