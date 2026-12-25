# Technical Implementation Plan — Architecture, Data Model & API Specification (`udaan-quest`)

> **Scope:** Purely technical blueprint — system architecture, storage adapter (Local JSON → Supabase), 6-table relational schema, 13-language Sarvam AI integration contracts, Clerk Core 3 auth boundaries, `21st.dev` + `reactbits.dev` UI composition, and verification suite.  
> **Runtime Target:** Next.js App Router (TypeScript) + Tailwind CSS v4 on **Vercel Hobby (₹0/mo)** — zero Python backend, zero Google Cloud.

---

## 1. System Architecture & Runtime Topology

```mermaid
flowchart TB
    subgraph Browser["Client — Dark Obsidian Studio (Next.js App Router + Tailwind v4 + Motion)"]
        NAV["Top Bar\nClerk <Show> / <UserButton> + Language Selector (13 styles)"]
        V1["/ (Guest + Authed)\nGoalStudio (Text / <=28s WebM Mic)\n+ PathExplorer (6-10 Grounded Paths)"]
        V2["/dashboard (Clerk Auth)\nSaved Journeys List + XP Summary"]
        V3["/journey/[id] (Clerk Auth)\nPath Switcher + RoadmapSidebar\n+ MentorNoteView + Solo Podcast Player\n+ X-Style AssessmentThread"]
    end

    subgraph Middleware["Auth Boundary (Clerk Core 3)"]
        MW["proxy.ts (Next 16+) / middleware.ts (Next 15)\nBare clerkMiddleware() — route protection via await auth()"]
    end

    subgraph Routes["Next.js Route Handlers — src/app/api/** (Node.js Runtime)"]
        R_STT["POST /api/stt"]
        R_PATHS["POST /api/paths (Guest OK)"]
        R_JOURN["GET/POST /api/journeys"]
        R_ROAD["POST /api/roadmap"]
        R_NOTE["POST /api/note"]
        R_TRANS["POST /api/translate"]
        R_POD["POST /api/podcast\nGET /api/podcasts/file/[name] (Local only)"]
        R_EVAL["POST /api/assess/evaluate"]
        R_SELF["POST /api/assess/self-check"]
        R_COMM["GET/POST /api/assess/comments"]
    end

    subgraph Adapter["Storage Adapter — src/lib/db/index.ts (Zero-Change Swap)"]
        IFACE["DataStore Interface"]
        LOCAL["LocalJsonStore (Phase 1 Local Dev)\n.local-data/db.json + .local-data/podcasts/*.wav"]
        SUPA["SupabaseStore (Phase 2 Vercel Prod)\n6 Postgres Tables + 'podcasts' Storage Bucket"]
    end

    subgraph External["External APIs (Server-Side Only)"]
        TAV["Tavily Search API\n(Live Indian market data + URLs)"]
        S105["Sarvam 105B\n/v2/chat/completions"]
        SAAR["Saaras v4\n/speech-to-text"]
        MAYU["Mayura v1\n/translate (code-mixed / colloquial)"]
        BULB["Bulbul v4-flash\n/text-to-speech (linear16 PCM)"]
        PRIS["Sarvam Prism\n/v2/systemone (binary noul rubrics)"]
    end

    Browser --> MW --> Routes
    Routes --> IFACE
    IFACE -->|"STORAGE_DRIVER=local"| LOCAL
    IFACE -->|"STORAGE_DRIVER=supabase"| SUPA
    R_STT --> SAAR
    R_PATHS --> S105
    R_PATHS <--> TAV
    R_ROAD --> S105
    R_NOTE --> S105
    R_TRANS --> MAYU
    R_POD --> S105
    R_POD --> BULB
    R_EVAL --> PRIS
    R_EVAL --> S105
    R_COMM --> S105
```

### Core Architectural Principles
1. **Single-Runtime Simplicity:** All frontend views and backend route handlers run inside one Next.js project (`Node.js v22.18` locally, Vercel Fluid Compute in production). No Python runtime, no CORS issues, no separate server bills.
2. **Storage Adapter Decoupling:** Every API route imports only `getStore()` from `src/lib/db`. Phase 1 local development persists everything cleanly to `.local-data/db.json` and `.local-data/podcasts/*.wav` (no Supabase account needed to build & test locally!). Phase 2 switches `STORAGE_DRIVER=supabase` (with zero changes to API routes or UI!) for Vercel deployment, where local disk is ephemeral.
3. **Aggressive Credit Caching (500-Credit Shield):** Roadmaps and notes are keyed by `(journey_id, path_id)` so switching among the ≤10 career paths NEVER re-queries Tavily or regenerates prior notes. Podcasts and Mayura translations are cached by content key so replays/re-switches cost **₹0**.

---

## 2. Tech Stack & Dependency Manifest

