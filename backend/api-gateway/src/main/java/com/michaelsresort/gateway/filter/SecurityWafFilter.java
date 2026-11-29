package com.michaelsresort.gateway.filter;

import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.regex.Pattern;

/**
 * Global Web Application Firewall (WAF) Filter for Michael's Private Resort API Gateway.
 * Blocks SQL Injection (SQLi), Cross-Site Scripting (XSS), and Path Traversal attempts
 * across all incoming API requests before they reach downstream microservices.
 */
@Component
public class SecurityWafFilter implements GlobalFilter, Ordered {

    private static final List<Pattern> MALICIOUS_PATTERNS = List.of(
        Pattern.compile("(?:'|\"|\\b)\\s*(?:OR|AND)\\s+['\"\\d\\w]+\\s*=\\s*['\"\\d\\w]+", Pattern.CASE_INSENSITIVE),
        Pattern.compile("\\bUNION\\s+(?:ALL\\s+)?SELECT\\b", Pattern.CASE_INSENSITIVE),
        Pattern.compile(";\\s*(?:SELECT|DROP|DELETE|TRUNCATE|ALTER|INSERT|UPDATE|EXEC|EXECUTE)\\s+(?:TABLE|FROM|DATABASE|INTO|USER|\\*)", Pattern.CASE_INSENSITIVE),
        Pattern.compile("(?:'|\")\\s*(?:--|#|/\\*)", Pattern.CASE_INSENSITIVE),
        Pattern.compile("\\b(?:INFORMATION_SCHEMA|SLEEP\\s*\\(\\s*\\d+|BENCHMARK\\s*\\(|WAITFOR\\s+DELAY|xp_cmdshell|LOAD_FILE\\s*\\()\\b", Pattern.CASE_INSENSITIVE),
        Pattern.compile("<\\s*/?\\s*(?:script|iframe|object|embed|applet|meta|svg)\\b[^>]*>", Pattern.CASE_INSENSITIVE),
        Pattern.compile("(?:javascript|vbscript|data\\s*:\\s*text/html)\\s*:", Pattern.CASE_INSENSITIVE),
        Pattern.compile("(?:\\.\\./|\\.\\.\\\\){2,}", Pattern.CASE_INSENSITIVE)
    );

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();
        String rawQuery = request.getURI().getRawQuery();
        String rawPath = request.getURI().getRawPath();

        if (isMalicious(rawPath) || isMalicious(rawQuery)) {
            return rejectRequest(exchange.getResponse(), "Security Shield Blocked: Malicious SQL Injection or XSS pattern detected in request URL.");
        }

        // Strip internal IP / Server fingerprinting headers from responses
        exchange.getResponse().beforeCommit(() -> {
            var headers = exchange.getResponse().getHeaders();
            headers.remove("X-Forwarded-For");
            headers.remove("X-Real-IP");
            headers.remove("X-Forwarded-Host");
            headers.remove("Server");
            headers.remove("X-Powered-By");
            headers.remove("Via");
            headers.set("X-Content-Type-Options", "nosniff");
            headers.set("X-Frame-Options", "SAMEORIGIN");
            headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
            return Mono.empty();
        });

        return chain.filter(exchange);
    }

    private boolean isMalicious(String input) {
        if (input == null || input.isBlank()) return false;
        String decoded;
        try {
            decoded = URLDecoder.decode(input, StandardCharsets.UTF_8);
        } catch (Exception e) {
            decoded = input;
        }
        for (Pattern pattern : MALICIOUS_PATTERNS) {
            if (pattern.matcher(decoded).find()) {
                return true;
            }
        }
        return false;
    }

    private Mono<Void> rejectRequest(ServerHttpResponse response, String message) {
        response.setStatusCode(HttpStatus.BAD_REQUEST);
        response.getHeaders().setContentType(MediaType.APPLICATION_JSON);
        String json = "{\"ok\":false,\"error\":\"" + message + "\"}";
        DataBuffer buffer = response.bufferFactory().wrap(json.getBytes(StandardCharsets.UTF_8));
        return response.writeWith(Mono.just(buffer));
    }

    @Override
    public int getOrder() {
        return -100; // Execute before routing filters
    }
}

