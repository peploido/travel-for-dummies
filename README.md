# Travel for Dummies (v2)

A fast, AI-agentic travel briefing dashboard built as a portfolio showcase for an **AI Product Manager**.

## What's Fixed & Optimized in v2
- **Fast Server-Side Autocomplete (`GET /api/places`):** Uses Open-Meteo Geocoding API first (instant, reliable) with Photon (OpenStreetMap) fallback, bypassing browser CORS/blocking issues.
- **Currency & Live PLN Rate (`GET /api/country-info`):** Combines a built-in ISO currency/traffic map with REST Countries API and NBP API (Tables A/B), so currency name, symbol, and PLN rate appear immediately.
- **Progressive Loading (No More Lag):** Each Bento Grid card renders as soon as its own API responds instead of waiting for all APIs via a blocking loader.
- **Gemini Model Updated:** All AI routes now use `gemini-3.8-flash` directly (no deprecated `gemini-2.5-flash` fallback).
- **Reliable Destination Photos (`GET /api/photos`):** Unsplash API when `UNSPLASH_ACCESS_KEY` is set, with improved Wikimedia Commons fallback including a proper `User-Agent` header.
- **Patched Next.js Version:** Pinned to `next@15.5.31` to pass Vercel's security check cleanly.

## Deploy to Vercel
1. Push this repository to GitHub.
2. Import on [vercel.com](https://vercel.com) -> **Add New -> Project**.
3. Go to **Settings -> Environment Variables** and add `GEMINI_API_KEY` (and optionally `UNSPLASH_ACCESS_KEY`).
4. Click **Deploy** (or **Redeploy** if adding variables later).
