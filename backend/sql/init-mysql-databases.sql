-- =============================================================================
-- Michael's Private Resort Booking Management System (MPRBMS)
-- MySQL Microservices Database Initialization Script
-- =============================================================================

CREATE DATABASE IF NOT EXISTS mpr_auth_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS mpr_reservation_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS mpr_payment_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS mpr_notification_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS mpr_customer_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS mpr_operations_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

SELECT SCHEMA_NAME as 'Configured MPRBMS Databases' 
FROM INFORMATION_SCHEMA.SCHEMATA 
WHERE SCHEMA_NAME LIKE 'mpr_%';
