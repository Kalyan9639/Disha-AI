# Disha AI

> **Resolution 04: Learn a New Skill** · Built for the **Sarvam AI Year-End Hackathon (Dec 25 to Dec 30, 2026)**

Turn your freedom and income goal into one committed, practical roadmap you can master step by step — in English, Hinglish, Tenglish, or any of 10 regional Indian languages.

## What It Does

1. **Speak or type your real goal** (for example: *"I want flexible remote work from my hometown earning ₹80,000+/month without a rigid desk job"*).
2. **Compare up to 10 current Indian earning paths** grounded in live web research (last 12 months, spam domains excluded, outdated commodity gigs like basic copywriting/data entry filtered out). See early vs. established INR ranges, ramp-up time, startup cost, qualitative flexibility/demand tags, human edge, and clickable source links — no invented `/10` score bars.
3. **Commit to one path per goal** inside a calm workspace (`My journeys`, `Audio library`, and an in-app `+ New goal` modal). Once committed, content unlocks strictly for that path (enforced on the server too); the remaining options stay archived as read-only history.
4. **Follow a dedicated, practical roadmap & lesson reader** (`/journey/[id]` and `/journey/[id]/lesson/[skillSlug]`) with step-by-step manual walkthroughs, blunt critique, real Indian weak-vs-pro scenarios, common mistakes, action playbooks, and ready-to-adapt templates.
5. **Generate 5, 10, or 15 min audio episodes in one click** in any of **13 Indian language styles**. Every episode is automatically saved in your **Audio library** (`/library`) for instant replay, language filtering, downloading, or cleanup.
6. **Practice key milestones inside a live reply thread** with direct calibrated review (anti-copy-paste guard + binary pass checks) for written/spoken/code submissions, or a 10/10 benchmark + human checklist for offline work, plus Q&A doubts.

## Sarvam AI Stack (6 Models / Products)

| Product | Model / Endpoint | Role in Disha AI |
|---|---|---|
| **Sarvam 105B** | `sarvam-105b-conversations` (fallback `sarvam-105b`) (`/v2/chat/completions`) | Dual Tavily query planning, up to 10 grounded paths, practical roadmaps, manual lesson guides, and thread Q&A — parsed via a resilient Markdown `# keyword` / `---` parser instead of brittle JSON |
| **Token Factory (Gemma 4)** | `gemma4` (`/v2/chat/completions`) | Drafts authentic, story-driven Indian-English solo podcast scripts from the full lesson content (cached per lesson + duration so switching languages reuses it) |
| **Saaras v4** | `saaras:v4` (`/speech-to-text`) | Voice goal intake, voice submissions, and voice doubts in code-mixed Indian speech |
| **Mayura v1** | `mayura:v1` (`/translate`) | On-screen `code-mixed` Roman Hinglish/Tenglish & colloquial regional reading notes, plus **`spoken-form-in-native`** script translation before TTS for natural regional pronunciation and rupee numbers |
| **Bulbul v4-flash** | `bulbul:v4-flash` (`/text-to-speech`) | Synthesizes compressed MP3 audio episodes (5, 10, or 15 min) using verified regional speaker personas for all 13 language styles (zero `ffmpeg`; legacy WAV playback also supported) |
| **Sarvam Prism** | `sarvam-prism` (`/v2/systemone`) | Calibrated binary (`noul`) rubric checks on auto-evaluated milestone submissions |

## Architecture & Routes

- **Framework:** Next.js 16.5.3 (App Router, Turbopack, TypeScript) + Tailwind CSS v4 + Motion
- **Auth:** Clerk Core 3 (`@clerk/nextjs` 7.15.3) with zero-DB guest exploration on `/` (`localStorage` preview only; auto-imports on sign-in)
- **Live Market Search:** Tavily Search API (`time_range: "year"`, spam domain exclusions, 24h in-memory + disk cache)
- **Local Storage:** Atomic write-queue JSON store (`.local-data/db.json`) + local MP3/WAV audio cache (`.local-data/podcasts/*`) with strict UUID filename validation and HTTP `206` byte-range seeking. No Supabase or Python backend required.

Key pages:
- `/` — Public landing page & guest path explorer (no sign-in required)
- `/dashboard` — Signed-in workspace (`My journeys`) with in-app `+ New goal` modal
- `/library` — Dedicated `Audio library` for all saved episodes across lessons and languages
- `/journey/[id]` — Locked path roadmap overview + read-only `Saved options` history tab
- `/journey/[id]/lesson/[skillSlug]` — Focused lesson reader, 1-click audio player, and milestone thread

> **Deployment note:** Because this project uses a local file-based database (`.local-data/`), run it locally with Node.js (or attach a persistent disk when self-hosting). On ephemeral serverless hosts, local files reset across cold instances.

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

4. **Run live API smoke test** (checks Tavily + Sarvam endpoints with minimal credits)
   ```bash
   npm run smoke
   ```

5. **Lint, build, and start**
   ```bash
   npm run lint
   npm run build
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Project Checks

- `npm test` — Unit tests for WAV stitching, text chunking, Prism rubric scoring, URL grounding, outdated-job filtering, anti-copy-paste detection, Markdown KV parser, and `LocalJsonStore` (including Audio Library storage & deletion)
- `npx tsc --noEmit` — TypeScript check
- `npm run lint` — ESLint (Next.js 16 flat config)
- `npm run build` — Production Turbopack build
