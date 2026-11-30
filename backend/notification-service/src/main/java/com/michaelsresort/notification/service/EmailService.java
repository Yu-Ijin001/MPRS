package com.michaelsresort.notification.service;

import com.michaelsresort.notification.dto.SendEmailRequest;
import com.michaelsresort.notification.model.AdminAlert;
import com.michaelsresort.notification.model.SmsLog;
import com.michaelsresort.notification.repository.AdminAlertRepository;
import com.michaelsresort.notification.repository.SmsLogRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;
    private final SmsLogRepository smsLogRepository;
    private final AdminAlertRepository adminAlertRepository;

    @Value("${app.mail.from:}")
    private String mailFrom;

    @Value("${app.mail.from-name:Michael's Private Resort}")
    private String mailFromName;

    @Value("${app.mail.enabled:true}")
    private boolean mailEnabled;

    @Value("${spring.mail.host:}")
    private String mailHost;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    @Value("${MAIL_WEBHOOK_URL:}")
    private String mailWebhookUrl;

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .followRedirects(HttpClient.Redirect.NORMAL)
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    @Autowired
    public EmailService(@Autowired(required = false) JavaMailSender mailSender,
                        SmsLogRepository smsLogRepository,
                        AdminAlertRepository adminAlertRepository) {
        this.mailSender = mailSender;
        this.smsLogRepository = smsLogRepository;
        this.adminAlertRepository = adminAlertRepository;
    }

    public Map<String, Object> sendGoogleWelcomeEmail(String toEmail, String recipientName) {
        if (toEmail == null || toEmail.trim().isEmpty()) {
            return Map.of("success", false, "message", "Recipient email address is required.");
        }

        String cleanName = recipientName != null && !recipientName.trim().isEmpty() 
                ? recipientName.trim() 
                : toEmail.split("@")[0];

        String subject = "Welcome to Michael's Private Resort! 🌴 (Google Sign-In Confirmed)";
        String htmlBody = buildGoogleWelcomeHtml(cleanName, toEmail);

        boolean sent = sendHtmlEmail(toEmail, subject, htmlBody);

        // Record in Notification Logs
        SmsLog logEntry = new SmsLog();
        logEntry.setSmsRef(String.format("EMAIL-%d", System.currentTimeMillis()));
        logEntry.setType("Google Sign-In Welcome");
        logEntry.setRecipient(cleanName);
        logEntry.setPhone(toEmail);
        logEntry.setChannel("Email Gateway");
        logEntry.setMessage(String.format("Welcome email sent to Google account %s for user %s.", toEmail, cleanName));
        logEntry.setStatus(sent ? "Sent" : "Queued / Simulated");
        logEntry.setCreatedAt(LocalDateTime.now());
        smsLogRepository.save(logEntry);

        // Record in Admin Alert Inbox
        AdminAlert alert = new AdminAlert();
        alert.setAlertRef(String.format("ALT-GOOGLE-%d", System.currentTimeMillis()));
        alert.setTitle("New Google Sign-In");
        alert.setMessage(String.format("Guest %s logged in via Google (%s). Welcome email dispatched.", cleanName, toEmail));
        alert.setType("booking");
        alert.setUnread(true);
        alert.setCreatedAt(LocalDateTime.now());
        adminAlertRepository.save(alert);

        Map<String, Object> result = new HashMap<>();
        result.put("success", true);
        result.put("recipient", toEmail);
        result.put("name", cleanName);
        result.put("sent", sent);
        result.put("channel", "Email Gateway");
        result.put("message", sent 
                ? "Welcome email sent successfully to " + toEmail 
                : "Email logged and queued for " + toEmail + " (SMTP in Dev/Simulation mode).");
        return result;
    }

    public Map<String, Object> sendCustomEmail(SendEmailRequest request) {
        if (request == null || request.getTo() == null || request.getTo().trim().isEmpty()) {
            return Map.of("success", false, "message", "Recipient email address is required.");
        }

        String subject = request.getSubject() != null && !request.getSubject().trim().isEmpty()
                ? request.getSubject().trim()
                : "Notification from Michael's Private Resort";

        String htmlBody = request.getBody() != null ? request.getBody() : "<p>No content</p>";
        boolean sent = sendHtmlEmail(request.getTo().trim(), subject, htmlBody);

        return Map.of("success", true, "sent", sent, "recipient", request.getTo().trim());
    }

    private boolean sendHtmlEmail(String toEmail, String subject, String htmlContent) {
        if (!mailEnabled) {
            log.info("[EMAIL SERVICE - SIMULATED] Would send email to: {} | Subject: {}", toEmail, subject);
            return false;
        }

        // Primary Option: Google Apps Script HTTPS Webhook (sends directly from Gmail servers -> Inbox, never Spam)
        if (mailWebhookUrl != null && !mailWebhookUrl.isBlank()) {
            if (sendViaWebhook(toEmail, subject, htmlContent)) {
                return true;
            }
        }

        // Fallback: Mailjet HTTPS API v3.1 (port 443) when configured for Mailjet — bypasses Render Free SMTP port 587 block
        if (mailHost != null && mailHost.toLowerCase().contains("mailjet")
                && mailUsername != null && !mailUsername.isBlank()
                && mailPassword != null && !mailPassword.isBlank()) {
            if (sendViaMailjetHttps(toEmail, subject, htmlContent)) {
                return true;
            }
        }

        if (mailSender == null) {
            log.info("[EMAIL SERVICE - SIMULATED] MailSender unavailable. Would send email to: {}", toEmail);
            return false;
        }

        try {
            String senderEmail = (mailFrom != null && !mailFrom.isBlank()) ? mailFrom.trim()
                    : (mailUsername != null ? mailUsername.trim() : "");
            if (senderEmail.isBlank()) {
                log.warn("[EMAIL SERVICE] Missing MAIL_USERNAME / MAIL_FROM Gmail sender.");
                return false;
            }
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(senderEmail, mailFromName);
            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText(htmlContent, true);

            mailSender.send(message);
            log.info("[EMAIL SERVICE] Real email successfully dispatched to {}", toEmail);
            return true;
        } catch (Exception e) {
            log.warn("[EMAIL SERVICE] Could not dispatch email via SMTP (dev/simulation fallback active): {}", e.getMessage());
            return false;
        }
    }

    private boolean sendViaWebhook(String toEmail, String subject, String htmlContent) {
        try {
            String plainText = htmlContent != null
                    ? htmlContent.replaceAll("<[^>]+>", " ").replaceAll("\\s+", " ").trim()
                    : "";
            Map<String, Object> payload = Map.of(
                    "to", toEmail,
                    "subject", subject,
                    "htmlBody", htmlContent != null ? htmlContent : "",
                    "textBody", plainText,
                    "fromName", mailFromName
            );
            String json = objectMapper.writeValueAsString(payload);
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(mailWebhookUrl.trim()))
                    .timeout(Duration.ofSeconds(15))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300
                    && (response.body() == null || !response.body().contains("\"ok\":false"))) {
                log.info("[EMAIL SERVICE] Real email dispatched via Google Apps Script HTTPS to {}", toEmail);
                return true;
            }
            log.warn("[EMAIL SERVICE] Webhook returned status {}: {}", response.statusCode(), response.body());
            return false;
        } catch (Exception e) {
            log.warn("[EMAIL SERVICE] Webhook error for {}: {}", toEmail, e.getMessage());
            return false;
        }
    }

    private boolean sendViaMailjetHttps(String toEmail, String subject, String htmlContent) {
        try {
            String auth = Base64.getEncoder().encodeToString((mailUsername.trim() + ":" + mailPassword.trim()).getBytes(StandardCharsets.UTF_8));
            Map<String, Object> payload = Map.of(
                    "Messages", List.of(Map.of(
                            "From", Map.of("Email", mailFrom, "Name", mailFromName),
                            "To", List.of(Map.of("Email", toEmail)),
                            "Subject", subject,
                            "HTMLPart", htmlContent
                    ))
            );
            String json = objectMapper.writeValueAsString(payload);
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.mailjet.com/v3.1/send"))
                    .timeout(Duration.ofSeconds(15))
                    .header("Authorization", "Basic " + auth)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                log.info("[EMAIL SERVICE] Real email dispatched via Mailjet HTTPS API to {}", toEmail);
                return true;
            }
            log.warn("[EMAIL SERVICE] Mailjet HTTPS API returned status {}: {}", response.statusCode(), response.body());
            return false;
        } catch (Exception e) {
            log.warn("[EMAIL SERVICE] Mailjet HTTPS API error for {}: {}", toEmail, e.getMessage());
            return false;
        }
    }

    private String buildGoogleWelcomeHtml(String name, String email) {
        return "<!DOCTYPE html>" +
                "<html>" +
                "<head><meta charset='UTF-8'></head>" +
                "<body style='font-family: Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; color: #1e293b;'>" +
                "  <div style='max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0;'>" +
                "    <div style='background: linear-gradient(135deg, #1d6e3c, #165b31); padding: 32px 24px; text-align: center; color: white;'>" +
                "      <h1 style='margin: 0; font-size: 24px;'>Michael's Private Resort</h1>" +
                "      <p style='margin: 6px 0 0; opacity: 0.9; font-size: 14px;'>Day-Use Booking & Management System</p>" +
                "    </div>" +
                "    <div style='padding: 32px 24px;'>" +
                "      <h2 style='margin-top: 0; color: #1e293b;'>Welcome, " + name + "!</h2>" +
                "      <p>Thank you for signing in with your Google account (<strong>" + email + "</strong>).</p>" +
                "      <p>You can now browse available dates, reserve private day-use resort packages, and manage your bookings effortlessly.</p>" +
                "    </div>" +
                "  </div>" +
                "</body>" +
                "</html>";
    }

    public Map<String, Object> sendSecurityLoginAlertEmail(String toEmail, String recipientName, String provider) {
        if (toEmail == null || toEmail.trim().isEmpty() || toEmail.endsWith(".user")) {
            return Map.of("success", false, "message", "Valid recipient email address is required.");
        }

        String cleanName = recipientName != null && !recipientName.trim().isEmpty() 
                ? recipientName.trim() 
                : toEmail.split("@")[0];
        String cleanProvider = provider != null && !provider.trim().isEmpty()
                ? provider.substring(0, 1).toUpperCase() + provider.substring(1).toLowerCase()
                : "Social Account";

        String subject = String.format("Security Notice: New Login to Michael's Private Resort via %s 🛡️", cleanProvider);
        String htmlBody = buildSecurityLoginAlertHtml(cleanName, toEmail, cleanProvider);

        boolean sent = sendHtmlEmail(toEmail.trim(), subject, htmlBody);

        // Record in Notification Logs
        SmsLog logEntry = new SmsLog();
        logEntry.setSmsRef(String.format("SEC-%d", System.currentTimeMillis()));
        logEntry.setType("Security Login Alert");
        logEntry.setRecipient(cleanName);
        logEntry.setPhone(toEmail);
        logEntry.setChannel(cleanProvider + " Security Notice");
        logEntry.setMessage(String.format("Security alert: New login via %s from web browser on %s.", cleanProvider, LocalDateTime.now()));
        logEntry.setStatus(sent ? "Sent" : "Queued / Simulated");
        logEntry.setCreatedAt(LocalDateTime.now());
        smsLogRepository.save(logEntry);

        // Record in Admin Alert Inbox
        AdminAlert alert = new AdminAlert();
        alert.setAlertRef(String.format("ALT-SEC-%d", System.currentTimeMillis()));
        alert.setTitle("Customer Social Sign-In Alert");
        alert.setMessage(String.format("User %s logged into website via %s (%s). Security alert sent.", cleanName, cleanProvider, toEmail));
        alert.setType("security");
        alert.setUnread(true);
        alert.setCreatedAt(LocalDateTime.now());
        adminAlertRepository.save(alert);

        return Map.of("success", true, "sent", sent, "recipient", toEmail);
    }

    private String buildSecurityLoginAlertHtml(String name, String email, String provider) {
        String timeStr = java.time.format.DateTimeFormatter.ofPattern("MMMM dd, yyyy 'at' hh:mm a '(Asia/Manila)'").format(java.time.ZonedDateTime.now(java.time.ZoneId.of("Asia/Manila")));
        return "<!DOCTYPE html>" +
                "<html>" +
                "<head><meta charset='UTF-8'></head>" +
                "<body style='font-family: Arial, sans-serif; background-color: #0f172a; margin: 0; padding: 20px; color: #f8fafc;'>" +
                "  <div style='max-width: 600px; margin: 0 auto; background-color: #1e293b; border-radius: 14px; overflow: hidden; border: 1px solid #334155;'>" +
                "    <div style='background: linear-gradient(135deg, #1e3a8a, #0f766e); padding: 30px 24px; text-align: center;'>" +
                "      <div style='display: inline-block; background: rgba(255,255,255,0.15); padding: 8px 16px; border-radius: 20px; font-size: 13px; font-weight: 700; color: #67e8f9; margin-bottom: 8px;'>🛡️ ACCOUNT SECURITY ALERT</div>" +
                "      <h1 style='color: #ffffff; margin: 0; font-size: 24px; font-weight: 800;'>Michael's Private Resort</h1>" +
                "    </div>" +
                "    <div style='padding: 28px 24px;'>" +
                "      <h2 style='color: #ffffff; margin-top: 0; font-size: 18px;'>Hello, " + name + "!</h2>" +
                "      <p style='color: #cbd5e1; font-size: 14px; line-height: 1.6;'>Your <strong>" + provider + "</strong> account was just used to sign in to the <strong>Michael's Private Resort Booking & Management System</strong>.</p>" +
                "      <div style='background-color: #0f172a; border-left: 4px solid #38bdf8; padding: 14px 18px; border-radius: 6px; margin: 20px 0;'>" +
                "        <div style='color: #94a3b8; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;'>Login Activity Details:</div>" +
                "        <div style='color: #f1f5f9; font-size: 14px; margin-top: 6px;'>• <strong>Sign-in Method:</strong> " + provider + " Single Sign-On</div>" +
                "        <div style='color: #f1f5f9; font-size: 14px; margin-top: 4px;'>• <strong>Account Email:</strong> " + email + "</div>" +
                "        <div style='color: #f1f5f9; font-size: 14px; margin-top: 4px;'>• <strong>Timestamp:</strong> " + timeStr + "</div>" +
                "        <div style='color: #f1f5f9; font-size: 14px; margin-top: 4px;'>• <strong>Location / Device:</strong> Web Browser (Authorized Session)</div>" +
                "      </div>" +
                "      <p style='color: #94a3b8; font-size: 13px; line-height: 1.5;'>If you initiated this sign-in, no further action is required. Your session is active and secure.</p>" +
                "      <p style='color: #f87171; font-size: 13px; line-height: 1.5;'>If you did NOT sign in or do not recognize this activity, please immediately change your " + provider + " password and revoke unrecognized website permissions in your " + provider + " security settings.</p>" +
                "      <p style='color: #64748b; font-size: 12px; margin-top: 24px; border-top: 1px solid #334155; padding-top: 16px;'>Michael's Private Resort &bull; Antipolo City, Rizal &bull; Day-Use Resort Reservation System</p>" +
                "    </div>" +
                "  </div>" +
                "</body>" +
                "</html>";
    }
}
