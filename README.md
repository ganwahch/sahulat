# Sahulat — Services Platform (MERN)

> FemHack 2026 · Track MWAD (Final) · *one app for everyday services*

A secure full-stack marketplace where **customers** book home & health services,
**providers** manage jobs through a strict status lifecycle, and **admins** run the
marketplace. Every sensitive action is checked on the backend by **role and ownership**.

---

## ⚠️ AI tools declaration (per event rules)

This project was built with the help of an **AI coding assistant (Claude)** for
scaffolding, boilerplate and documentation. All code is commented and I can
explain every file, function and design decision. Business logic, the booking
state machine, the RBAC rules and the idempotent payment were designed and
reviewed by me.

## Real-time (Socket.IO)

**Socket.IO is implemented.** Sockets are **JWT-authenticated** (token sent in the
handshake; each user joins a private room `user:<id>`). Live events:

| Event | Sent to | When |
|---|---|---|
| `notification:new` | the user | any stored notification is created (badge + toast update instantly) |
| `job:new` | the provider | a customer books them (new-job alert) |
| `booking:updated` | customer + provider | status changes or payment completes (live status page/list) |

Notifications are still stored in MongoDB (unread count + mark-as-read), so a user
who was offline sees everything on reconnect via the REST endpoints; the socket
adds the instant push on top. A 20s poll remains as a safety fallback.

---

## ✅ Features → rubric mapping

| Rubric item | Where it lives |
|---|---|
| **Backend security: JWT, bcrypt, RBAC (20)** | `middleware/auth.js`, `middleware/rbac.js`, `models/User.js` (bcrypt pre-save), `utils/token.js` |
| **Booking lifecycle + history (20)** | `models/Booking.js` (state machine + immutable `statusHistory`), `controllers/bookingController.js` |
| **Socket.IO real-time + stored notifications (15)** | `config/socket.js` (JWT sockets), `utils/notify.js` (store + emit), live events in booking/payment controllers; `models/Notification.js`, `controllers/notificationController.js` |
| **Wallet payment with idempotency (10)** | `controllers/paymentController.js`, `models/Payment.js` (unique `idempotencyKey`) |
| **Provider verification + uploads (10)** | `middleware/upload.js` (Multer), `controllers/providerController.js`, `models/ProviderProfile.js` |
| **Frontend UX + admin dashboard (10)** | `client/src/pages/**`, `controllers/adminController.js` (aggregation) |
| **Code quality, docs, architecture (10)** | commented code, this README, `ARCHITECTURE.md`, Postman collection |

**Stretch goals included:** real **QR code** on each receipt (opens the public
tracking page `/track/:trackingNumber`), **reviews** with rating aggregation,
**CSV export** of booking reports (admin).

---

## 🧱 Tech stack

- **Frontend:** React + Vite, Tailwind CSS, React Router, Redux Toolkit, Axios, React Hook Form
- **Backend:** Node.js + Express (REST), Socket.IO (real-time), JWT, bcryptjs, Multer (local disk uploads)
- **Database:** MongoDB + Mongoose

---

## 🚀 Getting started

**Prerequisites:** Node.js 18+ and a running MongoDB (local `mongodb://127.0.0.1:27017` or Atlas).

### 1) Backend
```bash
cd server
npm install
cp .env.example .env        # then edit values (Windows: copy .env.example .env)
npm run seed                # creates demo users, services, a sample booking
npm run dev                 # starts API on http://localhost:5000
```

### 2) Frontend
```bash
cd client
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api
npm run dev                 # starts app on http://localhost:5173
```

### Seeded logins (after `npm run seed`)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@sahulat.pk` | `Admin@123` |
| Customer | `customer@sahulat.pk` | `Customer@123` |
| Provider (verified) | `provider@sahulat.pk` | `Provider@123` |
| Provider (pending) | `provider2@sahulat.pk` | `Provider@123` |

Admin invite code (to register new admins): `SAHULAT-ADMIN-2026` (from `.env`).

---

## 🔐 Environment variables (`server/.env`)

| Key | Meaning |
|---|---|
| `PORT` | API port (default 5000) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign JWTs |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `ADMIN_INVITE_CODE` | Code required to register an admin |
| `CLIENT_URL` | Allowed CORS origin (frontend) |

