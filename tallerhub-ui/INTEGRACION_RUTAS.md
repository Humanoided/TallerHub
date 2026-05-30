# Integración de Rutas (React Router)

Este documento describe la arquitectura de rutas del Frontend **TallerHub** y cómo se aplican:

- Rutas públicas
- Rutas protegidas (requieren login)
- Rutas restringidas por rol (organizador/admin)
- Ruteo anidado para el panel del organizador

---

## Rutas públicas

- `/` → redirección a `/events`
- `/events` → **HomePage** (lista de eventos + filtros + paginación + orden)
- `/events/:eventId` → **EventDetailPage** (detalle + galería + reserva)
- `/login` → **LoginPage** (login + registro en un mismo formulario)
- `/denied` → **AccessDeniedPage**
- `*` → **NotFoundPage**

---

## Rutas protegidas (login obligatorio)

Se protegen con `ProtectedRoute`.

- `/my` → **MyReservationsPage** (reservas del usuario + QR)
- `/ticket/:reservationId` → **TicketPage** (ticket imprimible + QR)
- `/sessions` → **SessionsPage** (gestión de RefreshToken por usuario)

---

## Rutas con roles

Se protegen con `RoleRoute`.

### Organizer / Admin

#### Panel del organizador (ruteo anidado)

Ruta base:

- `/organizer` → **OrganizerLayout** (contiene sidebar + `<Outlet />`)

Sub-rutas:

- `/organizer` (index) → **OrganizerOverviewPage**
- `/organizer/events` → **OrganizerEventsPage**
- `/organizer/events/new` → **OrganizerEventFormPage** (crear)
- `/organizer/events/:eventId/edit` → **OrganizerEventFormPage** (editar)
- `/organizer/events/:eventId/attendees` → **OrganizerAttendeesPage** (asistentes + check-in + export)
- `/organizer/events/:eventId/images` → **OrganizerImagesPage** (galería + cover)

Gestión de categorías:

- `/categories` → **CategoriesPage**

### Admin (solo)

- `/admin/users` → **UsersAdminPage**

---

## Ejemplo (App.jsx)

```jsx
<Route element={<AppLayout />}>
  <Route index element={<Navigate to="/events" replace />} />
  <Route path="/events" element={<HomePage />} />
  <Route path="/events/:eventId" element={<EventDetailPage />} />
  <Route path="/login" element={<LoginPage />} />

  <Route element={<ProtectedRoute />}>
    <Route path="/my" element={<MyReservationsPage />} />
    <Route path="/ticket/:reservationId" element={<TicketPage />} />
    <Route path="/sessions" element={<SessionsPage />} />

    <Route element={<RoleRoute allowedRoles={['ORGANIZER','ADMIN']} />}>
      <Route path="/organizer" element={<OrganizerLayout />}>
        <Route index element={<OrganizerOverviewPage />} />
        <Route path="events" element={<OrganizerEventsPage />} />
        <Route path="events/new" element={<OrganizerEventFormPage />} />
        <Route path="events/:eventId/edit" element={<OrganizerEventFormPage />} />
        <Route path="events/:eventId/attendees" element={<OrganizerAttendeesPage />} />
        <Route path="events/:eventId/images" element={<OrganizerImagesPage />} />
      </Route>
      <Route path="/categories" element={<CategoriesPage />} />
    </Route>

    <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
      <Route path="/admin/users" element={<UsersAdminPage />} />
    </Route>
  </Route>

  <Route path="/denied" element={<AccessDeniedPage />} />
  <Route path="*" element={<NotFoundPage />} />
</Route>
```

---

## ¿Por qué ruteo anidado?

En proyectos reales, un “Panel” suele tener un layout persistente (sidebar / topbar) y pantallas internas. Con ruteo anidado:

- Mantienes el layout único en un solo lugar
- Cada pantalla es un componente independiente
- El código escala mejor (y la UX también)
