package com.michaelsresort.notification.dto;

public class SendEmailRequest {
    private String to;
    private String subject;
    private String recipientName;
    private String body;
    private String type; // 'google_welcome', 'login_alert', 'booking_confirmation'

    public SendEmailRequest() {}

    public SendEmailRequest(String to, String subject, String recipientName, String body, String type) {
        this.to = to;
        this.subject = subject;
        this.recipientName = recipientName;
        this.body = body;
        this.type = type;
    }

    public String getTo() { return to; }
    public void setTo(String to) { this.to = to; }

    public String getSubject() { return subject; }
    public void setSubject(String subject) { this.subject = subject; }

    public String getRecipientName() { return recipientName; }
    public void setRecipientName(String recipientName) { this.recipientName = recipientName; }

    public String getBody() { return body; }
    public void setBody(String body) { this.body = body; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
}
