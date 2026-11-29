package com.michaelsresort.reservation.dto;

import java.time.LocalDate;

public class RescheduleRequest {
    private LocalDate newDate;

    public RescheduleRequest() {}
    public RescheduleRequest(LocalDate newDate) { this.newDate = newDate; }

    public LocalDate getNewDate() { return newDate; }
    public void setNewDate(LocalDate newDate) { this.newDate = newDate; }
}
