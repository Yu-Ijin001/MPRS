package com.michaelsresort.reservation.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.michaelsresort.reservation.dto.CancelRequest;
import com.michaelsresort.reservation.dto.CreateReservationRequest;
import com.michaelsresort.reservation.dto.DateAvailabilityDto;
import com.michaelsresort.reservation.dto.RescheduleRequest;
import com.michaelsresort.reservation.dto.ReservationDto;
import com.michaelsresort.reservation.model.Reservation;
import com.michaelsresort.reservation.repository.ReservationRepository;

import jakarta.annotation.PostConstruct;

@Service
public class ReservationService {

    private final ReservationRepository reservationRepository;

    public ReservationService(ReservationRepository reservationRepository) {
        this.reservationRepository = reservationRepository;
    }

    @PostConstruct
    public void seedInitialBookings() {
        // Purge legacy demo reservations so only real user bookings exist
        List<String> demoBookingRefs = List.of("MPR-2026-0814", "MPR-2026-0815", "MPR-2026-0816");
        reservationRepository.findAll().forEach(r -> {
            if (r.getBookingRef() != null && demoBookingRefs.contains(r.getBookingRef())) {
                reservationRepository.delete(r);
            }
        });
    }

    @Transactional
    public void purgeAllReservations() {
        reservationRepository.deleteAll();
    }

    public List<ReservationDto> getAllReservations(String search, String status) {
        return reservationRepository.findAllByOrderByReservationDateDesc().stream()
                .filter(r -> {
                    if (status != null && !status.isBlank() && !"all".equalsIgnoreCase(status)) {
                        if (!status.equalsIgnoreCase(r.getStatus())) return false;
                    }
                    if (search != null && !search.isBlank()) {
                        String s = search.toLowerCase().trim();
                        boolean match = (r.getBookingRef() != null && r.getBookingRef().toLowerCase().contains(s)) ||
                                        (r.getCustomerName() != null && r.getCustomerName().toLowerCase().contains(s)) ||
                                        (r.getPhone() != null && r.getPhone().contains(s)) ||
                                        (r.getEmail() != null && r.getEmail().toLowerCase().contains(s));
                        if (!match) return false;
                    }
                    return true;
                })
                .map(ReservationDto::new)
                .collect(Collectors.toList());
    }

    @Transactional
    public boolean deleteReservation(String bookingRef) {
        return reservationRepository.findByBookingRef(bookingRef)
                .map(r -> {
                    reservationRepository.delete(r);
                    return true;
                }).orElse(false);
    }

    public List<ReservationDto> getMyReservations(String userId) {
        return reservationRepository.findByUserIdOrderByReservationDateDesc(userId).stream()
                .map(ReservationDto::new)
                .collect(Collectors.toList());
    }

    public Optional<ReservationDto> getByBookingRef(String bookingRef) {
        return reservationRepository.findByBookingRef(bookingRef).map(ReservationDto::new);
    }

    public boolean isDateAvailable(LocalDate date) {
        return !reservationRepository.existsByReservationDateAndStatusNot(date, "Cancelled");
    }

    public List<DateAvailabilityDto> getAvailabilityForMonth(String monthStr) {
        YearMonth ym = (monthStr != null && !monthStr.isBlank()) 
                ? YearMonth.parse(monthStr) 
                : YearMonth.now();

        LocalDate start = ym.atDay(1);
        LocalDate end = ym.atEndOfMonth();

        List<Reservation> booked = reservationRepository.findByReservationDateBetweenAndStatusNot(start, end, "Cancelled");
        Map<LocalDate, Reservation> bookedMap = booked.stream()
                .collect(Collectors.toMap(Reservation::getReservationDate, r -> r, (r1, r2) -> r1));

        List<DateAvailabilityDto> result = new ArrayList<>();
        for (LocalDate d = start; !d.isAfter(end); d = d.plusDays(1)) {
            Reservation r = bookedMap.get(d);
            if (r != null) {
                result.add(new DateAvailabilityDto(d, false, r.getBookingRef(), r.getCustomerName()));
            } else {
                result.add(new DateAvailabilityDto(d, true, null, null));
            }
        }
        return result;
    }

