# Reservation Helper Mobile Web

Standalone mobile web application for Reservation Helper.

## Features

- Device ID + access key activation flow (no email login)
- Separate mobile-only Stripe billing flow
- Free/Pro feature gating
- Web Push subscription and notifications
- Local profile/config storage
- Run launcher and userscript integration for reservation pages

## Local Setup

```bash
cd /Users/tron/Downloads/rolex-monorepo-main/rolex-reservation-helper-mobile-web
npm run dev
```

Open:

- `http://localhost:5173/index.html`

Configure API URL and VAPID key in `app-config.js`.
