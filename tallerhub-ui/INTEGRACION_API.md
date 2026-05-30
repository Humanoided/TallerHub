# Integración API (Frontend ↔ Backend)

Este frontend consume el backend Spring Boot bajo el prefijo:

- `VITE_API_BASE_URL` (por defecto `http://localhost:8080`)

La implementación está centralizada en:

- `src/api/http.js` (wrapper de fetch)
- `src/api/tallerhubApi.js` (endpoints)
- `src/contexts/TallerHubContext.jsx` (orquestación + caché local)

---

## Endpoints usados

> Nota: los paths asumen el backend entregado (`/api/...`).

### Health

- `GET /api/health`

### Usuarios

- `GET /api/users`
- `GET /api/users/{id}`
- `GET /api/users/email/{email}`
- `POST /api/users`
- `PUT /api/users/{id}`
- `DELETE /api/users/{id}`

### Categorías

- `GET /api/categories`
- `POST /api/categories`
- `PUT /api/categories/{id}`
- `DELETE /api/categories/{id}`

### Eventos

- `GET /api/events`
- `GET /api/events/{id}`
- `GET /api/events/status/{status}`
- `GET /api/events/organizer/{organizerId}`
- `POST /api/events`
- `PUT /api/events/{id}`
- `DELETE /api/events/{id}`
- `PUT /api/events/{id}/publish`
- `PUT /api/events/{id}/cancel`

### Reservas

- `POST /api/reservations` (crear reserva)
- `GET /api/reservations/user/{userId}` (mis reservas)
- `GET /api/reservations/event/{eventId}` (asistentes)
- `GET /api/reservations/{id}` (**ticket**)
- `PUT /api/reservations/{id}/cancel`
- `PUT /api/reservations/checkin/{qrToken}`

### Imágenes

- `GET /api/event-images/event/{eventId}`
- `POST /api/event-images`
- `PUT /api/event-images/{id}`
- `DELETE /api/event-images/{id}`
- `PUT /api/event-images/{id}/cover`

### Sesiones (RefreshToken)

- `GET /api/refresh-tokens/user/{userId}`
- `POST /api/refresh-tokens`
- `PUT /api/refresh-tokens/{id}/revoke`
- `DELETE /api/refresh-tokens/{id}`

---

## Contratos relevantes (resumen)

### Crear evento (POST /api/events)

El payload incluye:

```json
{
  "organizer": { "id": 2 },
  "category": { "id": 1 },
  "title": "Taller de React",
  "description": "...",
  "city": "Santiago",
  "venue": "...",
  "startAt": "2026-04-27T19:00:00",
  "endAt": "2026-04-27T21:00:00",
  "capacity": 30,
  "status": "DRAFT"
}
```

### Crear imagen (POST /api/event-images)

```json
{
  "event": { "id": 10 },
  "url": "https://...",
  "altText": "Imagen cover",
  "cover": true,
  "sortOrder": 0
}
```

### Crear reserva (POST /api/reservations)

```json
{
  "event": { "id": 10 },
  "user": { "id": 5 }
}
```

### Crear sesión demo (POST /api/refresh-tokens)

```json
{
  "user": { "id": 5 },
  "tokenHash": "a1b2c3...",
  "userAgent": "Mozilla/5.0 ...",
  "ipAddress": "",
  "expiresAt": "2026-04-27T19:00:00"
}
```

---

## Buenas prácticas aplicadas

- **API centralizada**: la UI no repite URLs “hardcodeadas” en componentes.
- **Providers**: el estado global (eventos/categorías/reservas) está encapsulado en `TallerHubContext`.
- **UX**: manejo de `loading`, `error` y feedback con toasts.
- **Confirmaciones pro**: se evita `window.confirm()` con un modal global (`ConfirmContext`).
