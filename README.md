# Grand Royal — 5-Star Hotel & Resort Management System

An exclusive, custom-branded luxury Hotel & Resort Management System built with **React (Vite) + Tailwind CSS**, **Node.js + Express**, **SQLite with Prisma ORM**, **JWT authentication**, **Nodemailer**, and a **Zero-Exposure Smart Digital Lock** simulation.

---

## Visual Identity
- **Primary Brand Color**: `#102820` (Heritage Deep Green)
- **Accent Color**: `#C5A46D` (Champagne Gold)
- **Surfaces**: Warm Ivory / Cream (`#FBF9F4` & `#F4EFE4`) + Crisp White Editorial Cards
- **Typography**: `Poppins` (Google Fonts)

---

## Demo Login Credentials

| Role | Login URL | Email | Password |
| :--- | :--- | :--- | :--- |
| **Admin** | `/admin/login` | `admin@grandroyal.com` | `Admin@123` |
| **Receptionist** | `/receptionist/login` | `reception@grandroyal.com` | `Reception@123` |
| **Customer** | `/login` | `arjun.mehta@example.com` | `Guest@123` |

*(Each login page also includes an **Auto-Fill** button for quick testing.)*

Additional seeded customers: `elena.rossi@example.com` (`Guest@123`) and `julian.park@example.com` (`Guest@123`).

---

## Setup & Installation

### 1. Prerequisites
- **Node.js** 18+ (tested with Node 26)
- **npm** 9+

### 2. Install Dependencies
```bash
npm run install:all
```

*(On Windows, if Vite reports missing `@rollup/rollup-win32-x64-msvc`, run: `npm --prefix client install --no-save @rollup/rollup-win32-x64-msvc`.)*

### 3. Configure Environment Variables (`server/.env`)
Copy `server/.env.example` to `server/.env` if it doesn't exist:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
DATABASE_URL="file:./dev.db"
JWT_SECRET=your_long_random_secret_here
JWT_EXPIRES_IN=7d

# Nodemailer SMTP Email Settings
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
SMTP_FROM="Grand Royal Concierge <concierge@grandroyal.com>"
ADMIN_ALERT_EMAIL=admin@grandroyal.com
```

### 4. Initialize Database & Seed Sample Data
```bash
npm run db:push
npm run db:seed
node server/prisma/seed-phase3.js
```

### 5. Run the Application
Run both API server and frontend together:
```bash
npm run dev
```

Or run them separately:
- **Backend API**: `npm run dev:server` → `http://localhost:5000`
- **Frontend UI**: `npm run dev:client` → `http://localhost:5173`

### 6. Build Frontend for Production
```bash
npm run build
```

---

## Email Setup (Nodemailer SMTP)

Smart Digital Lock 6-digit PINs, booking confirmations, password reset links, cancellation notices, and emergency lockout/SOS alerts are sent via **Nodemailer**.

- **Gmail (recommended for testing)**:
  1. Enable 2-Step Verification on your Google Account.
  2. Create an **App Password** under Security → App Passwords.
  3. Set in `server/.env`:
     ```env
     SMTP_HOST=smtp.gmail.com
     SMTP_PORT=465
     SMTP_SECURE=true
     SMTP_USER=your.email@gmail.com
     SMTP_PASS=your_16_char_app_password
     ```
- **Mailtrap (sandbox inbox)**:
  ```env
  SMTP_HOST=sandbox.smtp.mailtrap.io
  SMTP_PORT=2525
  SMTP_SECURE=false
  SMTP_USER=your_mailtrap_user
  SMTP_PASS=your_mailtrap_pass
  ```
- **Local Fallback Mode**: If `SMTP_HOST`, `SMTP_USER`, or `SMTP_PASS` are left blank, the server operates safely in simulated delivery mode so booking and checkout flows still succeed without crashing. **Plaintext PINs are never printed to any UI screen or API response.**

---

## Key Features by Phase

