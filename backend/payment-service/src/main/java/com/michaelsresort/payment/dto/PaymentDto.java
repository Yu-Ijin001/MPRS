package com.michaelsresort.payment.dto;

import com.michaelsresort.payment.model.Payment;
import java.time.format.DateTimeFormatter;

public class PaymentDto {
    private String id;
    private String bookingRef;
    private String customerName;
    private Double amount;
    private String paymentType;
    private String paymentMethod;
    private String transactionReference;
    private String status;
    private String createdAt;

    public PaymentDto() {}

    public PaymentDto(Payment p) {
        this.id = p.getPaymentRef();
        this.bookingRef = p.getBookingRef();
        this.customerName = p.getCustomerName();
        this.amount = p.getAmount();
        this.paymentType = p.getPaymentType();
        this.paymentMethod = p.getPaymentMethod();
        this.transactionReference = p.getTransactionReference();
        this.status = p.getStatus();
        if (p.getCreatedAt() != null) {
            this.createdAt = p.getCreatedAt().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));
        }
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getBookingRef() { return bookingRef; }
    public void setBookingRef(String bookingRef) { this.bookingRef = bookingRef; }

    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }

    public Double getAmount() { return amount; }
    public void setAmount(Double amount) { this.amount = amount; }

    public String getPaymentType() { return paymentType; }
    public void setPaymentType(String paymentType) { this.paymentType = paymentType; }

    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }

    public String getTransactionReference() { return transactionReference; }
    public void setTransactionReference(String transactionReference) { this.transactionReference = transactionReference; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}
