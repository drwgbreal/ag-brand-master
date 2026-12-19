# AG! — Brand Master

An all-in-one **Brand Master** spatial web application for creative directors, brand designers, and campaign strategists. Built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, and **Supabase** (Postgres + Auth + Realtime + Storage).

> **Product Boundary:** AG! focuses strictly on spatial creative direction, brand identity systems, mood boarding, campaign planning, and visual layout curation—not vector path editing or UI prototyping.

---

## Features

- **Calm Spatial Canvas:** Soft neutral `#F4F4F5` surface with toggleable dot grid, snap-to-grid, layout lock, pan (`Space + Drag` or middle-click), zoom (`Ctrl/Cmd + Scroll` + zoom pill), multi-select marquee, 4-corner resize handles, z-index layering toolbar, SVG connectors, freehand draw annotation tool, and `Cmd/Ctrl + Z` undo/redo history.
- **Purpose-Built Smart Brand Blocks:** Image Cards (with one-click client-side **Extract Palette from Image**), Pantone-style Color Swatches (Color Wheel, `EyeDropper` API, HEX/RGB/HSL/CMYK, **WCAG Contrast Checker**), Editorial Notes (inherit board typography), Typography Specimens (live Google Fonts pairings), Logo & Contrast Tester, Campaign Brief / Shot List, Nested Sub-boards, Presentation Frames, Columns, To-do lists, Tables, Links, Comments, and File cards.
- **8 Pre-Made Templates:** Featured **Brand Mood Board**, Brand DNA & Messaging, Living Brand Guidelines, Campaign Concept & Art Direction, Photoshoot / Video Shot List, Competitor Landscape / Brand Audit, Social Feed & Grid Planner, and Client Pitch & Approval Board.
- **Privacy & Custom Shareable Links:** Private by default with strict RLS. Share via clean URLs like `/b/oathtaking-campaign` with `Entire Board` vs. `Published Frames Only` visibility, role permissions (`view`, `comment`, `edit`), optional passcode protection, and optional expiration date.
- **Universal Importer & Connectors:** SSRF-safe URL Open Graph importer (`/api/import/url`), permanent image copy storage into `ag-assets`, official **Are.na**, **Unsplash**, and **Pinterest (REST API v5 + OAuth 2.0)** connectors, plus MCP-ready headless API routes (`/api/v1/boards`, `/api/v1/boards/[id]/blocks`, `/api/v1/boards/[id]/swatches`).

---

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Supabase Database & Storage

1. Create a new project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run the full contents of [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql). This idempotently creates all tables, triggers, Row-Level Security policies, Realtime publications, and the `ag-assets` storage bucket.
3. **CORS for HTML5 `<canvas>` Palette Extraction & PNG/PDF Export:**
   - Supabase Storage public buckets serve `Access-Control-Allow-Origin: *` by default on GET/HEAD requests.
   - If you route Storage through a custom domain or CDN, ensure it returns:
     ```
     Access-Control-Allow-Origin: *
     Access-Control-Allow-Methods: GET, HEAD, OPTIONS
     Access-Control-Allow-Headers: Range, Content-Type
     Access-Control-Expose-Headers: Content-Length, Content-Range, ETag
     ```

### 3. Environment Variables

Copy `.env.example` to `.env.local` and fill in your keys:

```bash
cp .env.example .env.local
openssl rand -hex 32 # paste into APP_ENCRYPTION_SECRET
```

Optional external connectors:
- **Are.na:** Public channels work with no token. Set `ARENA_ACCESS_TOKEN` for higher limits or private channels.
- **Unsplash:** Set `UNSPLASH_ACCESS_KEY` from [unsplash.com/oauth/applications](https://unsplash.com/oauth/applications).
- **Pinterest:** Set `PINTEREST_CLIENT_ID`, `PINTEREST_CLIENT_SECRET`, and `PINTEREST_REDIRECT_URI` once approved at [developers.pinterest.com](https://developers.pinterest.com/apps/). While unset, AG! displays a graceful *Setup Required* state.

### 4. Run Locally

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000), create an account, and launch your first **Brand Mood Board**.

---

## MCP-Ready Headless API

Generate a Bearer token inside any board's **Settings → API Tokens** modal, then call:

```bash
curl -H "Authorization: Bearer ag_YOUR_TOKEN" \
  http://localhost:3000/api/v1/boards

curl -X POST -H "Authorization: Bearer ag_YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Terracotta","hex":"#C06C4A"}' \
  http://localhost:3000/api/v1/boards/BOARD_ID/swatches
```
