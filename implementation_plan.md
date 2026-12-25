# Implementation Plan — UdaanQuest: Dream-Goal Pathfinder, Mentor Notes + Solo Podcast & Twitter-Style Practical Assessment Platform

**Hackathon:** Sarvam AI Year-End Hackathon (Dec 25 00:00 IST → Dec 30 00:00 IST)  
**Track:** **Resolution 04 · Learn a New Skill** — *"Build a tutor or practice app for learning something new."*  
**Suggested Public GitHub Repo Name:** `udaan-quest` *(verify availability on GitHub before creating)*  
**Hosting & Infra Cost:** **₹0 / month** — Vercel Hobby + Clerk Hobby + Supabase Free + Tavily Free (**zero Python, zero Google Cloud**)

---

## Goal Description

Build a polished, fast, game-like web app that helps people (especially Gen Z students, freshers, and 9-to-5 escapees) become **self-reliant** — while also building skills that win traditional jobs:

1. **Dream / Lifestyle Goal Intake (Text or Voice):** User types or speaks their dream lifestyle/career goal (e.g., *"No 9-to-5, want freedom + good salary"*) in English, Hinglish, Tenglish, Hindi, Telugu, Tamil, or Kannada (`Saaras v4`).
2. **Live Web-Researched Career Paths (Up to 10 Real Paths):** `Sarvam-105B` + **Tavily Live Search** retrieves current Indian market data (real ₹ ranges, ramp-up time, startup risk, real clickable URLs) and displays **6–10 distinct paths** with interactive game-style trade-off filters (*Freedom*, *Speed to First ₹*, *Risk*, *Self-Reliant vs Flexible Job*).
3. **Path Selection → Intelligent Soft-Skill-First Roadmap & Substantive Mentor Notes:**
   - Selecting a path unlocks a structured roadmap weighted toward **practical soft skills** (client acquisition, negotiation, pricing confidence, storytelling, boundary-setting, communication) plus core execution pillars.
   - **Substantive Notes (not too short, not textbook walls):** Each skill opens a ~500–750 word **Dan-Martell-style Mentor Note** structured cleanly into: *Core Mental Model* → *Blunt Critique (Why Most People Fail)* → *Real Indian Scenarios & Numbers* → *Action Playbook*.
   - **Smart Language Switch (Default English → Hinglish / Tenglish / Regional):** Powered by **Sarvam `mayura:v1`** (`code-mixed` + `roman` for Hinglish/Tenglish; `modern-colloquial` for Hindi/Telugu/Tamil/Kannada), cached in **Supabase**.
   - **Optional On-Demand Single-Host Audio Podcast (90s Min → 5m Max):** User clicks **"Generate Mentor Podcast"** (`Quick ~2 min` default or `Deep Dive ~4–5 min`) → `Sarvam-105B` scripts a punchy **single-host** spoken breakdown + blunt critique (Dan Martell style) → **`Bulbul v4-flash`** synthesizes it in 1–2 chunks stitched into one `.wav` in pure Node.js (zero `ffmpeg`!) → cached permanently in **Supabase Storage** (replays = ₹0).
4. **Intelligent Assessment Gating & Twitter/X-Style Assessment Post + Comment Thread:**
   - **No forced busywork on trivial topics:** Simple conceptual topics are marked *Concept Note* (read/listen + mark done). Only meaningful **Applied Milestones** trigger a practical assessment.
   - **Honest V1 Hybrid Evaluation (dropping Gemma 4 / Clef image grading):**
     - **`AI-Evaluated` Mode** (code, written cold pitches/emails/proposals/pricing scripts, or ≤28s voice pitches via `Saaras v4`): Graded deterministically via **`Sarvam Prism`** binary (`noul`) criteria (anti-sycophancy!) + **`Sarvam-105B`** evidence-anchored reply in the thread.
     - **`Self-Assessed Ideal Benchmark` Mode** (offline, multi-tool, or real-world tasks AI cannot honestly grade from pasted text): Displays **"What a 10/10 Ideal Output Looks Like"** + red flags to avoid + an interactive **Human Self-Check Checklist** so the user compares their own real-world output honestly.
   - **Twitter/X-Style Thread UI:** Every milestone assessment is styled like an **X/Twitter Post** (the task brief is the top post), and directly underneath is a **live Comment Section** where the user drops doubts, WIP attempts, or voice questions (`Saaras v4`) and **`Sarvam-105B`** replies in-thread with full context (persisted in Supabase).

