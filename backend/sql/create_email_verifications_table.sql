-- =============================================================================
-- Michael's Private Resort Booking Management System (MPRBMS)
-- TiDB Cloud / MySQL Migration Script: email_verifications table
-- Database: mpr_auth_db
-- =============================================================================

CREATE TABLE IF NOT EXISTS `email_verifications` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `google_uid` VARCHAR(128) NULL,
    `email` VARCHAR(191) NOT NULL,
    `code_hash` VARCHAR(255) NOT NULL,
    `session_token` VARCHAR(128) NOT NULL,
    `expires_at` DATETIME NOT NULL,
    `attempts` INT NOT NULL DEFAULT 0,
    `verified_at` DATETIME NULL,
    `last_resend_at` DATETIME NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_email_verif_token` (`session_token`),
    INDEX `idx_email_verif_email` (`email`),
    INDEX `idx_email_verif_expires` (`expires_at`),
    INDEX `idx_email_verif_google_uid` (`google_uid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
