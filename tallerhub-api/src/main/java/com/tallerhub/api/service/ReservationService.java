package com.tallerhub.api.service;

import com.tallerhub.api.exception.ApiException;
import com.tallerhub.api.model.entity.Event;
import com.tallerhub.api.model.entity.Reservation;
import com.tallerhub.api.model.entity.User;
import com.tallerhub.api.model.enums.EventStatus;
import com.tallerhub.api.model.enums.ReservationStatus;
import com.tallerhub.api.repository.EventRepository;
import com.tallerhub.api.repository.ReservationRepository;
import com.tallerhub.api.repository.UserRepository;
import com.tallerhub.api.security.SecurityUtils;
import com.tallerhub.api.util.ValidationUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

@Service
public class ReservationService {

  @Autowired
  private ReservationRepository reservationRepository;

  @Autowired
  private EventRepository eventRepository;

  @Autowired
  private UserRepository userRepository;

  public Reservation create(Reservation reservation) {
    if (reservation == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "La reserva es requerida");
    }

    if (reservation.getEvent() == null || reservation.getEvent().getId() == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "event.id es obligatorio");
    }
    Long eventId = reservation.getEvent().getId();

    Long currentUserId = SecurityUtils.currentUserId();
    boolean isAdmin = SecurityUtils.hasRole("ADMIN");

    Long userId;
    if (isAdmin && reservation.getUser() != null && reservation.getUser().getId() != null) {
      userId = reservation.getUser().getId();
    } else {
      if (currentUserId == null) {
        throw new ApiException(HttpStatus.UNAUTHORIZED, "No autenticado");
      }
      userId = currentUserId;
    }

    Event event = eventRepository.findById(eventId)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Evento no encontrado"));
    User user = userRepository.findById(userId)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));

    // Regla: Solo reservar eventos publicados
    if (event.getStatus() != EventStatus.PUBLISHED) {
      throw new ApiException(HttpStatus.CONFLICT, "Solo se pueden reservar eventos en estado PUBLISHED");
    }

    // Regla: no duplicar reserva.
    // Si existe una reserva CANCELLED para (event,user), la reactivamos (CONFIRMED) en vez de crear otra.
    Reservation existing = reservationRepository.findByEvent_IdAndUser_Id(eventId, userId).orElse(null);
    if (existing != null) {
      if (existing.getStatus() == ReservationStatus.CANCELLED) {
        // Regla: cupo (antes de reactivar)
        long used = reservationRepository.countByEvent_IdAndStatusIn(
            eventId,
            Arrays.asList(ReservationStatus.CONFIRMED, ReservationStatus.CHECKED_IN)
        );
        int capacity = event.getCapacity() == null ? 0 : event.getCapacity();
        if (used >= capacity) {
          throw new ApiException(HttpStatus.CONFLICT, "El evento ya está lleno");
        }

        existing.setStatus(ReservationStatus.CONFIRMED);
        existing.setCancelledAt(null);
        existing.setCheckedInAt(null);
        // Por seguridad, generamos un nuevo QR al reactivar
        existing.setQrToken(UUID.randomUUID().toString());
        return reservationRepository.save(existing);
      }

      // Si ya existe una reserva activa, se bloquea
      throw new ApiException(HttpStatus.CONFLICT, "El usuario ya tiene una reserva activa para este evento");
    }

    // Regla: cupo
    long used = reservationRepository.countByEvent_IdAndStatusIn(
        eventId,
        Arrays.asList(ReservationStatus.CONFIRMED, ReservationStatus.CHECKED_IN)
    );
    int capacity = event.getCapacity() == null ? 0 : event.getCapacity();
    if (used >= capacity) {
      throw new ApiException(HttpStatus.CONFLICT, "El evento ya está lleno");
    }

    reservation.setEvent(event);
    reservation.setUser(user);

    // Status
    if (reservation.getStatus() == null) {
      reservation.setStatus(ReservationStatus.CONFIRMED);
    }
    if (reservation.getStatus() != ReservationStatus.CONFIRMED) {
      // Para simplificar, al crear siempre queda CONFIRMED
      reservation.setStatus(ReservationStatus.CONFIRMED);
    }

    // QR
    if (ValidationUtils.isBlank(reservation.getQrToken())) {
      reservation.setQrToken(UUID.randomUUID().toString());
    }

    reservation.setCancelledAt(null);
    reservation.setCheckedInAt(null);

    return reservationRepository.save(reservation);
  }

  /**
   * Reserva por id con permisos:
   * - ADMIN: todo
   * - ATTENDEE: solo sus reservas
   * - ORGANIZER: reservas de sus eventos
   */
  public Reservation findByIdSecured(Long id) {
    Reservation r = findById(id);
    enforceReservationAccess(r);
    return r;
  }

  public List<Reservation> findAll() {
    return reservationRepository.findAll();
  }

  public Reservation findById(Long id) {
    if (id == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "El id es requerido");
    }
    return reservationRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Reserva no encontrada"));
  }

  public List<Reservation> findByUserId(Long userId) {
    if (userId == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "userId es requerido");
    }
    return reservationRepository.findByUser_Id(userId);
  }

  public List<Reservation> findMine() {
    Long current = SecurityUtils.currentUserId();
    if (current == null) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, "No autenticado");
    }
    return reservationRepository.findByUser_Id(current);
  }

  public List<Reservation> findByEventId(Long eventId) {
    if (eventId == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "eventId es requerido");
    }
    return reservationRepository.findByEvent_Id(eventId);
  }

  public List<Reservation> findByEventIdSecured(Long eventId) {
    if (eventId == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "eventId es requerido");
    }

    if (SecurityUtils.hasRole("ADMIN")) {
      return reservationRepository.findByEvent_Id(eventId);
    }

    // ORGANIZER: solo si el evento es suyo
    Long current = SecurityUtils.currentUserId();
    if (current == null) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, "No autenticado");
    }
    Event event = eventRepository.findById(eventId)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Evento no encontrado"));
    if (event.getOrganizer() == null || event.getOrganizer().getId() == null || !current.equals(event.getOrganizer().getId())) {
      throw new ApiException(HttpStatus.FORBIDDEN, "No puedes ver reservas de eventos de otro organizador");
    }

    return reservationRepository.findByEvent_Id(eventId);
  }

  /**
   * ORGANIZER/ADMIN: lista todas las reservas de los eventos del usuario autenticado.
   * (Sirve para un panel "Reservas de mis eventos").
   */
  public List<Reservation> findForMyEvents() {
    Long current = SecurityUtils.currentUserId();
    if (current == null) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, "No autenticado");
    }

    // Solo organizer/admin gestionan eventos.
    if (!SecurityUtils.hasRole("ORGANIZER") && !SecurityUtils.hasRole("ADMIN")) {
      throw new ApiException(HttpStatus.FORBIDDEN, "Tu rol no permite ver reservas de eventos");
    }

    return reservationRepository.findByEvent_Organizer_Id(current);
  }

  public Reservation cancel(Long id) {
    Reservation reservation = findById(id);
    if (reservation.getStatus() == ReservationStatus.CANCELLED) {
      return reservation; // idempotente
    }
    if (reservation.getStatus() == ReservationStatus.CHECKED_IN) {
      throw new ApiException(HttpStatus.CONFLICT, "No se puede cancelar una reserva ya marcada como CHECKED_IN");
    }
    reservation.setStatus(ReservationStatus.CANCELLED);
    reservation.setCancelledAt(LocalDateTime.now());
    return reservationRepository.save(reservation);
  }

  public Reservation cancelSecured(Long id) {
    Reservation reservation = findById(id);

    if (!SecurityUtils.hasRole("ADMIN")) {
      Long current = SecurityUtils.currentUserId();
      if (current == null) {
        throw new ApiException(HttpStatus.UNAUTHORIZED, "No autenticado");
      }
      if (reservation.getUser() == null || reservation.getUser().getId() == null || !current.equals(reservation.getUser().getId())) {
        throw new ApiException(HttpStatus.FORBIDDEN, "No puedes cancelar reservas de otro usuario");
      }
    }

    return cancel(id);
  }

  public Reservation checkInByQrToken(String qrToken) {
    if (ValidationUtils.isBlank(qrToken)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "qrToken es requerido");
    }
    Reservation reservation = reservationRepository.findByQrToken(qrToken.trim())
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Reserva no encontrada para ese QR"));

    if (reservation.getStatus() == ReservationStatus.CANCELLED) {
      throw new ApiException(HttpStatus.CONFLICT, "No se puede hacer check-in con una reserva CANCELLED");
    }
    if (reservation.getStatus() == ReservationStatus.CHECKED_IN) {
      throw new ApiException(HttpStatus.CONFLICT, "Este QR ya fue usado (CHECKED_IN)");
    }

    reservation.setStatus(ReservationStatus.CHECKED_IN);
    reservation.setCheckedInAt(LocalDateTime.now());
    return reservationRepository.save(reservation);
  }

  public Reservation checkInByQrTokenSecured(String qrToken) {
    if (ValidationUtils.isBlank(qrToken)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "qrToken es requerido");
    }

    Reservation reservation = reservationRepository.findByQrToken(qrToken.trim())
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Reserva no encontrada para ese QR"));

    if (!SecurityUtils.hasRole("ADMIN")) {
      Long current = SecurityUtils.currentUserId();
      if (current == null) {
        throw new ApiException(HttpStatus.UNAUTHORIZED, "No autenticado");
      }
      Event event = reservation.getEvent();
      if (event == null || event.getOrganizer() == null || event.getOrganizer().getId() == null || !current.equals(event.getOrganizer().getId())) {
        throw new ApiException(HttpStatus.FORBIDDEN, "No puedes hacer check-in en eventos de otro organizador");
      }
    }

    return checkInByQrToken(qrToken);
  }

  private void enforceReservationAccess(Reservation reservation) {
    if (SecurityUtils.hasRole("ADMIN")) return;

    Long current = SecurityUtils.currentUserId();
    if (current == null) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, "No autenticado");
    }

    // Si es el usuario dueño
    if (reservation.getUser() != null && reservation.getUser().getId() != null && current.equals(reservation.getUser().getId())) {
      return;
    }

    // Si es el organizador del evento
    Event event = reservation.getEvent();
    if (event != null && event.getOrganizer() != null && event.getOrganizer().getId() != null && current.equals(event.getOrganizer().getId())) {
      return;
    }

    throw new ApiException(HttpStatus.FORBIDDEN, "No tienes permiso para ver esta reserva");
  }

  public boolean delete(Long id) {
    Reservation reservation = findById(id);
    reservationRepository.delete(reservation);
    return true;
  }
}
