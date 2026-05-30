package com.tallerhub.api.controller;

import com.tallerhub.api.model.entity.EventImage;
import com.tallerhub.api.service.EventImageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/event-images")
public class EventImageController {

  @Autowired
  private EventImageService eventImageService;

  @PostMapping
  @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
  public ResponseEntity<?> create(@RequestBody EventImage image) {
    return ResponseEntity.status(HttpStatus.CREATED).body(eventImageService.create(image));
  }

  @GetMapping("/{id}")
  public ResponseEntity<?> findById(@PathVariable Long id) {
    return ResponseEntity.ok(eventImageService.findById(id));
  }

  @GetMapping("/event/{eventId}")
  public ResponseEntity<?> findByEvent(@PathVariable Long eventId) {
    return ResponseEntity.ok(eventImageService.findByEventId(eventId));
  }

  @PutMapping("/{id}")
  @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
  public ResponseEntity<?> update(@PathVariable Long id, @RequestBody EventImage changes) {
    return ResponseEntity.ok(eventImageService.update(id, changes));
  }

  @PutMapping("/{id}/cover")
  @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
  public ResponseEntity<?> setCover(@PathVariable Long id) {
    return ResponseEntity.ok(eventImageService.setCover(id));
  }

  @DeleteMapping("/{id}")
  @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
  public ResponseEntity<?> delete(@PathVariable Long id) {
    boolean deleted = eventImageService.delete(id);
    return ResponseEntity.ok(java.util.Map.of("deleted", deleted));
  }
}
