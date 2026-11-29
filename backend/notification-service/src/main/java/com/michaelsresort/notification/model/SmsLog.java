package com.michaelsresort.notification.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "sms_logs")
public class SmsLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "sms_ref", unique = true, nullable = false)
    private String smsRef; // e.g. SMS-2026-482

    @Column(nullable = false)
    private String type; // 'Booking Confirmation', 'Rescheduling Notification', 'Cancellation Notification'

    @Column(nullable = false)
    private String recipient;

    @Column(nullable = false)
    private String phone;

    @Column(nullable = false)
    private String channel = "SMS Gateway";

    @Column(nullable = false, length = 1000)
    private String message;

    @Column(nullable = false)
    private String status = "Sent";

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public SmsLog() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getSmsRef() { return smsRef; }
    public void setSmsRef(String smsRef) { this.smsRef = smsRef; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getRecipient() { return recipient; }
    public void setRecipient(String recipient) { this.recipient = recipient; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getChannel() { return channel; }
    public void setChannel(String channel) { this.channel = channel; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
