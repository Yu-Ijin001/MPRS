package com.michaelsresort.auth.dto;

import com.fasterxml.jackson.annotation.JsonAlias;

public class LoginRequest {
    @JsonAlias({"identifier", "username", "email"})
    private String identity; // email, username or phone
    private String password;

    public LoginRequest() {}
    public LoginRequest(String identity, String password) {
        this.identity = identity;
        this.password = password;
    }

    public String getIdentity() { return identity; }
    public void setIdentity(String identity) { this.identity = identity; }

    public void setIdentifier(String identifier) {
        if (this.identity == null || this.identity.isBlank()) {
            this.identity = identifier;
        }
    }

    public void setEmail(String email) {
        if (this.identity == null || this.identity.isBlank()) {
            this.identity = email;
        }
    }

    public void setUsername(String username) {
        if (this.identity == null || this.identity.isBlank()) {
            this.identity = username;
        }
    }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
}