---

## Verified Vercel Free Tier Audit (Answering Your Hosting & Next.js Concern)

You asked whether hosting a **6th project** using **Next.js / React** on **Vercel Hobby (Free)** will cause project-count or app-size problems. Here are Vercel's verified 2026 Hobby limits:

| Vercel Hobby Limit | Official Verified Cap | Your Actual Usage | Verdict |
|---|---|---|---|
| **Max Projects per Account** | **200 projects** | 5 idle + 1 new = **6 projects (3%)** | **SAFE.** Idle projects use zero bandwidth, zero invocations, and zero quota. |
| **Serverless Function Bundle Size** | **250 MB** uncompressed per function | Typical Next.js App Router + Tailwind + Clerk + Supabase + Sarvam API route = **~15–40 MB** | **SAFE** (~6–16% of cap). Using Next.js will NOT hit size limits. |
| **Fast Data Transfer (Bandwidth)** | **100 GB / month** | Hackathon + judging traffic ≈ **< 0.5 GB** | **SAFE.** |
| **Function Invocations** | **1,000,000 / month** | Hackathon + judging ≈ **< 5,000** | **SAFE.** |
| **Function Timeout (Fluid Compute)** | **300 seconds (5 minutes)** | Longest call (5-min podcast) ≈ **10–15s** | **SAFE.** |
| **Deployments per Day** | **100 / day** (1 concurrent build) | ~5–15 deploys/day | **SAFE.** |
| **Usage Rule** | **Personal / Non-Commercial only** | Hackathon project = non-commercial | **SAFE** (upgrade to Pro only if you monetize later). |

### Honest Recommendation: **Use Next.js (App Router + TypeScript + Tailwind CSS) on Vercel Hobby**
- **Why Next.js beats Vanilla HTML/CSS/JS here:** Since Vercel Hobby gives you **200 projects** and **250 MB/function**, you don't need to sacrifice UI quality by hand-wiring raw DOM state in vanilla JS. Next.js gives you:
  1. **Polished, responsive, Twitter/X-grade UI** (smooth comment threads, interactive path filters, sticky audio podcast bar, collapsible note sections, Tailwind design system).
  2. **First-class `@clerk/nextjs`** (drop-in `<SignInButton>`, `<UserButton>`, `auth()` middleware in 10 lines — zero manual JWT wiring).
  3. **Built-in Node.js API Routes (`src/app/api/*/route.ts`)** — zero Python, zero Google Cloud, single `git push` deploy!

---

## Honest 500-Credit (₹500) Budget & Single-Host Podcast Math

> [!NOTE]
> **Honest transparency on Bulbul cost:** `bulbul:v4-flash` bills strictly per character (**₹2.00 per 1,000 characters**, max **2,500 chars per request**). Single-host doesn't reduce cost *per minute* compared to 2 hosts, **but** it eliminates multi-speaker chatter filler, delivers much sharper Dan-Martell-style authority, needs only **1–2 API calls**, and fits cleanly inside your 500-credit budget when paired with Supabase Storage caching!

| Sarvam Product (5 Products = 30/30 Leaderboard Pts) | Verified Rate | Typical Usage | Est. Cost |
|---|---|---|---|
| **1. Sarvam-105B** (`sarvam-105b`) | ₹10/1M in · ₹25/1M out | Paths + Roadmap + Note + Podcast Script + Thread Replies (~15K in / 7K out) | **₹0.33** |
| **2. Sarvam Prism** (`sarvam-prism`) | ~₹4/1M in · ₹0 out | Binary anti-sycophancy rubric check on AI-gradable task | **₹0.01** |
| **3. Saaras v4** (`saaras:v4`) | ₹0.49 / min | 1 × 30s voice goal / voice comment / voice pitch | **₹0.25** |
| **4. Mayura v1** (`mayura:v1`) | ₹2.00 / 1,000 chars | On-demand Hinglish/Tenglish/regional switch (~2,500 chars, **cached in Supabase**) | **₹5.00** *(₹0 on repeat)* |
| **5. Bulbul v4-flash** (`bulbul:v4-flash`) | ₹2.00 / 1,000 chars | **Solo Podcast — Quick (~2 min / ~1,700 chars, 1 call)** *(default)* | **₹3.40** *(₹0 on replay)* |
| — | — | **Solo Podcast — Deep Dive (~4–5 min / ~4,000 chars, 2 calls stitched)** *(optional)* | **₹8.00** *(₹0 on replay)* |

