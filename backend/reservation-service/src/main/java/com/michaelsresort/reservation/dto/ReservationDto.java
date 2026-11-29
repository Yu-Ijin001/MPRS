package com.michaelsresort.reservation.dto;

import com.michaelsresort.reservation.model.Reservation;

import java.time.format.DateTimeFormatter;

public class ReservationDto {
    private String id; // bookingRef e.g. MPR-2026-0814
    private String userId;
    private String customerName;
    private String email;
    private String phone;
    private String date; // YYYY-MM-DD
    private String sessionHours;
    private Integer guestCount;
    private Double totalAmount;
    private Double amountPaid;
    private Double balance;
    private String paymentType;
    private String paymentMethod;
    private String status;
    private String paymentStatus;
    private String specialRequests;
    private String cancellationReason;
    private String createdAt;

    public ReservationDto() {}

    public ReservationDto(Reservation res) {
        this.id = res.getBookingRef();
        this.userId = res.getUserId();
        this.customerName = res.getCustomerName();
        this.email = res.getEmail();
        this.phone = res.getPhone();
        this.date = res.getReservationDate().toString();
        this.sessionHours = res.getSessionHours();
        this.guestCount = res.getGuestCount();
        this.totalAmount = res.getTotalAmount();
        this.amountPaid = res.getAmountPaid();
        this.balance = res.getBalance();
        this.paymentType = res.getPaymentType();
        this.paymentMethod = res.getPaymentMethod();
        this.status = res.getStatus();
        this.paymentStatus = res.getPaymentStatus();
        this.specialRequests = res.getSpecialRequests();
        this.cancellationReason = res.getCancellationReason();
        if (res.getCreatedAt() != null) {
            this.createdAt = res.getCreatedAt().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));
        }
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }

    public String getSessionHours() { return sessionHours; }
    public void setSessionHours(String sessionHours) { this.sessionHours = sessionHours; }

    public Integer getGuestCount() { return guestCount; }
    public void setGuestCount(Integer guestCount) { this.guestCount = guestCount; }

    public Double getTotalAmount() { return totalAmount; }
    public void setTotalAmount(Double totalAmount) { this.totalAmount = totalAmount; }

    public Double getAmountPaid() { return amountPaid; }
    public void setAmountPaid(Double amountPaid) { this.amountPaid = amountPaid; }

    public Double getBalance() { return balance; }
    public void setBalance(Double balance) { this.balance = balance; }

    public String getPaymentType() { return paymentType; }
    public void setPaymentType(String paymentType) { this.paymentType = paymentType; }

    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getPaymentStatus() { return paymentStatus; }
    public void setPaymentStatus(String paymentStatus) { this.paymentStatus = paymentStatus; }

    public String getSpecialRequests() { return specialRequests; }
    public void setSpecialRequests(String specialRequests) { this.specialRequests = specialRequests; }

    public String getCancellationReason() { return cancellationReason; }
    public void setCancellationReason(String cancellationReason) { this.cancellationReason = cancellationReason; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}
