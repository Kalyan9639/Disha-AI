# Disha AI

> **Resolution 04: Learn a New Skill** · Built for the **Sarvam AI Year-End Hackathon (Dec 25 to Dec 30, 2026)**

Turn your real lifestyle or income goal into a practical, soft-skill-first roadmap in English, Hinglish, Tenglish, or any of 10 regional Indian languages.

## What It Does

1. **Speak or type your dream goal** (for example: *"I do not want a 9-to-5 office job. I want freedom and ₹1L/month"*).
2. **Compare up to 10 grounded real-world paths** backed by live Indian market search, showing realistic ₹ income ranges, ramp-up time, startup cost, freedom vs stability scores, and clickable web sources.
3. **Open a soft-skill-first roadmap** (smart gating: simple topics stay Concept Notes with no busywork, while high-leverage steps unlock Applied Milestones).
4. **Read sharp mentor notes or press play** on an optional **single-host solo audio podcast** (90s to 5 min) stitched in pure Node.js without ffmpeg, cached locally so replays cost zero credits.
5. **Switch across 13 Indian language styles** (English, Roman Hinglish, Roman Tenglish, plus 10 colloquial Indian languages).
6. **Practice inside an X-style assignment thread** with calibrated honest feedback (no fake praise) for auto-checkable tasks, or a 10/10 ideal benchmark + human checklist for real-world offline tasks, plus a live comment thread for doubts.

## Sarvam AI Products Used (5 Products)

| Product | Model / Endpoint | Role in Disha AI |
|---|---|---|
| **Sarvam 105B** | `sarvam-105b` (`/v2/chat/completions`) | Search query planning, up to 10 grounded path synthesis, roadmaps, mentor notes, solo podcast scripts, and in-thread replies |
| **Saaras v4** | `saaras:v4` (`/speech-to-text`) | Voice goal intake, voice pitch submissions, and voice thread doubts in code-mixed Indian speech |
| **Mayura v1** | `mayura:v1` (`/translate`) | Native `code-mixed` Roman Hinglish/Tenglish and `modern-colloquial` translation across 10 Indian languages |
| **Bulbul v4-flash** | `bulbul:v4-flash` (`/text-to-speech`) | Single-host mentor audio breakdowns (90s to 5m, `linear16` PCM stitched into one seekable WAV in pure Node.js) |
| **Sarvam Prism** | `sarvam-prism` (`/v2/systemone`) | Anti-sycophancy calibrated binary (`noul`) rubric checks on applied milestone submissions |

## Architecture

- **Frontend & APIs:** Next.js App Router (TypeScript) + Tailwind CSS v4 + Motion
- **Auth:** Clerk (`@clerk/nextjs` Core 3) with Guest Preview (browser cache only, zero server DB writes for guests)
- **Live Market Search:** Tavily Search API (`basic` depth + 24h cache)
- **Database (Local):** Atomic file-based JSON store (`.local-data/db.json`) + local WAV cache (`.local-data/podcasts/*.wav`). Zero Supabase or Python backend needed to run locally.

> **Deployment note:** Because this repo uses a local file-based database (`.local-data/`) for simplicity, run it locally with Node.js (or mount a persistent disk if self-hosting). On ephemeral serverless hosts, cached files reset between cold instances.

## Quick Setup (Local)

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and fill in:
   - `SARVAM_API_KEY` from [dashboard.sarvam.ai](https://dashboard.sarvam.ai)
   - `TAVILY_API_KEY` from [tavily.com](https://tavily.com)
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` from [dashboard.clerk.com](https://dashboard.clerk.com)

3. **Run unit tests**
   ```bash
   npm test
   ```

4. **Run live API smoke test** (spends under ~₹0.30 across Sarvam + 1 Tavily credit)
   ```bash
   npm run smoke
   ```

5. **Start the app**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).