**Credit Budget Reality Check (inside 500 credits):**
- **Without Podcast/Translate:** ~**₹0.60** per full user session (**800+ sessions** in 500 credits!).
- **With Default ~2-Min Solo Podcast:** ~**₹4.00** per session (**~120+ full sessions** in 500 credits!).
- **With 5-Min Deep Dive Podcast + Full Hinglish Translation:** ~**₹13.50** (uncached), dropping to **₹0** on every cached replay/re-switch.
- **Built-in Credit Guards:**
  1. Every generated podcast `.wav` is cached in **Supabase Storage** by `(playbook_id, lang_style, duration_mode)` → replaying costs **₹0**.
  2. Every Mayura translation is cached in **Supabase Postgres** by `(playbook_id, lang_style)` → switching back & forth costs **₹0**.
  3. **Smart Cost Saver:** If a user *already* picked Hinglish/Telugu/Hindi before opening a note, **`Sarvam-105B` generates the note directly in that language (~₹0.08 instead of ₹5.00 Mayura translation)**, while `mayura:v1` powers instant on-the-fly translation of existing English notes!
  4. Soft per-user cap in Supabase (e.g., max **3 fresh podcasts/day per user**) prevents any visitor from draining your 500 credits.

---

## Multi-Language & Code-Mix Architecture (English Default + Hinglish / Tenglish / Regional)

