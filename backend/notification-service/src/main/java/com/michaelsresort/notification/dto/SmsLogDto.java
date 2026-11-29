package com.michaelsresort.notification.dto;

import com.michaelsresort.notification.model.SmsLog;
import java.time.format.DateTimeFormatter;

public class SmsLogDto {
    private String id;
    private String type;
    private String recipient;
    private String phone;
    private String channel;
    private String message;
    private String status;
    private String timestamp;

    public SmsLogDto() {}

    public SmsLogDto(SmsLog log) {
        this.id = log.getSmsRef();
        this.type = log.getType();
        this.recipient = log.getRecipient();
        this.phone = log.getPhone();
        this.channel = log.getChannel();
        this.message = log.getMessage();
        this.status = log.getStatus();
        if (log.getCreatedAt() != null) {
            this.timestamp = log.getCreatedAt().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));
        }
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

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

    public String getTimestamp() { return timestamp; }
    public void setTimestamp(String timestamp) { this.timestamp = timestamp; }
}
