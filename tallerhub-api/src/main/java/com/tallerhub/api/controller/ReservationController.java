package com.tallerhub.api.controller;

import com.tallerhub.api.model.entity.Reservation;
import com.tallerhub.api.service.ReservationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/reservations")
public class ReservationController {

  @Autowired
  private ReservationService reservationService;

  @PostMapping
  @PreAuthorize("hasAnyRole('ATTENDEE','ADMIN')")
  public ResponseEntity<?> create(@RequestBody Reservation reservation) {
    return ResponseEntity.status(201).body(reservationService.create(reservation));
  }

  @GetMapping
  @PreAuthorize("hasRole('ADMIN')")
  public ResponseEntity<?> findAll() {
    return ResponseEntity.ok(reservationService.findAll());
  }

  @GetMapping("/{id}")
  @PreAuthorize("isAuthenticated()")
  public ResponseEntity<?> findById(@PathVariable Long id) {
    return ResponseEntity.ok(reservationService.findByIdSecured(id));
  }

  @GetMapping("/me")
  @PreAuthorize("isAuthenticated()")
  public ResponseEntity<?> findMine() {
    return ResponseEntity.ok(reservationService.findMine());
  }

  @GetMapping("/user/{userId}")
  @PreAuthorize("hasRole('ADMIN')")
  public ResponseEntity<?> findByUser(@PathVariable Long userId) {
    return ResponseEntity.ok(reservationService.findByUserId(userId));
  }

  @GetMapping("/event/{eventId}")
  @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
  public ResponseEntity<?> findByEvent(@PathVariable Long eventId) {
    return ResponseEntity.ok(reservationService.findByEventIdSecured(eventId));
  }

  /**
   * Reservas de todos los eventos del organizador autenticado.
   * (Panel del organizador: ver asistentes/reservas globalmente.)
   */
  @GetMapping("/my-events")
  @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
  public ResponseEntity<?> findForMyEvents() {
    return ResponseEntity.ok(reservationService.findForMyEvents());
  }

  @PutMapping("/{id}/cancel")
  @PreAuthorize("isAuthenticated()")
  public ResponseEntity<?> cancel(@PathVariable Long id) {
    return ResponseEntity.ok(reservationService.cancelSecured(id));
  }

  @PutMapping("/checkin/{qrToken}")
  @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
  public ResponseEntity<?> checkin(@PathVariable String qrToken) {
    return ResponseEntity.ok(reservationService.checkInByQrTokenSecured(qrToken));
  }

  @DeleteMapping("/{id}")
  @PreAuthorize("hasRole('ADMIN')")
  public ResponseEntity<?> delete(@PathVariable Long id) {
    boolean deleted = reservationService.delete(id);
    return ResponseEntity.ok(java.util.Map.of("deleted", deleted));
  }
}