- **No Chrome/Google Browser Translate** (breaks React/Next.js hydration, cannot generate Hinglish or Tenglish, doesn't work on audio, earns 0 hackathon points).
- **Static App UI:** Clean English (0 credits).
- **Default Notes & Paths:** **English (`en-IN`)**.
- **User Language / Style Picker:**
  - `English` (`en-IN`)
  - `Hinglish (Hindi + English)` → `mayura:v1` (`target_language_code: "hi-IN"`, `mode: "code-mixed"`, `output_script: "roman"`)
  - `Tenglish (Telugu + English)` → `mayura:v1` (`target_language_code: "te-IN"`, `mode: "code-mixed"`, `output_script: "roman"`)
  - `Hindi (हिन्दी)` / `Telugu (తెలుగు)` / `Tamil (தமிழ்)` / `Kannada (ಕನ್ನಡ)` → `mayura:v1` (`mode: "modern-colloquial"`, `output_script: "fully-native"`)
- **Voice Input (`Saaras v4`):** Accepts any of the 23 Indian languages + `codemix` automatically.
- **Solo Podcast (`Bulbul v4-flash`):** Generates script directly in the user's selected style (e.g., energetic Hinglish with `enhi` persona or English-IN / Telugu / Hindi / Tamil / Kannada persona!).

---

## User Review Required

> [!IMPORTANT]
> **Today (Dec 25) is Day 1 of the 5-day Build Streak (Dec 25–29).** Once you approve this plan, I will immediately:
> 1. Create `.env` (for you to paste your keys locally) + `.gitignore` (ensuring `.env` is never committed).
> 2. Scaffold the **Next.js + Tailwind + Clerk + Supabase + Sarvam** project.
> 3. Run `scripts/smoke-test.mjs` against all 5 Sarvam APIs + Tavily to verify exact `bulbul:v4-flash` speaker IDs and measure real credit usage.
> 4. Help you push Commit #1 to your public GitHub repo today (`Started` = 5 pts + Streak Day 1 = 3 pts).

> [!WARNING]
> **Keys you will paste into `.env` (never paste real keys in chat):**
> - `SARVAM_API_KEY` (500 credits — ready)
> - `TAVILY_API_KEY` (1,000 free searches/mo — ready)
> - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` + `CLERK_SECRET_KEY` (free Clerk Hobby app)
> - `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` (free Supabase project)

---

## Open Questions

Before I create `.env` and scaffold Day 1, please confirm just 2 quick things:
1. **Approve this final plan?** (Next.js App Router + Tailwind + Clerk + Supabase on Vercel Hobby · Single-Host Dan-Martell Podcast 90s–5m · Smart Assessment Gating · Twitter/X-Style Post & AI Comment Thread · AI-Evaluated + Self-Assessed Benchmark modes.)
2. **Repo name & Guest Try-Mode:** Confirm `udaan-quest` (or your preferred repo name) AND confirm allowing **Guest Preview** (1 goal → paths without signup so hackathon judges aren't blocked, with Clerk sign-in to save journeys, generate podcasts, and post assessment comments).

---

## Proposed Changes

### System Architecture

```mermaid
flowchart TB
    subgraph Client["Next.js App Router Frontend (Tailwind CSS + Clerk UI)"]
        G["1. Dream Goal Studio\n(Text OR <=28s Voice via Saaras v4)"]
        P["2. Path Explorer (6-10 Real Paths)\n(Trade-off Filters + Real Web Source Links)"]
        R["3. Skill Roadmap\n(Concept Notes vs Applied Milestones)"]
        N["4. Mentor Note + Solo Podcast Bar\n(Structured Notes + Hinglish/Regional Switch + 90s-5m Audio)"]
        T["5. Twitter/X-Style Assessment Post\n(AI-Evaluated OR Ideal Output Benchmark + Live AI Comment Thread)"]
    end

    subgraph API["Next.js Route Handlers on Vercel Hobby (Zero Python, 300s cap)"]
        A1["/api/stt"]
        A2["/api/paths"]
        A3["/api/roadmap"]
        A4["/api/note"]
        A5["/api/translate"]
        A6["/api/podcast"]
        A7["/api/assess/evaluate"]
        A8["/api/assess/comment"]
        A9["/api/journeys"]
    end

    subgraph Data["Supabase Free Tier (500MB DB + 1GB Storage)"]
        DB[("Postgres\njourneys, notes,\nnote_translations, assessments,\nassessment_comments, usage_logs")]
        ST[("Storage Bucket\npodcasts/*.wav")]
    end

    subgraph AI["Sarvam AI (5 Core Products) + Tavily"]
        TAV["Tavily Live Web Search"]
        SAARAS["Saaras v4 STT"]
        LLM["Sarvam 105B"]
        MAYURA["Mayura v1 Translate"]
        BULBUL["Bulbul v4-flash TTS\n(Single Host -> linear16 WAV)"]
        PRISM["Sarvam Prism\n(/v2/systemone)"]
    end

    G --> A1 --> SAARAS
    G --> A2 --> LLM
    A2 <--> TAV
    P --> A3 --> LLM
    R --> A4 --> LLM
    N --> A5 --> MAYURA
    N --> A6 --> LLM
    A6 --> BULBUL
    T --> A7 --> PRISM
    A7 --> LLM
    T --> A8 --> LLM
    A5 <--> DB
    A6 <--> ST
    A8 <--> DB
    A9 <--> DB
```

---

### Repository Structure (`e:\Jupyter Notebook\Unique Projects\Sarvam AI Hackathon`)

```text
udaan-quest/
├── .env                                 # Local secrets (gitignored — created right after approval)
├── .env.example                         # Safe template committed to GitHub
├── .gitignore
├── package.json                         # next, react, tailwindcss, @clerk/nextjs, @supabase/supabase-js, zod
├── next.config.ts
├── supabase/
│   └── schema.sql                       # One-click SQL setup (tables + RLS + storage bucket)
├── scripts/
│   └── smoke-test.mjs                   # Day-1 live verification of all 5 Sarvam APIs + Tavily
├── tests/
│   └── core.test.mjs                    # Node built-in unit tests (WAV stitch, Mayura chunker, Prism math)
└── src/
    ├── middleware.ts                    # Clerk middleware (public guest explore + protected save/podcast/thread)
    ├── lib/
    │   ├── sarvam.ts                    # Typed wrappers: 105B, Saaras v4, Bulbul v4-flash, Mayura v1, Prism
    │   ├── tavily.ts                    # Live search + 30-min in-memory cache
    │   ├── wav.ts                       # Pure Node.js linear16 PCM -> single RIFF/WAVE builder (zero ffmpeg!)
    │   ├── supabase.ts                  # Server-only Supabase admin client
    │   ├── schemas.ts                   # Zod schemas + deterministic Prism pass/fail evaluator
    │   └── presets.ts                   # 4 starter dream goals for instant 1-click demo
    ├── app/
    │   ├── layout.tsx                   # ClerkProvider + clean typography + top nav
    │   ├── page.tsx                     # Dream Goal Studio + Path Explorer
    │   ├── journey/[id]/page.tsx        # Skill Roadmap + Mentor Note + Solo Podcast + X-Style Assessment Thread
    │   └── api/
    │       ├── stt/route.ts             # Saaras v4 voice transcription (goal, pitch, or voice comment)
    │       ├── paths/route.ts           # Tavily + Sarvam 105B -> 6-10 grounded real-world paths
    │       ├── roadmap/route.ts         # Soft-skill-first tree with smart Concept vs Milestone gating
    │       ├── note/route.ts            # Substantive Dan-Martell-style Mentor Note generator
    │       ├── translate/route.ts       # Mayura v1 (Hinglish/Tenglish/regional) + Supabase cache
    │       ├── podcast/route.ts         # Solo Mentor Podcast (90s-5m) + pure-Node WAV stitch + Supabase Storage
    │       ├── assess/
    │       │   ├── evaluate/route.ts    # Mode A: Sarvam Prism binary gates + 105B reply comment
    │       │   ├── self-check/route.ts  # Mode B: Persist human self-assessment checklist + XP
    │       │   └── comment/route.ts     # Twitter/X-style comment thread Q&A with Sarvam 105B
    │       └── journeys/route.ts        # GET/POST Clerk user journeys & progress
    └── components/
        ├── GoalStudio.tsx               # Text + <=28s Voice goal intake + presets
        ├── PathExplorer.tsx             # 6-10 interactive RPG-style Path Cards + trade-off filters + source links
        ├── RoadmapSidebar.tsx           # Skill tree clearly labeling Concept Notes vs Applied Milestones + XP
        ├── MentorNoteView.tsx           # Structured note + Language/Code-Mix Switcher + Solo Podcast Player
        └── AssessmentThread.tsx         # Twitter/X-style Post Card + Ideal Output Drawer + Live AI Comment Thread
```

---

### Component 1: Database Schema (`supabase/schema.sql`)

#### [NEW] `supabase/schema.sql`
Uses `TEXT` for Clerk `user_id` (not `UUID`), enables RLS on all tables, and stores cached podcasts, cached translations, and full Twitter/X-style comment threads:

```sql
CREATE TABLE journeys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  goal_text TEXT NOT NULL,
  preferred_lang TEXT NOT NULL DEFAULT 'en-IN',
  paths_json JSONB NOT NULL,              -- 6-10 web-grounded paths with verified Tavily source URLs
  selected_path_id TEXT,
  roadmap_json JSONB,                     -- Modules with module_type: 'concept' | 'milestone'
  xp_total INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE skill_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  journey_id UUID REFERENCES journeys(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  skill_slug TEXT NOT NULL,
  module_type TEXT NOT NULL,              -- 'concept' | 'milestone'
  note_json JSONB NOT NULL,               -- Core model, blunt critique, Indian examples, playbook
  assessment_json JSONB,                  -- NULL for simple concepts; populated for applied milestones:
                                          -- { mode: 'ai_evaluated' | 'self_assessed', prompt, ideal_output,
                                          --   red_flags[], self_checklist[], prism_rubric[] }
  assessment_completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(journey_id, skill_slug)
);

-- Cached single-host podcasts in Supabase Storage (replays = ₹0)
CREATE TABLE note_podcasts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id UUID REFERENCES skill_notes(id) ON DELETE CASCADE,
  lang_style TEXT NOT NULL,               -- 'en-IN' | 'hinglish' | 'tenglish' | 'hi-IN' | 'te-IN' | 'ta-IN' | 'kn-IN'
  duration_mode TEXT NOT NULL,            -- 'quick' (90s-2m) | 'deep' (3m-5m)
  script_text TEXT NOT NULL,
  audio_url TEXT NOT NULL,
  duration_seconds INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(note_id, lang_style, duration_mode)
);

