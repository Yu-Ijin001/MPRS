package com.michaelsresort.notification.dto;

public class SendOtpRequest {
    private String phone;
    private String recipient;
    private String channel; // 'SMS Gateway', 'Email', etc.

    public SendOtpRequest() {}

    public SendOtpRequest(String phone, String recipient, String channel) {
        this.phone = phone;
        this.recipient = recipient;
        this.channel = channel;
    }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getRecipient() { return recipient; }
    public void setRecipient(String recipient) { this.recipient = recipient; }

    public String getChannel() { return channel; }
    public void setChannel(String channel) { this.channel = channel; }
}
