# TallerHub Frontend (React) – Pro / Industria

Este proyecto es el **frontend oficial** de TallerHub.

Incluye los conceptos que normalmente pide el profe en el ejercicio de referencia (rutas, contextos, hooks, componentes, etc.), pero llevado a un nivel **más cercano a industria**:

- **React Router**: rutas públicas/privadas, rutas restringidas por rol, rutas con parámetros (`/events/:eventId`), navegación programática.
- **Ruteo anidado** con layout del panel (`/organizer/*`) + sincronización de filtros con `useSearchParams()`.
- **Context API**: `AuthContext` (sesión) + `TallerHubContext` (eventos/categorías/reservas) + `ToastContext` + `ConfirmContext` (confirmaciones pro).
- **Hooks**: `useState`, `useEffect`, `useContext`, `useMemo`, `useCallback`, `useNavigate`, `useLocation`, `useParams`.
- Sesión real con **JWT (access token)** + **refresh token en cookie HttpOnly** (flow estilo industria).
- UI con CSS puro (sin frameworks) y tema **dark/light**.

Funciones “pro” incluidas:

- Paginación + filtros + orden (client-side) en la lista de eventos.
- Panel del organizador con pantallas separadas: overview, eventos, asistentes/check-in, imágenes.
- Gestión de galería/cover por evento.
- Export de asistentes (CSV/JSON).
- QR visual en “Mis reservas” + **Ticket imprimible** (`/ticket/:reservationId`).
- Pantalla de **Sesiones** (`RefreshToken`) para evidenciar gestión de tokens (`/sessions`).
- Pantalla **Mi cuenta** (`/account`) para editar perfil (demo) y acceso rápido.
- Exportación **Add to Calendar** (.ics) + botón **Copiar link** en el detalle del evento.
- Pantalla **Admin de Usuarios** (`/admin/users`) restringida al rol `ADMIN`.
- Pantalla **Admin de Sesiones** (`/admin/sessions`) restringida al rol `ADMIN`.

---

## Requisitos

- Node.js 18+ (recomendado)
- Backend **Spring Boot** corriendo (por defecto en `http://localhost:8080`)

---

## Configuración

Por defecto, el proyecto ya incluye un **proxy de Vite** que redirige:

- `http://localhost:5173/api/*` → `http://localhost:8080/api/*`

Con eso, **no necesitas CORS** ni configurar `.env` para desarrollo.

Si quieres desactivar el proxy y apuntar a un backend remoto, entonces:

```bash
cp .env.example .env
```

y define:

```env
VITE_API_BASE_URL=http://localhost:8080
```

---

## Ejecutar

```bash
npm install
npm run dev
```

Opcional (calidad):

```bash
npm run lint
```

Luego abre:

- `http://localhost:5173`

---

## Cuentas demo

El backend (DataSeeder) crea usuarios para probar rápido:

- Organizador: `organizer@tallerhub.com` / `1234`
- Asistente: `attendee@tallerhub.com` / `1234`
- Admin: `admin@tallerhub.com` / `1234`

> En esta versión, el login es real (Spring Security + JWT). No hay modo demo por localStorage.

---

## Flujo recomendado para probar (demo)

1) Inicia sesión como **Organizador**.
2) Entra al **Panel** y crea un evento.
3) Publica el evento.
4) Cierra sesión.
5) Inicia sesión como **Asistente**.
6) Entra al evento y presiona **Reservar cupo**.
7) Ve a **Mis reservas**, abre el modal de QR y copia el QR Token.
8) Abre el **Ticket** (botón *Ticket*) y prueba imprimir.
9) Vuelve a iniciar sesión como **Organizador**.
10) Entra a **Panel → Mis eventos → Asistentes** y pega el QR Token para hacer check-in.

---

## Estructura

- `src/contexts` → Contextos (Auth / TallerHub / Toast / Confirm)
- `src/routes` → Componentes de rutas (ProtectedRoute / RoleRoute)
- `src/pages` → Páginas
- `src/components` → Componentes reutilizables
- `src/api` → Cliente HTTP para la API

Docs:

- `INTEGRACION_RUTAS.md`
- `INTEGRACION_HOOKS.md`
- `INTEGRACION_API.md`

---

## Notas

- Si el frontend muestra errores de conexión, revisa que el backend esté corriendo y que `VITE_API_BASE_URL` esté correcto.
- El refresh token se guarda en una cookie **HttpOnly** (no accesible desde JS) y el frontend refresca el access token automáticamente cuando vence.

## Dashboard analítico final

Ruta protegida para ORGANIZER/ADMIN:

```text
/analytics
```

El dashboard consume archivos generados por Python en:

```text
public/analytics/dashboard.json
public/analytics/charts/*.png
```

Para regenerarlos desde la API:

```bash
cd ..
python analytics/run_pipeline.py
```

El flujo completo queda documentado en `../ENTREGA_FINAL_ANALYTICS.md`.