> **Never commit a real `.env`.** Only `.env.example` is committed.

---

## 📡 API reference (base: `/api`)

### Auth
| Method | Route | Access | Notes |
|---|---|---|---|
| POST | `/auth/register` | public | admin role needs `adminInviteCode` |
| POST | `/auth/login` | public | returns `{ token, user }` |
| GET | `/auth/me` | any auth | current user |

### Services
| GET | `/services` | public | `?category=&q=` |
| POST | `/services` | admin | add service |

### Providers
| POST | `/providers/apply` | provider | multipart, field `documents` (files) |
| GET | `/providers/me` | provider | own profile/status |
| GET | `/providers` | public | verified only (badge) |
| GET | `/providers/pending` | admin | applications to review |
| PATCH | `/providers/:id/verify` | admin | |
| PATCH | `/providers/:id/reject` | admin | body `{ reason }` |
| GET | `/providers/:userId/reviews` | public | |

### Bookings
| POST | `/bookings` | customer | `{ serviceId, area, address?, providerId?, scheduledFor? }` |
| GET | `/bookings` | any auth | role-scoped; `?status=&category=&area=&q=` |
| GET | `/bookings/:id` | owner/admin | |
| PATCH | `/bookings/:id/status` | provider/admin (customer may cancel) | `{ status, note? }` |
| POST | `/bookings/:id/pay` | customer | `{ idempotencyKey }` |
| GET | `/bookings/:id/receipt` | owner/admin | |
| POST | `/bookings/:id/review` | customer | `{ rating, comment? }` |

### Notifications
| GET | `/notifications` | auth | latest 50 |
| GET | `/notifications/unread-count` | auth | |
| PATCH | `/notifications/:id/read` | auth (owner) | |
| PATCH | `/notifications/read-all` | auth | |

### Admin & public
| GET | `/admin/dashboard` | admin | aggregated stats + revenue |
| GET | `/admin/bookings.csv` | admin | CSV export of all bookings |
| GET | `/track/:trackingNumber` | **public** | limited info (QR target) |
| GET | `/health` | public | health check |

A ready-to-import **Postman collection** is at `Sahulat.postman_collection.json`.

---

## 🧠 How the hard parts work (for the viva)

- **RBAC & ownership:** `protect` verifies the JWT and loads the fresh user;
  `authorize(...roles)` gates by role; controllers additionally check *ownership*
  (e.g. only a booking's customer can pay for it) via `ensureOwnerOrAdmin` or an
  inline check. Roles are embedded in the JWT but the user is re-loaded so a
  deleted/changed account can't keep access.
- **Booking state machine:** `ALLOWED_TRANSITIONS` defines what each status can
  move to. The controller rejects illegal jumps (e.g. Requested → Completed) and
  rejects changes to terminal states (Completed/Cancelled). Each change **pushes**
  a new entry to `statusHistory` — entries are never edited or deleted.
- **Idempotent payment:** the client sends a unique `idempotencyKey`. If the same
  key arrives again (a retry), the server returns the *existing* payment instead
  of charging again. The wallet is debited with an **atomic** conditional update
  (`walletBalance >= amount`), and a **unique index** on `idempotencyKey` is the
  final safety net against races (duplicate is refunded).
- **Uploads:** Multer stores files on local disk (`server/uploads`) with a size
  limit and type filter (JPG/PNG/PDF). For production this swaps to Cloudinary;
  the rest of the code only cares about the stored file URL.

---

## 📁 Project structure
```
server/
  src/
    config/db.js            # Mongo connection
    models/                 # User, Service, ProviderProfile, Booking, Payment, Notification, Review, Counter
    middleware/             # auth (JWT), rbac (roles+ownership), upload (Multer), error
    controllers/            # auth, provider, service, booking, payment, notification, admin, track, review
    routes/                 # one router per resource + index
    utils/                  # token, ids, notify, asyncHandler, ApiError
    seed/seed.js            # demo data + seeded users
    server.js               # app entry
client/
  src/
    features/auth/          # Redux Toolkit auth slice
    components/             # Navbar, ProtectedRoute, StatusBadge
    pages/                  # services, booking, provider/*, admin/*, public track
    lib/api.js              # Axios instance + interceptors
```

## License
MIT (educational / hackathon use).
