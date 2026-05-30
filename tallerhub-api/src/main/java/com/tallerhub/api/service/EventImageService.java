package com.tallerhub.api.service;

import com.tallerhub.api.exception.ApiException;
import com.tallerhub.api.model.entity.Event;
import com.tallerhub.api.model.entity.EventImage;
import com.tallerhub.api.repository.EventImageRepository;
import com.tallerhub.api.repository.EventRepository;
import com.tallerhub.api.security.SecurityUtils;
import com.tallerhub.api.util.ValidationUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class EventImageService {

  @Autowired
  private EventImageRepository eventImageRepository;

  @Autowired
  private EventRepository eventRepository;

  public EventImage create(EventImage image) {
    if (image == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "La imagen es requerida");
    }
    if (image.getEvent() == null || image.getEvent().getId() == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "event.id es obligatorio");
    }
    if (ValidationUtils.isBlank(image.getUrl())) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "url es obligatorio");
    }

    Event event = eventRepository.findById(image.getEvent().getId())
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Evento no encontrado"));

    enforceOwnerOrAdmin(event);

    image.setEvent(event);
    image.setUrl(image.getUrl().trim());

    if (image.getSortOrder() == null || image.getSortOrder() < 0) {
      image.setSortOrder(0);
    }

    // Si llega como portada, quitamos portada a las demás
    if (image.isCover()) {
      unsetCoverForEvent(event.getId());
    }

    return eventImageRepository.save(image);
  }

  public List<EventImage> findByEventId(Long eventId) {
    if (eventId == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "eventId es requerido");
    }
    return eventImageRepository.findByEvent_IdOrderBySortOrderAsc(eventId);
  }

  public EventImage findById(Long id) {
    if (id == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "El id es requerido");
    }
    return eventImageRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Imagen no encontrada"));
  }

  public EventImage update(Long id, EventImage changes) {
    if (changes == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "El cuerpo de la petición es requerido");
    }

    EventImage existing = findById(id);

    enforceOwnerOrAdmin(existing.getEvent());

    if (changes.getEvent() != null && changes.getEvent().getId() != null) {
      // Solo ADMIN puede mover una imagen entre eventos
      if (!SecurityUtils.hasRole("ADMIN")) {
        throw new ApiException(HttpStatus.FORBIDDEN, "No puedes cambiar el evento de una imagen");
      }
      Event event = eventRepository.findById(changes.getEvent().getId())
          .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Evento no encontrado"));
      existing.setEvent(event);
    }

    if (!ValidationUtils.isBlank(changes.getUrl())) {
      existing.setUrl(changes.getUrl().trim());
    }
    if (changes.getAltText() != null) {
      existing.setAltText(changes.getAltText());
    }
    if (changes.getSortOrder() != null) {
      if (changes.getSortOrder() < 0) {
        throw new ApiException(HttpStatus.BAD_REQUEST, "sortOrder no puede ser negativo");
      }
      existing.setSortOrder(changes.getSortOrder());
    }

    // Manejo de portada
    if (changes.isCover() && !existing.isCover()) {
      unsetCoverForEvent(existing.getEvent().getId());
      existing.setCover(true);
    }

    return eventImageRepository.save(existing);
  }

  public EventImage setCover(Long id) {
    EventImage image = findById(id);

    enforceOwnerOrAdmin(image.getEvent());

    unsetCoverForEvent(image.getEvent().getId());
    image.setCover(true);
    return eventImageRepository.save(image);
  }

  public boolean delete(Long id) {
    EventImage image = findById(id);

    enforceOwnerOrAdmin(image.getEvent());

    eventImageRepository.delete(image);
    return true;
  }

  private void enforceOwnerOrAdmin(Event event) {
    if (event == null || event.getOrganizer() == null || event.getOrganizer().getId() == null) {
      throw new ApiException(HttpStatus.CONFLICT, "El evento no tiene organizador");
    }
    if (SecurityUtils.hasRole("ADMIN")) return;
    Long current = SecurityUtils.currentUserId();
    if (current == null) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, "No autenticado");
    }
    if (!current.equals(event.getOrganizer().getId())) {
      throw new ApiException(HttpStatus.FORBIDDEN, "No eres el organizador del evento");
    }
  }

  private void unsetCoverForEvent(Long eventId) {
    List<EventImage> images = eventImageRepository.findByEvent_IdOrderBySortOrderAsc(eventId);
    for (EventImage img : images) {
      if (img.isCover()) {
        img.setCover(false);
        eventImageRepository.save(img);
      }
    }
  }
}
