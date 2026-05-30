#!/usr/bin/env python3
"""
TallerHub Analytics Pipeline

Flujo solicitado para la entrega final:
API REST Spring Boot -> Python requests -> Pandas -> Matplotlib -> Dashboard React

Uso recomendado:
  1) Levanta el backend en IntelliJ: http://localhost:8080
  2) Ejecuta:
       python analytics/run_pipeline.py

Modo demo sin backend (solo para regenerar assets de ejemplo del dashboard):
       python analytics/run_pipeline.py --use-demo-data
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import warnings
from dataclasses import dataclass
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional

import matplotlib
matplotlib.use("Agg")
from matplotlib import MatplotlibDeprecationWarning
warnings.filterwarnings("ignore", category=MatplotlibDeprecationWarning)
import matplotlib.pyplot as plt
import pandas as pd
import requests

ROOT = Path(__file__).resolve().parents[1]
ANALYTICS_DIR = ROOT / "analytics"
OUTPUT_DIR = ANALYTICS_DIR / "output"
RAW_DIR = OUTPUT_DIR / "raw"
PROCESSED_DIR = OUTPUT_DIR / "processed"
CHARTS_DIR = OUTPUT_DIR / "charts"
FRONT_PUBLIC_ANALYTICS = ROOT / "tallerhub-ui" / "public" / "analytics"
FRONT_PUBLIC_CHARTS = FRONT_PUBLIC_ANALYTICS / "charts"

DEFAULT_API_BASE_URL = os.getenv("TALLERHUB_API_BASE_URL", "http://localhost:8080")
DEFAULT_ADMIN_EMAIL = os.getenv("TALLERHUB_ADMIN_EMAIL", "admin@tallerhub.com")
DEFAULT_ADMIN_PASSWORD = os.getenv("TALLERHUB_ADMIN_PASSWORD", "1234")


@dataclass
class ChartMeta:
    id: str
    title: str
    type: str
    image: str
    conclusion: str


def ensure_dirs() -> None:
    for directory in [RAW_DIR, PROCESSED_DIR, CHARTS_DIR, FRONT_PUBLIC_ANALYTICS, FRONT_PUBLIC_CHARTS]:
        directory.mkdir(parents=True, exist_ok=True)


def write_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2, default=str)


def read_value(obj: Optional[Dict[str, Any]], *keys: str, default: Any = None) -> Any:
    if not isinstance(obj, dict):
        return default
    current: Any = obj
    for key in keys:
        if not isinstance(current, dict):
            return default
        current = current.get(key, default)
    return current


def normalize_datetime(value: Any) -> Optional[str]:
    if value in [None, ""]:
        return None
    try:
        return pd.to_datetime(value).isoformat()
    except Exception:
        return str(value)


class TallerHubClient:
    def __init__(self, base_url: str, email: str, password: str) -> None:
        self.base_url = base_url.rstrip("/")
        self.email = email
        self.password = password
        self.session = requests.Session()
        self.access_token: Optional[str] = None

    def login(self) -> None:
        url = f"{self.base_url}/api/auth/login"
        response = self.session.post(url, json={"email": self.email, "password": self.password}, timeout=20)
        response.raise_for_status()
        payload = response.json()
        self.access_token = payload.get("accessToken")
        if not self.access_token:
            raise RuntimeError("La API no devolvió accessToken en /api/auth/login")
        self.session.headers.update({"Authorization": f"Bearer {self.access_token}"})

    def get(self, endpoint: str, auth: bool = True) -> List[Dict[str, Any]]:
        headers = {}
        if not auth:
            headers["Authorization"] = ""
        url = f"{self.base_url}{endpoint}"
        response = self.session.get(url, timeout=20, headers=headers)
        response.raise_for_status()
        payload = response.json()
        if isinstance(payload, list):
            return payload
        if isinstance(payload, dict):
            return [payload]
        return []

    def fetch_all(self) -> Dict[str, List[Dict[str, Any]]]:
        # Mínimo 2 endpoints requeridos. Aquí usamos 4 para que el análisis quede completo.
        self.login()
        return {
            "events": self.get("/api/events", auth=False),
            "reservations": self.get("/api/reservations", auth=True),
            "users": self.get("/api/users", auth=True),
            "categories": self.get("/api/categories", auth=False),
        }


def demo_payloads() -> Dict[str, List[Dict[str, Any]]]:
    """Datos demo con la misma forma JSON aproximada que entrega la API."""
    now = datetime.now().replace(second=0, microsecond=0)
    categories = [
        {"id": 1, "name": "Programación"},
        {"id": 2, "name": "Diseño"},
        {"id": 3, "name": "Negocios"},
        {"id": 4, "name": "Data / Analítica"},
        {"id": 5, "name": "Inteligencia Artificial"},
        {"id": 6, "name": "Marketing Digital"},
    ]
    users = [
        {"id": 1, "name": "Admin Demo", "email": "admin@tallerhub.com", "role": "ADMIN"},
        {"id": 2, "name": "Organizador Demo", "email": "organizer@tallerhub.com", "role": "ORGANIZER"},
    ]
    attendee_names = [
        ("Asistente Demo", "attendee@tallerhub.com"),
        ("Laura Gómez", "laura@tallerhub.com"),
        ("Mateo Torres", "mateo@tallerhub.com"),
        ("Sofía Restrepo", "sofia@tallerhub.com"),
        ("Daniel Pérez", "daniel@tallerhub.com"),
        ("Valentina Ruiz", "valentina@tallerhub.com"),
        ("Camila Moreno", "camila@tallerhub.com"),
        ("Andrés Cano", "andres@tallerhub.com"),
        ("Isabella Mejía", "isabella@tallerhub.com"),
        ("Juan Esteban", "juan@tallerhub.com"),
        ("Mariana Ospina", "mariana@tallerhub.com"),
        ("Nicolás Herrera", "nicolas@tallerhub.com"),
        ("Paula Sánchez", "paula@tallerhub.com"),
        ("Samuel Ríos", "samuel@tallerhub.com"),
        ("Sara Montoya", "sara@tallerhub.com"),
        ("Miguel Ángel", "miguel@tallerhub.com"),
        ("Ana María", "ana@tallerhub.com"),
        ("Tomás Vélez", "tomas@tallerhub.com"),
        ("Luciana Castro", "luciana@tallerhub.com"),
        ("Felipe Gómez", "felipe@tallerhub.com"),
    ]
    for index, (name, email) in enumerate(attendee_names, start=3):
        users.append({"id": index, "name": name, "email": email, "role": "ATTENDEE"})
    organizer = users[1]
    event_specs = [
        (1, "Taller de Java Básico", "Medellín", 30, "PUBLISHED", categories[0], 3),
        (2, "Introducción a Spring Boot", "Remoto", 50, "PUBLISHED", categories[0], 5),
        (3, "UX/UI para Developers", "Bogotá", 40, "PUBLISHED", categories[1], 8),
        (4, "Git & GitHub Flujo Profesional", "Cali", 35, "PUBLISHED", categories[0], 10),
        (5, "Pitch de Startups", "Barranquilla", 60, "PUBLISHED", categories[2], 12),
        (6, "Pandas para Análisis Exploratorio", "Cartagena", 25, "PUBLISHED", categories[3], 15),
        (7, "IA Generativa aplicada a Proyectos", "Pereira", 45, "PUBLISHED", categories[4], 18),
        (8, "Growth Marketing para Apps", "Bucaramanga", 32, "PUBLISHED", categories[5], 20),
        (9, "Dashboards con React y Datos", "Manizales", 28, "DRAFT", categories[3], 25),
        (10, "Design Systems para Frontend", "Envigado", 22, "CANCELLED", categories[1], 30),
    ]
    events: List[Dict[str, Any]] = []
    for event_id, title, city, capacity, status, category, days in event_specs:
        start = now + timedelta(days=days)
        end = start + timedelta(hours=3)
        events.append({
            "id": event_id,
            "title": title,
            "description": f"Evento demo de {category['name']}.",
            "venue": "Campus TallerHub" if city != "Remoto" else "Online",
            "address": None if city == "Remoto" else "Calle 123 #45-67",
            "city": city,
            "startAt": start.isoformat(),
            "endAt": end.isoformat(),
            "capacity": capacity,
            "status": status,
            "category": category,
            "organizer": organizer,
        })

    attendees = [u for u in users if u["role"] == "ATTENDEE"]
    reservations: List[Dict[str, Any]] = []
    rid = 1
    for i, event in enumerate(events):
        if event["status"] != "PUBLISHED":
            continue
        reservation_count = min(len(attendees), 8 + ((i * 3) % 10))
        for j in range(reservation_count):
            user = attendees[(i + j) % len(attendees)]
            if (i + j) % 7 == 0:
                status = "CANCELLED"
            elif (i + j) % 3 == 0:
                status = "CHECKED_IN"
            else:
                status = "CONFIRMED"
            reservations.append({
                "id": rid,
                "event": event,
                "user": user,
                "status": status,
                "qrToken": f"demo-qr-{rid:03d}",
                "cancelledAt": (now - timedelta(days=1)).isoformat() if status == "CANCELLED" else None,
                "checkedInAt": (now - timedelta(hours=2)).isoformat() if status == "CHECKED_IN" else None,
            })
            rid += 1

    return {"events": events, "reservations": reservations, "users": users, "categories": categories}


def normalize_events(events: List[Dict[str, Any]]) -> pd.DataFrame:
    rows = []
    for e in events:
        rows.append({
            "id": e.get("id"),
            "title": e.get("title"),
            "description": e.get("description"),
            "venue": e.get("venue"),
            "address": e.get("address"),
            "city": e.get("city"),
            "start_at": normalize_datetime(e.get("startAt")),
            "end_at": normalize_datetime(e.get("endAt")),
            "capacity": e.get("capacity") or 0,
            "status": e.get("status"),
            "category_id": read_value(e.get("category"), "id"),
            "category_name": read_value(e.get("category"), "name", default="Sin categoría"),
            "organizer_id": read_value(e.get("organizer"), "id"),
            "organizer_name": read_value(e.get("organizer"), "name"),
        })
    df = pd.DataFrame(rows)
    if df.empty:
        df = pd.DataFrame(columns=["id", "title", "city", "start_at", "end_at", "capacity", "status", "category_name"])
    df["capacity"] = pd.to_numeric(df.get("capacity", 0), errors="coerce").fillna(0).astype(int)
    df["start_at"] = pd.to_datetime(df.get("start_at"), errors="coerce")
    df["end_at"] = pd.to_datetime(df.get("end_at"), errors="coerce")
    df["event_day"] = df["start_at"].dt.date.astype(str)
    df["duration_hours"] = ((df["end_at"] - df["start_at"]).dt.total_seconds() / 3600).fillna(0)
    df["city"] = df["city"].fillna("Sin ciudad")
    df["category_name"] = df["category_name"].fillna("Sin categoría")
    df["status"] = df["status"].fillna("UNKNOWN")
    return df


def normalize_users(users: List[Dict[str, Any]]) -> pd.DataFrame:
    rows = []
    for u in users:
        rows.append({
            "id": u.get("id"),
            "name": u.get("name"),
            "email": u.get("email"),
            "role": u.get("role"),
        })
    df = pd.DataFrame(rows)
    if df.empty:
        df = pd.DataFrame(columns=["id", "name", "email", "role"])
    df["role"] = df["role"].fillna("UNKNOWN")
    return df


def normalize_categories(categories: List[Dict[str, Any]]) -> pd.DataFrame:
    rows = [{"id": c.get("id"), "name": c.get("name")} for c in categories]
    df = pd.DataFrame(rows)
    if df.empty:
        df = pd.DataFrame(columns=["id", "name"])
    return df


def normalize_reservations(reservations: List[Dict[str, Any]]) -> pd.DataFrame:
    rows = []
    for r in reservations:
        event = r.get("event") or {}
        user = r.get("user") or {}
        rows.append({
            "id": r.get("id"),
            "status": r.get("status"),
            "qr_token": r.get("qrToken"),
            "cancelled_at": normalize_datetime(r.get("cancelledAt")),
            "checked_in_at": normalize_datetime(r.get("checkedInAt")),
            "event_id": event.get("id"),
            "event_title": event.get("title"),
            "event_city": event.get("city"),
            "event_capacity": event.get("capacity") or 0,
            "event_status": event.get("status"),
            "event_category": read_value(event.get("category"), "name", default="Sin categoría"),
            "user_id": user.get("id"),
            "user_name": user.get("name"),
            "user_email": user.get("email"),
            "user_role": user.get("role"),
        })
    df = pd.DataFrame(rows)
    if df.empty:
        df = pd.DataFrame(columns=[
            "id", "status", "qr_token", "cancelled_at", "checked_in_at", "event_id", "event_title",
            "event_city", "event_capacity", "event_status", "event_category", "user_id", "user_name"
        ])
    df["event_capacity"] = pd.to_numeric(df.get("event_capacity", 0), errors="coerce").fillna(0).astype(int)
    df["status"] = df["status"].fillna("UNKNOWN")
    df["event_city"] = df["event_city"].fillna("Sin ciudad")
    df["event_category"] = df["event_category"].fillna("Sin categoría")
    return df


def records(df: pd.DataFrame) -> List[Dict[str, Any]]:
    if df is None or df.empty:
        return []
    safe = df.copy()
    for col in safe.columns:
        if pd.api.types.is_datetime64_any_dtype(safe[col]):
            safe[col] = safe[col].astype(str)
    safe = safe.replace({pd.NA: None})
    safe = safe.where(pd.notnull(safe), None)
    return safe.to_dict(orient="records")


def compute_event_metrics(events_df: pd.DataFrame, reservations_df: pd.DataFrame) -> pd.DataFrame:
    active_statuses = ["CONFIRMED", "CHECKED_IN"]
    if reservations_df.empty:
        active_counts = pd.DataFrame(columns=["event_id", "active_reservations", "total_reservations", "checked_in_reservations"])
    else:
        total_counts = reservations_df.groupby("event_id").size().reset_index(name="total_reservations")
        active_counts = reservations_df.query("status in @active_statuses").groupby("event_id").size().reset_index(name="active_reservations")
        checked_counts = reservations_df.query("status == 'CHECKED_IN'").groupby("event_id").size().reset_index(name="checked_in_reservations")
        active_counts = total_counts.merge(active_counts, on="event_id", how="left").merge(checked_counts, on="event_id", how="left")

    metrics = events_df.copy()
    metrics = metrics.merge(active_counts, left_on="id", right_on="event_id", how="left")
    for col in ["total_reservations", "active_reservations", "checked_in_reservations"]:
        if col not in metrics.columns:
            metrics[col] = 0
        metrics[col] = pd.to_numeric(metrics[col], errors="coerce").fillna(0).astype(int)
    metrics["occupancy_rate"] = metrics.apply(
        lambda row: round(row["active_reservations"] / row["capacity"], 4) if row["capacity"] else 0,
        axis=1,
    )
    metrics["available_seats"] = metrics["capacity"] - metrics["active_reservations"]
    return metrics


def make_kpis(events_df: pd.DataFrame, reservations_df: pd.DataFrame, users_df: pd.DataFrame, event_metrics: pd.DataFrame) -> Dict[str, Any]:
    active_statuses = ["CONFIRMED", "CHECKED_IN"]
    total_events = int(len(events_df))
    published_events = int((events_df["status"] == "PUBLISHED").sum()) if not events_df.empty else 0
    total_capacity = int(events_df["capacity"].sum()) if not events_df.empty else 0
    total_reservations = int(len(reservations_df))
    active_reservations = int(reservations_df.query("status in @active_statuses").shape[0]) if not reservations_df.empty else 0
    checked_in = int((reservations_df["status"] == "CHECKED_IN").sum()) if not reservations_df.empty else 0
    cancelled = int((reservations_df["status"] == "CANCELLED").sum()) if not reservations_df.empty else 0
    attendees = int((users_df["role"] == "ATTENDEE").sum()) if not users_df.empty else 0
    checkin_rate = round((checked_in / active_reservations) * 100, 2) if active_reservations else 0
    avg_occupancy = round(float(event_metrics["occupancy_rate"].mean() * 100), 2) if not event_metrics.empty else 0
    top_city = "N/A"
    if not events_df.empty:
        city_counts = events_df.groupby("city").size().sort_values(ascending=False)
        if not city_counts.empty:
            top_city = str(city_counts.index[0])

    return {
        "totalEvents": total_events,
        "publishedEvents": published_events,
        "totalCapacity": total_capacity,
        "totalReservations": total_reservations,
        "activeReservations": active_reservations,
        "checkedInReservations": checked_in,
        "cancelledReservations": cancelled,
        "attendees": attendees,
        "checkinRate": checkin_rate,
        "averageOccupancyRate": avg_occupancy,
        "topCity": top_city,
    }


def run_filters(events_df: pd.DataFrame, reservations_df: pd.DataFrame, event_metrics: pd.DataFrame) -> List[Dict[str, Any]]:
    results: List[Dict[str, Any]] = []

    def add_filter(fid: str, question: str, dataframe: pd.DataFrame, query_text: str, local_dict: Optional[Dict[str, Any]] = None) -> None:
        try:
            filtered = dataframe.query(query_text, local_dict=local_dict or {}) if not dataframe.empty else dataframe.copy()
        except Exception as exc:
            filtered = pd.DataFrame()
            query_text = f"{query_text}  # ERROR: {exc}"
        results.append({
            "id": fid,
            "question": question,
            "query": query_text,
            "recordCount": int(len(filtered)),
            "sample": records(filtered.head(8)),
        })
        write_json(PROCESSED_DIR / "filters" / f"{fid}.json", records(filtered))

    strategic_cities = ["Medellín", "Bogotá", "Cali", "Remoto"]
    active_statuses = ["CONFIRMED", "CHECKED_IN"]

    add_filter(
        "f01_published_high_capacity",
        "¿Qué eventos publicados tienen capacidad alta (>= 40 cupos)?",
        events_df,
        "status == 'PUBLISHED' and capacity >= 40",
    )
    add_filter(
        "f02_strategic_cities",
        "¿Qué eventos publicados están en ciudades estratégicas o modalidad remota?",
        events_df,
        "status == 'PUBLISHED' and city in @strategic_cities and capacity >= 25",
        {"strategic_cities": strategic_cities},
    )
    add_filter(
        "f03_active_large_event_reservations",
        "¿Qué reservas activas pertenecen a eventos con buena capacidad operativa?",
        reservations_df,
        "status in @active_statuses and event_capacity >= 30",
        {"active_statuses": active_statuses},
    )
    add_filter(
        "f04_cancelled_medium_events",
        "¿En qué eventos medianos/grandes aparecen reservas canceladas?",
        reservations_df,
        "status == 'CANCELLED' and event_capacity >= 25",
    )
    add_filter(
        "f05_low_occupancy_published",
        "¿Qué eventos publicados tienen baja ocupación y requieren promoción?",
        event_metrics,
        "status == 'PUBLISHED' and occupancy_rate < 0.5 and capacity >= 25",
    )
    add_filter(
        "f06_programming_or_remote",
        "¿Qué eventos publicados son remotos o pertenecen a Programación?",
        event_metrics,
        "status == 'PUBLISHED' and (city == 'Remoto' or category_name == 'Programación')",
    )

    write_json(PROCESSED_DIR / "filters_summary.json", results)
    return results


def make_summaries(events_df: pd.DataFrame, reservations_df: pd.DataFrame, users_df: pd.DataFrame, event_metrics: pd.DataFrame) -> Dict[str, List[Dict[str, Any]]]:
    summaries: Dict[str, List[Dict[str, Any]]] = {}

    if not events_df.empty:
        by_city = events_df.groupby("city").agg(
            events_count=("id", "count"),
            capacity_total=("capacity", "sum"),
            capacity_avg=("capacity", "mean"),
        ).reset_index().sort_values("events_count", ascending=False)
        by_city["capacity_avg"] = by_city["capacity_avg"].round(2)
    else:
        by_city = pd.DataFrame(columns=["city", "events_count", "capacity_total", "capacity_avg"])
    summaries["eventsByCity"] = records(by_city)

    if not events_df.empty:
        by_category = events_df.groupby("category_name").agg(
            events_count=("id", "count"),
            capacity_total=("capacity", "sum"),
            capacity_avg=("capacity", "mean"),
        ).reset_index().sort_values("capacity_total", ascending=False)
        by_category["capacity_avg"] = by_category["capacity_avg"].round(2)
    else:
        by_category = pd.DataFrame(columns=["category_name", "events_count", "capacity_total", "capacity_avg"])
    summaries["eventsByCategory"] = records(by_category)

    if not reservations_df.empty:
        by_res_status = reservations_df.groupby("status").size().reset_index(name="count").sort_values("count", ascending=False)
        by_city_status = reservations_df.groupby(["event_city", "status"]).size().reset_index(name="count").sort_values(["event_city", "count"], ascending=[True, False])
    else:
        by_res_status = pd.DataFrame(columns=["status", "count"])
        by_city_status = pd.DataFrame(columns=["event_city", "status", "count"])
    summaries["reservationsByStatus"] = records(by_res_status)
    summaries["reservationsByCityStatus"] = records(by_city_status)

    if not users_df.empty:
        by_role = users_df.groupby("role").size().reset_index(name="count").sort_values("count", ascending=False)
    else:
        by_role = pd.DataFrame(columns=["role", "count"])
    summaries["usersByRole"] = records(by_role)

    top_events = event_metrics.sort_values(["active_reservations", "total_reservations"], ascending=False).head(10)
    summaries["eventOccupancy"] = records(top_events[[
        "id", "title", "city", "category_name", "status", "capacity", "total_reservations",
        "active_reservations", "checked_in_reservations", "occupancy_rate", "available_seats"
    ]]) if not top_events.empty else []

    write_json(PROCESSED_DIR / "summaries.json", summaries)
    return summaries


def save_current_figure(filename: str) -> str:
    path = CHARTS_DIR / filename
    plt.tight_layout()
    plt.savefig(path, dpi=160, bbox_inches="tight")
    plt.close()
    return f"/analytics/charts/{filename}"


def make_charts(events_df: pd.DataFrame, reservations_df: pd.DataFrame, event_metrics: pd.DataFrame) -> List[ChartMeta]:
    charts: List[ChartMeta] = []

    # 1. Barras: eventos por ciudad
    plt.figure(figsize=(10, 5))
    if not events_df.empty:
        data = events_df.groupby("city").size().sort_values(ascending=False)
        data.plot(kind="bar")
        top_city = data.index[0]
        conclusion = f"La ciudad con más eventos registrados es {top_city}, lo que indica mayor concentración de oferta allí."
    else:
        plt.text(0.5, 0.5, "Sin datos", ha="center")
        conclusion = "No hay eventos suficientes para comparar ciudades."
    plt.title("Eventos por ciudad")
    plt.xlabel("Ciudad")
    plt.ylabel("Cantidad de eventos")
    charts.append(ChartMeta("events_by_city", "Eventos por ciudad", "Barras", save_current_figure("events_by_city.png"), conclusion))

    # 2. Pie: reservas por estado
    plt.figure(figsize=(7, 7))
    if not reservations_df.empty:
        data = reservations_df.groupby("status").size().sort_values(ascending=False)
        data.plot(kind="pie", autopct="%1.1f%%", ylabel="")
        top_status = data.index[0]
        conclusion = f"El estado predominante de reservas es {top_status}; ayuda a medir conversión, cancelaciones y asistencia."
    else:
        plt.text(0.5, 0.5, "Sin reservas", ha="center")
        conclusion = "Aún no hay reservas para calcular distribución de estados."
    plt.title("Distribución de reservas por estado")
    charts.append(ChartMeta("reservations_by_status", "Reservas por estado", "Pie", save_current_figure("reservations_by_status.png"), conclusion))

    # 3. Línea: eventos programados por día
    plt.figure(figsize=(10, 5))
    if not events_df.empty:
        data = events_df.groupby("event_day").size().sort_index()
        data.plot(kind="line", marker="o")
        conclusion = "La línea permite identificar picos de programación y días con mayor carga operativa."
    else:
        plt.text(0.5, 0.5, "Sin datos", ha="center")
        conclusion = "No hay fechas de eventos para analizar programación temporal."
    plt.title("Eventos programados por fecha")
    plt.xlabel("Fecha")
    plt.ylabel("Cantidad de eventos")
    plt.xticks(rotation=35, ha="right")
    charts.append(ChartMeta("events_timeline", "Eventos por fecha", "Líneas", save_current_figure("events_timeline.png"), conclusion))

    # 4. Scatter: capacidad vs reservas activas
    plt.figure(figsize=(8, 5))
    if not event_metrics.empty:
        plt.scatter(event_metrics["capacity"], event_metrics["active_reservations"])
        for _, row in event_metrics.iterrows():
            plt.annotate(str(row["id"]), (row["capacity"], row["active_reservations"]), fontsize=8)
        conclusion = "El scatter compara capacidad con demanda real; eventos por debajo de la diagonal ocupan pocos cupos."
    else:
        plt.text(0.5, 0.5, "Sin datos", ha="center")
        conclusion = "No hay métricas de ocupación para comparar capacidad y reservas."
    plt.title("Capacidad vs reservas activas")
    plt.xlabel("Capacidad del evento")
    plt.ylabel("Reservas activas")
    charts.append(ChartMeta("capacity_vs_active_reservations", "Capacidad vs reservas activas", "Scatter", save_current_figure("capacity_vs_active_reservations.png"), conclusion))

    # 5. Histograma: distribución de capacidad
    plt.figure(figsize=(8, 5))
    if not events_df.empty:
        events_df["capacity"].plot(kind="hist", bins=min(8, max(3, len(events_df))))
        avg_capacity = round(float(events_df["capacity"].mean()), 2)
        conclusion = f"La capacidad promedio es de {avg_capacity} cupos; sirve para ajustar logística y tamaños de sala."
    else:
        plt.text(0.5, 0.5, "Sin datos", ha="center")
        conclusion = "No hay capacidad de eventos para construir histograma."
    plt.title("Distribución de capacidad de eventos")
    plt.xlabel("Cupos")
    plt.ylabel("Frecuencia")
    charts.append(ChartMeta("capacity_histogram", "Distribución de capacidad", "Histograma", save_current_figure("capacity_histogram.png"), conclusion))

    # 6. Boxplot: capacidad por categoría (extra, deja más robusta la entrega)
    plt.figure(figsize=(10, 5))
    if not events_df.empty:
        box_data = [group["capacity"].values for _, group in events_df.groupby("category_name")]
        labels = [str(label) for label in events_df.groupby("category_name").groups.keys()]
        plt.boxplot(box_data, labels=labels, vert=True)
        conclusion = "El boxplot evidencia qué categorías manejan eventos con mayor variabilidad de cupos."
    else:
        plt.text(0.5, 0.5, "Sin datos", ha="center")
        conclusion = "No hay categorías suficientes para comparar capacidad."
    plt.title("Capacidad por categoría")
    plt.xlabel("Categoría")
    plt.ylabel("Cupos")
    plt.xticks(rotation=30, ha="right")
    charts.append(ChartMeta("capacity_by_category_boxplot", "Capacidad por categoría", "Boxplot", save_current_figure("capacity_by_category_boxplot.png"), conclusion))

    write_json(PROCESSED_DIR / "charts.json", [chart.__dict__ for chart in charts])
    return charts


def copy_outputs_to_frontend() -> None:
    if FRONT_PUBLIC_ANALYTICS.exists():
        shutil.rmtree(FRONT_PUBLIC_ANALYTICS)
    FRONT_PUBLIC_CHARTS.mkdir(parents=True, exist_ok=True)
    shutil.copytree(CHARTS_DIR, FRONT_PUBLIC_CHARTS, dirs_exist_ok=True)
    for filename in ["dashboard.json", "summaries.json", "filters_summary.json"]:
        src = PROCESSED_DIR / filename
        if src.exists():
            shutil.copy2(src, FRONT_PUBLIC_ANALYTICS / filename)


def build_dashboard_json(
    source: str,
    payloads: Dict[str, List[Dict[str, Any]]],
    events_df: pd.DataFrame,
    reservations_df: pd.DataFrame,
    users_df: pd.DataFrame,
    categories_df: pd.DataFrame,
    event_metrics: pd.DataFrame,
    filters: List[Dict[str, Any]],
    summaries: Dict[str, List[Dict[str, Any]]],
    charts: List[ChartMeta],
) -> Dict[str, Any]:
    return {
        "generatedAt": datetime.now().isoformat(timespec="seconds"),
        "source": source,
        "flow": "API REST Spring Boot → Python requests → Pandas → Matplotlib → Dashboard React",
        "endpointsConsumed": [
            "/api/events",
            "/api/reservations",
            "/api/users",
            "/api/categories",
        ],
        "datasetSizes": {
            "events": len(events_df),
            "reservations": len(reservations_df),
            "users": len(users_df),
            "categories": len(categories_df),
        },
        "kpis": make_kpis(events_df, reservations_df, users_df, event_metrics),
        "filters": filters,
        "summaries": summaries,
        "charts": [chart.__dict__ for chart in charts],
    }


def run_pipeline(args: argparse.Namespace) -> None:
    ensure_dirs()

    source = "demo-data"
    if args.use_demo_data:
        payloads = demo_payloads()
    else:
        client = TallerHubClient(args.api_base_url, args.email, args.password)
        payloads = client.fetch_all()
        source = args.api_base_url

    # Raw export: evidencia de requests/API.
    for name, data in payloads.items():
        write_json(RAW_DIR / f"{name}.json", data)

    events_df = normalize_events(payloads.get("events", []))
    reservations_df = normalize_reservations(payloads.get("reservations", []))
    users_df = normalize_users(payloads.get("users", []))
    categories_df = normalize_categories(payloads.get("categories", []))
    event_metrics = compute_event_metrics(events_df, reservations_df)

    write_json(PROCESSED_DIR / "events_clean.json", records(events_df))
    write_json(PROCESSED_DIR / "reservations_clean.json", records(reservations_df))
    write_json(PROCESSED_DIR / "users_clean.json", records(users_df))
    write_json(PROCESSED_DIR / "categories_clean.json", records(categories_df))
    write_json(PROCESSED_DIR / "event_metrics.json", records(event_metrics))

    filters = run_filters(events_df, reservations_df, event_metrics)
    summaries = make_summaries(events_df, reservations_df, users_df, event_metrics)
    charts = make_charts(events_df, reservations_df, event_metrics)

    dashboard = build_dashboard_json(
        source=source,
        payloads=payloads,
        events_df=events_df,
        reservations_df=reservations_df,
        users_df=users_df,
        categories_df=categories_df,
        event_metrics=event_metrics,
        filters=filters,
        summaries=summaries,
        charts=charts,
    )
    write_json(PROCESSED_DIR / "dashboard.json", dashboard)
    copy_outputs_to_frontend()

    print("✅ Pipeline finalizado")
    print(f"   Fuente: {source}")
    print(f"   Output Python: {OUTPUT_DIR}")
    print(f"   Dashboard React assets: {FRONT_PUBLIC_ANALYTICS}")
    print("   Abre el front y entra a /analytics")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="TallerHub Analytics Pipeline")
    parser.add_argument("--api-base-url", default=DEFAULT_API_BASE_URL, help="URL base del backend Spring Boot")
    parser.add_argument("--email", default=DEFAULT_ADMIN_EMAIL, help="Email ADMIN para consumir endpoints protegidos")
    parser.add_argument("--password", default=DEFAULT_ADMIN_PASSWORD, help="Password ADMIN")
    parser.add_argument("--use-demo-data", action="store_true", help="Genera assets con datos demo sin consumir la API")
    return parser.parse_args()


if __name__ == "__main__":
    run_pipeline(parse_args())
