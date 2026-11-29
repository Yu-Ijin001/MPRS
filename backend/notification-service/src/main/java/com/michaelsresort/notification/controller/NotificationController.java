package com.michaelsresort.notification.controller;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.michaelsresort.notification.dto.*;
import com.michaelsresort.notification.service.NotificationService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/notifications")
public class NotificationController {

    private final NotificationService notificationService;
    private final com.michaelsresort.notification.service.EmailService emailService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public NotificationController(NotificationService notificationService,
                                  com.michaelsresort.notification.service.EmailService emailService) {
        this.notificationService = notificationService;
        this.emailService = emailService;
    }

    @PostMapping("/email/welcome-google")
    public ResponseEntity<Map<String, Object>> sendGoogleWelcomeEmail(@RequestBody Map<String, String> payload) {
        String email = payload.get("email");
        String name = payload.get("name");
        Map<String, Object> res = emailService.sendGoogleWelcomeEmail(email, name);
        return ResponseEntity.ok(res);
    }

    @PostMapping("/email/login-alert")
    public ResponseEntity<Map<String, Object>> sendLoginAlertEmail(@RequestBody Map<String, String> payload) {
        String email = payload.get("email");
        String name = payload.get("name");
        String provider = payload.getOrDefault("provider", "Social Account");
        Map<String, Object> res = emailService.sendSecurityLoginAlertEmail(email, name, provider);
        return ResponseEntity.ok(res);
    }

    @PostMapping("/email/send")
    public ResponseEntity<Map<String, Object>> sendCustomEmail(@RequestBody SendEmailRequest req) {
        return ResponseEntity.ok(emailService.sendCustomEmail(req));
    }

    @GetMapping("/sms")
    public ResponseEntity<List<SmsLogDto>> getAllSms() {
        return ResponseEntity.ok(notificationService.getAllSmsLogs());
    }

    @GetMapping("/sms/phone/{phone}")
    public ResponseEntity<List<SmsLogDto>> getSmsByPhone(@PathVariable("phone") String phone) {
        return ResponseEntity.ok(notificationService.getSmsByPhone(phone));
    }

    @PostMapping("/sms/send")
    public ResponseEntity<SmsLogDto> sendSms(@RequestBody SendSmsRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(notificationService.sendSms(req));
    }

    @PostMapping("/webhooks/textbee")
    public ResponseEntity<Map<String, Object>> receiveTextBeeWebhook(
            @RequestBody String rawBody,
            @RequestHeader(value = "X-Textbee-Signature", required = false) String signatureHeader) {
        if (!notificationService.verifyTextBeeSignature(rawBody, signatureHeader)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("ok", false, "message", "Invalid TextBee webhook signature."));
        }
        try {
            Map<String, Object> payload = objectMapper.readValue(rawBody, new TypeReference<Map<String, Object>>() {});
            return ResponseEntity.ok(notificationService.handleTextBeeWebhook(payload));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("ok", false, "message", "Invalid JSON payload."));
        }
    }

    @PostMapping("/otp/send")
    public ResponseEntity<Map<String, Object>> sendOtp(@RequestBody SendOtpRequest req) {
        return ResponseEntity.ok(notificationService.sendOtp(req));
    }

    @PostMapping("/otp/verify")
    public ResponseEntity<Map<String, Object>> verifyOtp(@RequestBody VerifyOtpRequest req) {
        return ResponseEntity.ok(notificationService.verifyOtp(req));
    }

    @GetMapping("/system-status")
    public ResponseEntity<Map<String, Object>> getSystemStatus() {
        return ResponseEntity.ok(notificationService.getSystemNotificationStatus());
    }

    @GetMapping("/admin-alerts")
    public ResponseEntity<List<AdminAlertDto>> getAdminAlerts() {
        return ResponseEntity.ok(notificationService.getAllAdminAlerts());
    }

    @PostMapping("/admin-alerts")
    public ResponseEntity<AdminAlertDto> createAdminAlert(@RequestBody Map<String, String> alertMap) {
        return ResponseEntity.status(HttpStatus.CREATED).body(notificationService.createAdminAlert(alertMap));
    }

    @PutMapping("/admin-alerts/{alertRef}/read")
    public ResponseEntity<?> markAsRead(@PathVariable("alertRef") String alertRef) {
        boolean ok = notificationService.markAlertAsRead(alertRef);
        return ok ? ResponseEntity.ok(Map.of("success", true)) : ResponseEntity.notFound().build();
    }

    @PutMapping("/admin-alerts/read-all")
    public ResponseEntity<?> markAllAsRead() {
        notificationService.markAllAlertsAsRead();
        return ResponseEntity.ok(Map.of("success", true, "message", "All alerts marked as read."));
    }

    @DeleteMapping("/admin-alerts/{alertRef}")
    public ResponseEntity<?> deleteAlert(@PathVariable("alertRef") String alertRef) {
        boolean ok = notificationService.deleteAlert(alertRef);
        return ok ? ResponseEntity.ok(Map.of("success", true)) : ResponseEntity.notFound().build();
    }
}
