import React from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'

import { useAuth } from '../contexts/AuthContext.jsx'

/**
 * Rutas exclusivas para asistentes (ATTENDEE).
 *
 * Nota: en este proyecto los roles ORGANIZER/ADMIN no reservan cupos.
 * Por eso, si intentan entrar a /my, los redirigimos al panel.
 */
export default function AttendeeRoute() {
  const { currentUser } = useAuth()
  const location = useLocation()

  if (!currentUser) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (currentUser.role === 'ATTENDEE') {
    return <Outlet />
  }

  return <Navigate to="/organizer" replace />
}
