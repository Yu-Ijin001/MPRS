package com.michaelsresort.auth.repository;

import com.michaelsresort.auth.model.EmailVerification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface EmailVerificationRepository extends JpaRepository<EmailVerification, Long> {

    Optional<EmailVerification> findBySessionToken(String sessionToken);

    List<EmailVerification> findByEmailIgnoreCaseAndVerifiedAtIsNull(String email);

    @Query("SELECT COUNT(e) FROM EmailVerification e WHERE LOWER(e.email) = LOWER(:email) AND e.createdAt >= :since")
    long countRecentRequests(@Param("email") String email, @Param("since") LocalDateTime since);

    @Modifying
    @Query("UPDATE EmailVerification e SET e.expiresAt = :now WHERE LOWER(e.email) = LOWER(:email) AND e.verifiedAt IS NULL")
    void invalidateActiveCodesForEmail(@Param("email") String email, @Param("now") LocalDateTime now);
}
