package com.tallerhub.api.controller;

import com.tallerhub.api.model.entity.Event;
import com.tallerhub.api.model.enums.EventStatus;
import com.tallerhub.api.service.EventService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/events")
public class EventController {

  @Autowired
  private EventService eventService;

  @PostMapping
  @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
  public ResponseEntity<?> create(@RequestBody Event event) {
    return ResponseEntity.status(HttpStatus.CREATED).body(eventService.create(event));
  }

  @GetMapping
  public ResponseEntity<?> findAll() {
    return ResponseEntity.ok(eventService.findAll());
  }

  @GetMapping("/{id}")
  public ResponseEntity<?> findById(@PathVariable Long id) {
    return ResponseEntity.ok(eventService.findById(id));
  }

  @GetMapping("/status/{status}")
  public ResponseEntity<?> findByStatus(@PathVariable EventStatus status) {
    return ResponseEntity.ok(eventService.findByStatus(status));
  }

  /**
   * Lista eventos del organizador autenticado.
   */
  @GetMapping("/me")
  @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
  public ResponseEntity<?> findMine() {
    return ResponseEntity.ok(eventService.findMine());
  }

  @GetMapping("/organizer/{organizerId}")
  @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
  public ResponseEntity<?> findByOrganizer(@PathVariable Long organizerId) {
    return ResponseEntity.ok(eventService.findByOrganizerId(organizerId));
  }

  @PutMapping("/{id}")
  @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
  public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Event changes) {
    return ResponseEntity.ok(eventService.update(id, changes));
  }

  @PutMapping("/{id}/publish")
  @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
  public ResponseEntity<?> publish(@PathVariable Long id) {
    return ResponseEntity.ok(eventService.publish(id));
  }

  @PutMapping("/{id}/cancel")
  @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
  public ResponseEntity<?> cancel(@PathVariable Long id) {
    return ResponseEntity.ok(eventService.cancel(id));
  }

  @DeleteMapping("/{id}")
  @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
  public ResponseEntity<?> delete(@PathVariable Long id) {
    boolean deleted = eventService.delete(id);
    return ResponseEntity.ok(java.util.Map.of("deleted", deleted));
  }
}
