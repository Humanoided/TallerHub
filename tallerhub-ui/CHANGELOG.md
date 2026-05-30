# Changelog (Frontend Pro)

## 1.0.0

### Arquitectura

- Panel del organizador con **ruteo anidado** (`/organizer/*`) y layout persistente.
- Confirmaciones profesionales con `ConfirmContext` (sin `window.confirm`).
- Sincronización de filtros y paginación con la URL (`useSearchParams`).

### UX / Producto

- Paginación client-side en la lista de eventos.
- Gestión de imágenes (crear, editar alt/orden, set cover, eliminar) por evento.
- Gestión de asistentes por evento con check-in y export (CSV/JSON).
- “Mis reservas” con filtros (search/estado) y modal con QR visual.

### Calidad

- Añadido ESLint (config flat) y script `npm run lint`.
