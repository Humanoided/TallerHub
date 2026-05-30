import React from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'

import { useAuth } from '../../contexts/AuthContext.jsx'

import Button from '../../components/ui/Button.jsx'

function OrganizerNavLink({ to, children, end = false }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) => `organizer-navlink ${isActive ? 'active' : ''}`}
    >
      {children}
    </NavLink>
  )
}

export default function OrganizerLayout() {
  const navigate = useNavigate()
  const { currentUser } = useAuth()

  return (
    <div className="container page">
      <div className="organizer-layout">
        <aside className="organizer-sidebar">
          <div className="organizer-sidebar-header">
            <div>
              <div className="organizer-sidebar-title">Panel</div>
              <div className="muted" style={{ fontSize: 13 }}>Organizador</div>
            </div>
            <Button size="sm" onClick={() => navigate('/organizer/events/new')}>+ Evento</Button>
          </div>

          <div className="organizer-user">
            <div className="organizer-user-name">{currentUser?.name}</div>
            <div className="muted">{currentUser?.email}</div>
          </div>

          <nav className="organizer-nav" aria-label="Navegación del organizador">
            <OrganizerNavLink to="/organizer" end>📊 Overview</OrganizerNavLink>
            <OrganizerNavLink to="/organizer/events">📅 Mis eventos</OrganizerNavLink>
            <OrganizerNavLink to="/organizer/reservations">🎟️ Reservas</OrganizerNavLink>
            <NavLink
              to="/categories"
              className={({ isActive }) => `organizer-navlink ${isActive ? 'active' : ''}`}
            >
              🏷️ Categorías
            </NavLink>
            <NavLink
              to="/events"
              className="organizer-navlink"
            >
              ← Volver a eventos
            </NavLink>
          </nav>

          <div className="organizer-sidebar-footer muted">
            Tip: gestiona asistentes desde el detalle de cada evento.
          </div>
        </aside>

        <main className="organizer-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
