<div align="center">

<img src="./src/app/icon.svg" width="68" height="68" alt="SelfBuilt Kigumi Joinery logo" />

# SelfBuilt

**Turn your freedom and income goal into one committed, practical roadmap.**

Built for the **Sarvam AI Year-End Hackathon (Dec 25 – Dec 30, 2026)** · **Resolution 04: Learn a New Skill**

![Next.js](https://img.shields.io/badge/Next.js-16.5-181614?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-181614?style=flat-square&logo=typescript)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Storage-1D6A54?style=flat-square&logo=supabase)
![Clerk](https://img.shields.io/badge/Auth-Clerk-181614?style=flat-square)
![Sarvam AI](https://img.shields.io/badge/AI-6%20Sarvam%20Models-B87914?style=flat-square)

<br />

<img src="./src/app/opengraph-image.png" width="760" alt="SelfBuilt social link preview banner" />

</div>

---

## Why SelfBuilt?

Most career and learning tools push people toward outdated tutorials, endless playlists, or one rigid 9-to-5 box. **SelfBuilt** helps learners in India work backward from the life and monthly income they actually want — then focus on **one** practical, modern path they can master step by step, in the language they think in.

- **Start from your real goal:** Speak or type what you want (e.g., *"I want flexible remote income of ₹80,000+/month from my hometown without coding all day."*).
- **Skip outdated hype:** Live web research (last 12 months) filters out spam domains and low-barrier commodity gigs like basic copywriting or data entry.
- **One path, full focus:** Compare up to 10 options, commit to **one** path per goal, and keep the remaining names saved as read-only history.
- **Learn by reading or listening:** Follow manual step-by-step lesson guides or generate **5, 10, or 15 min audio episodes** in one click across **13 Indian language styles** — saved automatically to your **Audio library**.
- **Honest practice, zero fake praise:** Simple lessons stay clean (no busywork). High-impact milestones open a live reply thread with calibrated pass checks or a 10/10 benchmark + human checklist.

---

## How to Use SelfBuilt

### For Guests (No Sign-In Required)
1. Open the home page (`/`).
2. Type or speak your goal in **English, Hinglish, Tenglish, or any of 10 regional Indian languages**.
3. Explore up to **10 realistic Indian earning paths** with early vs. established INR ranges, ramp-up time, startup cost, qualitative flexibility/demand tags, and clickable web sources.
4. Click **Commit to this path** to sign in and unlock your saved workspace. *(Guest previews stay strictly in browser `localStorage` and never write to the database.)*

### For Signed-In Users
1. **My journeys (`/dashboard`):** View every saved goal, click anywhere on a journey card to open its roadmap, or click **`+ New goal`** in the sidebar to explore new options right inside the workspace.
2. **Roadmap (`/journey/[id]`):** Follow your **8–10 ordered lessons** across foundations, hands-on craft, real-world proof/selling, and first income. Switch to the **Saved options** tab anytime to view the other paths archived for that goal (read-only).
3. **Lesson Reader (`/journey/[id]/lesson/[skillSlug]`):**
   - Read the core mental model, **step-by-step manual walkthrough**, blunt critique, Indian weak-vs-pro scenarios, common mistakes, action playbook, and copyable script.
   - Switch **Note language** across 13 Indian styles (translations are cached so re-switching costs ₹0).
   - Pick a **podcast language + duration (`5` / `10` / `15 min`)** and click **Generate podcast** once.
   - On milestones, post your draft/code/voice attempt or ask a doubt inside the reply thread.
4. **Audio library (`/library`):** Replay, filter by language, download, or delete any saved MP3 episode across all your lessons — instant `₹0` replays from Supabase Storage.

---

## How It Works Under the Hood

```mermaid
flowchart LR
  U[User Goal<br/>Text or Voice] --> T[Tavily Live Search<br/>24h Cached]
  T --> S105[Sarvam 105B Conversations<br/>Markdown Parser]
  S105 --> P[Up to 10 Paths<br/>Commit to 1]
  P --> RM[8–10 Lesson Roadmap<br/>& Manual Guides]
  RM --> G4[Gemma 4 31B<br/>English Master Script]
  G4 --> MAY[Mayura v1<br/>spoken-form-in-native]
  MAY --> BUL[Bulbul v4-flash<br/>Raw Binary MP3]
  BUL --> SB[(Supabase Postgres<br/>+ Private Storage)]
  RM --> PR[Sarvam Prism<br/>Binary Milestone Checks]
```

### Sarvam AI Stack (6 Models / Products)

| Product | Model / Endpoint | Role |
|---|---|---|
| **Sarvam 105B** | `sarvam-105b-conversations` (fallback `sarvam-105b`) | Tavily query planning, path synthesis, roadmaps, manual lessons, and thread Q&A — parsed via a resilient Markdown `# keyword` / `---` parser (`src/lib/md-parser.ts`) |
| **Token Factory (Gemma 4)** | `gemma4` | Drafts authentic, story-driven Indian-English solo podcast scripts from the full lesson content (cached and reused across languages) |
| **Saaras v4** | `saaras:v4` (`/speech-to-text`) | Voice goal intake, voice submissions, and voice doubts in code-mixed speech |
| **Mayura v1** | `mayura:v1` (`/translate`) | Reading-note translation (`code-mixed` Roman Hinglish/Tenglish + colloquial regional) and `spoken-form-in-native` script translation before TTS |
| **Bulbul v4-flash** | `bulbul:v4-flash` (`/text-to-speech`) | Synthesizes compressed **MP3** audio episodes (5 / 10 / 15 min) across all 13 language styles (zero `ffmpeg`) |
| **Sarvam Prism** | `sarvam-prism` (`/v2/systemone`) | Calibrated binary (`noul`) rubric checks on milestone submissions |

### Tech Stack
- **Frontend & APIs:** Next.js 16.5 (App Router, Turbopack, TypeScript), Tailwind CSS v4, Motion
- **Auth:** Clerk Core 3 (`@clerk/nextjs`)
- **Database & Storage:** Supabase PostgreSQL (RLS locked to server `service_role`) + private `podcasts` Storage bucket (`audio/mpeg` binary uploads, zero text encoding corruption, signed-URL streaming) with `LocalJsonStore` fallback
- **Search:** Tavily Search API (`time_range: "year"`, spam exclusions, 24h cache)

---

## Verified Credit Cost for One Complete Journey

All prices below come directly from **Sarvam AI's published Pay-As-You-Go rates (INR, excluding GST)**:

| Service | Rate |
|---|---|
| `sarvam-105b-conversations` (introductory 2026) | **₹10.00 / 1M input** · **₹25.00 / 1M output** |
| `gemma4` (Gemma 4 31B, Token Factory) | **₹35.00 / 1M input** · **₹90.00 / 1M output** |
| `mayura:v1` (Translation) | **₹2.00 / 1,000 characters** |
| `bulbul:v4-flash` (Text-to-Speech) | **₹2.00 / 1,000 characters** |
| Tavily Search | **2 searches per journey** *(0 if served from 24h cache)* |

### Estimated Cost — 1 Journey (Avg. 9 Lessons · 1 Audio Podcast per Lesson · **No Comments**)

> Our roadmap generator creates **8–10 lessons** (9 used below as the midpoint). Script lengths use the midpoint targets in [`src/app/api/podcast/route.ts`](src/app/api/podcast/route.ts): `4,125 chars` (5 min), `8,250 chars` (10 min), and `12,400 chars` (15 min).

| Item | 5-min episodes | 10-min episodes | 15-min episodes |
|---|---:|---:|---:|
| Path discovery (query planner + synthesis) | ₹0.09 | ₹0.09 | ₹0.09 |
| Roadmap generation (1 locked path) | ₹0.06 | ₹0.06 | ₹0.06 |
| 9 lesson guides (`skill_notes`) | ₹0.38 | ₹0.38 | ₹0.38 |
| 9 English master scripts | ₹1.12 | ₹1.93 | ₹2.78 |
| 9 `bulbul:v4-flash` MP3 syntheses | ₹74.25 | ₹148.50 | ₹223.20 |
| **Total — English journey** | **~₹75.90** | **~₹150.96** | **~₹226.51** |
| + 9 `mayura:v1` audio translations *(non-English only)* | +₹74.25 | +₹148.50 | +₹223.20 |
| **Total — Non-English journey (Hinglish / regional)** | **~₹150.15** | **~₹299.46** | **~₹449.71** |

**Key honest takeaways:**
- **Text-only journey (no audio, no comments):** **~₹0.53** (+ 2 Tavily credits).
- **Audio dominates cost:** `bulbul:v4-flash` + `mayura:v1` account for **98%+** of a journey's bill — all LLM calls combined cost under **₹3.50**.
- **Caching keeps replays free:** Every generated script, translation, and MP3 file is saved in Supabase so replaying or switching back to an earlier language costs **₹0**.
- **Not included above:** GST, optional on-screen reading-note translation (~₹8–₹10 per lesson via `mayura:v1` when you switch `Note language`), voice recording STT (~₹0.49/min via `saaras:v4`), and thread comments / milestone evaluations.
- **Storage footprint (Supabase Free Tier: 50 MB/file, 1 GB total):** A 5-min MP3 is ~4.3–4.8 MB (~200 episodes fit in 1 GB); 10-min ~9.6 MB; 15-min ~14.4 MB.

---

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Create `.env` from `.env.example`**
   ```bash
   cp .env.example .env
   ```
   Fill in:
   - `SARVAM_API_KEY` — from [dashboard.sarvam.ai](https://dashboard.sarvam.ai)
   - `TAVILY_API_KEY` — from [tavily.com](https://tavily.com)
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` — from [dashboard.clerk.com](https://dashboard.clerk.com)
   - `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` — from **Supabase → Project Settings → API** *(optional; if omitted, the app falls back to `.local-data/db.json`)*
   - `NEXT_PUBLIC_APP_URL` — canonical public HTTPS URL used for Open Graph / Twitter / Discord / WhatsApp link previews *(optional; falls back automatically to `VERCEL_PROJECT_PRODUCTION_URL`)*

3. **Create the Supabase schema & private `podcasts` bucket**
   Run the SQL schema once in **Supabase → SQL Editor**. Because Clerk handles auth, all tables enable RLS with zero public/anon policies and are accessed strictly server-side using `SUPABASE_SERVICE_ROLE_KEY`.

4. **Run checks & start**
   ```bash
   npm test
   npm run lint
   npm run build
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

### Useful Scripts
| Command | Purpose |
|---|---|
| `npm run dev` | Start local development server |
| `npm test` | Run unit tests (WAV stitcher, chunker, Prism scoring, URL grounding, outdated-job filter, anti-copy-paste guard, Markdown parser, local store & library) |
| `npm run smoke` | Live API smoke test across Tavily + Sarvam endpoints |
| `npm run lint` | Run ESLint (Next.js 16 flat config) |
| `npm run build` | Compile production Turbopack build |

---

## How to Contribute

Contributions, bug reports, and ideas that make practical, vernacular learning better are welcome!

1. **Fork** this repository and create a feature branch:
   ```bash
   git checkout -b feat/your-improvement
   ```
2. **Keep changes focused & clean:**
   - Do **not** commit `.env`, API keys, `.local-data/`, or personal notes.
   - Keep customer UI free of internal backend jargon and invented `/10` score bars.
   - Use Markdown `# keyword` / `---` parsing (`src/lib/md-parser.ts`) for structured LLM outputs where reliability matters.
   - Preserve server-side Clerk `auth()` checks and ownership validation on every API route.
3. **Verify before opening a PR:**
   ```bash
   npm test
   npx tsc --noEmit
   npm run lint
   npm run build
   ```
4. **Open a Pull Request** describing what changed, why it helps learners, and how you tested it.

---

<div align="center">
  Built with Sarvam AI · Supabase · Clerk · Next.js
</div>
