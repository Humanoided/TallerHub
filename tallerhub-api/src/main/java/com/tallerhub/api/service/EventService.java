package com.tallerhub.api.service;

import com.tallerhub.api.exception.ApiException;
import com.tallerhub.api.model.entity.Category;
import com.tallerhub.api.model.entity.Event;
import com.tallerhub.api.model.entity.User;
import com.tallerhub.api.model.enums.EventStatus;
import com.tallerhub.api.repository.CategoryRepository;
import com.tallerhub.api.repository.EventRepository;
import com.tallerhub.api.repository.UserRepository;
import com.tallerhub.api.security.SecurityUtils;
import com.tallerhub.api.util.ValidationUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class EventService {

  @Autowired
  private EventRepository eventRepository;

  @Autowired
  private UserRepository userRepository;

  @Autowired
  private CategoryRepository categoryRepository;

  public Event create(Event event) {
    if (event == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "El evento es requerido");
    }

    // Organizer: en industria el organizer se toma del usuario autenticado.
    // - ORGANIZER: se auto-asigna.
    // - ADMIN: puede especificar organizer.id.
    Long currentUserId = SecurityUtils.currentUserId();
    boolean isAdmin = SecurityUtils.hasRole("ADMIN");

    if (!isAdmin) {
      if (currentUserId == null) {
        throw new ApiException(HttpStatus.UNAUTHORIZED, "No autenticado");
      }
      User organizer = userRepository.findById(currentUserId)
          .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Organizador no encontrado"));
      event.setOrganizer(organizer);
    } else {
      if (event.getOrganizer() == null || event.getOrganizer().getId() == null) {
        throw new ApiException(HttpStatus.BAD_REQUEST, "organizer.id es obligatorio (ADMIN) ");
      }
      User organizer = userRepository.findById(event.getOrganizer().getId())
          .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Organizador no encontrado"));
      event.setOrganizer(organizer);
    }

    // Categoria opcional
    if (event.getCategory() != null && event.getCategory().getId() != null) {
      Category category = categoryRepository.findById(event.getCategory().getId())
          .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Categoría no encontrada"));
      event.setCategory(category);
    } else {
      event.setCategory(null);
    }

    validateEventBasics(event);

    return eventRepository.save(event);
  }

  public List<Event> findAll() {
    return eventRepository.findAll();
  }

  public Event findById(Long id) {
    if (id == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "El id es requerido");
    }
    return eventRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Evento no encontrado"));
  }

  public List<Event> findByStatus(EventStatus status) {
    if (status == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "El status es requerido");
    }
    return eventRepository.findByStatus(status);
  }

  public List<Event> findByOrganizerId(Long organizerId) {
    if (organizerId == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "organizerId es requerido");
    }

    Long current = SecurityUtils.currentUserId();
    boolean isAdmin = SecurityUtils.hasRole("ADMIN");
    if (!isAdmin && (current == null || !current.equals(organizerId))) {
      throw new ApiException(HttpStatus.FORBIDDEN, "No puedes ver eventos de otro organizador");
    }
    return eventRepository.findByOrganizer_Id(organizerId);
  }

  public List<Event> findMine() {
    Long current = SecurityUtils.currentUserId();
    if (current == null) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, "No autenticado");
    }
    return eventRepository.findByOrganizer_Id(current);
  }

  public Event update(Long id, Event changes) {
    if (changes == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "El cuerpo de la petición es requerido");
    }

    Event existing = findById(id);

    enforceOwnerOrAdmin(existing);

    // Organizer NO se cambia (para evitar transferencias raras). ADMIN podría hacerlo si se requiere.
    if (SecurityUtils.hasRole("ADMIN") && changes.getOrganizer() != null && changes.getOrganizer().getId() != null) {
      User organizer = userRepository.findById(changes.getOrganizer().getId())
          .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Organizador no encontrado"));
      existing.setOrganizer(organizer);
    }

    // Category (si llega explícita)
    if (changes.getCategory() != null) {
      if (changes.getCategory().getId() == null) {
        existing.setCategory(null);
      } else {
        Category category = categoryRepository.findById(changes.getCategory().getId())
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Categoría no encontrada"));
        existing.setCategory(category);
      }
    }

    if (!ValidationUtils.isBlank(changes.getTitle())) {
      existing.setTitle(changes.getTitle().trim());
    }
    if (changes.getDescription() != null) {
      existing.setDescription(changes.getDescription());
    }
    if (!ValidationUtils.isBlank(changes.getVenue())) {
      existing.setVenue(changes.getVenue().trim());
    }
    if (changes.getAddress() != null) {
      existing.setAddress(changes.getAddress());
    }
    if (!ValidationUtils.isBlank(changes.getCity())) {
      existing.setCity(changes.getCity().trim());
    }
    if (changes.getStartAt() != null) {
      existing.setStartAt(changes.getStartAt());
    }
    if (changes.getEndAt() != null) {
      existing.setEndAt(changes.getEndAt());
    }
    if (changes.getCapacity() != null) {
      existing.setCapacity(changes.getCapacity());
    }
    if (changes.getStatus() != null) {
      existing.setStatus(changes.getStatus());
    }

    validateEventBasics(existing);

    return eventRepository.save(existing);
  }

  public Event publish(Long id) {
    Event event = findById(id);
    enforceOwnerOrAdmin(event);
    event.setStatus(EventStatus.PUBLISHED);
    return eventRepository.save(event);
  }

  public Event cancel(Long id) {
    Event event = findById(id);
    enforceOwnerOrAdmin(event);
    event.setStatus(EventStatus.CANCELLED);
    return eventRepository.save(event);
  }

  public boolean delete(Long id) {
    Event existing = findById(id);
    enforceOwnerOrAdmin(existing);
    eventRepository.delete(existing);
    return true;
  }

  private void enforceOwnerOrAdmin(Event event) {
    if (event == null || event.getOrganizer() == null || event.getOrganizer().getId() == null) {
      throw new ApiException(HttpStatus.CONFLICT, "El evento no tiene organizador asignado");
    }
    if (SecurityUtils.hasRole("ADMIN")) return;

    Long current = SecurityUtils.currentUserId();
    if (current == null) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, "No autenticado");
    }
    if (!current.equals(event.getOrganizer().getId())) {
      throw new ApiException(HttpStatus.FORBIDDEN, "No eres el organizador de este evento");
    }
  }

  private void validateEventBasics(Event event) {
    if (ValidationUtils.isBlank(event.getTitle())) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "El título es obligatorio");
    }
    if (ValidationUtils.isBlank(event.getVenue())) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "El lugar (venue) es obligatorio");
    }
    if (ValidationUtils.isBlank(event.getCity())) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "La ciudad es obligatoria");
    }
    if (event.getStartAt() == null || event.getEndAt() == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "startAt y endAt son obligatorios");
    }
    LocalDateTime start = event.getStartAt();
    LocalDateTime end = event.getEndAt();
    if (!end.isAfter(start)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "endAt debe ser posterior a startAt");
    }
    if (event.getCapacity() == null) {
      event.setCapacity(1);
    }
    if (event.getCapacity() < 1) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "capacity debe ser mínimo 1");
    }
    if (event.getStatus() == null) {
      event.setStatus(EventStatus.DRAFT);
    }
  }
}
