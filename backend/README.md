# MatchMe - Up | Backend API (Node.js + Express)

REST API server handling authentication verification (Supabase JWT), Cloudinary signed image uploads, business rule validation (18+ age check, 5 daily Likes in IST, 6-message collective match cap), scheduled 7-day message cleanup, and communication with the Google Apps Script Web App.

---

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your credentials:
   ```bash
   cp .env.example .env
   ```
3. Run locally:
   ```bash
   npm run dev
   ```
4. Run tests:
   ```bash
   npm test
   ```

---

## API Endpoints

| Method | Endpoint | Description | Auth |
| --- | --- | --- | --- |
| GET | `/api/health` | Health & IST date check | Public |
| POST | `/api/auth/signup` | Create user & send SMTP verification link | Public |
| POST | `/api/auth/resend-verification` | Resend SMTP verification link for unverified users | Public |
| POST | `/api/users` | Create/update base user details (18+ enforced) | Verified JWT |
| GET | `/api/users/me` | Get current user, profile, & daily likes | Verified JWT |
| PUT | `/api/users/me` | Update user & profile fields | Verified JWT |
| DELETE | `/api/users/me` | Permanently delete account (Cloudinary + Sheets + Supabase) | Verified JWT |
| GET | `/api/profiles/discover` | Get filtered swipe deck + daily likes | Verified JWT |
| GET | `/api/profiles/:id` | Get public profile | Verified JWT |
| PUT | `/api/profiles/:id` | Update bio, interests, preferences, photos | Verified JWT |
| POST | `/api/images/signature` | Get signed Cloudinary upload parameters | Verified JWT |
| POST | `/api/images/upload` | Upload image through backend via signed Cloudinary stream | Verified JWT |
| POST | `/api/images/delete` | Delete image by `publicId` in body | Verified JWT |
| DELETE | `/api/images/:publicId(*)` | Delete image by `publicId` param | Verified JWT |
| POST | `/api/swipes` | Record `LIKE` or `PASS` and create match if mutual | Verified JWT |
| GET | `/api/swipes/daily-likes` | Get today's IST like count (`X/5`) | Verified JWT |
| GET | `/api/matches` | List active & locked matches | Verified JWT |
| GET | `/api/matches/:matchId` | Get match details | Verified JWT |
| GET | `/api/messages/:matchId` | List non-expired messages + remaining count | Verified JWT |
| POST | `/api/messages/:matchId` | Send message (max 6 collective) | Verified JWT |
| POST | `/api/blocks` | Block a user | Verified JWT |
| GET | `/api/blocks` | List blocked users | Verified JWT |
| DELETE | `/api/blocks/:userId` | Unblock a user | Verified JWT |
| POST | `/api/reports` | Report a user | Verified JWT |
| GET | `/api/admin/reports` | List moderation reports | Admin |
| PATCH | `/api/admin/reports/:reportId` | Update report status | Admin |
| DELETE | `/api/admin/users/:userId` | Remove violating account | Admin |
| POST | `/api/admin/cleanup-messages` | Trigger 7-day expired message cleanup | Admin |

---

## Scheduled 7-Day Message Cleanup

The backend schedules `startMessageCleanupJob()` using `node-cron` in timezone `Asia/Kolkata` (default `5 0 * * *` = 00:05 IST daily). It invokes the Apps Script `cleanupExpiredMessages` action and logs only aggregate counts (`deleted_count`, `remaining_count`, `executed_at`) without ever logging message content.

If deploying on a serverless or sleeping instance (such as Render free tier), you can also call `POST /api/admin/cleanup-messages` from an external scheduler or enable the native Apps Script trigger `installDailyCleanupTrigger()`.
