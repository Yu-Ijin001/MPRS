package com.michaelsresort.notification.dto;

import com.michaelsresort.notification.model.AdminAlert;
import java.time.format.DateTimeFormatter;

public class AdminAlertDto {
    private String id;
    private String title;
    private String message;
    private String type;
    private Boolean unread;
    private String time;

    public AdminAlertDto() {}

    public AdminAlertDto(AdminAlert alert) {
        this.id = alert.getAlertRef();
        this.title = alert.getTitle();
        this.message = alert.getMessage();
        this.type = alert.getType();
        this.unread = alert.getUnread();
        if (alert.getCreatedAt() != null) {
            this.time = alert.getCreatedAt().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));
        }
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public Boolean getUnread() { return unread; }
    public void setUnread(Boolean unread) { this.unread = unread; }

    public String getTime() { return time; }
    public void setTime(String time) { this.time = time; }
}
