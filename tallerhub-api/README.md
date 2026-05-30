# TallerHub API – Backend (Spring Boot)

Este proyecto es el **backend** del proyecto integrador **TallerHub**.

Está organizado por **capas**, siguiendo el estilo del taller guía del profesor (Concesionario):

- `controller` → Endpoints REST
- `service` → Lógica de negocio
- `repository` → Acceso a datos (Spring Data JPA)
- `model` → Entidades (JPA) + enums

## ✅ Requisitos
- **JDK 17**
- Maven (o usar el wrapper de IntelliJ)

## ✅ Correr el proyecto (rápido) con H2 (sin instalar BD)
Por defecto, el proyecto corre con **H2 en memoria**.

1. Ejecuta `TallerhubApiApplication` desde IntelliJ.
2. Prueba:
   - `GET http://localhost:8080/api/health`
3. Consola H2:
   - `http://localhost:8080/h2-console`
   - JDBC URL: `jdbc:h2:mem:tallerhub`
   - User: `sa`
   - Password: (vacío)

El proyecto incluye un **DataSeeder** que crea datos de ejemplo si las tablas están vacías.

## ✅ Usar PostgreSQL (opcional)
### Opción A: Docker
```bash
docker compose up -d
```

### Opción B: correr la API con el perfil postgres
```bash
mvn spring-boot:run -Dspring-boot.run.profiles=postgres
```

Config de PostgreSQL: `src/main/resources/application-postgres.yml`

## Endpoints principales
Base URL: `http://localhost:8080`

## 🔐 Autenticación (JWT + Refresh Token)

Este backend usa **Spring Security** con:

- **Access Token (JWT)** en header: `Authorization: Bearer <token>`
- **Refresh Token** almacenado como **cookie HttpOnly** (`th_refresh`) y rotación automática en `/api/auth/refresh`

### Auth
- `POST /api/auth/register` (público)
- `POST /api/auth/login` (público)
- `POST /api/auth/refresh` (público, usa cookie)
- `POST /api/auth/logout` (público, borra cookie)
- `GET /api/auth/me` (requiere JWT)

> Los endpoints `GET /api/events/**`, `GET /api/categories/**`, `GET /api/event-images/**` y `GET /api/health` son públicos.
> El resto requiere JWT.

### Health
- `GET /api/health`

### Users
- `POST /api/users` (**ADMIN**)
- `GET /api/users` (**ADMIN**)
- `GET /api/users/{id}` (**ADMIN** o el mismo usuario)
- `GET /api/users/email/{email}` (**ADMIN**)
- `PUT /api/users/{id}` (**ADMIN** o el mismo usuario)
- `DELETE /api/users/{id}` (**ADMIN**)

> Nota: `passwordHash` **no se devuelve** en las respuestas JSON (por seguridad),
> pero sí se puede enviar al crear/editar el usuario.

### Categories
- `POST /api/categories` (**ORGANIZER / ADMIN**)
- `GET /api/categories`
- `GET /api/categories/{id}`
- `GET /api/categories/name/{name}`
- `PUT /api/categories/{id}` (**ORGANIZER / ADMIN**)
- `DELETE /api/categories/{id}` (**ORGANIZER / ADMIN**)

### Events
- `POST /api/events` (**ORGANIZER / ADMIN**)
- `GET /api/events`
- `GET /api/events/{id}`
- `GET /api/events/status/{status}`
- `GET /api/events/me` (**ORGANIZER / ADMIN**)
- `GET /api/events/organizer/{organizerId}` (**ORGANIZER / ADMIN**)
- `PUT /api/events/{id}` (**ORGANIZER dueño / ADMIN**)
- `PUT /api/events/{id}/publish` (**ORGANIZER dueño / ADMIN**)
- `PUT /api/events/{id}/cancel` (**ORGANIZER dueño / ADMIN**)
- `DELETE /api/events/{id}` (**ORGANIZER dueño / ADMIN**)

**Ejemplo JSON para crear un evento (ORGANIZER)**
```json
{
  "category": { "id": 1 },
  "title": "Taller de React",
  "description": "Aprende React desde cero",
  "venue": "Campus",
  "address": "Calle 123",
  "city": "Medellín",
  "startAt": "2026-04-30T09:00:00",
  "endAt": "2026-04-30T12:00:00",
  "capacity": 30,
  "status": "DRAFT"
}
```

> Para **ADMIN**, se permite enviar también `organizer: { id: ... }`.

### Reservations
- `POST /api/reservations` (**ATTENDEE / ADMIN**) → el usuario se toma del JWT
- `GET /api/reservations` (**ADMIN**)
- `GET /api/reservations/{id}` (según permisos)
- `GET /api/reservations/me` (reservas del usuario autenticado)
- `GET /api/reservations/user/{userId}` (**ADMIN**)
- `GET /api/reservations/event/{eventId}` (**ORGANIZER dueño / ADMIN**)
- `PUT /api/reservations/{id}/cancel` (usuario dueño / ADMIN)
- `PUT /api/reservations/checkin/{qrToken}` (**ORGANIZER dueño / ADMIN**)
- `DELETE /api/reservations/{id}` (**ADMIN**)

**Ejemplo JSON para crear una reserva**
```json
{
  "event": { "id": 1 }
}
```

### Event Images
- `POST /api/event-images` (**ORGANIZER dueño / ADMIN**)
- `GET /api/event-images/{id}`
- `GET /api/event-images/event/{eventId}`
- `PUT /api/event-images/{id}` (**ORGANIZER dueño / ADMIN**)
- `PUT /api/event-images/{id}/cover` (**ORGANIZER dueño / ADMIN**)
- `DELETE /api/event-images/{id}` (**ORGANIZER dueño / ADMIN**)

### Refresh Tokens
- `POST /api/refresh-tokens` (**ADMIN**) (endpoint de administración)
- `GET /api/refresh-tokens` (**ADMIN**)
- `GET /api/refresh-tokens/{id}` (ADMIN o dueño)
- `GET /api/refresh-tokens/me` (sesiones del usuario autenticado)
- `GET /api/refresh-tokens/user/{userId}` (**ADMIN**)
- `PUT /api/refresh-tokens/{id}/revoke` (ADMIN o dueño)
- `DELETE /api/refresh-tokens/{id}` (ADMIN o dueño)

---

## 📚 Swagger / OpenAPI

- `http://localhost:8080/swagger-ui/index.html`

---

## Estructura de paquetes
- `com.tallerhub.api.model.entity` → Entidades JPA
- `com.tallerhub.api.model.enums` → Enums (roles/estados)
- `com.tallerhub.api.repository` → Repositorios
- `com.tallerhub.api.service` → Servicios
- `com.tallerhub.api.controller` → Controladores REST
