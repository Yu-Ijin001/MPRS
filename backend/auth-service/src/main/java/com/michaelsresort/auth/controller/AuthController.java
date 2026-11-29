package com.michaelsresort.auth.controller;

import com.michaelsresort.auth.dto.*;
import com.michaelsresort.auth.security.JwtTokenProvider;
import com.michaelsresort.auth.service.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import com.michaelsresort.auth.model.User;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;
    private final JwtTokenProvider jwtTokenProvider;
    private final com.michaelsresort.auth.service.GoogleTokenVerifierService googleTokenVerifierService;
    private final com.michaelsresort.auth.service.EmailVerificationService emailVerificationService;

    public AuthController(AuthService authService,
                          JwtTokenProvider jwtTokenProvider,
                          com.michaelsresort.auth.service.GoogleTokenVerifierService googleTokenVerifierService,
                          com.michaelsresort.auth.service.EmailVerificationService emailVerificationService) {
        this.authService = authService;
        this.jwtTokenProvider = jwtTokenProvider;
        this.googleTokenVerifierService = googleTokenVerifierService;
        this.emailVerificationService = emailVerificationService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@RequestBody RegisterRequest request) {
        AuthResponse response = authService.register(request);
        if (!response.isSuccess()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        if (!response.isSuccess()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/social-login")
    public ResponseEntity<AuthResponse> socialLogin(@RequestBody SocialLoginRequest request) {
        AuthResponse response = authService.socialLogin(request);
        if (!response.isSuccess()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/google/initiate-verification")
    public ResponseEntity<?> initiateGoogleVerification(@RequestBody GoogleInitiateVerificationRequest request) {
        if (request == null || request.getIdToken() == null || request.getIdToken().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Google ID token is required."));
        }

        // Cryptographically verify Google ID Token with Google's servers
        java.util.Optional<GoogleUserInfo> googleUserOpt = googleTokenVerifierService.verifyToken(request.getIdToken());
        if (googleUserOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "success", false,
                    "message", "Google ID token verification failed. Please try signing in again."
            ));
        }

        GoogleUserInfo googleUser = googleUserOpt.get();
        Map<String, Object> result = emailVerificationService.initiateVerification(googleUser);
        if (Boolean.FALSE.equals(result.get("success"))) {
            return ResponseEntity.badRequest().body(result);
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/google/verify-code")
    public ResponseEntity<AuthResponse> verifyGoogleCode(@RequestBody VerifyEmailCodeRequest request) {
        AuthResponse response = emailVerificationService.verifyCode(request);
        if (!response.isSuccess()) {
            return ResponseEntity.badRequest().body(response);
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/google/resend-code")
    public ResponseEntity<?> resendGoogleCode(@RequestBody ResendCodeRequest request) {
        Map<String, Object> result = emailVerificationService.resendCode(request);
        if (Boolean.FALSE.equals(result.get("success"))) {
            return ResponseEntity.badRequest().body(result);
        }
        return ResponseEntity.ok(result);
    }


    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Missing or invalid authorization token"));
        }
        String token = authHeader.substring(7);
        if (!jwtTokenProvider.validateToken(token)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Invalid or expired token"));
        }
        String userRef = jwtTokenProvider.getUserRefFromToken(token);
        return authService.getUserByRef(userRef)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/profile")
    public ResponseEntity<AuthResponse> updateProfile(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody UserDto updates) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(AuthResponse.failure("Unauthorized"));
        }
        String token = authHeader.substring(7);
        String userRef = jwtTokenProvider.getUserRefFromToken(token);
        return ResponseEntity.ok(authService.updateProfile(userRef, updates));
    }

    @PutMapping("/password")
    public ResponseEntity<?> changePassword(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody ChangePasswordRequest request) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Unauthorized"));
        }
        String token = authHeader.substring(7);
        String userRef = jwtTokenProvider.getUserRefFromToken(token);
        boolean success = authService.changePassword(userRef, request);
        if (!success) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Current password does not match."));
        }
        return ResponseEntity.ok(Map.of("success", true, "message", "Password changed successfully."));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody Map<String, String> request) {
        String identity = request != null ? request.get("identity") : null;
        String newPassword = request != null ? request.get("newPassword") : null;
        if (identity == null || identity.isBlank() || newPassword == null || newPassword.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Identity and new password are required."));
        }
        boolean success = authService.resetPassword(identity, newPassword);
        if (!success) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("success", false, "message", "User account not found."));
        }
        return ResponseEntity.ok(Map.of("success", true, "message", "Password successfully reset."));
    }

    @PostMapping("/forgot-password/request-code")
    public ResponseEntity<?> requestPasswordResetCode(@RequestBody Map<String, String> request) {
        String identity = request != null ? request.get("identity") : null;
        if (identity == null || identity.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Identity is required."));
        }
        String cleanId = identity.trim().toLowerCase();
        Optional<User> userOpt = authService.findUserByIdentity(cleanId);

        String targetEmail = cleanId;
        String name = "Guest";
        if (userOpt.isPresent()) {
            targetEmail = userOpt.get().getEmail();
            name = userOpt.get().getName();
        }

        int randomCode = 100000 + new java.security.SecureRandom().nextInt(900000);
        String codeStr = String.valueOf(randomCode);

        boolean emailSent = false;
        if (targetEmail != null && targetEmail.contains("@")) {
            emailSent = emailVerificationService.sendPasswordResetOtpEmail(targetEmail, name, codeStr);
        }

        Map<String, Object> resp = new HashMap<>();
        resp.put("success", true);
        resp.put("code", codeStr);
        resp.put("targetEmail", targetEmail);
        resp.put("emailSent", emailSent);
        resp.put("message", emailSent ? "Verification code has been sent to your email." : "Verification code generated.");
        return ResponseEntity.ok(resp);
    }
}
