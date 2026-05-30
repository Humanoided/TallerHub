package com.tallerhub.api.repository;

import com.tallerhub.api.model.entity.Reservation;
import com.tallerhub.api.model.enums.ReservationStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

  boolean existsByEvent_IdAndUser_Id(Long eventId, Long userId);

  Optional<Reservation> findByEvent_IdAndUser_Id(Long eventId, Long userId);

  long countByEvent_IdAndStatus(Long eventId, ReservationStatus status);

  long countByEvent_IdAndStatusIn(Long eventId, Collection<ReservationStatus> statuses);

  List<Reservation> findByUser_Id(Long userId);

  List<Reservation> findByEvent_Id(Long eventId);

  /**
   * Reservas de eventos cuyo organizador coincide.
   * Útil para el panel del ORGANIZER: ver asistentes/reservas de todos sus eventos.
   */
  List<Reservation> findByEvent_Organizer_Id(Long organizerId);

  Optional<Reservation> findByQrToken(String qrToken);
}
