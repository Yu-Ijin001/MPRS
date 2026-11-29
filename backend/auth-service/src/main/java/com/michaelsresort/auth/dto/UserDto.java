package com.michaelsresort.auth.dto;

import com.michaelsresort.auth.model.User;

public class UserDto {
    private String id; // userRef e.g. USR-001
    private String name;
    private String email;
    private String phone;
    private String role;
    private String address;
    private String socialProvider;

    public UserDto() {}

    public UserDto(User user) {
        this.id = user.getUserRef();
        this.name = user.getName();
        this.email = user.getEmail();
        this.phone = user.getPhone();
        this.role = user.getRole();
        this.address = user.getAddress();
        this.socialProvider = user.getSocialProvider();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getSocialProvider() { return socialProvider; }
    public void setSocialProvider(String socialProvider) { this.socialProvider = socialProvider; }
}
