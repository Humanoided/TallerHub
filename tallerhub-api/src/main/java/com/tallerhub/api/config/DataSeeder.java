package com.tallerhub.api.config;

import com.tallerhub.api.model.entity.Category;
import com.tallerhub.api.model.entity.Event;
import com.tallerhub.api.model.entity.Reservation;
import com.tallerhub.api.model.entity.User;
import com.tallerhub.api.model.enums.EventStatus;
import com.tallerhub.api.model.enums.ReservationStatus;
import com.tallerhub.api.model.enums.UserRole;
import com.tallerhub.api.repository.CategoryRepository;
import com.tallerhub.api.repository.EventRepository;
import com.tallerhub.api.repository.ReservationRepository;
import com.tallerhub.api.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Carga datos de ejemplo para probar el sistema completo:
 * API REST Spring Boot -> Python requests -> Pandas -> Matplotlib -> Dashboard React.
 *
 * Importante: el seeder solo inserta cuando las tablas están vacías, por lo que no pisa datos reales.
 */
@Component
public class DataSeeder implements CommandLineRunner {

  @Autowired
  private UserRepository userRepository;

  @Autowired
  private CategoryRepository categoryRepository;

  @Autowired
  private EventRepository eventRepository;

  @Autowired
  private ReservationRepository reservationRepository;

  @Autowired
  private PasswordEncoder passwordEncoder;

  @Override
  public void run(String... args) {
    seedCategories();
    seedUsers();
    seedEvents();
    seedReservations();
  }

  private void seedCategories() {
    if (categoryRepository.count() > 0) return;

    categoryRepository.saveAll(List.of(
        category("Programación"),
        category("Diseño"),
        category("Negocios"),
        category("Data / Analítica"),
        category("Inteligencia Artificial"),
        category("Marketing Digital")
    ));
  }

  private void seedUsers() {
    if (userRepository.count() > 0) return;

    List<User> users = new ArrayList<>();
    users.add(user("Admin Demo", "admin@tallerhub.com", "1234", UserRole.ADMIN));
    users.add(user("Organizador Demo", "organizer@tallerhub.com", "1234", UserRole.ORGANIZER));
    String[][] attendees = new String[][] {
        {"Asistente Demo", "attendee@tallerhub.com"},
        {"Laura Gómez", "laura@tallerhub.com"},
        {"Mateo Torres", "mateo@tallerhub.com"},
        {"Sofía Restrepo", "sofia@tallerhub.com"},
        {"Daniel Pérez", "daniel@tallerhub.com"},
        {"Valentina Ruiz", "valentina@tallerhub.com"},
        {"Camila Moreno", "camila@tallerhub.com"},
        {"Andrés Cano", "andres@tallerhub.com"},
        {"Isabella Mejía", "isabella@tallerhub.com"},
        {"Juan Esteban", "juan@tallerhub.com"},
        {"Mariana Ospina", "mariana@tallerhub.com"},
        {"Nicolás Herrera", "nicolas@tallerhub.com"},
        {"Paula Sánchez", "paula@tallerhub.com"},
        {"Samuel Ríos", "samuel@tallerhub.com"},
        {"Sara Montoya", "sara@tallerhub.com"},
        {"Miguel Ángel", "miguel@tallerhub.com"},
        {"Ana María", "ana@tallerhub.com"},
        {"Tomás Vélez", "tomas@tallerhub.com"},
        {"Luciana Castro", "luciana@tallerhub.com"},
        {"Felipe Gómez", "felipe@tallerhub.com"}
    };
    for (String[] attendee : attendees) {
      users.add(user(attendee[0], attendee[1], "1234", UserRole.ATTENDEE));
    }

    userRepository.saveAll(users);
  }

