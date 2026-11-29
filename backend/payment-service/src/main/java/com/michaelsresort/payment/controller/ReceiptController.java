package com.michaelsresort.payment.controller;

import com.michaelsresort.payment.dto.ReceiptDto;
import com.michaelsresort.payment.service.PaymentService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/receipts")
public class ReceiptController {

    private final PaymentService paymentService;

    public ReceiptController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @GetMapping
    public ResponseEntity<List<ReceiptDto>> getAllReceipts() {
        return ResponseEntity.ok(paymentService.getAllReceipts());
    }

    @GetMapping("/{bookingRef}")
    public ResponseEntity<ReceiptDto> getReceiptByBooking(@PathVariable("bookingRef") String bookingRef) {
        return paymentService.getReceiptByBookingRef(bookingRef)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
