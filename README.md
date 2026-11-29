# Michael’s Private Resort — Booking Management System (MPRBMS)
### Capstone Web-Based Mockup Implementation & Walkthrough

---

## 🌴 System Overview

**Michael’s Private Resort Booking Management System (MPRBMS)** is a modern, responsive web application designed for a day-use private resort in Antipolo, Rizal. The application is tailored specifically for:
1. **Customer Self-Service Portal**: Allowing prospective guests to check real-time date availability, review all-inclusive day-use amenities, book a 12-hour exclusive session with minimal typing, make GCash downpayments, and receive automated SMS notifications and tamper-evident QR receipts.
2. **Admin & Staff Management Portal**: Providing the resort owner and staff with a clean dashboard, 5 key metric cards, visual booking calendar with double-booking prevention, customer directory with profiles, transaction and receipt logging, automated SMS notification gateway tracking, and concise operational reports.

---

## 📌 Resort Business Rules & Specifications

| Feature | System Configuration |
| :--- | :--- |
| **Resort Name** | Michael’s Private Resort |
| **Resort Type** | Strictly Day-Use Private Resort (1 private group/session per day) |
| **Operating Hours** | **8:00 AM – 8:00 PM** (Fixed 12-Hour rental) |
| **Rental Fee** | **₱5,500** flat rate / 12 hours |
| **Security Downpayment** | **₱1,000** to secure date via GCash / Online |
| **Remaining Balance** | **₱4,500** payable upon check-in or prior to date |
| **Accommodations** | **No overnight stays. No sleeping bedrooms or beds.** |
| **Included Facilities** | Swimming Pool, Videoke Sound System, Kitchen with Stove, Restroom & Shower, Spacious Common Lounge |
| **Guest Capacity** | Up to 30 day guests |

---

## 🖥️ Portal Breakdown

### 1. Customer Portal (`#portal-customer`)
- **Landing Page**:
  - Resort hero section with headline: *“Michael’s Private Resort”* and tagline *“Your private place to swim, relax, and enjoy the day.”*
  - Key information pills: ₱5,500 / 12 Hours (8:00 AM – 8:00 PM), Day-Use Only policy banner.
  - Realistic facility cards with high-definition photography (Pool, Kitchen with Stove, Videoke Lounge, Restroom).
  - Prominent **BOOK NOW** button.
- **5-Step Booking Flow**:
  - **Step 1 — Select Date**: Real-time monthly calendar indicating available vs booked dates, preventing double bookings.
  - **Step 2 — Booking Details**: Validated form with customer name, phone, email, and guest count (automatically pre-fills 8:00 AM – 8:00 PM, 12 Hours, ₱5,500).
  - **Step 3 — Review**: Clean summary breakdown of session hours, guest count, all-inclusive amenities, and zero-overnight reminder.
  - **Step 4 — Payment**: Choice between ₱1,000 Downpayment or ₱5,500 Full Payment, complete with simulated GCash QR code.
  - **Step 5 — Confirmation**: Instant confirmation screen with booking reference (`MPR-2026-XXXX`), tamper-evident QR code, simulated SMS delivery preview, and quick access buttons to **View Digital Receipt** and **My Reservations**.
- **My Reservations**: View upcoming and past reservations, current payment balance, with options to View Receipt, Request Reschedule, or Cancel.
- **Payments & Billing**: Payment history with status badges (*Paid*, *Pending Balance*, *Refunded*).
- **SMS Notifications Inbox**: Realistic mobile phone simulator displaying SMS messages received directly by the customer from Michael's Resort SMS Gateway.
- **Customer Profile**: Personal details and contact preferences.

---

### 2. Admin & Staff Portal (`#portal-admin`)
- **Navigation Sidebar**:
  - Dashboard
  - Reservations
  - Calendar
  - Customers
  - Payments
  - Receipts
  - Notifications
  - Reports
  - Facilities
  - Settings
