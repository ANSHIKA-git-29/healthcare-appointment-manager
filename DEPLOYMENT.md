# Deployment Guide

This guide deploys the backend to **Render** (or Railway) and the frontend to **Vercel**, using
**MongoDB Atlas** for the database — all free-tier friendly.

## 1. Database — MongoDB Atlas

1. Create a free cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas).
2. Create a database user and note the connection string.
3. Under **Network Access**, allow access from anywhere (`0.0.0.0/0`) for simplicity, or add your
   hosting provider's IP ranges.
4. Copy the connection string into `MONGO_URI`.

## 2. Backend — Render

1. Push the `backend/` folder to a GitHub repository (root of the repo, or as a subfolder with
   Render's "Root Directory" setting pointed at `backend`).
2. On [render.com](https://render.com), create a **New Web Service** from that repo.
3. Settings:
   - **Root Directory**: `backend` (if monorepo)
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Node version**: 18+
4. Add all variables from `backend/.env.example` under **Environment**. Set `CLIENT_URL` to your
   deployed Vercel frontend URL (step 3), and `GOOGLE_REDIRECT_URI` to
   `https://<your-render-service>.onrender.com/api/calendar/oauth/callback` (also add this exact
   URL as an authorized redirect URI in Google Cloud Console).
5. Deploy. Once live, run the seed script once via Render's shell tab: `npm run seed`.

**Railway** is an equally good alternative: create a project from the GitHub repo, set the root
directory to `backend`, add the same environment variables, and Railway auto-detects
`npm install` / `npm start`.

## 3. Frontend — Vercel

1. Push `frontend/` to GitHub (same repo is fine).
2. On [vercel.com](https://vercel.com), import the project, set **Root Directory** to `frontend`.
3. Framework preset: **Vite**. Build command `npm run build`, output directory `dist` (Vercel
   detects these automatically for Vite).
4. Add environment variable `VITE_API_BASE_URL` = `https://<your-render-service>.onrender.com/api`.
5. Deploy. Once live, go back to Render and update `CLIENT_URL` to this Vercel URL, then redeploy
   the backend so CORS allows requests from it.

## 4. Post-deployment checklist

- [ ] Visit `https://<backend>/api/health` — should return `{"status":"ok", ...}`.
- [ ] Log in as admin (seeded account) on the deployed frontend.
- [ ] Create a doctor, set working hours, and confirm slots appear on the patient side.
- [ ] Complete a full booking as a patient and confirm the confirmation email arrives.
- [ ] Confirm the Google Calendar event appears on the clinic calendar (or check
      `appointment.googleCalendar.lastError` in the DB if not, per the Google Calendar Setup
      section in the README).
- [ ] Mark a doctor on leave for a date with an existing booking and confirm the patient receives
      a cancellation email.

## 5. Free-tier notes

- Render's free web services spin down after inactivity; the first request after idling will be
  slow (cold start). This is acceptable for an assignment demo but worth mentioning to reviewers.
- Render's cron-based background jobs (medication reminders, email retries) run *inside* the same
  Node process via `node-cron`, so they only fire while the service is awake. For a production
  deployment beyond this assignment, a dedicated worker service or an external scheduler (e.g.
  Render Cron Jobs) would be more reliable.
