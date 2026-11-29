package com.michaelsresort.operations.dto;

public class DashboardStatsDto {
    private int todayReservations;
    private int pendingRequests;
    private int confirmedBookings;
    private int totalCustomers;
    private double todayRevenue;
    private double totalRevenue;
    private int gcashPayments;
    private int cashPayments;

    public DashboardStatsDto() {}

    public int getTodayReservations() { return todayReservations; }
    public void setTodayReservations(int todayReservations) { this.todayReservations = todayReservations; }

    public int getPendingRequests() { return pendingRequests; }
    public void setPendingRequests(int pendingRequests) { this.pendingRequests = pendingRequests; }

    public int getConfirmedBookings() { return confirmedBookings; }
    public void setConfirmedBookings(int confirmedBookings) { this.confirmedBookings = confirmedBookings; }

    public int getTotalCustomers() { return totalCustomers; }
    public void setTotalCustomers(int totalCustomers) { this.totalCustomers = totalCustomers; }

    public double getTodayRevenue() { return todayRevenue; }
    public void setTodayRevenue(double todayRevenue) { this.todayRevenue = todayRevenue; }

    public double getTotalRevenue() { return totalRevenue; }
    public void setTotalRevenue(double totalRevenue) { this.totalRevenue = totalRevenue; }

    public int getGcashPayments() { return gcashPayments; }
    public void setGcashPayments(int gcashPayments) { this.gcashPayments = gcashPayments; }

    public int getCashPayments() { return cashPayments; }
    public void setCashPayments(int cashPayments) { this.cashPayments = cashPayments; }
}
