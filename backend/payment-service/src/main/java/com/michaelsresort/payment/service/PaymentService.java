package com.michaelsresort.payment.service;

import com.michaelsresort.payment.dto.*;
import com.michaelsresort.payment.model.Payment;
import com.michaelsresort.payment.model.Receipt;
import com.michaelsresort.payment.repository.PaymentRepository;
import com.michaelsresort.payment.repository.ReceiptRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final ReceiptRepository receiptRepository;

    public PaymentService(PaymentRepository paymentRepository, ReceiptRepository receiptRepository) {
        this.paymentRepository = paymentRepository;
        this.receiptRepository = receiptRepository;
    }

    @PostConstruct
    public void seedInitialPayments() {
        // Purge legacy demo payments and receipts so only real user transactions exist
        List<String> demoBookingRefs = List.of("MPR-2026-0814", "MPR-2026-0815", "MPR-2026-0816");
        paymentRepository.findAll().forEach(p -> {
            if (p.getBookingRef() != null && (demoBookingRefs.contains(p.getBookingRef()) || "PAY-2026-001".equals(p.getPaymentRef()) || "PAY-2026-002".equals(p.getPaymentRef()))) {
                paymentRepository.delete(p);
            }
        });
        receiptRepository.findAll().forEach(r -> {
            if (r.getBookingRef() != null && (demoBookingRefs.contains(r.getBookingRef()) || "RCP-2026-0814".equals(r.getReceiptRef()) || "RCP-2026-0815".equals(r.getReceiptRef()))) {
                receiptRepository.delete(r);
            }
        });
    }

    @Transactional
    public void purgeAllPayments() {
        paymentRepository.deleteAll();
        receiptRepository.deleteAll();
    }

    @Transactional
    public boolean deletePayment(String paymentRef) {
        return paymentRepository.findByPaymentRef(paymentRef).map(p -> {
            paymentRepository.delete(p);
            return true;
        }).orElse(false);
    }

    @Transactional
    public void deletePaymentsByBooking(String bookingRef) {
        paymentRepository.findByBookingRef(bookingRef).forEach(paymentRepository::delete);
        receiptRepository.findByBookingRef(bookingRef).ifPresent(receiptRepository::delete);
    }

    public List<PaymentDto> getAllPayments(String search, String status) {
        return paymentRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(p -> {
                    if (status != null && !status.isBlank() && !"all".equalsIgnoreCase(status)) {
                        if (!status.equalsIgnoreCase(p.getStatus())) return false;
                    }
                    if (search != null && !search.isBlank()) {
                        String s = search.toLowerCase().trim();
                        boolean match = (p.getPaymentRef() != null && p.getPaymentRef().toLowerCase().contains(s)) ||
                                        (p.getBookingRef() != null && p.getBookingRef().toLowerCase().contains(s)) ||
                                        (p.getCustomerName() != null && p.getCustomerName().toLowerCase().contains(s)) ||
                                        (p.getTransactionReference() != null && p.getTransactionReference().toLowerCase().contains(s));
                        if (!match) return false;
                    }
                    return true;
                })
                .map(PaymentDto::new)
                .collect(Collectors.toList());
    }

    public List<PaymentDto> getPaymentsByBooking(String bookingRef) {
        return paymentRepository.findByBookingRef(bookingRef).stream()
                .map(PaymentDto::new)
                .collect(Collectors.toList());
    }

    public List<ReceiptDto> getAllReceipts() {
        return receiptRepository.findAllByOrderByIssuedAtDesc().stream()
                .map(ReceiptDto::new)
                .collect(Collectors.toList());
    }

    public Optional<ReceiptDto> getReceiptByBookingRef(String bookingRef) {
        return receiptRepository.findByBookingRef(bookingRef).map(ReceiptDto::new);
    }

    public Optional<ReceiptDto> getReceiptByReceiptRef(String receiptRef) {
        return receiptRepository.findByReceiptRef(receiptRef).map(ReceiptDto::new);
    }

    @Transactional
    public ReceiptDto processPayment(ProcessPaymentRequest req) {
        long seq = paymentRepository.count() + 1;
        String payRef = String.format("PAY-2026-%03d", seq);
        while (paymentRepository.findByPaymentRef(payRef).isPresent()) {
            seq++;
            payRef = String.format("PAY-2026-%03d", seq);
        }

        boolean isFull = "full".equalsIgnoreCase(req.getPaymentType());
        boolean isBalanceCollection = "balance_collection".equalsIgnoreCase(req.getPaymentType());
        String txnRef = req.getTransactionReference() != null ? req.getTransactionReference().trim() : "";
        if (!isBalanceCollection && !txnRef.isBlank()
                && !txnRef.toUpperCase().startsWith("CASH-")
                && !txnRef.toUpperCase().startsWith("GC-")
                && paymentRepository.existsByTransactionReferenceIgnoreCaseAndStatusNot(txnRef, "Refunded")) {
            throw new IllegalArgumentException("Duplicate GCash reference number: already used on another payment.");
        }
        double total = 5500.0;
        double paid;
        if (isBalanceCollection) {
            double reqAmt = req.getAmount() != null ? req.getAmount() : 0.0;
            paid = Math.max(0.0, Math.min(total, reqAmt));
        } else {
            paid = isFull ? 5500.0 : 1500.0;
        }
        double balance = isFull ? 0.0 : Math.max(0.0, total - paid);
        String status = balance <= 0 ? "Paid" : "Pending Balance";

        Payment payment = new Payment();
        payment.setPaymentRef(payRef);
        payment.setBookingRef(req.getBookingRef());
        payment.setCustomerName(req.getCustomerName());
        payment.setAmount(paid);
        payment.setPaymentType(req.getPaymentType());
        payment.setPaymentMethod(req.getPaymentMethod());
        payment.setTransactionReference(req.getTransactionReference());
        payment.setStatus(status);
        payment.setCreatedAt(LocalDateTime.now());
        paymentRepository.save(payment);

        // Generate / Update Receipt
        String rcpRef = "RCP-" + req.getBookingRef().replace("MPR-", "");
        Receipt receipt = receiptRepository.findByBookingRef(req.getBookingRef()).orElseGet(Receipt::new);
        receipt.setReceiptRef(rcpRef);
        receipt.setBookingRef(req.getBookingRef());
        receipt.setCustomerName(req.getCustomerName());
        receipt.setEmail(req.getEmail());
        receipt.setPhone(req.getPhone());
        receipt.setReservationDate(req.getReservationDate());
        receipt.setSessionHours("8:00 AM – 8:00 PM (12 Hours)");
        receipt.setTotalAmount(total);
        receipt.setAmountPaid(paid);
        receipt.setBalance(balance);
        receipt.setPaymentMethod(req.getPaymentMethod());
        receipt.setQrVerificationHash(generateQrHash(req.getBookingRef(), req.getCustomerName(), paid));
        receipt.setIssuedAt(LocalDateTime.now());

        Receipt savedReceipt = receiptRepository.save(receipt);
        return new ReceiptDto(savedReceipt);
    }

    @Transactional
    public ReceiptDto collectBalance(String bookingRef, Double balanceAmount, String method) {
        Receipt receipt = receiptRepository.findByBookingRef(bookingRef)
                .orElseThrow(() -> new IllegalArgumentException("Receipt not found for booking: " + bookingRef));

        long seq = paymentRepository.count() + 1;
        String payRef = String.format("PAY-2026-%03d", seq);
        while (paymentRepository.findByPaymentRef(payRef).isPresent()) {
            seq++;
            payRef = String.format("PAY-2026-%03d", seq);
        }

        double amount = (balanceAmount != null && balanceAmount > 0) ? balanceAmount : receipt.getBalance();

        Payment payment = new Payment();
        payment.setPaymentRef(payRef);
        payment.setBookingRef(bookingRef);
        payment.setCustomerName(receipt.getCustomerName());
        payment.setAmount(amount);
        payment.setPaymentType("balance_collection");
        payment.setPaymentMethod(method != null ? method : "Cash");
        payment.setStatus("Paid");
        payment.setCreatedAt(LocalDateTime.now());
        paymentRepository.save(payment);

        receipt.setAmountPaid(receipt.getTotalAmount());
        receipt.setBalance(0.0);
        receipt.setPaymentMethod(receipt.getPaymentMethod() + " + " + payment.getPaymentMethod());
        receipt.setQrVerificationHash(generateQrHash(bookingRef, receipt.getCustomerName(), receipt.getTotalAmount()));
        receipt.setIssuedAt(LocalDateTime.now());

        return new ReceiptDto(receiptRepository.save(receipt));
    }

    private String generateQrHash(String bookingRef, String customerName, Double amount) {
        try {
            String raw = bookingRef + "|" + customerName + "|" + amount + "|MICHAELS_RESORT_VERIFIED";
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(raw.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(hash);
        } catch (Exception e) {
            return "VERIFIED-" + bookingRef;
        }
    }
}