| Layer | Package / Tool | Version / Spec | Purpose & Bundle Discipline |
|---|---|---|---|
| **Framework** | `next`, `react`, `react-dom`, `typescript` | Latest Next.js App Router (15/16) | Full-stack UI + Node.js API Route Handlers |
| **Styling & UI** | `tailwindcss` (v4), `shadcn`, `lucide-react`, `clsx`, `tailwind-merge` | CSS-first `@theme` | Dark Obsidian Studio tokens + `21st.dev` registry blocks via `npx shadcn@latest add` |
| **Animations** | `motion` (`motion/react`) + selected `reactbits.dev` (`-TS-TW`) | ~20–25 KB gzipped | Lightweight declarative UI motion (`BlurText`, `SpotlightCard`, `ShinyText`, `AnimatedContent`). Avoid heavy Three.js/WebGL backgrounds to keep mobile FPS high and bundle small. |
| **Auth** | `@clerk/nextjs`, `@clerk/ui` | Core 3 (`shadcn` theme) | `<ClerkProvider>` inside `<body>`, async `await auth()`, `<Show>` inside `<Suspense>` |
| **Validation** | `zod` | v3/v4 | Strict schema parsing for all API inputs, LLM JSON outputs, & Tavily source grounding |
| **Sarvam AI** | `sarvamai` + native Node `fetch` | Official TS SDK + REST | `sarvamai` for core calls + typed `fetch` helpers for `/v2/systemone` (`sarvam-prism`) and `linear16` WAV streaming |
| **Prod Database** | `@supabase/supabase-js` | Server-only (`service_role`) | Loaded lazily only when `STORAGE_DRIVER=supabase` |
| **Testing** | Node built-in `node:test` + `tsx` | Zero heavy test runner | Unit tests for WAV stitcher, Mayura chunker, Prism pass/fail math, & storage adapter |

---

## 3. Authentication & Access Matrix (Clerk Core 3)

Per verified Clerk Next.js App Router rules:
- **Middleware filename:** Create `src/proxy.ts` if installed `next >= 16`, or `src/middleware.ts` if `next <= 15`, exporting **bare** `clerkMiddleware()` (never deprecated `createRouteMatcher`).
- **Root Layout:** Mount `<ClerkProvider appearance={{ theme: shadcn }}>` **inside `<body>`** (not wrapping `<html>`), import `@clerk/ui/themes/shadcn.css` in `globals.css`, and wrap server `<Show when="signed-in">` / `<Show when="signed-out">` blocks inside `<Suspense>` so `next build` passes cleanly under Next.js `cacheComponents`.
- **Server-side verification:** Every protected Route Handler calls `const { isAuthenticated, userId } = await auth()` (always `await`!).

### Route Authorization Matrix

| Route / Page | Auth Mode | Behavior When Signed Out (Guest / Judge) | Behavior When Signed In (Clerk) |
|---|---|---|---|
| `/` (Goal Studio + Path Explorer) | **Guest Allowed** | Full interactive Dream Goal input + live Tavily search → ≤10 Path Cards with trade-off filters & sources. Clicking *"Start This Path"* prompts Clerk Sign-In and carries the draft goal/paths seamlessly via `sessionStorage` into `POST /api/journeys` right after login! | Auto-saves generated goal & ≤10 paths into `journeys` and redirects/links straight into `/journey/[id]`. |
| `POST /api/paths` | **Guest Allowed** (IP soft-capped: 3 req/hr/IP) | Runs live Tavily + Sarvam-105B and returns paths JSON (not saved to DB). | Runs live Tavily + Sarvam-105B and persists new `journey` row under `userId`. |
| `POST /api/stt` | **Guest Allowed** (≤4 MB, ≤28s cap) | Allows judges to test voice Dream Goal input on `/` immediately. | Works on `/` AND inside assessment threads. |
| `/dashboard` & `/journey/[id]` | **Clerk Required** | Redirects to Clerk Sign-In (`await auth.protect()`). | Loads user's saved journeys, switchable paths, notes, podcasts, & threads. |
| `/api/journeys`, `/api/roadmap`, `/api/note`, `/api/translate`, `/api/podcast`, `/api/assess/*` | **Clerk Required (`401`)** | Returns `HTTP 401 { error: "Sign in required" }`. | Verifies ownership (`row.user_id === userId`, else `403`), executes, caches & persists. |

---

## 4. Data Architecture & Dual Storage Adapter

### 4.1 Entity-Relationship Diagram (6 Tables + 1 Storage Bucket)

Because a user can have **multiple saved journeys** AND **switch freely among any of the ≤10 career paths** inside a journey without re-searching Tavily or losing progress on another path, roadmaps and skill notes are normalized cleanly around `(journey_id, path_id)`:

```mermaid
erDiagram
    JOURNEYS ||--o{ PATH_ROADMAPS : "selects 1..10 paths"
    PATH_ROADMAPS ||--o{ SKILL_NOTES : "contains 5..6 modules"
    SKILL_NOTES ||--o{ NOTE_TRANSLATIONS : "caches 12 non-EN styles"
    SKILL_NOTES ||--o{ NOTE_PODCASTS : "caches solo WAV audio"
    SKILL_NOTES ||--o{ ASSESSMENT_COMMENTS : "hosts X-style thread"

    JOURNEYS {
        uuid id PK
        text user_id "Clerk userId (user_...)"
        text goal_text
        text preferred_lang "Default en-IN"
        jsonb paths_json "6-10 web-grounded paths + URLs"
        text active_path_id "Currently selected path slug"
        int xp_total "Total earned XP"
        timestamptz created_at
        timestamptz updated_at
    }

    PATH_ROADMAPS {
        uuid id PK
        uuid journey_id FK
        text user_id
        text path_id "Matches paths_json[].id"
        text path_title
        jsonb modules_json "Ordered modules: concept vs milestone"
        timestamptz created_at
    }

    SKILL_NOTES {
        uuid id PK
        uuid roadmap_id FK
        text user_id
        text skill_slug
        text module_type "concept | milestone"
        text base_lang "en-IN (or initial lang)"
        jsonb note_json "Mental model, critique, examples, playbook"
        jsonb assessment_json "NULL for concept; task+rubric+benchmark for milestone"
        boolean completed
        jsonb self_check_state "Checked boxes for self_assessed mode"
        timestamptz created_at
    }

    NOTE_TRANSLATIONS {
        uuid id PK
        uuid note_id FK
        text lang_style "hinglish | tenglish | hi-IN | ... | od-IN"
        jsonb translated_json "Translated note + assessment prompt"
        timestamptz created_at
    }

    NOTE_PODCASTS {
        uuid id PK
        uuid note_id FK
        text lang_style "13 supported language/code-mix styles"
        text duration_mode "quick (90s-2m) | deep (3m-5m)"
        text script_text "Native-script code-mix script sent to Bulbul"
        text audio_url "Local /api/podcasts/file/... OR Supabase Storage URL"
        int duration_seconds
        int char_count
        timestamptz created_at
    }

    ASSESSMENT_COMMENTS {
        uuid id PK
        uuid note_id FK
        text user_id
        text author_role "user | ai_mentor"
        text comment_kind "question | submission | evaluation | reply"
        text input_mode "text | code | audio_transcript"
        text body
        jsonb rubric_json "Prism calibrated probabilities + pass/fail (on evaluation)"
        timestamptz created_at
    }
```

*(Plus a 7th lightweight operational table `usage_logs` — or keep exactly **6 core product tables** and fold rate-limit counters into `usage_logs` as a small 7th operational table. Below we list the exact count clearly: **6 product tables + 1 tiny `usage_logs` credit-guard table = 7 total tables**, plus **1 Supabase Storage bucket named `podcasts`**.)*

---

### 4.2 Phase 1 (Local Dev): `LocalJsonStore` (`src/lib/db/local-store.ts`)
- Activated automatically when `STORAGE_DRIVER=local` (or when `SUPABASE_URL` is unset).
- Stores all 7 collections inside `.local-data/db.json` (gitignored!) using an async write-queue mutex + atomic temp-file rename (`db.json.tmp` → `db.json`) so concurrent Next.js requests never corrupt the file.
- Stores generated podcast `.wav` files in `.local-data/podcasts/<podcastId>.wav`, served cleanly with `Content-Type: audio/wav` and `Accept-Ranges: bytes` via `GET /api/podcasts/file/[filename]` (allowing instant seek/scrubbing in the HTML5 audio player!).

### 4.3 Phase 2 (Vercel Production): Complete Supabase Setup (`supabase/schema.sql`)
When you are ready to deploy to Vercel, you will:
1. Create a free Supabase project.
2. Run `supabase/schema.sql` once in the **Supabase SQL Editor** (creates all **7 tables**, indexes, uniqueness constraints, RLS enablement, and the **`podcasts`** Storage bucket).
3. Set `STORAGE_DRIVER=supabase`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` in `.env` / Vercel Project Settings. **Zero application code changes required.**

#### [NEW] `supabase/schema.sql`
```sql
-- ============================================================================
-- UdaanQuest Supabase Schema (6 Core Tables + 1 Credit-Guard Table + 1 Bucket)
-- Note: Clerk user_id values are TEXT (e.g., "user_2x..."), NEVER UUID.
-- All tables enable RLS; server routes verify Clerk JWTs via await auth()
-- before querying with SUPABASE_SERVICE_ROLE_KEY.
-- ============================================================================

-- 1. User Journeys (Dream Goal + <=10 Grounded Career Paths)
CREATE TABLE journeys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  goal_text TEXT NOT NULL,
  preferred_lang TEXT NOT NULL DEFAULT 'en-IN',
  paths_json JSONB NOT NULL,
  active_path_id TEXT,
  xp_total INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_journeys_user_id ON journeys(user_id, created_at DESC);

-- 2. Path Roadmaps (1 per selected path inside a journey — enables free path switching!)
CREATE TABLE path_roadmaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  journey_id UUID NOT NULL REFERENCES journeys(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  path_id TEXT NOT NULL,
  path_title TEXT NOT NULL,
  modules_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(journey_id, path_id)
);
CREATE INDEX idx_roadmaps_journey ON path_roadmaps(journey_id);

-- 3. Skill Notes & Milestone Assessments
CREATE TABLE skill_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roadmap_id UUID NOT NULL REFERENCES path_roadmaps(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  skill_slug TEXT NOT NULL,
  module_type TEXT NOT NULL CHECK (module_type IN ('concept', 'milestone')),
  base_lang TEXT NOT NULL DEFAULT 'en-IN',
  note_json JSONB NOT NULL,
  assessment_json JSONB,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  self_check_state JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(roadmap_id, skill_slug)
);
CREATE INDEX idx_notes_roadmap ON skill_notes(roadmap_id);

