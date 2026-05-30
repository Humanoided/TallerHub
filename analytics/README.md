# TallerHub Analytics Pipeline

Este módulo implementa el flujo solicitado en la entrega final:

**API REST Spring Boot → Python requests → Pandas → Matplotlib → Dashboard React**

## Qué hace

1. Consume la API REST con `requests`.
2. Carga datos en DataFrames de Pandas.
3. Aplica más de 5 filtros con `query()`.
4. Genera resúmenes con `groupby()`.
5. Crea gráficas con Matplotlib y conclusiones.
6. Exporta datos procesados a `.json`.
7. Copia los resultados al frontend React en `tallerhub-ui/public/analytics`.

## Endpoints consumidos

- `GET /api/events`
- `GET /api/reservations`
- `GET /api/users`
- `GET /api/categories`

`/api/reservations` y `/api/users` requieren login ADMIN. El script hace login con:

- `admin@tallerhub.com`
- `1234`

## Instalación

Desde la raíz del proyecto:

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r analytics/requirements.txt
```

En Linux/Mac:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r analytics/requirements.txt
```

## Ejecución real contra la API

1. Levanta el backend en IntelliJ.
2. Verifica `http://localhost:8080/api/health`.
3. Ejecuta:

```bash
python analytics/run_pipeline.py
```

## Modo demo sin backend

Sirve para regenerar las imágenes/JSON de ejemplo del dashboard:

```bash
python analytics/run_pipeline.py --use-demo-data
```

## Outputs

- `analytics/output/raw`: JSON crudo recibido de la API.
- `analytics/output/processed`: JSON limpio, filtros, resúmenes y `dashboard.json`.
- `analytics/output/charts`: gráficas `.png` generadas con Matplotlib.
- `tallerhub-ui/public/analytics`: copia final usada por React.

## Dashboard en React

Después de correr el pipeline, inicia el frontend y entra a:

```text
http://localhost:5173/analytics
```
