# bunch & co Tracker

A light-mode, mobile-first Progressive Web App (PWA) for **bunch & co** to track high-level daily and campaign results per product — product condition (`Testing`, `Winning`, `Scaling`, `Paused`), total revenue, spend, pending COD/settlements, RTO/loss, net profit, ROAS/ROI, and partner out-of-pocket splits in real time.

## Quick Start

```bash
npm install
npm run dev
```

- **Default Demo PIN**: `1234` *(change anytime in **Settings → 4-Digit Lock PIN**)*
- **Sample Data**: Pre-seeded with 3 realistic product campaigns (`Hair Comb - Main`, `Hair Comb - English Ad`, `Posture Corrector - Reels`). Tap **Settings → Clear Sample Data** whenever you are ready to log live numbers.

## Real-Time Sync Across Both Partners' Phones (Supabase)

Works locally out of the box (including instant cross-tab sync) and upgrades to live cloud sync via **Supabase Realtime**:

1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in Supabase and run [`supabase/schema.sql`](./supabase/schema.sql) (or tap **Copy Supabase SQL setup script** inside **Settings**).
3. Either:
   - Paste your **Project URL** and **Anon Public Key** directly into **Settings → Supabase Real-Time Sync** on both phones (using the same Workspace ID), **or**
   - Copy `.env.example` to `.env` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` before deploying to Vercel / Netlify / Cloudflare Pages.

## Installing on Mobile ("Add to Home Screen")

- **iOS (Safari)**: Tap **Share** → **Add to Home Screen**.
- **Android (Chrome)**: Tap the **⋮** menu → **Add to Home screen / Install app**.
