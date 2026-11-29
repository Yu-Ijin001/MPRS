# Michael’s Private Resort — Java Microservices Backend

Enterprise microservices backend for **Michael’s Private Resort Booking Management System (MPRBMS)** built using **Java 21**, **Spring Boot 3.3.4**, and **Spring Cloud 2023.0.3**.

---

## 🏛️ Microservices Architecture & Ports

| Service | Artifact ID | Port | Primary Responsibilities |
| :--- | :--- | :--- | :--- |
| **Service Discovery** | `discovery-service` | `8761` | Netflix Eureka Service Registry |
| **API Gateway** | `api-gateway` | `8080` | Spring Cloud Gateway, Central Routing, CORS, Single Entrypoint |
| **Auth Service** | `auth-service` | `8081` | Spring Security, JWT Token Generation, Customer & Admin Auth |
| **Reservation Service** | `reservation-service` | `8082` | Availability Calendar, Booking Lifecycle, Double-Booking Lock |
| **Payment Service** | `payment-service` | `8083` | Downpayment (₱1,000), Balance, GCash Proofs, Digital Receipts with QR |
| **Notification Service** | `notification-service` | `8084` | SMS Gateway logs & Real-time Admin Alert Inbox |
| **Customer Service** | `customer-service` | `8085` | Guest CRM, Total Bookings & Lifetime Spend Tracker |
| **Operations Service** | `operations-service` | `8086` | 5 Metric Cards, Amenity Statuses (Pool, Videoke, etc.), Settings |

---

## 🗄️ MySQL Database Setup

1. Start your local MySQL Server (e.g. via XAMPP or MySQL Service).
2. Execute the initialization script in `backend/sql/init-mysql-databases.sql`:

```sql
CREATE DATABASE IF NOT EXISTS mpr_auth_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS mpr_reservation_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS mpr_payment_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS mpr_notification_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS mpr_customer_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS mpr_operations_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

> **Note**: Spring Boot data sources are configured with `createDatabaseIfNotExist=true`. If your MySQL user is `root` with no password, the databases will be auto-created on service startup.

---

## 🚀 How to Build and Run

### 1. Build All Modules
From the `backend/` directory:
```bash
./mvnw clean compile
```

### 2. Run Services
Run all microservices silently in the background (**0 terminals spawned**):
```powershell
.\start-microservices.ps1
```
> All microservices run purely in the background with zero pop-up terminal windows.
> All logs are saved automatically to `backend/logs/<service-name>.log`.
> To view a service's live log stream: `Get-Content -Wait .\logs\<service-name>.log`.
> To stop all running microservices cleanly: `.\stop-microservices.ps1`.
> (Optional: To launch with Windows Terminal tabs, use `.\start-microservices.ps1 -Tabbed`).

Or start services manually in separate terminal tabs:

1. **Discovery Service** (Eureka):
   ```bash
   ./mvnw -pl discovery-service spring-boot:run
   ```
   *Dashboard available at: `http://localhost:8761`*

2. **API Gateway**:
   ```bash
   ./mvnw -pl api-gateway spring-boot:run
   ```
   *Gateway entrypoint: `http://localhost:8080`*

3. **Domain Microservices**:
   ```bash
   ./mvnw -pl auth-service spring-boot:run
   ./mvnw -pl reservation-service spring-boot:run
   ./mvnw -pl payment-service spring-boot:run
   ./mvnw -pl notification-service spring-boot:run
   ./mvnw -pl customer-service spring-boot:run
   ./mvnw -pl operations-service spring-boot:run
   ```

---

## 🌐 Unified API Gateway Endpoints (`http://localhost:8080`)

All frontend requests route through `http://localhost:8080`:

* **Auth**:
  * `POST /api/v1/auth/login`
  * `POST /api/v1/auth/register`
  * `POST /api/v1/auth/social-login`
  * `GET  /api/v1/auth/me`
* **Reservations**:
  * `GET  /api/v1/reservations/availability?month=2026-10`
  * `GET  /api/v1/reservations/check-date?date=2026-10-24`
  * `GET  /api/v1/reservations`
  * `POST /api/v1/reservations`
  * `PUT  /api/v1/reservations/{bookingRef}/reschedule`
  * `PUT  /api/v1/reservations/{bookingRef}/cancel`
* **Payments & Receipts**:
  * `GET  /api/v1/payments`
  * `POST /api/v1/payments/process`
  * `POST /api/v1/payments/{bookingRef}/collect-balance`
  * `GET  /api/v1/receipts/{bookingRef}`
* **Notifications**:
  * `GET  /api/v1/notifications/sms`
  * `GET  /api/v1/notifications/sms/phone/{phone}`
  * `GET  /api/v1/notifications/admin-alerts`
* **Customers**:
  * `GET  /api/v1/customers`
  * `POST /api/v1/customers/upsert`
* **Operations**:
  * `GET  /api/v1/operations/dashboard-stats`
  * `GET  /api/v1/operations/facilities`
  * `GET  /api/v1/operations/settings`
