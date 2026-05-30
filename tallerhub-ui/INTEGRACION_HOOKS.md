# Integración de Hooks — TallerHub

Este proyecto usa hooks nativos de React + hooks del router.

## Hooks usados

### 1) useState

- Formularios (Login, Registro, Evento, Check-in)
- Filtros (búsqueda, categoría, ciudad)
- Manejo de estados de carga (`loading`, `busy`, etc.)

### 2) useEffect

- Bootstrapping inicial: cargar datos (eventos / categorías)
- Re-carga de reservas al cambiar de usuario
- Carga de detalle del evento por `eventId`

### 3) useContext

Se usan 3 contextos principales:

- `AuthContext` → sesión, login, logout
- `TallerHubContext` → eventos, categorías, reservas
- `ToastContext` → notificaciones
- `ConfirmContext` → confirmaciones (reemplaza `window.confirm` por un modal reutilizable)

### 4) useMemo

- Optimización de listas filtradas (eventos)
- Cálculo de estadísticas (reservas por estado)
- Opciones derivadas para selects

### 5) useCallback

- Acciones que se pasan como props (crear evento, cancelar reserva, etc.)
- Evitar recrear funciones en renderizados

### 6) Hooks de React Router

- `useNavigate()` → navegación programática
- `useLocation()` → redirección a login preservando la ruta previa
- `useParams()` → detalle de evento (`/events/:eventId`)
- `useSearchParams()` → sincronizar filtros/paginación con la URL (HomePage)

## Extra

- `useDebounce()` (custom hook): evita filtrar la lista de eventos en cada tecla del buscador.
- `useTheme()` (custom hook): guarda el tema dark/light en `localStorage`.
- `useConfirm()` (custom hook): abre un modal de confirmación y devuelve una `Promise<boolean>`.

