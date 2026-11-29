package com.michaelsresort.auth.dto;

public class GoogleInitiateVerificationRequest {
    private String idToken;

    public GoogleInitiateVerificationRequest() {}

    public GoogleInitiateVerificationRequest(String idToken) {
        this.idToken = idToken;
    }

    public String getIdToken() { return idToken; }
    public void setIdToken(String idToken) { this.idToken = idToken; }
}
