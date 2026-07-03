# Healthcare Appointment & Follow-up Manager

A full-stack clinic platform with separate portals for **Admin**, **Doctor**, and **Patient**.
Patients book appointments and describe symptoms in advance; an LLM generates a pre-visit summary
with urgency level for the doctor; after the visit, the doctor's clinical notes and prescription
are converted into a patient-friendly summary. Both sides are kept in sync via email and Google
Calendar, and medication reminders are sent automatically based on the prescription schedule.

## Tech Stack

| Layer      | Technology |
|------------|------------|
| Frontend   | React 18 + Vite, Tailwind CSS, React Router, Axios |
| Backend    | Node.js, Express.js |
| Database   | MongoDB + Mongoose |
| Auth       | JWT (httpOnly cookie + Bearer token), role-based authorization |
| Email      | Nodemailer (SMTP - Gmail / SendGrid / Mailtrap, etc.) |
| Calendar   | Google Calendar API (OAuth 2.0) |
| AI         | Gemini API (default) or OpenAI API |
| Scheduler  | node-cron (medication reminders, email retries, appointment reminders) |

## Project Structure

```
healthcare-appointment-manager/
├── backend/
│   ├── src/
│   │   ├── config/          # DB connection, app-wide constants
│   │   ├── models/          # Mongoose schemas
│   │   ├── controllers/     # Route handlers (business logic)
│   │   ├── routes/          # Express routers
│   │   ├── middleware/      # auth, role, validation, error handling
│   │   ├── services/        # email, AI, Google Calendar, slot computation
│   │   ├── jobs/             # cron jobs (reminders, retries)
│   │   ├── utils/            # ApiError, ApiResponse, asyncHandler, seed script
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── pages/            # admin/, doctor/, patient/, auth/
│   │   ├── components/       # Navbar, SlotPicker, StatusBadge, ProtectedRoute...
│   │   ├── layouts/          # DashboardLayout (sidebar)
│   │   ├── context/          # AuthContext
│   │   ├── api/               # axios instance + endpoint wrappers
│   │   └── App.jsx
│   ├── .env.example
│   └── package.json
├── SYSTEM_DESIGN.md
├── DEPLOYMENT.md
└── README.md
```

## Getting Started (Local Development)

### Prerequisites
- Node.js 18+
- A MongoDB connection string (MongoDB Atlas free tier works well)
- SMTP credentials for sending email (Gmail App Password, Mailtrap, SendGrid, etc.)
- A Google Cloud project with the Calendar API enabled (see below)
- A Gemini API key (or OpenAI API key)

### 1. Backend

```bash
cd backend
cp .env.example .env    # fill in your values (see table below)
npm install
npm run seed             # creates the first admin user (from ADMIN_EMAIL / ADMIN_PASSWORD in .env)
npm run dev               # starts on http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env    # set VITE_API_BASE_URL if not using the default
npm install
npm run dev               # starts on http://localhost:5173
```

### 3. Log in
- **Admin**: use the email/password you set as `ADMIN_EMAIL` / `ADMIN_PASSWORD` before running `npm run seed`.
- **Doctor**: created by the admin from the "Manage Doctors" screen (temporary password set at creation).
- **Patient**: self-registers from the "Register" page.

## Environment Variables (Backend)

See `backend/.env.example` for the full list with inline comments. Key groups:

| Group | Variables |
|---|---|
| Server | `PORT`, `NODE_ENV`, `CLIENT_URL` |
| MongoDB | `MONGO_URI` |
| JWT | `JWT_SECRET`, `JWT_EXPIRES_IN` |
| Admin bootstrap | `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` |
| Email | `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_SECURE`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM` |
| Google Calendar | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `GOOGLE_CLINIC_REFRESH_TOKEN` |
| AI | `AI_PROVIDER` (`gemini` or `openai`), `GEMINI_API_KEY`, `GEMINI_MODEL`, `OPENAI_API_KEY`, `OPENAI_MODEL` |
| Cron | `MEDICATION_REMINDER_CRON`, `EMAIL_RETRY_CRON`, `APPOINTMENT_REMINDER_CRON` |
| Booking | `SLOT_HOLD_MINUTES` |

## Google Calendar Setup

The assignment calls for calendar events to be created for both patient and doctor on booking. To
keep this achievable for an assignment (without building a full per-user OAuth flow for every
doctor), the system uses **two complementary mechanisms**:

1. **Clinic-level calendar (always used)** - a single Google account (e.g. a shared clinic Gmail)
   authorizes the app once, and its refresh token is stored in `GOOGLE_CLINIC_REFRESH_TOKEN`. Every
   booking creates an event on this calendar with both patient and doctor added as **attendees**
   (they receive an email invite from Google automatically, in addition to our own confirmation
   email).
2. **Patient's personal calendar (optional, per-patient OAuth)** - from their profile page, a
   patient can click "Connect Google Calendar" to additionally get the event created directly on
   their own calendar. This uses the standard OAuth 2.0 consent flow.

### Steps to obtain `GOOGLE_CLINIC_REFRESH_TOKEN`
1. Go to [Google Cloud Console](https://console.cloud.google.com/) → create a project → enable the
   **Google Calendar API**.
2. Create OAuth 2.0 credentials (Web application). Add `GOOGLE_REDIRECT_URI` (e.g.
   `http://localhost:5000/api/calendar/oauth/callback`) as an authorized redirect URI.
