# MatchMe - Up | Frontend (React + Vite + Tailwind + Framer Motion)

Mobile-first dating web application for university students.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Fill in `VITE_API_URL`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY`.
   > Never place `SUPABASE_SERVICE_ROLE_KEY` or `APPS_SCRIPT_SECRET` in frontend environment variables.
3. Start development server:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```

## Vercel Deployment

- Root Directory: `frontend`
- Build Command: `npm run build`
- Output Directory: `dist`
- `vercel.json` is included so React Router paths (`/discover`, `/auth/callback`, `/chat/:id`, etc.) resolve cleanly on refresh.
