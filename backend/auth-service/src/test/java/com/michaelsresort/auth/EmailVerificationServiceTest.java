package com.michaelsresort.auth;

import com.michaelsresort.auth.dto.*;
import com.michaelsresort.auth.model.EmailVerification;
import com.michaelsresort.auth.model.User;
import com.michaelsresort.auth.repository.EmailVerificationRepository;
import com.michaelsresort.auth.repository.UserRepository;
import com.michaelsresort.auth.security.JwtTokenProvider;
import com.michaelsresort.auth.service.EmailVerificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class EmailVerificationServiceTest {

    @Mock
    private EmailVerificationRepository verificationRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private JwtTokenProvider jwtTokenProvider;

    private PasswordEncoder passwordEncoder;
    private EmailVerificationService emailVerificationService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        emailVerificationService = new EmailVerificationService(
                verificationRepository,
                userRepository,
                passwordEncoder,
                jwtTokenProvider,
                null // Simulation/Test mode without SMTP server
        );
    }

    @Test
    void testInitiateVerification_CreatesRecordAndSessionToken() {
        when(verificationRepository.countRecentRequests(anyString(), any())).thenReturn(0L);
        when(verificationRepository.save(any(EmailVerification.class))).thenAnswer(i -> i.getArgument(0));

        GoogleUserInfo user = new GoogleUserInfo("testguest@gmail.com", true, "google-12345", "Test Guest");
        Map<String, Object> result = emailVerificationService.initiateVerification(user);

        assertTrue((Boolean) result.get("success"));
        assertNotNull(result.get("verificationToken"));
        assertEquals("testguest@gmail.com", result.get("fullEmail"));
        assertEquals("t***t@gmail.com", result.get("maskedEmail"));
        assertEquals(300, result.get("expiresInSeconds"));
        assertEquals(60, result.get("resendCooldownSeconds"));

        verify(verificationRepository).save(any(EmailVerification.class));
        verify(verificationRepository).invalidateActiveCodesForEmail(eq("testguest@gmail.com"), any());
    }

    @Test
    void testVerifyCode_Success() {
        String sessionToken = "session-test-token-123";
        String rawPin = "654321";
        String hashedPin = passwordEncoder.encode(rawPin);

        EmailVerification verification = new EmailVerification(
                "google-12345",
                "guest@gmail.com",
                hashedPin,
                sessionToken,
                LocalDateTime.now().plusMinutes(5)
        );

        when(verificationRepository.findBySessionToken(sessionToken)).thenReturn(Optional.of(verification));
        when(userRepository.findByEmailIgnoreCase("guest@gmail.com")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(i -> i.getArgument(0));
        when(jwtTokenProvider.generateToken(any(), any(), any())).thenReturn("mock-jwt-token");

        VerifyEmailCodeRequest req = new VerifyEmailCodeRequest(sessionToken, rawPin);
        AuthResponse res = emailVerificationService.verifyCode(req);

        assertTrue(res.isSuccess());
        assertEquals("mock-jwt-token", res.getToken());
        assertNotNull(verification.getVerifiedAt());
        assertTrue(verification.isVerified());
    }

    @Test
    void testVerifyCode_IncorrectCode_IncrementsAttempts() {
        String sessionToken = "session-test-token-123";
        String correctPin = "111222";
        String hashedPin = passwordEncoder.encode(correctPin);

        EmailVerification verification = new EmailVerification(
                "google-12345",
                "guest@gmail.com",
                hashedPin,
                sessionToken,
                LocalDateTime.now().plusMinutes(5)
        );

        when(verificationRepository.findBySessionToken(sessionToken)).thenReturn(Optional.of(verification));

        VerifyEmailCodeRequest req = new VerifyEmailCodeRequest(sessionToken, "999888"); // Wrong code
        AuthResponse res = emailVerificationService.verifyCode(req);

        assertFalse(res.isSuccess());
        assertTrue(res.getMessage().contains("Incorrect verification code"));
        assertEquals(1, verification.getAttempts());
        assertNull(verification.getVerifiedAt());
    }

    @Test
    void testVerifyCode_Expired_Fails() {
        String sessionToken = "session-expired-123";
        EmailVerification verification = new EmailVerification(
                "google-12345",
                "guest@gmail.com",
                passwordEncoder.encode("123456"),
                sessionToken,
                LocalDateTime.now().minusMinutes(1) // Expired 1 min ago
        );

        when(verificationRepository.findBySessionToken(sessionToken)).thenReturn(Optional.of(verification));

        VerifyEmailCodeRequest req = new VerifyEmailCodeRequest(sessionToken, "123456");
        AuthResponse res = emailVerificationService.verifyCode(req);

        assertFalse(res.isSuccess());
        assertTrue(res.getMessage().contains("expired"));
    }

    @Test
    void testVerifyCode_AlreadyVerified_CannotReuse() {
        String sessionToken = "session-reused-123";
        EmailVerification verification = new EmailVerification(
                "google-12345",
                "guest@gmail.com",
                passwordEncoder.encode("123456"),
                sessionToken,
                LocalDateTime.now().plusMinutes(5)
        );
        verification.setVerifiedAt(LocalDateTime.now().minusMinutes(2)); // Already verified

        when(verificationRepository.findBySessionToken(sessionToken)).thenReturn(Optional.of(verification));

        VerifyEmailCodeRequest req = new VerifyEmailCodeRequest(sessionToken, "123456");
        AuthResponse res = emailVerificationService.verifyCode(req);

        assertFalse(res.isSuccess());
        assertTrue(res.getMessage().contains("already been used"));
    }

    @Test
    void testResendCode_EnforcesCooldown() {
        String sessionToken = "session-cooldown-123";
        EmailVerification verification = new EmailVerification(
                "google-12345",
                "guest@gmail.com",
                passwordEncoder.encode("123456"),
                sessionToken,
                LocalDateTime.now().plusMinutes(4)
        );
        verification.setLastResendAt(LocalDateTime.now().minusSeconds(20)); // Only 20s elapsed (< 60s)

        when(verificationRepository.findBySessionToken(sessionToken)).thenReturn(Optional.of(verification));

        ResendCodeRequest req = new ResendCodeRequest(sessionToken);
        Map<String, Object> res = emailVerificationService.resendCode(req);

        assertFalse((Boolean) res.get("success"));
        assertTrue((Boolean) res.get("cooldown"));
        assertTrue((Long) res.get("remainingSeconds") > 0);
    }
}