-- Cached Mayura translations (re-switches = ₹0)
CREATE TABLE note_translations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id UUID REFERENCES skill_notes(id) ON DELETE CASCADE,
  lang_style TEXT NOT NULL,
  translated_json JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(note_id, lang_style)
);

-- Twitter/X-style comment thread under every Assessment Post (user doubts, submissions, AI evaluations & replies)
CREATE TABLE assessment_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id UUID REFERENCES skill_notes(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  author_role TEXT NOT NULL,              -- 'user' | 'ai_mentor'
  comment_kind TEXT NOT NULL,             -- 'question' | 'submission' | 'evaluation' | 'reply'
  body TEXT NOT NULL,
  rubric_json JSONB,                      -- Populated on 'evaluation' replies (Prism probabilities + Pass/Fail)
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE usage_logs (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,
  action TEXT NOT NULL,                   -- 'podcast' | 'translate' | 'paths' | 'evaluate'
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE journeys ENABLE ROW LEVEL SECURITY;
ALTER TABLE skill_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE note_podcasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE note_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_logs ENABLE ROW LEVEL SECURITY;
```

---

### Component 2: Core Technical Engines (`src/lib/` & `src/app/api/`)

#### [NEW] `src/app/api/podcast/route.ts` & `src/lib/wav.ts` — Single-Host Dan-Martell Mentor Podcast (90s–5m)
- Checks `note_podcasts` cache first → if cached, returns `audio_url` immediately (**₹0**).
- Enforces soft daily cap per user (max 3 fresh podcasts/day to protect 500 credits).
- Generates a tight **single-host** spoken script with `Sarvam-105B`:
  - `quick` (default): **1,350–1,900 chars** (~90s–2m) — 1 Bulbul call (~₹3.40).
  - `deep`: **2,800–4,200 chars** (~3m–5m max) — splits cleanly at sentence boundaries into 2 chunks ≤2,200 chars each, calls `bulbul:v4-flash` (`output_audio_codec: "linear16"`, `speech_sample_rate: 22050`) with one consistent energetic mentor persona, concatenates raw PCM buffers + 44-byte RIFF/WAVE header in pure Node.js (`src/lib/wav.ts`, zero `ffmpeg`!).
  - Structure enforced in prompt: *Sharp 10s hook → Deep practical explanation → Blunt critique of the #1 rookie trap → Real Indian example → Direct action takeaway*.
- Uploads single `.wav` to **Supabase Storage (`podcasts` bucket)** and saves record in `note_podcasts`.

#### [NEW] `src/app/api/roadmap/route.ts` — Smart Non-Trivial Assessment Gating
- Generates 5–6 ordered skills per selected path (~70% soft skills, ~30% practical execution).
- Explicit prompt + schema rule:
  - Mark foundational/orientation modules as `module_type: "concept"` (`assessment_json = null` — no useless busywork!).
  - Mark 2–3 core action checkpoints as `module_type: "milestone"` and accurately classify `assessment.mode`:
    - `ai_evaluated` ONLY if a real deliverable can be pasted as text/code or spoken in ≤28s audio and verified against strict binary criteria.
    - `self_assessed` for real-world/offline/multi-tool deliverables (AI provides a rich **"10/10 Ideal Output Benchmark"**, common red flags, and a 4-item human self-check list).

#### [NEW] `src/app/api/assess/evaluate/route.ts` & `comment/route.ts` — Twitter/X-Style Post & Anti-Sycophancy Thread
- **When user submits an `ai_evaluated` attempt** (text, code, or ≤28s voice transcribed via `Saaras v4`):
  1. Saves user's attempt as a `submission` comment in `assessment_comments`.
  2. Runs **`Sarvam Prism`** (`POST /v2/systemone`, `model: "sarvam-prism"`):
     - Stage 1: `relevance_gate` (`noul` ≥ 0.70 — blocks gibberish/empty/off-topic inputs!).
     - Stage 2: 4 task-specific atomic binary `noul` checks (deterministic pass rule in code: `relevance >= 0.70 && passedChecks >= 3`).
  3. Runs **`Sarvam-105B`** with the locked Prism Pass/Fail verdict to write a sharp, evidence-quoting **AI Mentor Reply Comment** (exact quote + what failed + ready-to-use improved version) and saves it to `assessment_comments`!
- **When user posts a doubt/question comment** under ANY assessment post (either mode):
  - Saves user comment to `assessment_comments` (supporting voice input via `Saaras v4` too!), calls `Sarvam-105B` with the path + note + task + last 8 comments, and appends the AI mentor reply right into the thread!

---

### Component 3: 5-Day Build Plan (Dec 25 → Dec 29 · 100/100 Leaderboard Target)

| Day | Engineering Deliverable | Leaderboard Points |
|---|---|---|
| **Day 1 — Thu Dec 25 (Today)** | Create `.env` + `.gitignore`, scaffold Next.js + Tailwind + Clerk + Supabase + `src/lib/sarvam.ts`, write `supabase/schema.sql`, run `scripts/smoke-test.mjs` live (verifying all 5 Sarvam APIs + Tavily + exact `bulbul:v4-flash` persona IDs), push Commit #1 to public GitHub! | **Started (5)** · Commit #1 (3) · Post #1 (4) |
| **Day 2 — Fri Dec 26** | Wire Clerk auth (with Guest preview for `/`), Supabase DB persistence, `/api/stt`, `/api/paths` (Tavily + 105B → 6–10 grounded paths with real URLs), and build `GoalStudio` + `PathExplorer` UI. | Commit #2 (3) · Post #2 (4) |
| **Day 3 — Sat Dec 27** | Build `/api/roadmap`, `/api/note`, `/api/translate` (`mayura:v1` Hinglish/Tenglish/regional + Supabase cache), `/api/podcast` (Solo 90s–5m Bulbul `linear16` WAV stitch + Supabase Storage), and `MentorNoteView`. Deploy live preview to Vercel! | **Building (15)** · Commit #3 (3) · Post #3 (4) |
| **Day 4 — Sun Dec 28** | Build `AssessmentThread` (Twitter/X-style Post Card + Ideal Output Benchmark drawer + live comment section) + `/api/assess/evaluate` (`Sarvam Prism` + `105B`), `/api/assess/self-check`, and `/api/assess/comment` + credit rate guards. | Commit #4 (3) · Post #4 (4) |
| **Day 5 — Mon Dec 29** | Run `node --test` + `npm run build` + live QA across English/Hinglish/Tenglish/Hindi/Telugu, test anti-sycophancy fail/pass cases, record 2-min demo video, polish `README.md`, submit final form + Sarvam product feedback form. | **Shipped (25)** · **5 Sarvam products (30)** · Streak 5/5 (15) · 5 Posts (20) · Feedback (10) = **100/100** |

---

## Verification Plan

### Automated Tests
1. **Live API & Credit Smoke Test:** `node scripts/smoke-test.mjs` — verifies `sarvam-105b`, `saaras:v4`, `bulbul:v4-flash` (`linear16`), `mayura:v1` (`code-mixed` Roman Hinglish), `sarvam-prism`, and `tavily` with latency and WAV header checks.
2. **Unit Tests:** `node --test tests/core.test.mjs` — tests pure-Node multi-chunk WAV stitching, Mayura ≤900-char sentence chunking, deterministic Prism pass/fail gate math, and Zod validation rejecting paths without real Tavily URLs.
3. **Production Build & Size Check:** `npm run lint && npm run build` — verifies zero TS/ESLint errors and confirms serverless bundle sits comfortably well under Vercel's 250 MB cap.

### Manual End-to-End Verification (Live Vercel URL)
1. **Goal → Up to 10 Paths:** Speak a Hinglish dream goal → verify `Saaras v4` transcribes it, Tavily runs live search, 6–10 distinct paths appear with clickable verified URLs and working filters.
2. **Mentor Note + Language Switch + Solo Podcast (90s–5m):**
   - Verify Concept Notes do NOT force pointless homework, while Applied Milestones show rich real-world tasks.
   - Switch English → Hinglish & Tenglish (`mayura:v1`), refresh → verify instant ₹0 Supabase cache hit.
   - Generate a Solo Mentor Podcast (`Quick ~2m` and test `Deep Dive ~4m`), confirm clear Dan-Martell-style single voice + crisp WAV playback, reload → verify instant ₹0 Supabase Storage replay.
3. **Twitter/X-Style Assessment Post & Comment Thread:**
   - **Mode A (AI-Evaluated):** Submit weak/gibberish reply → verify `Sarvam Prism` posts a **FAIL** comment with exact quoted critique (no sycophancy!). Submit strong pitch/code → verify **PASS** + XP update.
   - **Mode B (Self-Assessed Benchmark):** Verify **"10/10 Ideal Output"** renders cleanly, complete self-check checklist, and test asking a doubt in the comment section below → verify contextual in-thread AI reply persists across reload.
4. **Credit & Hosting Check:** Verify Vercel Hobby dashboard shows clean deploy well within limits, Supabase stores journeys under Clerk `user_id`, `.env` is gitignored, and Sarvam credit balance retains wide headroom inside 500 credits.
