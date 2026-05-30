# Entrega final - Integración API + Python + Pandas + Matplotlib + React

## Objetivo

Completar el ciclo integral del proyecto TallerHub conectando:

**API REST Spring Boot → Python con requests → Pandas → Matplotlib → Dashboard React**

## 1. Backend API REST Spring Boot

La API expone los datos principales del proyecto:

- Eventos: `GET /api/events`
- Reservas: `GET /api/reservations`
- Usuarios: `GET /api/users`
- Categorías: `GET /api/categories`

Los endpoints protegidos se consumen desde Python realizando login como ADMIN en:

```text
POST /api/auth/login
```

Credenciales demo:

- `admin@tallerhub.com`
- `1234`

## 2. Python con requests

Archivo principal:

```text
analytics/run_pipeline.py
```

El script usa `requests.Session()` para:

1. Autenticarse contra `/api/auth/login`.
2. Obtener el `accessToken`.
3. Consumir los endpoints protegidos con header `Authorization: Bearer <token>`.
4. Guardar los datos crudos en `analytics/output/raw`.

## 3. Pandas DataFrames

El pipeline transforma los JSON de la API en DataFrames:

- `events_df`
- `reservations_df`
- `users_df`
- `categories_df`
- `event_metrics`

Los datos limpios se exportan a:

```text
analytics/output/processed/*.json
```

## 4. Filtros con query()

Se implementan más de 5 filtros con `query()` y operadores lógicos:

1. Eventos publicados con capacidad alta.
2. Eventos publicados en ciudades estratégicas.
3. Reservas activas en eventos grandes.
4. Reservas canceladas en eventos medianos/grandes.
5. Eventos publicados con baja ocupación.
6. Eventos remotos o de Programación.

Cada filtro responde a una pregunta de negocio y se exporta en JSON.

## 5. Agrupación y resumen con groupby()

Se generan resúmenes como:

- Eventos por ciudad.
- Eventos por categoría.
- Reservas por estado.
- Reservas por ciudad y estado.
- Usuarios por rol.
- Ocupación por evento.

Archivo principal:

```text
analytics/output/processed/summaries.json
```

## 6. Gráficas con Matplotlib

Se generan 6 gráficas PNG:

1. Barras: eventos por ciudad.
2. Pie: reservas por estado.
3. Línea: eventos por fecha.
4. Scatter: capacidad vs reservas activas.
5. Histograma: distribución de capacidad.
6. Boxplot: capacidad por categoría.

Cada gráfica tiene título, etiquetas y conclusión escrita en `dashboard.json`.

## 7. Dashboard React

Ruta:

```text
/analytics
```

Archivo:

```text
src/pages/AnalyticsDashboardPage.jsx
```

El dashboard carga:

```text
tallerhub-ui/public/analytics/dashboard.json
```

y muestra:

- 6 tarjetas KPI.
- 6 gráficas PNG.
- Filtros con preguntas de negocio.
- Tablas de resumen.
- Conclusiones de cada visualización.

## 8. Orden recomendado de demo

1. Levantar backend en IntelliJ.
2. Levantar frontend con `npm run dev`.
3. Crear un evento o reserva desde React.
4. Ejecutar `python analytics/run_pipeline.py`.
5. Entrar a `http://localhost:5173/analytics`.
6. Mostrar que los KPIs y gráficas reflejan los datos del backend.
7. Abrir `analytics/output/processed/dashboard.json` para evidenciar exportación.
