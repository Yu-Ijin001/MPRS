package com.michaelsresort.reservation.controller;

import com.michaelsresort.reservation.dto.*;
import com.michaelsresort.reservation.service.ReservationService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/reservations")
public class ReservationController {

    private final ReservationService reservationService;

    public ReservationController(ReservationService reservationService) {
        this.reservationService = reservationService;
    }

    @GetMapping
    public ResponseEntity<List<ReservationDto>> getAllReservations(
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "status", required = false) String status) {
        return ResponseEntity.ok(reservationService.getAllReservations(search, status));
    }

    @DeleteMapping
    public ResponseEntity<?> purgeAllReservations() {
        reservationService.purgeAllReservations();
        return ResponseEntity.ok(Map.of("success", true, "message", "All reservations purged successfully."));
    }

    @DeleteMapping("/{bookingRef}")
    public ResponseEntity<?> deleteReservation(@PathVariable("bookingRef") String bookingRef) {
        boolean deleted = reservationService.deleteReservation(bookingRef);
        return deleted 
                ? ResponseEntity.ok(Map.of("success", true, "message", "Reservation deleted successfully.")) 
                : ResponseEntity.notFound().build();
    }

    @GetMapping("/my")
    public ResponseEntity<List<ReservationDto>> getMyReservations(@RequestParam("userId") String userId) {
        return ResponseEntity.ok(reservationService.getMyReservations(userId));
    }

    @GetMapping("/{bookingRef}")
    public ResponseEntity<ReservationDto> getByRef(@PathVariable("bookingRef") String bookingRef) {
        return reservationService.getByBookingRef(bookingRef)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/check-date")
    public ResponseEntity<Map<String, Object>> checkDate(
            @RequestParam("date") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        boolean available = reservationService.isDateAvailable(date);
        return ResponseEntity.ok(Map.of("date", date.toString(), "available", available));
    }

    @GetMapping("/availability")
    public ResponseEntity<List<DateAvailabilityDto>> getAvailability(
            @RequestParam(value = "month", required = false) String month) {
        return ResponseEntity.ok(reservationService.getAvailabilityForMonth(month));
    }

    @PostMapping
    public ResponseEntity<?> createReservation(@RequestBody CreateReservationRequest req) {
        try {
            ReservationDto created = reservationService.createReservation(req);
            return ResponseEntity.status(HttpStatus.CREATED).body(created);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/{bookingRef}/reschedule")
    public ResponseEntity<?> reschedule(
            @PathVariable("bookingRef") String bookingRef,
            @RequestBody RescheduleRequest req) {
        try {
            return ResponseEntity.ok(reservationService.reschedule(bookingRef, req));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/{bookingRef}/cancel")
    public ResponseEntity<?> cancel(
            @PathVariable("bookingRef") String bookingRef,
            @RequestBody CancelRequest req) {
        return ResponseEntity.ok(reservationService.cancel(bookingRef, req));
    }

    @PutMapping("/{bookingRef}/status")
    public ResponseEntity<?> updateStatus(
            @PathVariable("bookingRef") String bookingRef,
            @RequestBody Map<String, String> body) {
        String status = body.get("status");
        String paymentStatus = body.get("paymentStatus");
        return ResponseEntity.ok(reservationService.updateStatus(bookingRef, status, paymentStatus));
    }
}
