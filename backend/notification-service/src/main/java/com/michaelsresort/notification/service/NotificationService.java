package com.michaelsresort.notification.service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.michaelsresort.notification.dto.AdminAlertDto;
import com.michaelsresort.notification.dto.SendOtpRequest;
import com.michaelsresort.notification.dto.SendSmsRequest;
import com.michaelsresort.notification.dto.SmsLogDto;
import com.michaelsresort.notification.dto.VerifyOtpRequest;
import com.michaelsresort.notification.model.AdminAlert;
import com.michaelsresort.notification.model.SmsLog;
import com.michaelsresort.notification.repository.AdminAlertRepository;
import com.michaelsresort.notification.repository.SmsLogRepository;

import jakarta.annotation.PostConstruct;

@Service
public class NotificationService {

    private final SmsLogRepository smsLogRepository;
    private final AdminAlertRepository adminAlertRepository;
    private final Map<String, OtpRecord> activeOtps = new ConcurrentHashMap<>();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(8))
            .build();

    @Value("${app.textbee.api-url:https://api.textbee.dev/api/v1/gateway/send-sms}")
    private String textBeeApiUrl;

    @Value("${app.textbee.api-key:}")
    private String textBeeApiKey;

    @Value("${app.textbee.device-id:}")
    private String textBeeDeviceId;

    @Value("${app.textbee.webhook-secret:}")
    private String textBeeWebhookSecret;

    @Value("${app.textbee.auto-reply-enabled:true}")
    private boolean textBeeAutoReplyEnabled;

    @Value("${app.textbee.enabled:true}")
    private boolean textBeeEnabled;

    private static class OtpRecord {
        final String code;
        final LocalDateTime expiresAt;
        int attempts = 0;

        OtpRecord(String code, LocalDateTime expiresAt) {
            this.code = code;
            this.expiresAt = expiresAt;
        }

        boolean isExpired() {
            return LocalDateTime.now().isAfter(expiresAt);
        }
    }

    public NotificationService(SmsLogRepository smsLogRepository, 
                               AdminAlertRepository adminAlertRepository) {
        this.smsLogRepository = smsLogRepository;
        this.adminAlertRepository = adminAlertRepository;
    }

    @PostConstruct
    public void seedInitialNotifications() {
        if (smsLogRepository.count() == 0) {
            SmsLog s1 = new SmsLog();
            s1.setSmsRef("SMS-2026-101");
            s1.setType("Booking Confirmation");
            s1.setRecipient("Maria Santos");
            s1.setPhone("0917-555-0192");
            s1.setChannel("SMS Gateway");
            s1.setMessage("MICHAEL'S RESORT: Reservation MPR-2026-0814 for 2026-10-10 (8AM-8PM) is CONFIRMED. Total: ₱5,500. Paid: ₱5,500. See you there!");
            s1.setStatus("Sent");
            s1.setCreatedAt(LocalDateTime.now().minusDays(5));
            smsLogRepository.save(s1);

            SmsLog s2 = new SmsLog();
            s2.setSmsRef("SMS-2026-102");
            s2.setType("Booking Confirmation");
            s2.setRecipient("Carlos Mendoza");
            s2.setPhone("0918-222-8374");
            s2.setChannel("SMS Gateway");
            s2.setMessage("MICHAEL'S RESORT: Reservation MPR-2026-0815 for 2026-10-17 (8AM-8PM) is received and CONFIRMED. Paid: ₱1,000. Balance: ₱4,500 due at check-in.");
            s2.setStatus("Sent");
            s2.setCreatedAt(LocalDateTime.now().minusDays(2));
            smsLogRepository.save(s2);

            SmsLog s3 = new SmsLog();
            s3.setSmsRef("SEC-2026-103");
            s3.setType("Security Login Alert");
            s3.setRecipient("Frances Claire");
            s3.setPhone("frances.claire@gmail.com");
            s3.setChannel("Email Notice");
            s3.setMessage("Security Notice: Verified sign-in to Michael's Private Resort Booking & Management System.");
            s3.setStatus("Sent");
            s3.setCreatedAt(LocalDateTime.now().minusHours(12));
            smsLogRepository.save(s3);
        }

        if (adminAlertRepository.count() == 0) {
            AdminAlert a1 = new AdminAlert();
            a1.setAlertRef("ALT-1001");
            a1.setTitle("New Reservation Submitted");
            a1.setMessage("Arlene Cruz submitted a reservation for 2026-10-24. Ref: MPR-2026-0816. Awaiting admin review.");
            a1.setType("booking");
            a1.setUnread(true);
            a1.setCreatedAt(LocalDateTime.now().minusHours(3));
            adminAlertRepository.save(a1);
        }
    }

    public List<SmsLogDto> getAllSmsLogs() {
        return smsLogRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(SmsLogDto::new)
                .collect(Collectors.toList());
    }

    public List<SmsLogDto> getSmsByPhone(String phone) {
        String cleanPhone = phone != null ? phone.trim() : "";
        return smsLogRepository.findByPhoneOrderByCreatedAtDesc(cleanPhone).stream()
                .map(SmsLogDto::new)
                .collect(Collectors.toList());
    }

    public boolean isValidPhone(String phone) {
        if (phone == null || phone.isBlank()) return false;
        String clean = phone.replaceAll("[^0-9+]", "");
        if (clean.startsWith("+")) {
            return clean.matches("^\\+[1-9]\\d{9,14}$");
        }
        return clean.matches("^(09|9|639)\\d{9}$");
    }

    private String escapeJson(String value) {
        if (value == null) return "";
        return value
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "");
    }

    public String formatPhoneForE164(String rawPhone) {
        if (rawPhone == null) return "";
        String digits = rawPhone.replaceAll("\\D", "");
        if (digits.startsWith("09") && digits.length() == 11) {
            return "+63" + digits.substring(1);
        }
        if (digits.startsWith("9") && digits.length() == 10) {
            return "+63" + digits;
        }
        if (digits.startsWith("63") && digits.length() >= 11) {
            return "+" + digits;
        }
        return rawPhone.trim();
    }

    /**
     * Dispatches live SMS through TextBee Cloud Gateway (https://api.textbee.dev/api/v1/gateway/send-sms)
     */
    private boolean dispatchViaTextBee(String phone, String message, String overrideDeviceId, String overrideApiKey) {
        if (!textBeeEnabled) {
            return false;
        }
        String apiKey = (overrideApiKey != null && !overrideApiKey.isBlank()) ? overrideApiKey.trim() : textBeeApiKey;
        String deviceId = (overrideDeviceId != null && !overrideDeviceId.isBlank()) ? overrideDeviceId.trim() : textBeeDeviceId;
        if (apiKey == null || apiKey.isBlank() || deviceId == null || deviceId.isBlank()) {
            return false;
        }
        String formattedRecipient = formatPhoneForE164(phone);
        if (formattedRecipient.isBlank()) return false;

        try {
            String jsonBody = String.format(
                    "{\"recipients\":[\"%s\"],\"message\":\"%s\",\"deviceId\":\"%s\"}",
                    escapeJson(formattedRecipient), escapeJson(message), escapeJson(deviceId)
            );
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(textBeeApiUrl))
                    .timeout(Duration.ofSeconds(10))
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .header("x-api-key", apiKey)
                    .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            return response.statusCode() >= 200 && response.statusCode() < 300;
        } catch (Exception e) {
            System.out.println("[TextBee SMS Gateway] Dispatch note: " + e.getMessage());
            return false;
        }
    }

    @Transactional
    public SmsLogDto sendSms(SendSmsRequest req) {
        long count = smsLogRepository.count() + 1;
        String ref = String.format("NOTIF-%d-%03d", LocalDateTime.now().getYear(), count % 1000);

        boolean textBeeDispatched = dispatchViaTextBee(req.getPhone(), req.getMessage(), req.getDeviceId(), req.getApiKey());

        String channelName = textBeeDispatched
                ? "TextBee SMS Gateway (Live)"
                : ((req.getChannel() != null && !req.getChannel().isBlank()) ? req.getChannel() : "SMS Gateway");

        SmsLog log = new SmsLog();
        log.setSmsRef(ref);
        log.setType(req.getType() != null ? req.getType() : "Booking Notification");
        log.setRecipient(req.getRecipient());
        log.setPhone(req.getPhone());
        log.setChannel(channelName);
        log.setMessage(req.getMessage());
        log.setStatus("Sent");
        log.setCreatedAt(LocalDateTime.now());

        return new SmsLogDto(smsLogRepository.save(log));
    }

    @Transactional
    public Map<String, Object> sendOtp(SendOtpRequest req) {
        if (req.getPhone() == null || req.getPhone().isBlank()) {
            return Map.of("success", false, "message", "Phone number is required.");
        }

        if (!isValidPhone(req.getPhone())) {
            return Map.of("success", false, "message", "Invalid mobile number. Please enter a valid 11-digit Philippine mobile number starting with 09.");
        }

        String cleanPhone = req.getPhone().replaceAll("[^0-9+]", "");
        int randomCode = 100000 + new SecureRandom().nextInt(900000);
        String code = String.valueOf(randomCode);

        // Store active OTP with 5 minute expiry
        activeOtps.put(cleanPhone, new OtpRecord(code, LocalDateTime.now().plusMinutes(5)));

        String message = String.format("MICHAEL'S RESORT: Your booking verification code is %s. Valid for 5 minutes. Please do not share this code with anyone.", code);

        boolean textBeeDispatched = dispatchViaTextBee(req.getPhone(), message, null, null);

        // Save in SmsLog for auditing
        SmsLog log = new SmsLog();
        log.setSmsRef(String.format("OTP-%d-%03d", LocalDateTime.now().getYear(), (activeOtps.size() + 100) % 1000));
        log.setType("SMS OTP Verification");
        log.setRecipient(req.getRecipient() != null && !req.getRecipient().isBlank() ? req.getRecipient() : "Booking Customer");
        log.setPhone(req.getPhone());
        log.setChannel(textBeeDispatched ? "TextBee SMS Gateway (Live)" : "SMS Gateway");
        log.setMessage(message);
        log.setStatus("Sent");
        log.setCreatedAt(LocalDateTime.now());
        smsLogRepository.save(log);

        return Map.of(
                "success", true,
                "message", "Verification code sent to " + req.getPhone(),
                "phone", req.getPhone(),
                "expiresInSeconds", 300
        );
    }

    public Map<String, Object> verifyOtp(VerifyOtpRequest req) {
        if (req.getPhone() == null || req.getPhone().isBlank() || req.getCode() == null) {
            return Map.of("verified", false, "message", "Phone number and verification code are required.");
        }

        String cleanPhone = req.getPhone().replaceAll("[^0-9+]", "");
        String inputCode = req.getCode().trim();

        OtpRecord record = activeOtps.get(cleanPhone);
        if (record == null) {
            return Map.of("verified", false, "message", "No active verification code found for this number. Please click Resend Code.");
        }

        if (record.isExpired()) {
            activeOtps.remove(cleanPhone);
            return Map.of("verified", false, "message", "Verification code has expired. Please request a new code.");
        }

        if (record.attempts >= 5) {
            activeOtps.remove(cleanPhone);
            return Map.of("verified", false, "message", "Too many failed attempts. Please request a new code.");
        }

        if (record.code.equals(inputCode)) {
            activeOtps.remove(cleanPhone);
            return Map.of("verified", true, "message", "Phone number successfully verified!", "phone", req.getPhone());
        } else {
            record.attempts++;
            int remaining = Math.max(0, 5 - record.attempts);
            return Map.of("verified", false, "message", "Incorrect verification code. Please check your SMS.", "attemptsRemaining", remaining);
        }
    }

    public Map<String, Object> getSystemNotificationStatus() {
        Map<String, Object> status = new HashMap<>();
        status.put("configured", true);
        status.put("provider", "System Notifications & Email Gateway");
        status.put("smsGateway", "TextBee");
        status.put("textBeeConfigured", textBeeApiKey != null && !textBeeApiKey.isBlank() && textBeeDeviceId != null && !textBeeDeviceId.isBlank());
        status.put("autoReplyEnabled", textBeeAutoReplyEnabled);
        status.put("emailActive", true);
        return status;
    }

    public List<AdminAlertDto> getAllAdminAlerts() {
        return adminAlertRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(AdminAlertDto::new)
                .collect(Collectors.toList());
    }

    @Transactional
    public AdminAlertDto createAdminAlert(Map<String, String> alertMap) {
        long count = adminAlertRepository.count() + 1;
        String alertRef = String.format("ALT-%d-%03d", System.currentTimeMillis() % 100000, count % 1000);

        AdminAlert alert = new AdminAlert();
        alert.setAlertRef(alertRef);
        alert.setTitle(alertMap.getOrDefault("title", "Resort Manager Alert"));
        alert.setMessage(alertMap.getOrDefault("message", ""));
        alert.setType(alertMap.getOrDefault("type", "booking"));
        alert.setUnread(true);
        alert.setCreatedAt(LocalDateTime.now());

        return new AdminAlertDto(adminAlertRepository.save(alert));
    }

    @Transactional
    public boolean markAlertAsRead(String alertRef) {
        return adminAlertRepository.findByAlertRef(alertRef)
                .map(a -> {
                    a.setUnread(false);
                    adminAlertRepository.save(a);
                    return true;
                }).orElse(false);
    }

    @Transactional
    public void markAllAlertsAsRead() {
        adminAlertRepository.findAll().forEach(a -> {
            if (Boolean.TRUE.equals(a.getUnread())) {
                a.setUnread(false);
                adminAlertRepository.save(a);
            }
        });
    }

    @Transactional
    public boolean deleteAlert(String alertRef) {
        return adminAlertRepository.findByAlertRef(alertRef)
                .map(a -> {
                    adminAlertRepository.delete(a);
                    return true;
                }).orElse(false);
    }

    public boolean verifyTextBeeSignature(String rawBody, String signatureHeader) {
        if (textBeeWebhookSecret == null || textBeeWebhookSecret.isBlank()) {
            return true;
        }
        if (signatureHeader == null || signatureHeader.isBlank()) {
            return false;
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(textBeeWebhookSecret.trim().getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] expectedBytes = mac.doFinal((rawBody != null ? rawBody : "").getBytes(StandardCharsets.UTF_8));
            String expectedHex = HexFormat.of().formatHex(expectedBytes);
            String provided = signatureHeader.trim().replaceFirst("^(?i)sha256=", "");
            return MessageDigest.isEqual(
                    expectedHex.toLowerCase().getBytes(StandardCharsets.UTF_8),
                    provided.toLowerCase().getBytes(StandardCharsets.UTF_8)
            );
        } catch (Exception e) {
            return false;
        }
    }

    @Transactional
    public Map<String, Object> handleTextBeeWebhook(Map<String, Object> payload) {
        if (payload == null) {
            return Map.of("ok", false, "message", "Empty webhook payload.");
        }
        String event = String.valueOf(payload.getOrDefault("event", ""));
        String direction = String.valueOf(payload.getOrDefault("direction", ""));
        boolean isInbound = "MESSAGE_RECEIVED".equalsIgnoreCase(event) || "received".equalsIgnoreCase(direction);
        if (!isInbound) {
            return Map.of("ok", true, "ignored", true, "event", event);
        }

        String sender = payload.get("sender") != null ? String.valueOf(payload.get("sender")).trim() : "";
        String incomingMessage = payload.get("message") != null ? String.valueOf(payload.get("message")).trim() : "";
        String inboundDeviceId = payload.get("deviceId") != null ? String.valueOf(payload.get("deviceId")).trim() : "";
        if (inboundDeviceId.isBlank() && payload.get("device") instanceof Map<?, ?> deviceMap) {
            Object idObj = deviceMap.get("_id");
            if (idObj != null) inboundDeviceId = String.valueOf(idObj).trim();
        }
        if (sender.isBlank()) {
            return Map.of("ok", false, "message", "Sender phone number missing.");
        }

        // Log inbound customer SMS
        SmsLog inboundLog = new SmsLog();
        inboundLog.setSmsRef(String.format("IN-%d", System.currentTimeMillis() % 1000000));
        inboundLog.setType("Inbound Customer SMS");
        inboundLog.setRecipient("Customer Inquiry");
        inboundLog.setPhone(sender);
        inboundLog.setChannel("TextBee Inbound Webhook");
        inboundLog.setMessage(incomingMessage);
        inboundLog.setStatus("Received");
        inboundLog.setCreatedAt(LocalDateTime.now());
        smsLogRepository.save(inboundLog);

        // Notify Admin Alert Inbox
        AdminAlert alert = new AdminAlert();
        alert.setAlertRef(String.format("ALT-SMS-%d", System.currentTimeMillis() % 1000000));
        alert.setTitle("Incoming Customer SMS");
        alert.setMessage(String.format("From %s: %s", sender, incomingMessage));
        alert.setType("sms");
        alert.setUnread(true);
        alert.setCreatedAt(LocalDateTime.now());
        adminAlertRepository.save(alert);

        boolean autoReplied = false;
        String replyText = buildResortAutoReply(incomingMessage);
        if (textBeeAutoReplyEnabled) {
            autoReplied = dispatchViaTextBee(sender, replyText, inboundDeviceId, null);
            if (autoReplied) {
                SmsLog replyLog = new SmsLog();
                replyLog.setSmsRef(String.format("AUTO-%d", System.currentTimeMillis() % 1000000));
                replyLog.setType("Automated SMS Reply");
                replyLog.setRecipient("Customer Inquiry");
                replyLog.setPhone(sender);
                replyLog.setChannel("TextBee SMS Gateway (Auto-Reply)");
                replyLog.setMessage(replyText);
                replyLog.setStatus("Sent");
                replyLog.setCreatedAt(LocalDateTime.now());
                smsLogRepository.save(replyLog);
            }
        }

        return Map.of(
                "ok", true,
                "sender", sender,
                "autoReplied", autoReplied
        );
    }

    private String buildResortAutoReply(String incomingMessage) {
        String lower = incomingMessage != null ? incomingMessage.toLowerCase() : "";
        if (lower.contains("rate") || lower.contains("price") || lower.contains("how much") || lower.contains("magkano")) {
            return "MICHAEL'S PRIVATE RESORT — Inquiry Response\n\nThank you for reaching out. Our 12-Hour Exclusive Day-Use package (8:00 AM - 8:00 PM) is PHP 5,500 with a PHP 1,500 downpayment. Please visit our booking portal to view availability or wait for our staff to assist you shortly.";
        }
        if (lower.contains("address") || lower.contains("location") || lower.contains("where") || lower.contains("saan")) {
            return "MICHAEL'S PRIVATE RESORT — Location Details\n\nWe are located at Blk 11 Lot 1 Beverly Hills St., Palmera Spring 4, Caloocan City. Please refer to your booking confirmation SMS for check-in details, or reply with your inquiry.";
        }
        if (lower.contains("book") || lower.contains("reserve") || lower.contains("avail")) {
            return "MICHAEL'S PRIVATE RESORT — Reservation Assistance\n\nThank you for your interest. You may reserve your preferred date directly through our online booking portal. A member of our team will also assist you shortly.";
        }
        return "MICHAEL'S PRIVATE RESORT — Thank You\n\nWe have received your message. Our resort reservations team will review your inquiry and respond shortly. For urgent assistance, please call (0916) 520 3311.";
    }
}
