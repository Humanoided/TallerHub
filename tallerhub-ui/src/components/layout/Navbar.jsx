import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'

import { useAuth } from '../../contexts/AuthContext.jsx'
import { useTheme } from '../../hooks/useTheme.js'
import Button from '../ui/Button.jsx'

function Brand() {
  return (
    <div className="brand">
      <div className="brand-mark" aria-hidden="true">TH</div>
      <div className="brand-name">
        <div className="brand-title">TallerHub</div>
        <div className="brand-subtitle">Eventos • Reservas • Check-in</div>
      </div>
    </div>
  )
}

export default function Navbar() {
  const { currentUser, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()

  const isOrganizer = currentUser?.role === 'ORGANIZER' || currentUser?.role === 'ADMIN'
  const isAdmin = currentUser?.role === 'ADMIN'
  // Los organizadores/admin no reservan cupos (solo gestionan). "Mis reservas" es solo para asistentes.
  const canSeeMyReservations = currentUser?.role === 'ATTENDEE'

  function handleLogout() {
    logout()
    navigate('/events')
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <NavLink to="/events" className="navbar-brand" aria-label="Ir a inicio">
          <Brand />
        </NavLink>

        <nav className="navbar-links" aria-label="Navegación principal">
          <NavLink to="/events" className={({ isActive }) => `navlink ${isActive ? 'active' : ''}`}>
            Eventos
          </NavLink>

          {canSeeMyReservations && (
            <NavLink to="/my" className={({ isActive }) => `navlink ${isActive ? 'active' : ''}`}>
              Mis reservas
            </NavLink>
          )}

          {currentUser && (
            <NavLink to="/sessions" className={({ isActive }) => `navlink ${isActive ? 'active' : ''}`}>
              Sesiones
            </NavLink>
          )}

          {currentUser && (
            <NavLink to="/account" className={({ isActive }) => `navlink ${isActive ? 'active' : ''}`}>
              Cuenta
            </NavLink>
          )}

          {isOrganizer && (
            <NavLink to="/organizer" className={({ isActive }) => `navlink ${isActive ? 'active' : ''}`}>
              Panel
            </NavLink>
          )}

          {isOrganizer && (
            <NavLink to="/categories" className={({ isActive }) => `navlink ${isActive ? 'active' : ''}`}>
              Categorías
            </NavLink>
          )}

          {isOrganizer && (
            <NavLink to="/analytics" className={({ isActive }) => `navlink ${isActive ? 'active' : ''}`}>
              Analytics
            </NavLink>
          )}

          {isAdmin && (
            <NavLink to="/admin/users" className={({ isActive }) => `navlink ${isActive ? 'active' : ''}`}>
              Admin usuarios
            </NavLink>
          )}

          {isAdmin && (
            <NavLink to="/admin/sessions" className={({ isActive }) => `navlink ${isActive ? 'active' : ''}`}>
              Admin sesiones
            </NavLink>
          )}
        </nav>

        <div className="navbar-actions">
          <button className="icon-btn" type="button" onClick={toggleTheme} title="Cambiar tema">
            {theme === 'dark' ? '🌙' : '☀️'}
          </button>

          {currentUser ? (
            <div className="user-pill" title={currentUser.email}>
              <span className="user-pill-name">{currentUser.name}</span>
              <span className={`badge badge-${currentUser.role.toLowerCase()}`}>{currentUser.role}</span>
              <Button variant="ghost" onClick={handleLogout}>
                Salir
              </Button>
            </div>
          ) : (
            <Button onClick={() => navigate('/login')}>Entrar</Button>
          )}
        </div>
      </div>
    </header>
  )
}