-- 4. Cached Mayura Translations (prevents re-paying ₹2/1K chars on language switches)
CREATE TABLE note_translations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id UUID NOT NULL REFERENCES skill_notes(id) ON DELETE CASCADE,
  lang_style TEXT NOT NULL,
  translated_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(note_id, lang_style)
);

-- 5. Cached Solo Mentor Podcasts (audio files live in Supabase Storage 'podcasts' bucket)
CREATE TABLE note_podcasts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id UUID NOT NULL REFERENCES skill_notes(id) ON DELETE CASCADE,
  lang_style TEXT NOT NULL,
  duration_mode TEXT NOT NULL CHECK (duration_mode IN ('quick', 'deep')),
  script_text TEXT NOT NULL,
  audio_url TEXT NOT NULL,
  duration_seconds INTEGER,
  char_count INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(note_id, lang_style, duration_mode)
);

-- 6. Twitter/X-Style Assessment Thread Comments (Questions, Submissions, Prism Evals, AI Replies)
CREATE TABLE assessment_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id UUID NOT NULL REFERENCES skill_notes(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  author_role TEXT NOT NULL CHECK (author_role IN ('user', 'ai_mentor')),
  comment_kind TEXT NOT NULL CHECK (comment_kind IN ('question', 'submission', 'evaluation', 'reply')),
  input_mode TEXT NOT NULL DEFAULT 'text' CHECK (input_mode IN ('text', 'code', 'audio_transcript')),
  body TEXT NOT NULL,
  rubric_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_comments_note ON assessment_comments(note_id, created_at ASC);

-- 7. Operational Credit-Guard Rate Limit Log (protects your 500 Sarvam credits)
CREATE TABLE usage_logs (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('paths', 'podcast', 'translate', 'evaluate', 'comment')),
  estimated_cost_inr NUMERIC(8,4) DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_usage_user_action_day ON usage_logs(user_id, action, created_at DESC);

-- Enable Row Level Security on all 7 tables (blocks accidental direct anon client access)
ALTER TABLE journeys ENABLE ROW LEVEL SECURITY;
ALTER TABLE path_roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE skill_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE note_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE note_podcasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_logs ENABLE ROW LEVEL SECURITY;

-- Storage Bucket for Solo Podcast .wav files (public read via unguessable UUID path, server-only write)
INSERT INTO storage.buckets (id, name, public)
VALUES ('podcasts', 'podcasts', true)
ON CONFLICT (id) DO NOTHING;
```

---

## 5. Complete 13-Language & Sarvam AI Technical Contracts (`src/lib/sarvam.ts`)

### 5.1 Verified 13-Language / Code-Mix Mapping Table
Critical verified rule from Sarvam docs: **Bulbul v4-flash degrades on romanized Indic words.** Therefore:
- **On-screen Reading (`mayura:v1`)** uses `output_script: "roman"` for Hinglish & Tenglish (comfortable for Gen Z reading) and `"fully-native"` for all 10 native Indian scripts.
- **Spoken Solo Podcasts (`sarvam-105b` → `bulbul:v4-flash`)** ALWAYS write Indic words in their native script blended with English words in Latin script (e.g., `"Client agar discount मांगे तो तुरंत price कम मत करो"` for Hinglish, `"Client discount అడిగితే వెంటనే price తగ్గించకండి"` for Tenglish) so Bulbul speaks with native pronunciation!

| `lang_style` Key | UI Label | `mayura:v1` Target + Mode + Script (Notes) | `bulbul:v4-flash` `language_code` + Persona Tag | Podcast Script Format |
|---|---|---|---|---|
| `en-IN` | English (Default) | *(No translation — baseline)* | `en-IN` · `*_en_*` | Indian English |
| `hinglish` | Hinglish (Mix) | `hi-IN` · `code-mixed` · `roman` | `hi-IN` · `*_enhi_*` | Devanagari + English Latin |
| `tenglish` | Tenglish (Mix) | `te-IN` · `code-mixed` · `roman` | `te-IN` · `*_te_*` | Telugu script + English Latin |
| `hi-IN` | हिन्दी (Hindi) | `hi-IN` · `modern-colloquial` · `fully-native` | `hi-IN` · `*_hi_*` | Everyday Devanagari + English terms |
| `te-IN` | తెలుగు (Telugu) | `te-IN` · `modern-colloquial` · `fully-native` | `te-IN` · `*_te_*` | Everyday Telugu + English terms |
| `ta-IN` | தமிழ் (Tamil) | `ta-IN` · `modern-colloquial` · `fully-native` | `ta-IN` · `*_ta_*` | Everyday Tamil + English terms |
| `kn-IN` | ಕನ್ನಡ (Kannada) | `kn-IN` · `modern-colloquial` · `fully-native` | `kn-IN` · `*_kn_*` | Everyday Kannada + English terms |
| `ml-IN` | മലയാളം (Malayalam) | `ml-IN` · `modern-colloquial` · `fully-native` | `ml-IN` · `*_ml_*` | Everyday Malayalam + English terms |
| `bn-IN` | বাংলা (Bengali) | `bn-IN` · `modern-colloquial` · `fully-native` | `bn-IN` · `*_bn_*` | Everyday Bengali + English terms |
| `mr-IN` | मराठी (Marathi) | `mr-IN` · `modern-colloquial` · `fully-native` | `mr-IN` · `*_mr_*` | Everyday Marathi + English terms |
| `gu-IN` | ગુજરાતી (Gujarati) | `gu-IN` · `modern-colloquial` · `fully-native` | `gu-IN` · `*_gu_*` | Everyday Gujarati + English terms |
| `pa-IN` | ਪੰਜਾਬੀ (Punjabi) | `pa-IN` · `modern-colloquial` · `fully-native` | `pa-IN` · `*_pa_*` | Everyday Gurmukhi + English terms |
| `od-IN` | ଓଡ଼ିଆ (Odia) | `od-IN` · `modern-colloquial` · `fully-native` | `od-IN` · `*_or_*` *(Odia voice ID uses `or`)* | Everyday Odia + English terms |

> **Day-1 Verification Guarantee:** `scripts/smoke-test.mjs` queries `bulbul:v4-flash` once on Day 1 to lock in the **exact live valid persona ID** for all 13 entries into `src/lib/languages.ts` so zero `400 Bad Request` speaker errors can ever occur at runtime!

---

### 5.2 Exact Sarvam API & WAV Stitcher Technical Specs

1. **Saaras v4 (`POST https://api.sarvam.ai/speech-to-text`)**
   - `multipart/form-data`: `file` (browser `audio/webm` ≤28s, ≤4 MB), `model: "saaras:v4"`, `mode: "codemix"`, optional `language_code`.
   - Returns `{ transcript, language_code }`.
2. **Sarvam 105B (`POST https://api.sarvam.ai/v2/chat/completions`)**
   - Model: `sarvam-105b`, OpenAI-compatible JSON + function/tool calling (`web_search`).
   - Strict JSON parsing wrapped with Zod + 1 automatic JSON-repair retry if malformed.
3. **Mayura v1 (`POST https://api.sarvam.ai/translate`)**
   - Hard API cap: **1,000 characters/request**.
   - `src/lib/chunker.ts` splits each note field at sentence boundaries into chunks `<= 880` chars, translates chunks in parallel (`Promise.all`), reassembles cleanly, and caches in `note_translations`.
4. **Bulbul v4-flash + Pure-Node WAV Stitcher (`src/lib/wav.ts`)**
   - Hard API cap: **2,500 characters/request**.
   - Duration modes:
     - `quick` (~90s–2m, default): `Sarvam-105B` writes **1,350–1,900 chars** (1 Bulbul call, ~₹3.40).
     - `deep` (~3m–5m max): `Sarvam-105B` writes **2,800–4,200 chars** → split at sentence boundaries into 2 chunks `<= 2,200` chars each (~₹8.00).
   - Calls `POST https://api.sarvam.ai/text-to-speech` with:
     ```json
     {
       "model": "bulbul:v4-flash",
       "text": "<chunk>",
       "target_language_code": "hi-IN",
       "speaker": "<verified_persona_id>",
       "output_audio_codec": "linear16",
       "speech_sample_rate": 22050,
       "pace": 1.04
     }
     ```
   - `src/lib/wav.ts` decodes each base64 `linear16` PCM chunk, inserts `200ms` silence (`8820` zero bytes at 22050 Hz, 16-bit mono) between chunks, prepends a standard 44-byte RIFF/WAVE header, computes exact `duration_seconds = totalPcmBytes / (22050 * 2)`, and writes the single `.wav` buffer to `getStore().savePodcastAudio(...)` — **zero `ffmpeg` required**.
5. **Sarvam Prism (`POST https://api.sarvam.ai/v2/systemone`)**
   - Used exclusively for `ai_evaluated` milestone submissions (code, written pitches/proposals/emails, or `Saaras v4` voice pitch transcripts).
   - Payload sends `{ model: "sarvam-prism", state: "<task + user submission>", questions: { relevance_gate: { type: "noul", ... }, c1: { type: "noul", ... }, c2: ..., c3: ..., c4: ... } }`.
   - **Deterministic Pass/Fail Math (`src/lib/schemas.ts`):**
     ```ts
     const relevanceProb = prism.relevance_gate.probabilities.yes;
     const criteriaResults = criteriaKeys.map(k => ({
       key: k,
       label: rubricMap[k],
       prob: prism[k].probabilities.yes,
       passed: prism[k].probabilities.yes >= 0.65,
     }));
     const passedCount = criteriaResults.filter(c => c.passed).length;
     const overallPassed = relevanceProb >= 0.70 && passedCount >= Math.ceil(criteriaResults.length * 0.75);
     const scorePercent = relevanceProb < 0.70
       ? Math.round(relevanceProb * 25)
       : Math.round((criteriaResults.reduce((s, c) => s + c.prob, 0) / criteriaResults.length) * 100);
     ```

---

## 6. REST API Contract Specification (`src/app/api/`)

| Endpoint | Method | Auth | Input Body | Output | Cache / Credit Guard |
|---|---|---|---|---|---|
| `/api/stt` | `POST` | Guest OK | `FormData { file, languageCode? }` | `{ transcript, languageCode }` | Hard ≤4 MB & client ≤28s cap |
| `/api/paths` | `POST` | Guest OK | `{ goalText, preferredLang }` | `{ journeyId?, paths[6..10], sources[] }` | Tavily 30-min query cache; IP cap for guests; saves to DB if authed |
| `/api/journeys` | `GET` | Clerk | — | `{ journeys[] }` | DB read only (₹0) |
| `/api/journeys` | `POST` | Clerk | `{ goalText, preferredLang, paths }` | `{ journey }` | Saves guest preview after login (₹0) |
| `/api/journeys/[id]` | `GET` | Clerk | — | `{ journey, roadmaps[], notesByRoadmap }` | DB read only (₹0) |
| `/api/roadmap` | `POST` | Clerk | `{ journeyId, pathId }` | `{ roadmap, alreadyExisted }` | Cached by `(journey_id, path_id)` — path switching = ₹0 |
| `/api/note` | `POST` | Clerk | `{ roadmapId, skillSlug, targetLang? }` | `{ note, cached }` | Cached by `(roadmap_id, skill_slug)` — re-opening = ₹0 |
| `/api/translate` | `POST` | Clerk | `{ noteId, langStyle }` | `{ translated, cached }` | Cached in `note_translations` by `(note_id, lang_style)` |
| `/api/podcast` | `POST` | Clerk | `{ noteId, langStyle, durationMode }` | `{ podcast, cached }` | Cached in `note_podcasts` + Storage; max **3 fresh/day/user** |
| `/api/podcasts/file/[name]` | `GET` | Public* | — | `audio/wav` stream (`Accept-Ranges`) | Local mode only; serves `.local-data/podcasts/<uuid>.wav` |
| `/api/assess/evaluate` | `POST` | Clerk | `{ noteId, inputMode, content }` | `{ userComment, aiEvalComment, xpAwarded }` | Prism binary gate → 105B evidence reply; persists to thread |
| `/api/assess/self-check` | `POST` | Clerk | `{ noteId, checkedIndices[], reflection? }` | `{ completed, xpAwarded }` | Updates `skill_notes.self_check_state` + XP (₹0) |
| `/api/assess/comments` | `GET`/`POST` | Clerk | `POST: { noteId, body, inputMode }` | `{ comments[] }` / `{ userComment, aiReply }` | Persists full X-style thread; 105B context = note + task + last 8 comments |

---

## 7. Twitter/X-Style Assessment & Evaluation Sequence

```mermaid
sequenceDiagram
    actor U as User
    participant UI as AssessmentThread.tsx (X-Style UI)
    participant API as /api/assess/*
    participant PRISM as Sarvam Prism (/v2/systemone)
    participant LLM as Sarvam 105B
    participant DB as Storage Adapter (Local JSON / Supabase)

    Note over UI: Post Card displays Milestone Task + Mode Badge (AI-Evaluated OR Self-Assessed)

    alt Mode A: User submits Code / Pitch / Audio Transcript
        U->>UI: Submit work (or record <=28s audio -> /api/stt)
        UI->>API: POST /api/assess/evaluate
        API->>DB: Insert user 'submission' comment
        API->>PRISM: relevance_gate + 4 binary noul criteria
        PRISM-->>API: Calibrated probabilities (0.00 - 1.00)
        Note over API: Deterministic Pass/Fail computed in TS
        API->>LLM: Locked verdict + submission -> quote evidence + concrete upgrade
        LLM-->>API: Evidence-anchored critique + ready-to-use rewrite
        API->>DB: Insert ai_mentor 'evaluation' comment + award XP if passed
        API-->>UI: Render Prism probability pills + AI reply in thread
    else Mode B: Self-Assessed Real-World Task
        U->>UI: Click "Reveal 10/10 Ideal Output & Red Flags"
        U->>UI: Complete real-world task & tick Self-Check boxes
        UI->>API: POST /api/assess/self-check
        API->>DB: Persist self_check_state + mark completed + award XP
    end

    opt Anytime: User asks a doubt in the Comment Section below the post
        U->>UI: Reply in thread (typed OR voice via Saaras v4)
        UI->>API: POST /api/assess/comments
        API->>DB: Save user 'question' comment + load last 8 comments
        API->>LLM: Contextual mentor reply grounded in path + note + task
        LLM-->>API: Direct, actionable reply
        API->>DB: Save ai_mentor 'reply' comment
        API-->>UI: Append reply immediately to X-style thread
    end
```

---

## 8. UI Design System (`Dark Obsidian Studio` + `21st.dev` + `reactbits.dev`)

### Visual Tokens (`src/app/globals.css` — Tailwind CSS v4 `@theme`)
- **Canvas Background:** `#09090B` (Obsidian)
- **Elevated Surface / Cards:** `#111114` with `1px solid rgba(255, 255, 255, 0.08)` hairline borders (X/Linear style)
- **Hover / Active Surface:** `#18181B` with subtle spotlight border
- **Primary Text:** `#FAFAFA` · **Secondary Text:** `#A1A1AA` · **Muted Meta:** `#71717A`
- **Primary Accent:** `#6366F1` (Electric Indigo) · **Pass / XP Green:** `#10B981` · **Warn / Trade-off Amber:** `#F59E0B` · **Fail / Critique Rose:** `#F43F5E`
- **Typography:** `Inter` / `Geist Sans` for UI & long-form notes (optimal `65ch` measure, `1.7` line-height for Gen Z readability) + `Geist Mono` for numbers (₹ income ranges, Prism probabilities, XP, podcast timestamps).

### Exact `reactbits.dev` & `21st.dev` Component Integration Plan
Installed cleanly into `src/components/ui/` via `npx shadcn@latest add` (source-owned TypeScript + Tailwind):
- **From `reactbits.dev` (`-TS-TW` variants, powered by `motion/react` — zero heavy Three.js!):**
  - `BlurText-TS-TW` — hero headline reveal on `/` (*"Turn your dream lifestyle into a real skill map."*).
  - `SpotlightCard-TS-TW` — mouse-tracking dark obsidian glow on the 6–10 Career Path RPG cards.
  - `ShinyText-TS-TW` — subtle sheen on the *"Live Web-Grounded"* and *"Powered by 5 Sarvam AI Models"* badges.
  - `AnimatedContent-TS-TW` — smooth staggered card reveals for paths, note sections, and newly posted X-thread comments.
- **From `21st.dev` / `shadcn` patterns:**
  - Command-style **Goal Input Bar** (auto-expanding textarea + pulsing push-to-talk mic button + 4 clickable starter goal chips).
  - **Segmented Filter Pills** for filtering the 6–10 paths (`All`, `Highest Freedom`, `Fastest ₹`, `Lowest Risk`, `Flexible Jobs`).
  - **Sticky Bottom/Inline Podcast Bar** (play/pause, seek scrub bar, 1.0x/1.25x/1.5x speed toggle, `Quick ~2m` vs `Deep 3–5m` pill, expandable synchronized script drawer).
  - **X/Twitter-Style Post & Thread Card** (`AssessmentThread.tsx`): clean avatar column + vertical thread connector line linking the Milestone Task Post → User Submission / Question → AI Mentor Evaluation / Reply with inline Prism probability meter bars!

---

## 9. Environment Variables & Cutover Checklist

### `.env.example` (Committed) vs `.env` (Gitignored — Created Upon Approval)
```env
# --- Required Day 1 (Local Mode) ---
SARVAM_API_KEY=
TAVILY_API_KEY=

# --- Clerk Auth (Required Day 1/2 — free Clerk Hobby project) ---
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=

# --- Storage Driver ('local' for Days 1-3 local dev; 'supabase' for Vercel prod) ---
STORAGE_DRIVER=local

# --- Required ONLY when flipping STORAGE_DRIVER=supabase (Vercel Deploy) ---
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
```

### Zero-Friction Cutover: Local JSON → Supabase + Vercel
1. Develop & test 100% locally with `STORAGE_DRIVER=local` (zero Supabase latency or setup friction; inspect `.local-data/db.json` directly while debugging!).
2. Before pushing to Vercel:
   - Paste `supabase/schema.sql` into Supabase SQL Editor → click **Run**.
   - Copy `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` into local `.env`, flip `STORAGE_DRIVER=supabase`, run one smoke test locally against Supabase to verify DB + Storage upload.
   - Add all 7 env vars (with `STORAGE_DRIVER=supabase`) to **Vercel Project Settings** → push to GitHub → live on Vercel Hobby (₹0/mo)!

---

## 10. File-by-File Execution Sequence (Dec 25 → Dec 29)

1. **Day 1 (Thu Dec 25 — Today):**
   - Scaffold Next.js App Router + TypeScript + Tailwind v4 + `shadcn` + `@clerk/nextjs` + `@clerk/ui` + `motion` + `zod` + `sarvamai` + `@supabase/supabase-js`.
   - Create `.env`, `.env.example`, `.gitignore` (ignoring `.env*` and `.local-data/`), `supabase/schema.sql`.
   - Implement `src/lib/sarvam.ts`, `src/lib/wav.ts`, `src/lib/chunker.ts`, `src/lib/tavily.ts`, `src/lib/languages.ts`.
   - Run `scripts/smoke-test.mjs` live to verify all 5 Sarvam APIs + Tavily + exact `bulbul:v4-flash` persona IDs for all 13 language styles.
   - Push **Commit #1** to public GitHub (`Started` 5 pts + Day 1 Streak 3 pts).
2. **Day 2 (Fri Dec 26):**
   - Implement `src/lib/db/types.ts`, `src/lib/db/local-store.ts`, `src/lib/db/supabase-store.ts`, `src/lib/db/index.ts`.
   - Wire Clerk middleware (`proxy.ts`/`middleware.ts`), `layout.tsx` (`ClerkProvider` inside `<body>`, `shadcn` theme), `/api/stt`, `/api/paths` (Tavily tool-calling → 6–10 grounded paths), `/api/journeys`.
   - Build Dark Obsidian `/` (`GoalStudio` + `PathExplorer` with `SpotlightCard`, `BlurText`, `ShinyText`) and `/dashboard` (saved journeys).
   - Push **Commit #2**.
3. **Day 3 (Sat Dec 27):**
   - Implement `/api/roadmap` (per-path caching + smart `concept` vs `milestone` gating), `/api/note` (Dan-Martell-style structured notes), `/api/translate` (`mayura:v1` across all 13 styles + cache), `/api/podcast` (single-host 90s–5m Bulbul `linear16` + pure-Node WAV stitch + local/Supabase Storage cache), and `/api/podcasts/file/[name]`.
   - Build `/journey/[id]` with Path Switcher, `RoadmapSidebar`, and `MentorNoteView` (13-language selector + Sticky Solo Podcast Player).
   - Push **Commit #3**.
4. **Day 4 (Sun Dec 28):**
   - Implement `/api/assess/evaluate` (`Sarvam Prism` deterministic binary gates + `105B` evidence reply), `/api/assess/self-check`, and `/api/assess/comments` (Twitter/X thread Q&A with text or `Saaras v4` voice input).
   - Build `AssessmentThread.tsx` (X-style Post Card, Ideal Output Benchmark drawer, live thread connector, inline Prism probability bars).
   - Flip `STORAGE_DRIVER=supabase`, run `supabase/schema.sql`, verify live Supabase + Storage, and deploy live to **Vercel Hobby** (`Building` 15 pts).
   - Push **Commit #4**.
5. **Day 5 (Mon Dec 29):**
   - Run automated unit suite (`node --test tests/core.test.mjs`), `npm run lint && npm run build`, and full manual QA on deployed Vercel URL across English, Hinglish, Tenglish, Hindi, Telugu, and regional languages.
   - Finalize `README.md` (architecture diagram, setup steps, 5 Sarvam APIs list, demo link/clip), push **Commit #5**, submit final hackathon form + Sarvam feedback form (`100/100` leaderboard target).

---

## 11. Verification Plan

### Automated Tests
1. **Live Sarvam + Tavily Smoke Test (`node scripts/smoke-test.mjs`):**
   - Probes `sarvam-105b`, `saaras:v4`, `mayura:v1` (`hinglish` Roman + `te-IN` native), `bulbul:v4-flash` (`linear16` multi-chunk WAV stitch + verifies exact active persona IDs across all 13 language styles), `sarvam-prism` (`noul` probabilities), and `tavily`.
   - Asserts HTTP 200, valid RIFF/WAVE header bytes, and prints latency (ms) per service.
2. **Core Unit Test Suite (`node --test tests/core.test.mjs`):**
   - `wav.ts`: verifies concatenating 2 raw `linear16` PCM buffers produces valid 44-byte RIFF/WAVE header with exact expected byte length and `duration_seconds`.
   - `chunker.ts`: verifies splitting 2,600-char notes never yields a chunk `> 900` chars and preserves sentence order.
   - `schemas.ts`: verifies deterministic Prism pass/fail rejects gibberish (`relevance < 0.70`), rejects partial passes (`< 75%` checks), and passes strong attempts (`>= 0.70` relevance & `>= 3/4` checks).
   - `local-store.ts`: verifies CRUD for multi-journey + multi-path switching (`(journey_id, path_id)` isolation), translation cache hits, podcast cache hits, and ordered X-thread comments.
3. **Static & Build Verification:**
   - `npm run lint && npm run build` (plus `npx -y clerk@latest doctor` after Clerk setup).

### Manual End-to-End QA Checklist (Local JSON → Vercel + Supabase)
- [ ] **Guest Preview (`/`):** Unauthenticated user speaks Hinglish goal → `Saaras v4` transcribes → Tavily runs live → 6–10 paths render with real clickable URLs and working trade-off filters → clicking *"Start This Path"* prompts Clerk login and auto-saves the journey into `/journey/[id]`.
- [ ] **Multi-Journey & Path Switching:** Switch from Path #1 to Path #4 inside a journey, then switch back to Path #1 → verify Path #1's roadmap, notes, podcasts, and comments restore from cache with **zero** new Tavily/LLM calls.
- [ ] **13-Language Switch + Caching:** Switch an English note to Hinglish (Roman), Tenglish (Roman), Hindi (native), and Telugu (native) → verify natural output; toggle back and forth → verify instant cache hit (0 Sarvam calls).
- [ ] **Solo Podcast (90s–5m):** Generate `Quick (~2m)` in Hinglish and `Deep (3–5m)` in English/Telugu → verify crisp single-host Dan-Martell delivery, clean scrubbing/speed control, and ₹0 cached replay after reload.
- [ ] **Anti-Sycophancy X-Style Thread:**
  - Mode A (`ai_evaluated`): Submit gibberish (`"test 123"`) and weak price-caving pitch → verify Prism posts **FAIL** comment with exact quote + upgrade; submit strong attempt → verify **PASS** + XP increment.
  - Mode B (`self_assessed`): Reveal **10/10 Ideal Output**, ask a voice/text doubt in the comment section below → verify contextual AI Mentor reply persists across reload; complete checklist → verify milestone completes + XP updates.
- [ ] **Production Cutover:** Flip `STORAGE_DRIVER=supabase`, verify all 7 tables + `podcasts` bucket populate cleanly on Vercel Hobby, confirm `.env` and `.local-data/` are gitignored, and confirm wide remaining buffer inside 500 Sarvam credits.
