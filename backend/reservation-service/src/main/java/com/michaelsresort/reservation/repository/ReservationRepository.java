package com.michaelsresort.reservation.repository;

import com.michaelsresort.reservation.model.Reservation;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {
    Optional<Reservation> findByBookingRef(String bookingRef);

    // Double-booking check: exactly 1 booking per date if not Cancelled
    Optional<Reservation> findByReservationDateAndStatusNot(LocalDate reservationDate, String status);

    boolean existsByReservationDateAndStatusNot(LocalDate reservationDate, String status);

    boolean existsByReservationDateAndStatusNotAndIdNot(LocalDate reservationDate, String status, Long id);

    List<Reservation> findByReservationDateBetweenAndStatusNot(LocalDate startDate, LocalDate endDate, String status);

    List<Reservation> findByUserIdOrderByReservationDateDesc(String userId);

    List<Reservation> findAllByOrderByReservationDateDesc();
}
