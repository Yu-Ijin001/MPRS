package com.michaelsresort.notification.dto;

public class SendSmsRequest {
    private String type; // 'Booking Confirmation', 'Cancellation Notification', etc.
    private String recipient;
    private String phone;
    private String channel; // 'SMS Gateway', 'Email', etc.
    private String message;
    private String provider; // 'TextBee', etc.
    private String deviceId; // Optional TextBee Device ID override
    private String apiKey; // Optional TextBee API key override from Admin UI
    private String senderId; // Optional sender label

    public SendSmsRequest() {}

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

    public String getProvider() { return provider; }
    public void setProvider(String provider) { this.provider = provider; }

    public String getDeviceId() { return deviceId; }
    public void setDeviceId(String deviceId) { this.deviceId = deviceId; }

    public String getApiKey() { return apiKey; }
    public void setApiKey(String apiKey) { this.apiKey = apiKey; }

    public String getSenderId() { return senderId; }
    public void setSenderId(String senderId) { this.senderId = senderId; }
}
