package com.michaelsresort.auth.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.michaelsresort.auth.dto.AuthResponse;
import com.michaelsresort.auth.dto.GoogleUserInfo;
import com.michaelsresort.auth.dto.ResendCodeRequest;
import com.michaelsresort.auth.dto.UserDto;
import com.michaelsresort.auth.dto.VerifyEmailCodeRequest;
import com.michaelsresort.auth.model.EmailVerification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.michaelsresort.auth.dto.AuthResponse;
import com.michaelsresort.auth.dto.GoogleUserInfo;
import com.michaelsresort.auth.dto.ResendCodeRequest;
import com.michaelsresort.auth.dto.UserDto;
import com.michaelsresort.auth.dto.VerifyEmailCodeRequest;
import com.michaelsresort.auth.model.EmailVerification;
import com.michaelsresort.auth.model.User;
import com.michaelsresort.auth.repository.EmailVerificationRepository;
import com.michaelsresort.auth.repository.UserRepository;
import com.michaelsresort.auth.security.JwtTokenProvider;

import jakarta.mail.internet.MimeMessage;
import com.michaelsresort.auth.model.User;
import com.michaelsresort.auth.repository.EmailVerificationRepository;
import com.michaelsresort.auth.repository.UserRepository;
import com.michaelsresort.auth.security.JwtTokenProvider;

import jakarta.mail.internet.MimeMessage;

@Service
@SuppressWarnings("null")
public class EmailVerificationService {

    private static final Logger log = LoggerFactory.getLogger(EmailVerificationService.class);
    private static final int CODE_EXPIRATION_MINUTES = 5;
    private static final int RESEND_COOLDOWN_SECONDS = 60;
    private static final int MAX_ATTEMPTS = 5;
    private static final int RATE_LIMIT_MAX_REQUESTS = 6;
    private static final int RATE_LIMIT_WINDOW_MINUTES = 15;

    private final EmailVerificationRepository verificationRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final JavaMailSender mailSender;
    private final SecureRandom secureRandom = new SecureRandom();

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
    public EmailVerificationService(EmailVerificationRepository verificationRepository,
                                    UserRepository userRepository,
                                    PasswordEncoder passwordEncoder,
                                    JwtTokenProvider jwtTokenProvider,
                                    @Autowired(required = false) JavaMailSender mailSender) {
        this.verificationRepository = verificationRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.mailSender = mailSender;
    }

    @Transactional
    public Map<String, Object> initiateVerification(GoogleUserInfo googleUser) {
        String email = googleUser.getEmail().trim().toLowerCase();

        // 1. Rate Limiting Check
        LocalDateTime rateLimitCutoff = LocalDateTime.now().minusMinutes(RATE_LIMIT_WINDOW_MINUTES);
        long recentRequests = verificationRepository.countRecentRequests(email, rateLimitCutoff);
        if (recentRequests >= RATE_LIMIT_MAX_REQUESTS) {
            Map<String, Object> err = new HashMap<>();
            err.put("success", false);
            err.put("message", "Too many verification attempts for this email. Please wait a few minutes before trying again.");
            err.put("rateLimited", true);
            return err;
        }

        // 2. Invalidate any existing active codes for this email
        verificationRepository.invalidateActiveCodesForEmail(email, LocalDateTime.now());

        // 3. Generate Secure 6-Digit Random Code (100000 to 999999)
        int randomPin = 100000 + secureRandom.nextInt(900000);
        String plainCode = String.valueOf(randomPin);

        // 4. Store Secure Hash of the Code (Never store plain-text code)
        String codeHash = passwordEncoder.encode(plainCode);
        String sessionToken = UUID.randomUUID().toString();
        LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(CODE_EXPIRATION_MINUTES);

        EmailVerification verification = new EmailVerification(
                googleUser.getGoogleUid(),
                email,
                codeHash,
                sessionToken,
                expiresAt
        );
        verificationRepository.save(verification);

        // 5. Send Code via Email Service asynchronously to eliminate any UI delay
        java.util.concurrent.CompletableFuture.runAsync(() -> {
            try {
                sendOtpEmail(email, googleUser.getName(), plainCode);
            } catch (Exception ex) {
                log.warn("[OTP EMAIL] Background dispatch error for {}: {}", email, ex.getMessage());
            }
        });

        // 6. Return response immediately without waiting for SMTP network round-trip
        Map<String, Object> result = new HashMap<>();
        result.put("success", true);
        result.put("verificationToken", sessionToken);
        result.put("fullEmail", email);
        result.put("maskedEmail", maskEmail(email));
        result.put("expiresInSeconds", CODE_EXPIRATION_MINUTES * 60);
        result.put("resendCooldownSeconds", RESEND_COOLDOWN_SECONDS);
        result.put("emailSent", true);
        result.put("message", "We sent a 6-digit verification code to your email address.");
        return result;
    }

