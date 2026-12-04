# bunch & co Tracker

A light-mode, mobile-first Progressive Web App (PWA) for **bunch & co** (Founders: **Shibin & Shamil**) built around a simple **1 Campaign = 1 Product** daily tracking workflow.

## Features

- **Opens directly to the dashboard** (no PIN or login wall)
- **Overview**: Date filter (`Today | This Week | This Month | All Time`), Net Profit / Loss hero card, Total Ad Spend, Total Orders (COD vs. Prepaid), Total RTO Losses, and Products (Campaigns) list
- **Inside a Product**: Tap any product to see its totals, log daily results (Date, Daily Ad Spend, COD Orders, Prepaid Orders, optional RTO Loss) with auto-calculated Revenue, Supplier Cost, and Net Profit (plus manual override), and browse its day-by-day history
- **Dedicated RTO Losses Tab**: Track total RTO losses across all products, view the RTO log, and add standalone RTO entries that automatically deduct from Net Profit
- **Real-Time Sync (Supabase)**: Connect Supabase in **Settings** (or via `.env`) so Shibin & Shamil see the exact same live data on both phones

## Quick Start

```bash
npm install
npm run dev
```

## Real-Time Sync Setup (Supabase)

1. Create a free project at [supabase.com](https://supabase.com).
2. Run [`supabase/schema.sql`](./supabase/schema.sql) once in the Supabase SQL Editor (or copy it directly from **Settings → Live Sync**).
3. Enter the same **Project URL**, **Anon Public Key**, and **Workspace ID** in **Settings** on both phones (or configure `.env` from `.env.example`).

## Install on Mobile ("Add to Home Screen")

- **iPhone (Safari)**: Share → **Add to Home Screen**
- **Android (Chrome)**: ⋮ menu → **Install app**
