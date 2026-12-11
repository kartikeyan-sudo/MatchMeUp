# MatchMe - Up | Google Apps Script Database Layer

This folder contains the standalone Google Apps Script Web App that acts as the exclusive REST middleware between the Express.js backend and Google Sheets.

> **Security Rule:** Only the Express backend communicates with this Web App. Never expose `APPS_SCRIPT_URL` or `APPS_SCRIPT_SECRET` in frontend code.

---

## 1. Create a Google Spreadsheet

1. Open [Google Sheets](https://sheets.google.com) and create a new blank spreadsheet named **`MatchMe - Up Database`**.
2. Copy the **Spreadsheet ID** from the browser URL:
   ```text
   https://docs.google.com/spreadsheets/d/<SPREADSHEET_ID>/edit
   ```
3. You do **not** need to create tabs manually—running `setupDatabase()` in step 3 will automatically create and format all 8 worksheets:
   - `Users`
   - `Profiles`
   - `Swipes`
   - `Matches`
   - `Messages`
   - `DailyLikes`
   - `Blocks`
   - `Reports`

---

## 2. Create the Apps Script Project

1. Open [script.google.com](https://script.google.com) (or click **Extensions → Apps Script** inside your spreadsheet).
2. Create a new project named **`MatchMe-Up-API`**.
3. Create script files matching every `.gs` file in this folder (`Config.gs`, `Code.gs`, `Users.gs`, `Profiles.gs`, `Swipes.gs`, `Matches.gs`, `Messages.gs`, `Blocks.gs`, `Reports.gs`) and copy their contents into the Apps Script editor.
4. Set the project timezone to **`Asia/Kolkata`** in **Project Settings → General settings → Time zone** (or ensure `appsscript.json` uses `Asia/Kolkata`).

---

## 3. Configure the Spreadsheet ID and Shared Secret

1. In the Apps Script editor, open **Project Settings** (gear icon on the left).
2. Scroll down to **Script Properties** and click **Add script property**:
   - **`SPREADSHEET_ID`**: Paste the Google Spreadsheet ID copied in Step 1.
   - **`APP_SECRET`**: Generate a strong random secret (for example: `openssl rand -hex 32`).
3. Save the Script Properties.
4. Open `Config.gs`, select `setupDatabase` from the function dropdown at the top, and click **Run** (approve permissions when prompted). Verify that all 8 worksheets appear with header rows in your Google Spreadsheet.

---

## 4. Deploy as a Web App

1. In the Apps Script editor, click **Deploy → New deployment**.
2. Click the gear icon next to **Select type** and choose **Web app**.
3. Add a description (e.g. `v1 production`).

---

## 5. Set Deployment Permissions

Set the deployment options as follows:
- **Execute as:** `Me (your-google-account@gmail.com)`
- **Who has access:** `Anyone`

> **Why "Anyone"?** Express calls this endpoint server-to-server without a Google OAuth user session. Access is still strictly gated by the `APP_SECRET` shared secret verified inside `doPost` and `doGet`.

Click **Deploy**, authorize the script if asked, and copy the **Web app URL** (`https://script.google.com/macros/s/.../exec`).

> **Note on updates:** Whenever you edit any `.gs` file later, choose **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy** so the live Web App picks up your changes.

---

## 6. Configure the Express Backend

In `backend/.env`:

```env
APPS_SCRIPT_URL=https://script.google.com/macros/s/<DEPLOYMENT_ID>/exec
APPS_SCRIPT_SECRET=<the-exact-APP_SECRET-from-step-3>
```

---

## 7. Security & Concurrency Notes

- **Shared-Secret Authentication:** Every `POST` request sends `{ secret, action, payload }` over HTTPS. `verifySecret_()` rejects missing or mismatched secrets immediately.
- **LockService:** Critical mutations (`upsertUser`, `upsertProfile`, `recordSwipe`, `sendMessage`, `cleanupExpiredMessages`, `blockUser`, `createReport`, `deleteUserAccount`) acquire `LockService.getScriptLock()` to prevent race conditions (such as exceeding 5 daily Likes or 6 match messages under simultaneous requests).
- **Daily Message Cleanup Trigger:** The Express backend triggers `cleanupExpiredMessages` daily via cron. As an additional safeguard, you can run `installDailyCleanupTrigger()` once in the Apps Script editor to register an Apps Script daily time-driven trigger at 01:00 IST.