  private void seedEvents() {
    if (eventRepository.count() > 0) return;

    User organizer = userRepository.findByEmail("organizer@tallerhub.com").orElse(null);
    if (organizer == null) return;

    Category prog = categoryRepository.findByNameIgnoreCase("Programación").orElse(null);
    Category design = categoryRepository.findByNameIgnoreCase("Diseño").orElse(null);
    Category biz = categoryRepository.findByNameIgnoreCase("Negocios").orElse(null);
    Category data = categoryRepository.findByNameIgnoreCase("Data / Analítica").orElse(null);
    Category ai = categoryRepository.findByNameIgnoreCase("Inteligencia Artificial").orElse(null);
    Category marketing = categoryRepository.findByNameIgnoreCase("Marketing Digital").orElse(null);

    LocalDateTime now = LocalDateTime.now().withSecond(0).withNano(0);
    List<Event> events = List.of(
        event(organizer, prog, "Taller de Java Básico", "Aprende fundamentos de Java y POO.", "Campus CESDE", "Calle 00 #00-00", "Medellín", now.plusDays(3).withHour(9).withMinute(0), now.plusDays(3).withHour(12).withMinute(0), 30, EventStatus.PUBLISHED),
        event(organizer, prog, "Introducción a Spring Boot", "Crea tu primera API REST con Spring Boot.", "Online", null, "Remoto", now.plusDays(5).withHour(18).withMinute(0), now.plusDays(5).withHour(20).withMinute(0), 50, EventStatus.PUBLISHED),
        event(organizer, design, "UX/UI para Developers", "Principios de diseño aplicados a productos web.", "Auditorio Central", "Carrera 7 # 123-45", "Bogotá", now.plusDays(8).withHour(10).withMinute(0), now.plusDays(8).withHour(13).withMinute(0), 40, EventStatus.PUBLISHED),
        event(organizer, prog, "Git & GitHub Flujo Profesional", "Branching, PRs y code review.", "Sede Norte", "Av. 5 # 55-10", "Cali", now.plusDays(10).withHour(14).withMinute(0), now.plusDays(10).withHour(17).withMinute(0), 35, EventStatus.PUBLISHED),
        event(organizer, biz, "Pitch de Startups", "De idea a negocio validable.", "Cámara de Comercio", "Centro, Calle 30 # 10-20", "Barranquilla", now.plusDays(12).withHour(9).withMinute(30), now.plusDays(12).withHour(11).withMinute(30), 60, EventStatus.PUBLISHED),
        event(organizer, data, "Pandas para Análisis Exploratorio", "Limpieza, describe(), query() y groupby().", "Laboratorio de Sistemas", "Calle 45 # 8-12", "Cartagena", now.plusDays(15).withHour(8).withMinute(0), now.plusDays(15).withHour(11).withMinute(0), 25, EventStatus.PUBLISHED),
        event(organizer, ai, "IA Generativa aplicada a Proyectos", "Casos de uso reales con IA generativa.", "Centro de Innovación", "Av. Circunvalar # 12-44", "Pereira", now.plusDays(18).withHour(16).withMinute(0), now.plusDays(18).withHour(19).withMinute(0), 45, EventStatus.PUBLISHED),
        event(organizer, marketing, "Growth Marketing para Apps", "Métricas, adquisición y retención de usuarios.", "Coworking Labs", "Cra 33 # 22-15", "Bucaramanga", now.plusDays(20).withHour(10).withMinute(0), now.plusDays(20).withHour(12).withMinute(0), 32, EventStatus.PUBLISHED),
        event(organizer, data, "Dashboards con React y Datos", "Visualización final del análisis en React.", "Universidad Demo", "Calle 10 # 20-30", "Manizales", now.plusDays(25).withHour(9).withMinute(0), now.plusDays(25).withHour(12).withMinute(0), 28, EventStatus.DRAFT),
        event(organizer, design, "Design Systems para Frontend", "Componentes reutilizables y escalables.", "Casa Creativa", "Calle 39 Sur # 48-50", "Envigado", now.plusDays(30).withHour(14).withMinute(0), now.plusDays(30).withHour(17).withMinute(0), 22, EventStatus.CANCELLED)
    );

    eventRepository.saveAll(events);
  }

  private void seedReservations() {
    if (reservationRepository.count() > 0) return;

    List<Event> events = eventRepository.findAll();
    List<User> attendees = userRepository.findAll().stream()
        .filter(u -> u.getRole() == UserRole.ATTENDEE)
        .toList();

    if (events.isEmpty() || attendees.isEmpty()) return;

    List<Reservation> reservations = new ArrayList<>();
    for (int i = 0; i < events.size(); i++) {
      Event event = events.get(i);
      if (event.getStatus() != EventStatus.PUBLISHED) continue;

      int reservationCount = Math.min(attendees.size(), 8 + ((i * 3) % 10));
      for (int j = 0; j < reservationCount; j++) {
        User user = attendees.get((i + j) % attendees.size());
        ReservationStatus status;
        if ((i + j) % 7 == 0) {
          status = ReservationStatus.CANCELLED;
        } else if ((i + j) % 3 == 0) {
          status = ReservationStatus.CHECKED_IN;
        } else {
          status = ReservationStatus.CONFIRMED;
        }
        reservations.add(reservation(event, user, status));
      }
    }

    reservationRepository.saveAll(reservations);
  }

  private Category category(String name) {
    Category c = new Category();
    c.setName(name);
    return c;
  }

  private User user(String name, String email, String password, UserRole role) {
    User u = new User();
    u.setName(name);
    u.setEmail(email);
    u.setPasswordHash(passwordEncoder.encode(password));
    u.setRole(role);
    return u;
  }

  private Event event(User organizer, Category category, String title, String description, String venue, String address,
                      String city, LocalDateTime startAt, LocalDateTime endAt, Integer capacity, EventStatus status) {
    Event e = new Event();
    e.setOrganizer(organizer);
    e.setCategory(category);
    e.setTitle(title);
    e.setDescription(description);
    e.setVenue(venue);
    e.setAddress(address);
    e.setCity(city);
    e.setStartAt(startAt);
    e.setEndAt(endAt);
    e.setCapacity(capacity);
    e.setStatus(status);
    return e;
  }

  private Reservation reservation(Event event, User user, ReservationStatus status) {
    Reservation r = new Reservation();
    r.setEvent(event);
    r.setUser(user);
    r.setStatus(status);
    r.setQrToken(UUID.randomUUID().toString());
    if (status == ReservationStatus.CANCELLED) {
      r.setCancelledAt(LocalDateTime.now().minusDays(1));
    }
    if (status == ReservationStatus.CHECKED_IN) {
      r.setCheckedInAt(LocalDateTime.now().minusHours(2));
    }
    return r;
  }
}
