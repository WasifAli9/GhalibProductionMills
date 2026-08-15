# Mill Control & Monitoring System (PERN)

Web app for live mill status, structured stoppage recording, history, and analytics.

## Stack

- PostgreSQL (local install / pgAdmin)
- Express / Node.js
- React (Vite)

## Run locally

1. PostgreSQL 18 should already be running (pgAdmin). The app uses database `mill_control` on `127.0.0.1:5432`.

2. First-time setup (once):

```bash
npm run install:all
cd backend
npm run migrate
npm run seed
cd ..
```

3. Start backend and frontend together:

```bash
npm run dev
```

- Website: http://localhost:4000
- API: http://localhost:5006

In pgAdmin, connect to **PostgreSQL 18** → database **mill_control** (user `mill` / password `mill`).

## Demo logins

| Role | Username | Password |
|------|----------|----------|
| Production Officer | officer1 (also officer2–4) | officer123 |
| Production Engineer | engineer | engineer123 |
| Management | management | manage123 |

Login is required to view the live dashboard, stop/start mills, history, analytics, or manage reasons.

Hall 2 includes mill **S20** as a placeholder because the client list repeated S16. Confirm the 12th unique mill ID with the client.

## Mobile app (Expo Go)

The `mobile/` app mirrors the web dashboard with the same backend API and JWT auth.

It targets **Expo SDK 54** so it works with the Expo Go app from the Play Store / App Store.

### Setup

1. Install dependencies (included in `npm run install:all`, or run `npm install --prefix mobile`).
2. Copy env and set your PC **LAN IP** (phone and PC must be on the same Wi‑Fi):

```bash
cp mobile/.env.example mobile/.env
```

Edit `mobile/.env`:

```env
EXPO_PUBLIC_API_URL=http://YOUR_LAN_IP:5006
EXPO_PUBLIC_API_URL_PROD=https://api.yourdomain.com
EXPO_PUBLIC_APP_ENV=development
```

Find your LAN IP on Windows: `ipconfig` → IPv4 Address (e.g. `192.168.1.100`).

3. Start the backend (`npm run dev` or backend only), then start Expo:

```bash
npm run mobile
```

4. Scan the QR code with **Expo Go** on your phone.

Native HTTP does not use browser CORS — no backend changes are required. Socket.IO real-time updates work when `EXPO_PUBLIC_API_URL` points at your LAN IP (not `localhost`).

### Production API

Set `EXPO_PUBLIC_APP_ENV=production` and `EXPO_PUBLIC_API_URL_PROD` to your deployed API URL before building a standalone app.

### Demo logins

Same as web: `officer1` / `officer123`, `engineer` / `engineer123`, `management` / `manage123`.
