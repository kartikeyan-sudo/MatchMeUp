# MatchMe - Up

**Swipe. Match. Connect.**

A complete, mobile-first full-stack university dating web application built for students to discover, match, and connect with other students.

> **Disclaimer:** MatchMe - Up is an unofficial application and is **not affiliated with any university**. Users register with personal email addresses and self-declare their university information. University fields are not officially verified.

---

## Architecture Overview

```text
React Frontend (Vite + Tailwind + Framer Motion)
        │  Supabase Auth (JWT) + REST over HTTPS
        ▼
Express.js Backend (Node.js)
        │  ├─► Supabase Auth (JWT Verification + Admin User Deletion)
        │  ├─► Cloudinary (Signed Image Uploads & Deletion)
        │  ├─► Cron Scheduler (Daily 7-Day Message Cleanup)
        │  └─► Google Apps Script Web App (Shared-Secret JSON API)
        ▼
Google Sheets Database (8 Worksheets)
```

- **Frontend** never communicates with Google Sheets or Google Apps Script directly, and never holds the Supabase service-role key or Apps Script secret.
- **Backend** enforces all critical business rules (18+ validation, email verification gate, 5 daily Likes in `Asia/Kolkata` IST, 6-message collective match chat cap, 7-day message expiration, block/report safety, and admin moderation).
- **Google Apps Script** acts as the exclusive REST middleware to Google Sheets using `LockService`, batch row operations, and duplicate prevention.

---

## Project Structure

```text
matchme-up/
├── frontend/             # React + Vite + Tailwind + Framer Motion + Supabase Auth
├── backend/              # Node.js + Express + Cloudinary + Cron + Apps Script Client
├── google-appscript/     # Google Apps Script (.gs) database middleware & triggers
├── README.md
└── .gitignore
```

---

## Core Features & Business Rules

1. **Authentication (Supabase Auth)**
   - Personal email signup (no `.edu` requirement) with email verification required before profile activation.
   - Password reset, session persistence, logout, and JWT-protected backend routes.
   - Minimum age 18+ enforced at registration/onboarding.

2. **Student Profile & Cloudinary Photos**
   - Full name, DOB (auto-calculated age), gender, self-declared university, course/department, academic year, bio, interests, discovery preferences, and multi-photo gallery.
   - Signed uploads routed through the Express backend to Cloudinary with file type & size validation, replacement, and deletion.

3. **Tinder-Style Discover Swipe Deck**
   - Smooth Framer Motion drag/rotation/exit animations, `LIKE`/`PASS` stamps, and action buttons.
   - Filters out self, already swiped users, blocked users, existing matches, incomplete profiles, and respects discovery preferences.

4. **Daily Like Limit (5/Day in IST)**
   - Exactly **5 Likes per day** per user, resetting at **00:00 IST (`Asia/Kolkata`)**.
   - Unlimited left swipes (Passes). Duplicate Likes do not consume quota. Persists across refreshes and logins.

5. **Matching Engine & 6-Message Chat**
   - Mutual Likes create a unique match with an animated **"IT'S A MATCH!"** modal.
   - Each match allows **6 messages total collectively** across both users. After the 6th message, the chat locks permanently as read-only while keeping the match visible.

6. **7-Day Automatic Message Deletion**
   - Every message gets `expires_at = created_at + 7 days`.
   - Automated daily backend cron job + optional Google Apps Script time-driven trigger permanently remove expired message rows without logging message contents.

7. **Safety, Blocking, Reporting & Moderation**
   - Block users (immediately hides profiles and conversations).
   - Report users (`Fake profiles`, `Harassment`, `Inappropriate content`, `Impersonation`, `Spam`, `Other`).
   - Basic Admin Moderation panel for reviewing reports and removing violating accounts.

---

## Quick Setup Order

1. **Google Sheets & Apps Script (`google-appscript/README.md`)**
   - Create a Google Spreadsheet, paste the `.gs` files into Apps Script, set `APP_SECRET` in Script Properties, run `setupDatabase()`, and deploy as a Web App.
2. **Supabase Project**
   - Create a Supabase project, enable Email Auth with email confirmation enabled, and copy `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
3. **Cloudinary Account**
   - Copy `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`.
4. **Backend (`backend/README.md` / `.env.example`)**
   - Configure `backend/.env` (including `FRONTEND_URL` and `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` for verification emails), run `npm install`, and start with `npm run dev` or `npm start`.
5. **Frontend (`frontend/README.md` / `.env.example`)**
   - Configure `frontend/.env`, run `npm install`, and start with `npm run dev`.

---

## Deployment Guide

- **Google Apps Script**: Deploy -> New deployment -> Web app -> Execute as **Me**, Who has access **Anyone** -> copy Web App URL into backend `APPS_SCRIPT_URL`.
- **Backend (Render)**: Deploy `backend/` as a Web Service (`npm install` / `npm start`) with all environment variables from `backend/.env.example`.
- **Frontend (Vercel)**: Deploy `frontend/` (`npm run build`, output `dist/`) with `VITE_API_URL`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY`. Add Vercel URL to Supabase Auth Redirect URLs and backend `CORS_ORIGIN`.