    @Transactional
    public AuthResponse verifyCode(VerifyEmailCodeRequest request) {
        if (request == null || request.getVerificationToken() == null || request.getVerificationToken().isBlank()) {
            return AuthResponse.failure("Verification session token is missing.");
        }
        if (request.getCode() == null || !request.getCode().trim().matches("^\\d{6}$")) {
            return AuthResponse.failure("Please enter a valid 6-digit numeric verification code.");
        }

        String token = request.getVerificationToken().trim();
        String code = request.getCode().trim();

        Optional<EmailVerification> opt = verificationRepository.findBySessionToken(token);
        if (opt.isEmpty()) {
            return AuthResponse.failure("Invalid or expired verification session. Please sign in with Google again.");
        }

        EmailVerification verification = opt.get();

        // Check if already used
        if (verification.isVerified()) {
            return AuthResponse.failure("This verification code has already been used. Please sign in again.");
        }

        // Check expiration
        if (verification.isExpired()) {
            return AuthResponse.failure("Verification code has expired. Please click 'Resend Code' to receive a new one.");
        }

        // Check attempt limit
        if (verification.getAttempts() >= MAX_ATTEMPTS) {
            return AuthResponse.failure("Too many incorrect attempts. For security, this code is now invalid. Please request a new code.");
        }

        // Increment attempt count
        verification.incrementAttempts();

        // Verify Hash Match
        boolean matches = passwordEncoder.matches(code, verification.getCodeHash());
        if (!matches) {
            verificationRepository.save(verification);
            int remaining = MAX_ATTEMPTS - verification.getAttempts();
            String message = remaining > 0
                    ? String.format("Incorrect verification code. Please check your email and try again. (%d %s remaining)",
                        remaining, remaining == 1 ? "attempt" : "attempts")
                    : "Incorrect verification code. Maximum attempts exceeded. Please request a new code.";
            return AuthResponse.failure(message);
        }

        // Mark verified
        verification.setVerifiedAt(LocalDateTime.now());
        verificationRepository.save(verification);

        // Find or provision user account
        String email = verification.getEmail().trim().toLowerCase();
        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(email);
        User user;

        if (userOpt.isPresent()) {
            user = userOpt.get();
            if (!"customer".equalsIgnoreCase(user.getRole())) {
                return AuthResponse.failure("Administrator accounts must use the standard login form.");
            }
            if (user.getSocialUid() == null && verification.getGoogleUid() != null) {
                user.setSocialUid(verification.getGoogleUid());
                user.setSocialProvider("google");
                user = userRepository.save(user);
            }
        } else {
            String userRef = String.format("USR-GOOGLE-%s", 
                    verification.getGoogleUid() != null ? verification.getGoogleUid() : UUID.randomUUID().toString().substring(0, 8));
            String name = email.split("@")[0];

            user = new User(
                    userRef,
                    name,
                    email,
                    "",
                    passwordEncoder.encode(UUID.randomUUID().toString()),
                    "customer",
                    "Metro Manila / Rizal"
            );
            user.setSocialProvider("google");
            user.setSocialUid(verification.getGoogleUid());
            user = userRepository.save(user);
        }

        // Issue JWT Token
        String jwt = jwtTokenProvider.generateToken(user.getUserRef(), user.getEmail(), user.getRole());
        return AuthResponse.success(jwt, new UserDto(user));
    }

