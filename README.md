# Travel for Dummies

A sleek, AI-agentic travel briefing dashboard built as a portfolio showcase for an **AI Product Manager**.

Type any destination in the world and get an instant **Bento Grid** briefing combining live public APIs (weather, currency rates to PLN, driving side, power plugs, photos) with two **context-aware AI agents** that reason over the live dashboard data.

## Key Features & Hybrid Architecture

### Live Public APIs (Zero Cost)
- **Destination Autocomplete:** Photon API (OpenStreetMap) with 300ms debounce.
- **10-Day Weather Forecast:** Open-Meteo API (`weathercode`, daily min/max °C).
- **Driving Side & Currency:** REST Countries API (`car.side`, `currencies`).
- **Live PLN Exchange Rate:** National Bank of Poland (NBP API, Table A with Table B fallback).
- **Power Plugs & Voltage:** Local ISO-mapped dataset (`src/data/plugs.ts`) comparing against Polish Type C/E (230V) sockets with SVG socket visuals.
- **Destination Photos:** Unsplash API (`UNSPLASH_ACCESS_KEY`) with automatic Wikimedia Commons fallback.

### AI & Agentic Features (Gemini API + Zero-Config Fallback)
- **Travel Intel (`POST /api/travel-intel`):** Structured JSON output tailored for Polish / EU travelers (3-bullet essence, entry documents, vaccinations, MSZ advisory level 1-4, and direct link to `gov.pl`).
- **Agent 1 - Smart Packing & Pre-Flight Agent (`POST /api/packing-agent`):** Reads live 10-day weather, power plug requirements, entry documents, and vaccines, then generates an interactive checkable packing & pre-flight checklist tailored to your trip length (`3 / 5 / 10 days`) and luggage (`Carry-on / Checked`).
- **Agent 2 - First 2 Hours Survival Guide + Grounded Concierge (`POST /api/concierge`):** Actionable landing survival tips (eSIM, airport transfer, card vs. cash, scam alerts) plus an interactive AI chat grounded in the live NBP exchange rate, 10-day forecast, and safety advisory.

## Deploy to Vercel
1. Push this repository to GitHub.
2. Import the repository on [vercel.com](https://vercel.com) -> **Add New -> Project**.
3. Go to **Settings -> Environment Variables** and add:
   - `GEMINI_API_KEY` (free from [Google AI Studio](https://aistudio.google.com/))
   - `UNSPLASH_ACCESS_KEY` (optional, free from [Unsplash Developers](https://unsplash.com/developers))
4. Click **Deploy** (if you add variables after the first deploy, click **Redeploy** so serverless functions pick them up).

## Local Development
```bash
npm install
cp .env.example .env.local
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).
