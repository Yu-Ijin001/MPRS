package com.michaelsresort.payment.dto;

import com.michaelsresort.payment.model.Receipt;
import java.time.format.DateTimeFormatter;

public class ReceiptDto {
    private String receiptRef;
    private String bookingRef;
    private String customerName;
    private String email;
    private String phone;
    private String reservationDate;
    private String sessionHours;
    private Double totalAmount;
    private Double amountPaid;
    private Double balance;
    private String paymentMethod;
    private String qrVerificationHash;
    private String issuedAt;

    public ReceiptDto() {}

    public ReceiptDto(Receipt r) {
        this.receiptRef = r.getReceiptRef();
        this.bookingRef = r.getBookingRef();
        this.customerName = r.getCustomerName();
        this.email = r.getEmail();
        this.phone = r.getPhone();
        this.reservationDate = r.getReservationDate();
        this.sessionHours = r.getSessionHours();
        this.totalAmount = r.getTotalAmount();
        this.amountPaid = r.getAmountPaid();
        this.balance = r.getBalance();
        this.paymentMethod = r.getPaymentMethod();
        this.qrVerificationHash = r.getQrVerificationHash();
        if (r.getIssuedAt() != null) {
            this.issuedAt = r.getIssuedAt().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));
        }
    }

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

    public String getIssuedAt() { return issuedAt; }
    public void setIssuedAt(String issuedAt) { this.issuedAt = issuedAt; }
}
