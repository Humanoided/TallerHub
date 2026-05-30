package com.tallerhub.api.repository;

import com.tallerhub.api.model.entity.EventImage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EventImageRepository extends JpaRepository<EventImage, Long> {
  List<EventImage> findByEvent_IdOrderBySortOrderAsc(Long eventId);
}
