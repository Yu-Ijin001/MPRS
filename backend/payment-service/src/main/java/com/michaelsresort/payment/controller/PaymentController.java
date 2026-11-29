package com.michaelsresort.payment.controller;

import com.michaelsresort.payment.dto.*;
import com.michaelsresort.payment.service.PaymentService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @GetMapping
    public ResponseEntity<List<PaymentDto>> getAllPayments(
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "status", required = false) String status) {
        return ResponseEntity.ok(paymentService.getAllPayments(search, status));
    }

    @GetMapping("/booking/{bookingRef}")
    public ResponseEntity<List<PaymentDto>> getPaymentsByBooking(@PathVariable("bookingRef") String bookingRef) {
        return ResponseEntity.ok(paymentService.getPaymentsByBooking(bookingRef));
    }

    @PostMapping("/process")
    public ResponseEntity<ReceiptDto> processPayment(@RequestBody ProcessPaymentRequest req) {
        ReceiptDto receipt = paymentService.processPayment(req);
        return ResponseEntity.status(HttpStatus.CREATED).body(receipt);
    }

    @PostMapping("/{bookingRef}/collect-balance")
    public ResponseEntity<ReceiptDto> collectBalance(
            @PathVariable("bookingRef") String bookingRef,
            @RequestBody(required = false) Map<String, Object> body) {
        Double amount = body != null && body.containsKey("amount") ? Double.valueOf(body.get("amount").toString()) : null;
        String method = body != null && body.containsKey("method") ? body.get("method").toString() : "Cash";
        return ResponseEntity.ok(paymentService.collectBalance(bookingRef, amount, method));
    }

    @DeleteMapping
    public ResponseEntity<?> purgeAllPayments() {
        paymentService.purgeAllPayments();
        return ResponseEntity.ok(Map.of("success", true, "message", "All payment records purged successfully."));
    }

    @DeleteMapping("/{paymentRef}")
    public ResponseEntity<?> deletePayment(@PathVariable("paymentRef") String paymentRef) {
        boolean ok = paymentService.deletePayment(paymentRef);
        return ok ? ResponseEntity.ok(Map.of("success", true, "message", "Payment record deleted successfully.")) : ResponseEntity.notFound().build();
    }

    @DeleteMapping("/booking/{bookingRef}")
    public ResponseEntity<?> deletePaymentsByBooking(@PathVariable("bookingRef") String bookingRef) {
        paymentService.deletePaymentsByBooking(bookingRef);
        return ResponseEntity.ok(Map.of("success", true, "message", "Payment records for booking deleted successfully."));
    }
}
