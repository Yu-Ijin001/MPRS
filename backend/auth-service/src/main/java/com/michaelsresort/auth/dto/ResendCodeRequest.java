package com.michaelsresort.auth.dto;

public class ResendCodeRequest {
    private String verificationToken;

    public ResendCodeRequest() {}

    public ResendCodeRequest(String verificationToken) {
        this.verificationToken = verificationToken;
    }

    public String getVerificationToken() { return verificationToken; }
    public void setVerificationToken(String verificationToken) { this.verificationToken = verificationToken; }
}
