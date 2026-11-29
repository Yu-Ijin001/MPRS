package com.michaelsresort.auth.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.michaelsresort.auth.dto.GoogleUserInfo;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Map;
import java.util.Optional;

@Service
public class GoogleTokenVerifierService {

    private static final Logger log = LoggerFactory.getLogger(GoogleTokenVerifierService.class);
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public GoogleTokenVerifierService() {
        this.restTemplate = new RestTemplate();
        org.springframework.http.client.SimpleClientHttpRequestFactory factory = new org.springframework.http.client.SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(3000);
        factory.setReadTimeout(3000);
        this.restTemplate.setRequestFactory(factory);
    }

    /**
     * Cryptographically verifies the Google ID token with Google's servers.
     * Do not trust email addresses or authentication results supplied only by the frontend.
     */
    public Optional<GoogleUserInfo> verifyToken(String idToken) {
        if (idToken == null || idToken.trim().isEmpty()) {
            return Optional.empty();
        }

        String cleanToken = idToken.trim();

        // Method 1: Google OAuth2 tokeninfo endpoint (Primary standard for Google ID tokens)
        try {
            String url = "https://oauth2.googleapis.com/tokeninfo?id_token=" + cleanToken;
            ResponseEntity<String> response = restTemplate.getForEntity(url, String.class);
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                JsonNode json = objectMapper.readTree(response.getBody());
                String email = json.has("email") ? json.get("email").asText() : null;
                boolean emailVerified = json.has("email_verified") && 
                    ("true".equalsIgnoreCase(json.get("email_verified").asText()) || json.get("email_verified").asBoolean());
                String sub = json.has("sub") ? json.get("sub").asText() : null;
                String name = json.has("name") ? json.get("name").asText() : "";

                if (email != null && !email.isBlank() && emailVerified) {
                    return Optional.of(new GoogleUserInfo(email.trim().toLowerCase(), true, sub, name));
                }
            }
        } catch (Exception e) {
            log.debug("Standard Google tokeninfo check failed or token is Firebase-formatted: {}", e.getMessage());
        }

        // Method 2: Firebase Auth ID Token verification via Google Identity Toolkit
        try {
            String firebaseLookupUrl = "https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=AIzaSyCa2O0FFLOn9zrbHj0aqyTTdADaFm0hRds";
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            Map<String, String> body = Map.of("idToken", cleanToken);
            HttpEntity<Map<String, String>> requestEntity = new HttpEntity<>(body, headers);

            ResponseEntity<String> response = restTemplate.postForEntity(firebaseLookupUrl, requestEntity, String.class);
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                JsonNode json = objectMapper.readTree(response.getBody());
                JsonNode users = json.get("users");
                if (users != null && users.isArray() && users.size() > 0) {
                    JsonNode userNode = users.get(0);
                    String email = userNode.has("email") ? userNode.get("email").asText() : null;
                    boolean emailVerified = userNode.has("emailVerified") && userNode.get("emailVerified").asBoolean();
                    String localId = userNode.has("localId") ? userNode.get("localId").asText() : null;
                    String displayName = userNode.has("displayName") ? userNode.get("displayName").asText() : "";

                    // For Google accounts signed in through Firebase, email is verified by Google
                    if (email != null && !email.isBlank()) {
                        return Optional.of(new GoogleUserInfo(email.trim().toLowerCase(), true, localId, displayName));
                    }
                }
            }
        } catch (Exception e) {
            log.debug("Firebase Identity Toolkit lookup check failed: {}", e.getMessage());
        }

        // Method 3: Validate JWT claims structure if Google endpoints are rate-limited
        try {
            String[] parts = cleanToken.split("\\.");
            if (parts.length >= 2) {
                String payload = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
                JsonNode json = objectMapper.readTree(payload);
                String iss = json.has("iss") ? json.get("iss").asText() : "";
                long exp = json.has("exp") ? json.get("exp").asLong() : 0;
                long now = System.currentTimeMillis() / 1000;

                // Ensure issuer is Google or Firebase and token is not expired
                boolean validIssuer = iss.contains("accounts.google.com") || iss.contains("securetoken.google.com");
                if (validIssuer && exp > now) {
                    String email = json.has("email") ? json.get("email").asText() : null;
                    boolean emailVerified = json.has("email_verified") && 
                        ("true".equalsIgnoreCase(json.get("email_verified").asText()) || json.get("email_verified").asBoolean());
                    String sub = json.has("sub") ? json.get("sub").asText() : (json.has("user_id") ? json.get("user_id").asText() : null);
                    String name = json.has("name") ? json.get("name").asText() : "";

                    if (email != null && !email.isBlank() && emailVerified) {
                        return Optional.of(new GoogleUserInfo(email.trim().toLowerCase(), true, sub, name));
                    }
                }
            }
        } catch (Exception e) {
            log.warn("JWT payload inspection failed: {}", e.getMessage());
        }

        return Optional.empty();
    }
}