    @Transactional
    public ReservationDto createReservation(CreateReservationRequest req) {
        LocalDate date = req.getDate();
        if (!isDateAvailable(date)) {
            throw new IllegalArgumentException("The selected date " + date + " is already booked.");
        }

        String bookingRef = req.getBookingRef();
        if (bookingRef == null || bookingRef.isBlank()) {
            long seq = reservationRepository.count() + 1;
            bookingRef = String.format("MPR-%d-%04d", date.getYear(), seq % 10000);
            while (reservationRepository.findByBookingRef(bookingRef).isPresent()) {
                seq++;
                bookingRef = String.format("MPR-%d-%04d", date.getYear(), seq % 10000);
            }
        }

        boolean isFull = "full".equalsIgnoreCase(req.getPaymentType());
        double total = 5500.0;
        double paid = isFull ? 5500.0 : 1500.0;
        double balance = isFull ? 0.0 : 4000.0;
        String payStatus = isFull ? "Paid" : "Pending Balance";
        String initialStatus = (req.getStatus() != null && !req.getStatus().isBlank())
                ? req.getStatus().trim()
                : "Pending";

        Reservation res = new Reservation();
        res.setBookingRef(bookingRef);
        res.setUserId(req.getUserId() != null && !req.getUserId().isBlank() ? req.getUserId() : "USR-GUEST");
        res.setCustomerName(req.getCustomerName());
        res.setEmail(req.getEmail());
        res.setPhone(req.getPhone());
        res.setReservationDate(date);
        res.setSessionHours("8:00 AM – 8:00 PM");
        res.setGuestCount(req.getGuestCount() != null ? Math.min(30, Math.max(1, req.getGuestCount())) : 15);
        res.setTotalAmount(total);
        res.setAmountPaid(paid);
        res.setBalance(balance);
        res.setPaymentType(isFull ? "full" : "downpayment");
        res.setPaymentMethod(req.getPaymentMethod() != null ? req.getPaymentMethod() : "GCash");
        res.setStatus(initialStatus);
        res.setPaymentStatus(payStatus);
        res.setSpecialRequests(req.getSpecialRequests());
        res.setCreatedAt(LocalDateTime.now());

        Reservation saved = reservationRepository.save(res);
        return new ReservationDto(saved);
    }

    @Transactional
    public ReservationDto reschedule(String bookingRef, RescheduleRequest req) {
        Reservation res = reservationRepository.findByBookingRef(bookingRef)
                .orElseThrow(() -> new NoSuchElementException("Reservation not found: " + bookingRef));

        LocalDate newDate = req.getNewDate();
        if (reservationRepository.existsByReservationDateAndStatusNotAndIdNot(newDate, "Cancelled", res.getId())) {
            throw new IllegalArgumentException("The new date " + newDate + " is already booked.");
        }

        res.setReservationDate(newDate);
        res.setUpdatedAt(LocalDateTime.now());
        return new ReservationDto(reservationRepository.save(res));
    }

    @Transactional
    public ReservationDto cancel(String bookingRef, CancelRequest req) {
        Reservation res = reservationRepository.findByBookingRef(bookingRef)
                .orElseThrow(() -> new NoSuchElementException("Reservation not found: " + bookingRef));

        res.setStatus("Cancelled");
        res.setPaymentStatus("Refunded");
        res.setCancellationReason(req.getReason());
        res.setUpdatedAt(LocalDateTime.now());
        return new ReservationDto(reservationRepository.save(res));
    }

    @Transactional
    public ReservationDto updateStatus(String bookingRef, String newStatus, String newPaymentStatus) {
        Reservation res = reservationRepository.findByBookingRef(bookingRef)
                .orElseThrow(() -> new NoSuchElementException("Reservation not found: " + bookingRef));

        if (newStatus != null && !newStatus.isBlank()) res.setStatus(newStatus);
        if (newPaymentStatus != null && !newPaymentStatus.isBlank()) {
            res.setPaymentStatus(newPaymentStatus);
            if ("Paid".equalsIgnoreCase(newPaymentStatus)) {
                res.setAmountPaid(res.getTotalAmount());
                res.setBalance(0.0);
            }
        }
        res.setUpdatedAt(LocalDateTime.now());
        return new ReservationDto(reservationRepository.save(res));
    }
}