3. Copy the Client ID / Client Secret into `.env`.
4. Visit the consent URL once (you can temporarily hit
   `GET /api/patient/me/calendar/connect` while logged in as any user, or use Google's
   [OAuth Playground](https://developers.google.com/oauthplayground)) authorizing the
   `https://www.googleapis.com/auth/calendar.events` scope with the clinic's Google account.
5. Copy the resulting `refresh_token` into `GOOGLE_CLINIC_REFRESH_TOKEN`.

If these variables are left blank, the app **still works** - calendar sync is skipped gracefully
and a warning is logged, per the "system must not break" requirement.

## LLM Prompts Used

**Pre-visit summary** (`services/aiService.js#generatePreVisitSummary`):
> "Analyse these symptoms and return: urgency level (Low / Medium / High), chief complaint, and
> three suggested questions for the doctor. Symptoms: `<symptoms>`"

**Post-visit summary** (`services/aiService.js#generatePostVisitSummary`):
> "Convert these clinical notes into a patient-friendly summary with medication schedule and
> follow-up steps: `<notes>`"

Both prompts additionally instruct the model to return strict JSON so the response can be parsed
reliably. If the AI call fails for any reason (timeout, bad key, malformed response), the service
returns a safe fallback object (`failed: true`) instead of throwing, so booking and visit
completion are never blocked by an AI outage. The UI shows a small "(fallback used)" note whenever
this happens.

## Database Schema (Mongoose Models)

- **User** - shared auth table for all roles (`admin` / `doctor` / `patient`), hashed password, email.
- **Doctor** - profile linked to a `User`; `specialisation`, `slotDurationMinutes`, `workingHours[]`
  (per-weekday start/end time), `leaves[]` (explicit leave dates).
- **Patient** - profile linked to a `User`; health details, optional Google refresh token for
  personal calendar sync.
- **Appointment** - the core booking entity. `status` ∈ `held | booked | completed | cancelled | no_show`.
  Stores symptoms, AI pre-visit summary, clinical notes, prescription, AI post-visit summary, and
  Google Calendar event IDs. See **SYSTEM_DESIGN.md** for how double-booking is prevented at the
  index level.
- **MedicationReminder** - one row per scheduled dose, generated from the prescription's frequency
  and duration; the cron job just queries for due, unsent rows.
- **EmailLog** - every outbound email is logged before sending; used both as an audit trail and as
  the retry queue for the background email-retry job.

## API Overview

All protected routes require `Authorization: Bearer <token>` (or the httpOnly cookie set on login).

| Method | Route | Role | Description |
|---|---|---|---|
| POST | `/api/auth/register` | public | Patient self-registration |
| POST | `/api/auth/login` | public | Login (any role) |
| GET | `/api/auth/me` | any | Current user |
| POST | `/api/admin/doctors` | admin | Create doctor |
| GET/PUT/DELETE | `/api/admin/doctors/:id` | admin | View/update/deactivate doctor |
| POST | `/api/admin/doctors/:id/leave` | admin | Mark leave day; cancels bookings + notifies patients |
| GET | `/api/doctors?search=&specialisation=` | any | Search doctors |
| GET | `/api/doctors/:id/slots?date=` | any | Available slots for a date |
| POST | `/api/patient/me/appointments/hold` | patient | Step 1: atomically hold a slot |
| POST | `/api/patient/me/appointments/:id/confirm` | patient | Step 2: submit symptoms, confirm booking |
| DELETE | `/api/patient/me/appointments/:id` | patient | Cancel appointment |
| GET | `/api/doctor/me/appointments` | doctor | List own appointments |
| POST | `/api/doctor/me/appointments/:id/visit` | doctor | Submit notes/prescription, generates summary |

Full route definitions are in `backend/src/routes/`.

## Deployment

See **DEPLOYMENT.md** for step-by-step instructions (Render/Railway for backend, Vercel for frontend).

## System Design

See **SYSTEM_DESIGN.md** for the write-up covering double-booking prevention, doctor leave
conflict handling, slot hold mechanism, and notification failure handling.