    @Transactional
    public Map<String, Object> resendCode(ResendCodeRequest request) {
        if (request == null || request.getVerificationToken() == null || request.getVerificationToken().isBlank()) {
            return Map.of("success", false, "message", "Verification token is required.");
        }

        Optional<EmailVerification> opt = verificationRepository.findBySessionToken(request.getVerificationToken().trim());
        if (opt.isEmpty()) {
            return Map.of("success", false, "message", "Verification session not found. Please initiate sign in again.");
        }

        EmailVerification verification = opt.get();
        if (verification.isVerified()) {
            return Map.of("success", false, "message", "This session is already verified.");
        }

        // Cooldown enforcement
        LocalDateTime now = LocalDateTime.now();
        if (verification.getLastResendAt() != null) {
            long elapsedSeconds = Duration.between(verification.getLastResendAt(), now).getSeconds();
            if (elapsedSeconds < RESEND_COOLDOWN_SECONDS) {
                long waitTime = RESEND_COOLDOWN_SECONDS - elapsedSeconds;
                return Map.of(
                        "success", false,
                        "cooldown", true,
                        "remainingSeconds", waitTime,
                        "message", String.format("Please wait %d seconds before requesting another verification code.", waitTime)
                );
            }
        }

        // Invalidate old code & generate fresh 6-digit OTP
        int randomPin = 100000 + secureRandom.nextInt(900000);
        String plainCode = String.valueOf(randomPin);

        verification.setCodeHash(passwordEncoder.encode(plainCode));
        verification.setExpiresAt(now.plusMinutes(CODE_EXPIRATION_MINUTES));
        verification.setAttempts(0);
        verification.setLastResendAt(now);
        verificationRepository.save(verification);

        // Send Email asynchronously so user receives instant feedback
        final String targetEmail = verification.getEmail();
        java.util.concurrent.CompletableFuture.runAsync(() -> {
            try {
                sendOtpEmail(targetEmail, null, plainCode);
            } catch (Exception ex) {
                log.warn("[OTP EMAIL] Background dispatch error on resend for {}: {}", targetEmail, ex.getMessage());
            }
        });

        Map<String, Object> res = new HashMap<>();
        res.put("success", true);
        res.put("message", "A new verification code has been sent to your email.");
        res.put("expiresInSeconds", CODE_EXPIRATION_MINUTES * 60);
        res.put("resendCooldownSeconds", RESEND_COOLDOWN_SECONDS);
        res.put("emailSent", true);
        return res;
    }

    public boolean sendPasswordResetOtpEmail(String toEmail, String name, String code) {
        if (!mailEnabled || mailSender == null ||
            mailUsername == null || mailUsername.trim().isEmpty() ||
            mailPassword == null || mailPassword.trim().isEmpty()) {
            log.info("[PASSWORD RESET OTP - DEV/TEST MODE] Code for {}: {}", toEmail, code);
            return false;
        }

        String recipientName = (name != null && !name.isBlank()) ? name.trim() : toEmail.split("@")[0];
        String plainText = String.format(
                "Michael's Private Resort - Password Reset Code\n\nHello %s,\n\nYour 6-digit password reset code is: %s\nThis code expires in 10 minutes.\n\nIf you did not request this, please ignore this email.",
                recipientName, code
        );
        String html = buildStyledOtpEmailHtml(
                "Account Password Recovery",
                "Security Reset Code",
                recipientName,
                "Enter this 6-digit code on the reset password screen to create a new password:",
                code,
                "10 minutes",
                "If you did not request a password reset, please ignore this email. Your password will not change."
        );

        return dispatchMimeOtpEmail(toEmail, "Michael's Resort - Password Reset Code: " + code, plainText, html, "PASSWORD RESET OTP");
    }

