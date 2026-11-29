package com.michaelsresort.auth.dto;

public class GoogleUserInfo {
    private String email;
    private boolean emailVerified;
    private String googleUid;
    private String name;

    public GoogleUserInfo() {}

    public GoogleUserInfo(String email, boolean emailVerified, String googleUid, String name) {
        this.email = email;
        this.emailVerified = emailVerified;
        this.googleUid = googleUid;
        this.name = name;
    }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public boolean isEmailVerified() { return emailVerified; }
    public void setEmailVerified(boolean emailVerified) { this.emailVerified = emailVerified; }

    public String getGoogleUid() { return googleUid; }
    public void setGoogleUid(String googleUid) { this.googleUid = googleUid; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
}
