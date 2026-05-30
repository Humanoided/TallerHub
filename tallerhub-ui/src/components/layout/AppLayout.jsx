import React, { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'

import Navbar from './Navbar.jsx'
import Footer from './Footer.jsx'
import ToastHost from '../ui/ToastHost.jsx'

export default function AppLayout() {
  const location = useLocation()

  useEffect(() => {
    // Scroll al inicio en cada cambio de ruta (similar a ScrollRestoration pero compatible con BrowserRouter)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [location.pathname])

  return (
    <div className="app-shell">
      <Navbar />

      <main className="app-main">
        <Outlet />
      </main>

      <Footer />
      <ToastHost />
    </div>
  )
}
