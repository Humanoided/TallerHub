# TallerHub Fullstack

Repositorio fullstack con:

- **tallerhub-api**: API REST en Spring Boot 3 (JWT + Refresh Token, roles, Postgres/H2).
- **tallerhub-ui**: Frontend React + Vite (cookies HttpOnly + auto-refresh, proxy /api en dev).

---

## Requisitos

- Java 17+
- Maven 3.9+
- Node 18+
- (Opcional) Docker + Docker Compose

---

## Cuentas demo

El backend crea usuarios iniciales:

- **Admin**: `admin@tallerhub.com` / `1234`
- **Organizer**: `organizer@tallerhub.com` / `1234`
- **Attendee**: `attendee@tallerhub.com` / `1234`

---

## Ejecutar local (H2)

### 1) Backend

```bash
cd tallerhub-api
mvn spring-boot:run
```

- API: `http://localhost:8080/api`
- Swagger: `http://localhost:8080/swagger-ui/index.html`

### 2) Frontend

```bash
cd tallerhub-ui
npm install
npm run dev
```

El frontend usa un **proxy** en Vite:

- `http://localhost:5173/api/*` → `http://localhost:8080/api/*`

Por eso, en desarrollo **no necesitas configurar CORS** ni `.env`.

---

## Ejecutar con Postgres

### Opción A: Postgres solamente (compose del backend)

```bash
cd tallerhub-api
docker compose up -d
```

y luego correr la API con el profile `postgres`:

```bash
cd tallerhub-api
mvn spring-boot:run -Dspring-boot.run.profiles=postgres
```

### Opción B: Full docker (API + UI + DB)

```bash
docker compose up --build
```

- UI: `http://localhost:5173`
- API: `http://localhost:8080`

---

## Auth (resumen)

- Login/registro devuelve un **access token (JWT)** en el body.
- El **refresh token** se guarda en una cookie **HttpOnly** (`th_refresh`).
- El frontend refresca el access token automáticamente cuando el backend responde 401.

---

## Entrega final: Analytics end-to-end

Esta versión incluye el ciclo completo pedido por el profesor:

**API REST Spring Boot → Python con requests → Pandas → Matplotlib → Dashboard React**

### Ejecutar el pipeline analítico

Con el backend corriendo en IntelliJ (`http://localhost:8080`), desde la raíz del proyecto:

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r analytics/requirements.txt
python analytics/run_pipeline.py
```

En Linux/Mac:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r analytics/requirements.txt
python analytics/run_pipeline.py
```

El script consume los endpoints:

- `GET /api/events`
- `GET /api/reservations`
- `GET /api/users`
- `GET /api/categories`

Luego genera:

- JSON crudo en `analytics/output/raw`
- JSON procesado en `analytics/output/processed`
- Gráficas PNG en `analytics/output/charts`
- Archivos finales para React en `tallerhub-ui/public/analytics`

### Ver dashboard en React

Luego inicia el frontend y abre:

```text
http://localhost:5173/analytics
```

El dashboard muestra:

- mínimo 4 gráficas (se incluyen 6)
- mínimo 3 KPIs (se incluyen 6)
- filtros con `query()`
- resúmenes con `groupby()`
- conclusiones por gráfica

### Modo demo

Si quieres regenerar el dashboard sin depender del backend:

```bash
python analytics/run_pipeline.py --use-demo-data
```
