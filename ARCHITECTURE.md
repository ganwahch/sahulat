# Sahulat — Architecture

## System diagram

```mermaid
flowchart LR
    subgraph Client["Frontend — React + Vite (port 5173)"]
        UI["Pages & Components\n(Redux Toolkit, React Router)"]
        AX["Axios instance\n(JWT attached via interceptor)"]
        UI --> AX
    end

    subgraph Server["Backend — Node + Express + Socket.IO (port 5000)"]
        MW["Middleware\nprotect (JWT) → authorize (RBAC) → ownership"]
        CTRL["Controllers\nauth / provider / service / booking / payment / notification / admin"]
        MULTER["Multer upload"]
        SIO["Socket.IO (JWT-authenticated)\nrooms: user:&lt;id&gt;\nemits: notification:new, job:new, booking:updated"]
        MW --> CTRL
        CTRL --> MULTER
        CTRL --> SIO
    end

    DB[("MongoDB\nUsers, Services, Providers,\nBookings (+history), Payments,\nNotifications, Reviews, Counter")]
    FS[["Local file storage\nserver/uploads/\n(Cloudinary-ready)"]]

    AX -- "HTTPS/JSON\nBearer <JWT>" --> MW
    AX == "WebSocket\nauth: JWT" ==> SIO
    CTRL -- "Mongoose" --> DB
    MULTER -- "files" --> FS
    AX -. "static /uploads" .-> FS

    PUB["Public tracking page\n/track/:trackingNumber\n(QR target, no auth)"] --> MW
```

## Request flow (example: pay for a booking)

```
Customer clicks "Pay"
  → Axios POST /api/bookings/:id/pay  { idempotencyKey }   (Bearer JWT)
    → protect: verify JWT, load user
      → authorize("customer")
        → paymentController.payBooking
            1. key already used?  → return existing receipt (no double charge)
            2. owns the booking?  → else 403
            3. atomic wallet debit (walletBalance >= amount)
            4. create Payment (unique idempotencyKey)
            5. mark booking paid + store a notification
          → 201 { payment, walletBalance }
```

## Data model (key relationships)

```
User (1) ──< Booking >── (1) Service
 │  role: customer|provider|admin
 │
 ├─ (1─1) ProviderProfile   # documents, verificationStatus, rating
 ├─ (1─N) Notification
 └─ (1─N) Payment

Booking
 ├─ customer → User
 ├─ provider → User
 ├─ statusHistory[]   # append-only, immutable
 └─ (1─1) Payment, (1─1) Review

Counter   # atomic sequence for tracking numbers SH-2026-0001
```

## Security model
- **Authentication:** stateless JWT (signed with `JWT_SECRET`), sent as a Bearer token.
- **Passwords:** bcrypt hashed (salt rounds 10) via a Mongoose pre-save hook; never returned (`select:false`).
- **Authorization:** two layers — role (`authorize`) and ownership (per-controller checks).
- **Admin gate:** registering an admin requires a secret invite code.
- **Idempotency:** unique `idempotencyKey` + atomic wallet update prevent double charges.
- **Uploads:** type + size limited; served read-only from `/uploads`.
```