- **Dashboard**:
  - 5 clean cards: *Today's Reservations*, *Pending Requests*, *Confirmed Bookings*, *Total Customers*, and *Today's Revenue*.
  - Mini calendar overview for October 2026.
  - Recent reservations table with one-click detail and receipt views.
  - Quick button to **Add Walk-in / Phone Reservation**.
- **Reservation Management**:
  - Comprehensive reservation list with search (reference, customer, phone) and status filter pills (*All*, *Pending*, *Confirmed*, *Cancelled*).
  - Actions for each booking: View Details modal, Digital Receipt modal, Confirm booking, Reschedule date, and Cancel with refund processing.
- **Resort Booking Calendar**:
  - Full-month grid showing available days in green and booked days in red with customer names.
  - Strictly prevents double bookings.
  - Clicking any open date triggers quick reservation creation for that date.
- **Customer Management**:
  - Customer directory tracking name, contact number, email, address, total bookings, total spent, and status.
  - Customer Profile modal displaying complete personal history and past bookings.
- **Payments & Billing**:
  - Tracks total fee, amount paid, remaining balance, method (GCash, Cash at check-in), and payment status.
  - Action to collect and record cash balances upon guest arrival.
- **Receipt Repository**:
  - Archive of all issued digital receipts.
  - High-fidelity printable receipt view with tamper-evident QR code verification, resort header, customer details, and price breakdown.
- **SMS Notifications & Manager Alerts**:
  - Real-time management alerts for new reservations and cancellations.
  - Live SMS Gateway delivery log tracking message type, recipient, phone, SMS text, channel, timestamp, and status.
- **Operational Reports**:
  - Clean summary stats: Total revenue collected, confirmed sessions, cancellation rate, GCash vs Cash ratio.
  - Status breakdown progress visualizer and payment method distribution.
- **Facilities Management**:
  - Status cards for Swimming Pool, Videoke, Kitchen with Stove, Restroom, and Common Area. Strictly excludes hotel rooms or sleeping quarters.
- **Resort Settings**:
  - View and configure operating parameters, contact numbers, GCash account, physical address, and demo reset button.

---

## 🎨 Visual Design System

- **Aesthetic**: Modern, relaxing tropical resort style inspired by Michael’s Private Resort.
- **Color Palette**:
  - Primary Brand: Cypress / Tropical Sage (`#285548`, subtle light `#eaf3f0`)
  - Accent: Soft Terracotta / Sand (`#c47646`, subtle light `#fdf2ec`)
  - Backgrounds: Warm Linen / Off-White (`#f8f9f7`, cards `#ffffff`)
  - Statuses: Gentle, soft pastel badges (Confirmed: soft green; Pending: soft amber; Cancelled: soft rose; Paid: soft emerald).
- **Typography**: Clean hierarchy with Google Fonts (*Playfair Display* for refined resort titles and *Plus Jakarta Sans* for readable, modern interface text).
- **Print Optimization**: Complete `@media print` CSS rules so digital receipts print cleanly as physical paper receipts or PDF invoices.

---

## 🚀 How to Run and Test Locally

1. A local server is currently running on **port 8000**:
   - URL: `http://127.0.0.1:8000/mockup/index.html` (or `http://localhost:8000/`)
2. Or simply open `c:\Users\Christian Ramos\OneDrive\Desktop\SIAAAA\mockup\index.html` directly in any web browser (Google Chrome, Microsoft Edge, Brave, Mozilla Firefox).
3. Sign in to the **Admin Portal** with an administrator account. Customer accounts open the Customer Portal.

### Social Sign-In Setup (Direct Meta & Google — Zero Firebase)

Social login connects directly to Meta and Google official SDKs:

1. **Facebook Login**: Uses official Meta JavaScript SDK with Meta App ID (`3541131026053806`).
2. **Google Sign-In**: Uses official Google Identity Services SDK (`accounts.google.com/gsi/client`).
3. Both providers verify identity and register the customer automatically into the backend database.
4. Run the site over `http://localhost` (or HTTPS). OAuth popups do not work from raw `file://` URLs.

Social sign-in registers customer accounts. Administrative access requires direct credentials.
