package com.michaelsresort.auth.dto;

public class VerifyEmailCodeRequest {
    private String verificationToken;
    private String code;

    public VerifyEmailCodeRequest() {}

    public VerifyEmailCodeRequest(String verificationToken, String code) {
        this.verificationToken = verificationToken;
        this.code = code;
    }

    public String getVerificationToken() { return verificationToken; }
    public void setVerificationToken(String verificationToken) { this.verificationToken = verificationToken; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
}