### Phase 1 — Customer Website, Admin Dashboard & Smart Digital Lock
- **Public Website**: Home (full-screen hero, availability search, highlights, offers, testimonials), About Us (facilities), Rooms (Deluxe / Premium / Luxury Suite), Room Details, Real-Time Availability Search, Contact Us.
- **Customer Portal**: Register (`GR-CUST-XXXX`), Login, Forgot/Reset Password, My Profile, Booking (atomic overlap protection — no double booking), Simulated Payment, Booking Confirmation, My Bookings (Customer ID, Booking ID, Room, Dates, Lock Status, PIN Delivery Status), Cancellation (tiered refund policy), Feedback.
- **Smart Digital Lock (`/door-simulator`)**:
  - Generates a random 6-digit PIN per booking; stores **only** its `bcryptjs` hash (`pinHash`).
  - Activates strictly after Receptionist/Admin check-in verification; expires at check-out or cancellation.
  - Tracks consecutive wrong attempts; after **3**, locks the door (`LOCKED_OUT`) and sends an **Emergency Lockout** notification to Admin.
  - Full audit trail in Admin Access Logs.
- **Admin Dashboard (`/admin`)**: Executive KPIs, Rooms CRUD, Customers, Bookings (Check-In/Out/Cancel), Payments, Cancellations/Refunds, Smart Digital Locks console (Clear Lockout, Override Unlock, Reissue & Email PIN), Access Logs, Notifications & Inquiries, Feedback moderation, Revenue Reports with CSV export.

### Phase 2 — Receptionist Front Desk Module (`/receptionist`)
- Front Desk Overview (today's check-ins/outs, available rooms, open assistance).
- Booking Verification & ID Proof capture modal activating the Smart Digital Lock.
- Atomic conflict-free Room Allocation / Reassignment.
- Guest Directory with search and stay history.
- Live Room Status board (Ready / Cleaning / Maintenance).
- Front-Desk Payment Collection & status tracking.
- Customer Assistance queue & blind PIN reissue/resend.

### Phase 3 — Advanced Features
- **Rule-Based AI Concierge Chatbot**: Floating assistant answering FAQs, rates, Smart Lock guidance, dining, policies, and navigation shortcuts (no paid API).
- **360° Virtual Room Tours (Pannellum)**: Interactive equirectangular panorama viewer tab on every Room Details page.
- **Room Service Food Ordering (`/room-service`)**: 5-star in-room dining menu, tray/cart checkout tied to active stays, guest order history, and Staff Fulfillment queue (`/admin/dining-orders` & `/receptionist/dining-orders`).
- **Analytics Charts (`recharts`)**: Interactive Bar and Pie charts in Admin Revenue Reports.
- **Downloadable PDF Invoice (`pdfkit`)**: Branded green/gold tax invoice PDF with room charges, taxes, and dining orders (zero PIN exposure).
- **Emergency SOS Alerts**: One-click guest SOS modal in My Bookings dispatching `CRITICAL` alerts and SMTP emails to Admin & Receptionist with live polling banners.

---

## Project Structure
```text
grand-royal-hotel-booking/
├── client/                  # React (Vite) + Tailwind CSS frontend
│   └── src/
│       ├── api/             # Axios client with JWT interceptor
│       ├── components/      # Navbar, Footer, AIChatbot, PanoramaViewer, Modal, RoomCard, StatusBadge
│       ├── context/         # AuthContext, ToastContext
│       └── pages/           # public/, auth/, customer/, admin/, receptionist/, shared/
├── server/                  # Express + Prisma (SQLite) backend
│   ├── prisma/              # schema.prisma, seed.js, seed-phase3.js
│   └── src/
│       ├── config/          # env, db, mailer
│       ├── middleware/      # JWT auth, RBAC authorize, Zod validation, error handler
│       ├── services/        # booking (overlap-safe), smartLock (bcrypt hash), email templates
│       └── routes/          # auth, rooms, bookings, locks, feedback, contact, admin, receptionist, dining, invoices, alerts
└── README.md
```
