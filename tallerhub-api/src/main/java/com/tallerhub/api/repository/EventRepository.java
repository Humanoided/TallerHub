package com.tallerhub.api.repository;

import com.tallerhub.api.model.entity.Event;
import com.tallerhub.api.model.enums.EventStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EventRepository extends JpaRepository<Event, Long> {
  List<Event> findByStatus(EventStatus status);
  List<Event> findByOrganizer_Id(Long organizerId);
}
