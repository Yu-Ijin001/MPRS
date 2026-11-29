package com.michaelsresort.payment.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "receipts")
public class Receipt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "receipt_ref", unique = true, nullable = false)
    private String receiptRef; // e.g. RCP-2026-0814

    @Column(name = "booking_ref", nullable = false)
    private String bookingRef;

    @Column(name = "customer_name", nullable = false)
    private String customerName;

    @Column(nullable = false)
    private String email;

    @Column(nullable = false)
    private String phone;

    @Column(name = "reservation_date", nullable = false)
    private String reservationDate;

    @Column(name = "session_hours", nullable = false)
    private String sessionHours = "8:00 AM – 8:00 PM (12 Hours)";

    @Column(name = "total_amount", nullable = false)
    private Double totalAmount = 5500.0;

    @Column(name = "amount_paid", nullable = false)
    private Double amountPaid;

    @Column(name = "balance", nullable = false)
    private Double balance;

    @Column(name = "payment_method", nullable = false)
    private String paymentMethod;

    @Column(name = "qr_verification_hash", nullable = false, length = 500)
    private String qrVerificationHash;

    @Column(name = "issued_at", nullable = false)
    private LocalDateTime issuedAt = LocalDateTime.now();

    public Receipt() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getReceiptRef() { return receiptRef; }
    public void setReceiptRef(String receiptRef) { this.receiptRef = receiptRef; }

    public String getBookingRef() { return bookingRef; }
    public void setBookingRef(String bookingRef) { this.bookingRef = bookingRef; }

    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getReservationDate() { return reservationDate; }
    public void setReservationDate(String reservationDate) { this.reservationDate = reservationDate; }

    public String getSessionHours() { return sessionHours; }
    public void setSessionHours(String sessionHours) { this.sessionHours = sessionHours; }

    public Double getTotalAmount() { return totalAmount; }
    public void setTotalAmount(Double totalAmount) { this.totalAmount = totalAmount; }

    public Double getAmountPaid() { return amountPaid; }
    public void setAmountPaid(Double amountPaid) { this.amountPaid = amountPaid; }

    public Double getBalance() { return balance; }
    public void setBalance(Double balance) { this.balance = balance; }

    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }

    public String getQrVerificationHash() { return qrVerificationHash; }
    public void setQrVerificationHash(String qrVerificationHash) { this.qrVerificationHash = qrVerificationHash; }

    public LocalDateTime getIssuedAt() { return issuedAt; }
    public void setIssuedAt(LocalDateTime issuedAt) { this.issuedAt = issuedAt; }
}
