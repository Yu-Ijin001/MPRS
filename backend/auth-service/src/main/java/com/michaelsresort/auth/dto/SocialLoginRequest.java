package com.michaelsresort.auth.dto;

public class SocialLoginRequest {
    private String provider; // 'google', 'facebook'
    private String uid;
    private String email;
    private String name;
    private String phone;

    public SocialLoginRequest() {}

    public String getProvider() { return provider; }
    public void setProvider(String provider) { this.provider = provider; }

    public String getUid() { return uid; }
    public void setUid(String uid) { this.uid = uid; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
}
