package com.michaelsresort.customer.dto;

import com.michaelsresort.customer.model.Customer;

public class CustomerDto {
    private String id;
    private String userId;
    private String name;
    private String phone;
    private String email;
    private String address;
    private Integer totalBookings;
    private Double totalSpent;
    private String lastBookingDate;
    private String status;

    public CustomerDto() {}

    public CustomerDto(Customer c) {
        this.id = c.getCustomerRef();
        this.userId = c.getUserId();
        this.name = c.getName();
        this.phone = c.getPhone();
        this.email = c.getEmail();
        this.address = c.getAddress();
        this.totalBookings = c.getTotalBookings();
        this.totalSpent = c.getTotalSpent();
        this.lastBookingDate = c.getLastBookingDate();
        this.status = c.getStatus();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getCustomerRef() { return id; }
    public void setCustomerRef(String ref) { this.id = ref; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public Integer getTotalBookings() { return totalBookings; }
    public void setTotalBookings(Integer totalBookings) { this.totalBookings = totalBookings; }

    public Double getTotalSpent() { return totalSpent; }
    public void setTotalSpent(Double totalSpent) { this.totalSpent = totalSpent; }

    public String getLastBookingDate() { return lastBookingDate; }
    public void setLastBookingDate(String lastBookingDate) { this.lastBookingDate = lastBookingDate; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