    private boolean sendOtpEmail(String toEmail, String name, String code) {
        if (!mailEnabled || mailSender == null ||
            mailUsername == null || mailUsername.trim().isEmpty() ||
            mailPassword == null || mailPassword.trim().isEmpty()) {
            log.info("[OTP EMAIL - DEV/TEST MODE] SMTP credentials (MAIL_USERNAME/MAIL_PASSWORD) not configured in tidb.env. Verification code for {}: {}", toEmail, code);
            return false;
        }

        String recipientName = (name != null && !name.isBlank()) ? name.trim() : toEmail.split("@")[0];
        String plainText = String.format(
                "Michael's Private Resort - Verification Code\n\nHello %s,\n\nYour 6-digit Google sign-in verification code is: %s\nThis code expires in 5 minutes.\n\nIf you did not initiate this sign-in attempt, please disregard this email.",
                recipientName, code
        );
        String html = buildStyledOtpEmailHtml(
                "Google Account Security Verification",
                "Verification Code",
                recipientName,
                "Enter this 6-digit code on the login page to complete your Google sign-in:",
                code,
                "5 minutes",
                "If you did not initiate this sign-in attempt, please disregard this email. Your account remains secure."
        );

        return dispatchMimeOtpEmail(toEmail, "Your Michael's Private Resort Verification Code: " + code, plainText, html, "OTP EMAIL");
    }

    private boolean dispatchMimeOtpEmail(String toEmail, String subject, String plainText, String htmlBody, String logTag) {
        if (mailWebhookUrl != null && !mailWebhookUrl.isBlank()) {
            if (sendViaWebhook(toEmail, subject, plainText, htmlBody, logTag)) {
                return true;
            }
        }

        if (mailHost != null && mailHost.toLowerCase().contains("mailjet")
                && mailUsername != null && !mailUsername.isBlank()
                && mailPassword != null && !mailPassword.isBlank()) {
            if (sendViaMailjetHttps(toEmail, subject, plainText, htmlBody, logTag)) {
                return true;
            }
        }

        try {
            String senderEmail = (mailFrom != null && !mailFrom.isBlank()) ? mailFrom.trim()
                    : (mailUsername != null ? mailUsername.trim() : "");
            if (senderEmail.isBlank()) {
                log.warn("[{}] Missing MAIL_USERNAME / MAIL_FROM Gmail sender.", logTag);
                return false;
            }
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(senderEmail, mailFromName);
            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText(plainText, htmlBody);

            mailSender.send(message);
            log.info("[{}] Verification code email dispatched to {}", logTag, toEmail);
            return true;
        } catch (Exception e) {
            log.warn("[{}] SMTP delivery notice for {}: {}", logTag, toEmail, e.getMessage());
            return false;
        }
    }

    private boolean sendViaWebhook(String toEmail, String subject, String plainText, String htmlBody, String logTag) {
        try {
            Map<String, Object> payload = Map.of(
                    "to", toEmail,
                    "subject", subject,
                    "htmlBody", htmlBody != null ? htmlBody : "",
                    "textBody", plainText != null ? plainText : "",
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
                log.info("[{}] Verification code email dispatched via Google Apps Script HTTPS to {}", logTag, toEmail);
                return true;
            }
            log.warn("[{}] Webhook returned status {}: {}", logTag, response.statusCode(), response.body());
            return false;
        } catch (Exception e) {
            log.warn("[{}] Webhook error for {}: {}", logTag, toEmail, e.getMessage());
            return false;
        }
    }

