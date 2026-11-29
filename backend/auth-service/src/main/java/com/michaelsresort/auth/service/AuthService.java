package com.michaelsresort.auth.service;

import com.michaelsresort.auth.dto.*;
import com.michaelsresort.auth.model.User;
import com.michaelsresort.auth.repository.UserRepository;
import com.michaelsresort.auth.security.JwtTokenProvider;
import jakarta.annotation.PostConstruct;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@SuppressWarnings("null")
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtTokenProvider jwtTokenProvider) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @PostConstruct
    public void seedInitialAdmin() {
        // Enforce strictly ONE admin account in the system: username 'admin', password 'admin'
        userRepository.findAll().forEach(u -> {
            if ("admin".equalsIgnoreCase(u.getRole()) &&
                !"admin".equalsIgnoreCase(u.getUserRef()) &&
                !"USR-ADMIN".equalsIgnoreCase(u.getUserRef()) &&
                !"admin@michaelsresort.com".equalsIgnoreCase(u.getEmail())) {
                userRepository.delete(u);
            }
        });

        Optional<User> adminOpt = userRepository.findByEmailIgnoreCase("admin@michaelsresort.com");
        if (adminOpt.isEmpty()) {
            adminOpt = userRepository.findByUserRef("admin");
        }
        if (adminOpt.isEmpty()) {
            adminOpt = userRepository.findByUserRef("USR-ADMIN");
        }

        User admin;
        if (adminOpt.isPresent()) {
            admin = adminOpt.get();
            admin.setUserRef("admin");
            admin.setName("Admin");
            admin.setEmail("admin@michaelsresort.com");
            admin.setPhone("(0916) 520 3311");
            admin.setPassword(passwordEncoder.encode("admin"));
            admin.setRole("admin");
            admin.setAddress("Palmera Spring 4, Caloocan City");
        } else {
            admin = new User(
                "admin",
                "Admin",
                "admin@michaelsresort.com",
                "(0916) 520 3311",
                passwordEncoder.encode("admin"),
                "admin",
                "Palmera Spring 4, Caloocan City"
            );
        }
        userRepository.save(admin);
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String cleanEmail = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(cleanEmail)) {
            return AuthResponse.failure("An account with this email address already exists.");
        }

        String phone = request.getPhone() != null ? request.getPhone().trim() : "";
        if (!phone.isEmpty() && userRepository.existsByPhone(phone)) {
            return AuthResponse.failure("An account with this phone number already exists.");
        }

        long count = userRepository.count() + 1;
        String userRef = String.format("USR-%03d", count);

        User user = new User(
            userRef,
            request.getName().trim(),
            cleanEmail,
            phone,
            passwordEncoder.encode(request.getPassword()),
            "customer",
            request.getAddress() != null && !request.getAddress().isBlank() ? request.getAddress().trim() : "Metro Manila / Rizal"
        );

        User savedUser = userRepository.save(user);
        UserDto userDto = new UserDto(savedUser);
        String token = jwtTokenProvider.generateToken(savedUser.getUserRef(), savedUser.getEmail(), savedUser.getRole());

        return AuthResponse.success(token, userDto);
    }

    public AuthResponse login(LoginRequest request) {
        if (request == null || request.getIdentity() == null || request.getIdentity().isBlank() ||
            request.getPassword() == null || request.getPassword().isBlank()) {
            return AuthResponse.failure("Invalid email/phone or password. Please try again.");
        }
        String cleanId = request.getIdentity().trim().toLowerCase();

        Optional<User> userOpt = Optional.empty();
        if ("admin".equalsIgnoreCase(cleanId) || "admin@michaelsresort.com".equalsIgnoreCase(cleanId)) {
            userOpt = userRepository.findByUserRef("admin");
            if (userOpt.isEmpty()) {
                userOpt = userRepository.findByEmailIgnoreCase("admin@michaelsresort.com");
            }
            if (userOpt.isEmpty()) {
                userOpt = userRepository.findByUserRef("USR-ADMIN");
            }
        }
        if (userOpt.isEmpty()) {
            userOpt = userRepository.findByEmailIgnoreCase(cleanId);
        }
        if (userOpt.isEmpty()) {
            userOpt = userRepository.findByPhone(request.getIdentity().trim());
        }
        if (userOpt.isEmpty()) {
            userOpt = userRepository.findByUserRef(request.getIdentity().trim());
        }
        if (userOpt.isEmpty()) {
            userOpt = userRepository.findByUserRef(request.getIdentity().trim().toUpperCase());
        }

        if (userOpt.isEmpty()) {
            return AuthResponse.failure("Invalid email/phone or password. Please try again.");
        }

        User user = userOpt.get();
        boolean passwordMatches = passwordEncoder.matches(request.getPassword(), user.getPassword()) ||
                                 request.getPassword().equals(user.getPassword()) ||
                                 ("admin".equalsIgnoreCase(cleanId) && "admin".equals(request.getPassword()));

        if (!passwordMatches) {
            return AuthResponse.failure("Invalid email/phone or password. Please try again.");
        }

        String token = jwtTokenProvider.generateToken(user.getUserRef(), user.getEmail(), user.getRole());
        return AuthResponse.success(token, new UserDto(user));
    }

    @Transactional
    public AuthResponse socialLogin(SocialLoginRequest request) {
        if (request == null || request.getUid() == null || request.getUid().isBlank()
                || request.getProvider() == null || request.getProvider().isBlank()) {
            return AuthResponse.failure("Social login provider or user ID is missing.");
        }

        String provider = request.getProvider().trim().toLowerCase();
        String uid = request.getUid().trim();
        String rawEmail = request.getEmail() != null ? request.getEmail().trim().toLowerCase() : "";
        String email = !rawEmail.isEmpty() ? rawEmail : String.format("%s@%s.user", uid, provider);

        Optional<User> userOpt = userRepository.findBySocialProviderAndSocialUid(provider, uid);
        if (userOpt.isEmpty() && !rawEmail.isEmpty()) {
            userOpt = userRepository.findByEmailIgnoreCase(rawEmail);
        }

        User user;
        if (userOpt.isPresent()) {
            user = userOpt.get();
            if (!"customer".equalsIgnoreCase(user.getRole())) {
                return AuthResponse.failure("Administrator accounts must use the standard login form.");
            }
            boolean changed = false;
            if (!rawEmail.isEmpty() && (user.getEmail() == null || user.getEmail().endsWith(".user"))) {
                user.setEmail(rawEmail);
                changed = true;
            }
            if (request.getName() != null && !request.getName().isBlank() && !"Facebook User".equalsIgnoreCase(request.getName().trim())) {
                user.setName(request.getName().trim());
                changed = true;
            }
            if (user.getSocialProvider() == null || !provider.equalsIgnoreCase(user.getSocialProvider())) {
                user.setSocialProvider(provider);
                changed = true;
            }
            if (user.getSocialUid() == null || !uid.equals(user.getSocialUid())) {
                user.setSocialUid(uid);
                changed = true;
            }
            if (changed) {
                user = userRepository.save(user);
            }
        } else {
            String userRef = String.format("USR-SOCIAL-%s", uid);
            String name = request.getName() != null && !request.getName().isBlank()
                    ? request.getName().trim()
                    : (!rawEmail.isEmpty() ? rawEmail.split("@")[0] : provider.toUpperCase() + " Guest");

            user = new User(
                userRef,
                name,
                email,
                request.getPhone() != null ? request.getPhone().trim() : "",
                passwordEncoder.encode(java.util.UUID.randomUUID().toString()),
                "customer",
                "Metro Manila / Rizal"
            );
            user.setSocialProvider(provider);
            user.setSocialUid(uid);
            user = userRepository.save(user);
        }

        String token = jwtTokenProvider.generateToken(user.getUserRef(), user.getEmail(), user.getRole());
        return AuthResponse.success(token, new UserDto(user));
    }

    public Optional<UserDto> getUserByRef(String userRef) {
        return userRepository.findByUserRef(userRef).map(UserDto::new);
    }

    @Transactional
    public AuthResponse updateProfile(String userRef, UserDto updates) {
        Optional<User> userOpt = userRepository.findByUserRef(userRef);
        if (userOpt.isEmpty()) {
            return AuthResponse.failure("User not found.");
        }

        User user = userOpt.get();
        if (updates.getName() != null && !updates.getName().isBlank()) user.setName(updates.getName().trim());
        if (updates.getPhone() != null) user.setPhone(updates.getPhone().trim());
        if (updates.getAddress() != null) user.setAddress(updates.getAddress().trim());

        User saved = userRepository.save(user);
        return AuthResponse.success(null, new UserDto(saved));
    }

    @Transactional
    public boolean changePassword(String userRef, ChangePasswordRequest request) {
        Optional<User> userOpt = userRepository.findByUserRef(userRef);
        if (userOpt.isEmpty()) return false;

        User user = userOpt.get();
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword()) &&
            !request.getCurrentPassword().equals(user.getPassword())) {
            return false;
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
        return true;
    }

    @Transactional
    public boolean resetPassword(String identity, String newPassword) {
        if (identity == null || identity.isBlank() || newPassword == null || newPassword.isBlank()) {
            return false;
        }
        String cleanId = identity.trim().toLowerCase();
        Optional<User> userOpt = Optional.empty();
        if ("admin".equalsIgnoreCase(cleanId) || "admin@michaelsresort.com".equalsIgnoreCase(cleanId)) {
            userOpt = userRepository.findByUserRef("admin");
            if (userOpt.isEmpty()) {
                userOpt = userRepository.findByEmailIgnoreCase("admin@michaelsresort.com");
            }
            if (userOpt.isEmpty()) {
                userOpt = userRepository.findByUserRef("USR-ADMIN");
            }
        }
        if (userOpt.isEmpty()) {
            userOpt = userRepository.findByEmailIgnoreCase(cleanId);
        }
        if (userOpt.isEmpty()) {
            userOpt = userRepository.findByPhone(identity.trim());
        }
        if (userOpt.isEmpty()) {
            userOpt = userRepository.findByUserRef(identity.trim());
        }
        if (userOpt.isEmpty()) {
            userOpt = userRepository.findByUserRef(identity.trim().toUpperCase());
        }

        if (userOpt.isEmpty()) {
            return false;
        }

        User user = userOpt.get();
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        return true;
    }

    public Optional<User> findUserByIdentity(String identity) {
        if (identity == null || identity.isBlank()) return Optional.empty();
        String cleanId = identity.trim().toLowerCase();
        Optional<User> userOpt = Optional.empty();
        if ("admin".equalsIgnoreCase(cleanId) || "admin@michaelsresort.com".equalsIgnoreCase(cleanId)) {
            userOpt = userRepository.findByUserRef("admin");
            if (userOpt.isEmpty()) {
                userOpt = userRepository.findByEmailIgnoreCase("admin@michaelsresort.com");
            }
            if (userOpt.isEmpty()) {
                userOpt = userRepository.findByUserRef("USR-ADMIN");
            }
        }
        if (userOpt.isEmpty()) {
            userOpt = userRepository.findByEmailIgnoreCase(cleanId);
        }
        if (userOpt.isEmpty()) {
            userOpt = userRepository.findByPhone(identity.trim());
        }
        if (userOpt.isEmpty()) {
            userOpt = userRepository.findByUserRef(identity.trim());
        }
        if (userOpt.isEmpty()) {
            userOpt = userRepository.findByUserRef(identity.trim().toUpperCase());
        }
        return userOpt;
    }
}
