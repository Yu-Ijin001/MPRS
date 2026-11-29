package com.michaelsresort.reservation.dto;

import java.time.LocalDate;

public class DateAvailabilityDto {
    private LocalDate date;
    private boolean available;
    private String bookingRef;
    private String customerName;

    public DateAvailabilityDto() {}

    public DateAvailabilityDto(LocalDate date, boolean available, String bookingRef, String customerName) {
        this.date = date;
        this.available = available;
        this.bookingRef = bookingRef;
        this.customerName = customerName;
    }

    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }

    public boolean isAvailable() { return available; }
    public void setAvailable(boolean available) { this.available = available; }

    public String getBookingRef() { return bookingRef; }
    public void setBookingRef(String bookingRef) { this.bookingRef = bookingRef; }

    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }
}