    private boolean sendViaMailjetHttps(String toEmail, String subject, String plainText, String htmlBody, String logTag) {
        try {
            String auth = Base64.getEncoder().encodeToString((mailUsername.trim() + ":" + mailPassword.trim()).getBytes(StandardCharsets.UTF_8));
            Map<String, Object> payload = Map.of(
                    "Messages", List.of(Map.of(
                            "From", Map.of("Email", mailFrom, "Name", mailFromName),
                            "To", List.of(Map.of("Email", toEmail)),
                            "Subject", subject,
                            "TextPart", plainText != null ? plainText : "",
                            "HTMLPart", htmlBody != null ? htmlBody : ""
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
                log.info("[{}] Verification code email dispatched via Mailjet HTTPS API to {}", logTag, toEmail);
                return true;
            }
            log.warn("[{}] Mailjet HTTPS API returned status {}: {}", logTag, response.statusCode(), response.body());
            return false;
        } catch (Exception e) {
            log.warn("[{}] Mailjet HTTPS API error for {}: {}", logTag, toEmail, e.getMessage());
            return false;
        }
    }

    private String escapeHtml(String input) {
        if (input == null) return "";
        return input
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }

    private String maskEmail(String email) {
        if (email == null || !email.contains("@")) return email;
        String[] parts = email.split("@", 2);
        String user = parts[0];
        String domain = parts[1];
        if (user.length() <= 2) {
            return user.charAt(0) + "***@" + domain;
        }
        return user.charAt(0) + "***" + user.charAt(user.length() - 1) + "@" + domain;
    }

    private String buildStyledOtpEmailHtml(String subtitle, String heading, String recipientName, String instruction, String code, String expiryLabel, String footerNote) {
        String safeName = escapeHtml(recipientName);
        String safeCode = escapeHtml(code);
        return "<!DOCTYPE html>" +
                "<html lang='en'><head><meta charset='UTF-8'><meta name='viewport' content='width=device-width, initial-scale=1.0'></head>" +
                "<body style='margin:0;padding:0;background-color:#0f172a;font-family:Arial,Helvetica,sans-serif;color:#f8fafc;'>" +
                "<table role='presentation' width='100%' cellpadding='0' cellspacing='0' border='0' style='background-color:#0f172a;padding:28px 16px;'>" +
                "  <tr><td align='center'>" +
                "    <table role='presentation' width='100%' cellpadding='0' cellspacing='0' border='0' style='max-width:520px;background-color:#1e293b;border-radius:16px;overflow:hidden;border:1px solid #334155;'>" +
                "      <tr>" +
                "        <td align='center' bgcolor='#0f5b63' style='background:linear-gradient(135deg,#0f5b63,#166534);padding:28px 24px;'>" +
                "          <h1 style='margin:0;color:#ffffff;font-size:23px;font-weight:700;letter-spacing:0.4px;'>Michael&#39;s Private Resort</h1>" +
                "          <p style='margin:6px 0 0;color:#dcfce7;font-size:13px;letter-spacing:0.3px;'>" + escapeHtml(subtitle) + "</p>" +
                "        </td>" +
                "      </tr>" +
                "      <tr>" +
                "        <td align='center' style='padding:32px 28px;'>" +
                "          <h2 style='margin:0 0 12px;color:#ffffff;font-size:20px;font-weight:700;'>" + escapeHtml(heading) + "</h2>" +
                "          <p style='margin:0 0 24px;color:#cbd5e1;font-size:15px;line-height:1.6;'>Hello <strong style='color:#ffffff;'>" + safeName + "</strong>, " + escapeHtml(instruction) + "</p>" +
                "          <table role='presentation' cellpadding='0' cellspacing='0' border='0' align='center' style='margin:0 auto 24px;'>" +
                "            <tr>" +
                "              <td align='center' bgcolor='#0f172a' style='background-color:#0f172a;border:2px solid #10b981;border-radius:12px;padding:18px 28px;'>" +
                "                <span style='font-family:\"Courier New\",Courier,monospace;font-size:34px;font-weight:700;letter-spacing:8px;text-indent:8px;display:inline-block;color:#34d399;line-height:1;'>" + safeCode + "</span>" +
                "              </td>" +
                "            </tr>" +
                "          </table>" +
                "          <p style='margin:0;color:#cbd5e1;font-size:13px;'>This verification code expires in <strong style='color:#ffffff;'>" + escapeHtml(expiryLabel) + "</strong>.</p>" +
                "          <table role='presentation' width='100%' cellpadding='0' cellspacing='0' border='0' style='margin-top:24px;border-top:1px solid #334155;'>" +
                "            <tr><td align='center' style='padding-top:16px;color:#94a3b8;font-size:12px;line-height:1.5;'>" + escapeHtml(footerNote) + "</td></tr>" +
                "          </table>" +
                "        </td>" +
                "      </tr>" +
                "    </table>" +
                "  </td></tr>" +
                "</table>" +
                "</body></html>";
    }
}
