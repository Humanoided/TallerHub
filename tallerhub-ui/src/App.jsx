import React from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'

import AppLayout from './components/layout/AppLayout.jsx'
import ProtectedRoute from './routes/ProtectedRoute.jsx'
import RoleRoute from './routes/RoleRoute.jsx'
import AttendeeRoute from './routes/AttendeeRoute.jsx'

import HomePage from './pages/HomePage.jsx'
import EventDetailPage from './pages/EventDetailPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import MyReservationsPage from './pages/MyReservationsPage.jsx'
import TicketPage from './pages/TicketPage.jsx'
import SessionsPage from './pages/SessionsPage.jsx'
import AccountPage from './pages/AccountPage.jsx'
import CategoriesPage from './pages/CategoriesPage.jsx'
import AnalyticsDashboardPage from './pages/AnalyticsDashboardPage.jsx'
import AccessDeniedPage from './pages/AccessDeniedPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'

import OrganizerLayout from './pages/organizer/OrganizerLayout.jsx'
import OrganizerOverviewPage from './pages/organizer/OrganizerOverviewPage.jsx'
import OrganizerEventsPage from './pages/organizer/OrganizerEventsPage.jsx'
import OrganizerEventFormPage from './pages/organizer/OrganizerEventFormPage.jsx'
import OrganizerAttendeesPage from './pages/organizer/OrganizerAttendeesPage.jsx'
import OrganizerImagesPage from './pages/organizer/OrganizerImagesPage.jsx'
import OrganizerReservationsPage from './pages/organizer/OrganizerReservationsPage.jsx'

import UsersAdminPage from './pages/admin/UsersAdminPage.jsx'
import SessionsAdminPage from './pages/admin/SessionsAdminPage.jsx'

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<LoginPage />} />

      {/* Layout */}
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/events" replace />} />
        <Route path="/events" element={<HomePage />} />
        <Route path="/events/:eventId" element={<EventDetailPage />} />

        {/* Protected area */}
        <Route element={<ProtectedRoute />}>
          {/* Reservas personales: solo ATTENDEE (organizadores/admin gestionan desde el Panel). */}
          <Route element={<AttendeeRoute />}>
            <Route path="/my" element={<MyReservationsPage />} />
            <Route path="/ticket/:reservationId" element={<TicketPage />} />
          </Route>
          <Route path="/sessions" element={<SessionsPage />} />
          <Route path="/account" element={<AccountPage />} />

          {/* Role restricted */}
          <Route element={<RoleRoute allowedRoles={['ORGANIZER', 'ADMIN']} />}>
            <Route path="/organizer" element={<OrganizerLayout />}>
              <Route index element={<OrganizerOverviewPage />} />
              <Route path="events" element={<OrganizerEventsPage />} />
              <Route path="reservations" element={<OrganizerReservationsPage />} />
              <Route path="events/new" element={<OrganizerEventFormPage />} />
              <Route path="events/:eventId/edit" element={<OrganizerEventFormPage />} />
              <Route path="events/:eventId/attendees" element={<OrganizerAttendeesPage />} />
              <Route path="events/:eventId/images" element={<OrganizerImagesPage />} />
            </Route>
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/analytics" element={<AnalyticsDashboardPage />} />
          </Route>

          {/* Admin only */}
          <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
            <Route path="/admin/users" element={<UsersAdminPage />} />
            <Route path="/admin/sessions" element={<SessionsAdminPage />} />
          </Route>
        </Route>

        <Route path="/denied" element={<AccessDeniedPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
