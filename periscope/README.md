# Periscope

**A fully local competitive-intelligence situation room for a single small business.**

Periscope watches a handful of competitors using only _public_ sources, runs the
evidence through an intelligence pipeline (Claude when available, deterministic
seed analysis otherwise), and presents a Presidential-Daily-Brief-style readout:
a daily brief, a radar, per-competitor dossiers, a war room, an actions board, a
timeline, and a website-diff viewer.

Everything runs on your machine. The only outbound network calls are to public
collectors (the competitor's own website / sitemap / public ATS board / RSS /
Google News RSS / Reddit's public JSON) and, optionally, the Claude API. There is
**no telemetry and no third-party analytics**.

The seeded demo (one self company + three competitors in an Edmonton–Calgary
commercial-HVAC niche) is **always usable with no API key and no network** —
seed mode is mandatory and is the default.

---

## Architecture

Monorepo via npm workspaces:

```
periscope/
├── shared/     @periscope/shared — TypeScript types shared by server + client
├── server/     Fastify + better-sqlite3 + collectors + intelligence pipeline
├── client/     React + Vite + Tailwind + TanStack Query + react-router + recharts
├── data/       SQLite DB (periscope.db) + collector cache  (git-ignored)
└── .env.example
```

- **Server** (`@periscope/server`): Node + TypeScript + Fastify. SQLite on disk at
  `data/periscope.db` via `better-sqlite3`. Collectors use `cheerio`,
  `rss-parser`, and (optionally) `playwright` chromium. Scheduling via
  `node-cron`. Intelligence via `@anthropic-ai/sdk` with `zod` validation.
- **Client** (`@periscope/client`): React SPA. Dark, near-black situation-room
  theme with a restrained warm-gold accent (`#C9A96E`), condensed display type
  (Saira Condensed) and a mono classification face (JetBrains Mono).
- **Shared** (`@periscope/shared`): the single source of truth for all types.

### LIVE vs. SEEDED

The persistent header always shows the current mode:

- **SEEDED** (default): no outbound calls. The rich seeded intelligence stands in
  for live data, so the demo is fully functional offline and with no API key.
- **LIVE**: requires `PERISCOPE_MODE=live` **and** an `ANTHROPIC_API_KEY`. Then
  collectors run politely against public sources and Claude produces the
  assessments (cached + zod-validated, with automatic fall-back to seed analysis
  on any failure).

---

## Quick start (demo runbook)

```bash
# 1. Install (root installs all workspaces)
npm install

# 2. Build shared types, server, and client
npm run build

# 3. (optional) configure env — the demo works without this
cp .env.example .env       # leave ANTHROPIC_API_KEY blank to stay in SEEDED mode

# 4. Seed the database (also happens automatically on first server start)
npm run seed

# 5. Run the server (serves the built client on the same port)
npm start
#   → http://localhost:8000
```

Open <http://localhost:8000>. You should see **The Principal's Daily Brief** with
the `SEEDED` badge in the header, four monitored entities, and an `ELEVATED`
portfolio threat driven by "Frost Peak's" entry into Edmonton.

### Development mode (hot reload, two ports)

```bash
npm run dev
#   server → http://localhost:8000   (tsx watch)
#   client → http://localhost:5173   (Vite, proxies /api to :8000)
```

### Going LIVE

```bash
# in .env
ANTHROPIC_API_KEY=sk-ant-...        # read ONLY by the server, never the frontend
PERISCOPE_MODE=live
```

Restart the server, then click **Run Cycle** in the header (or `POST /api/run`).
Collectors will run politely (robots.txt honored, per-host rate limiting, on-disk
caching) and Claude will generate assessments. If a key is missing or a call
fails, Periscope silently falls back to seed analysis — the UI never breaks.

### Snapshot-to-seed

After a LIVE cycle you can freeze the real intelligence into a portable JSON seed:

```bash
npm run build          # ensure server/dist exists
npm run snapshot       # writes data/seed-export.json
```

---

## API surface

| Method | Path                    | Purpose                                   |
| ------ | ----------------------- | ----------------------------------------- |
| GET    | `/api/status`           | mode (LIVE/SEEDED), last/next run, counts |
| GET    | `/api/brief`            | the Daily Brief digest                    |
| GET    | `/api/companies`        | list companies                            |
| POST   | `/api/companies`        | create (CRUD)                             |
| GET    | `/api/companies/:id`    | dossier: signals, jobs, assessment        |
| PATCH  | `/api/companies/:id`    | update                                    |
| DELETE | `/api/companies/:id`    | remove                                    |
| POST   | `/api/discover`         | auto-discovery from a domain              |
| GET    | `/api/signals`          | raw signals (optionally `?companyId=`)    |
| GET    | `/api/assessments`      | all assessments                           |
| GET    | `/api/jobs`             | all tracked job postings                  |
| GET    | `/api/diff?companyId=`  | sentence-level website diff               |
| GET    | `/api/snapshots?companyId=` | snapshot history                      |
| GET    | `/api/timeline`         | unified chronological feed                |
| GET    | `/api/actions`          | actions board                             |
| POST   | `/api/actions`          | log a manual action                       |
| PATCH  | `/api/actions/:id`      | change action status                      |
| POST   | `/api/run`              | run a full collect + assess cycle         |

---

## Collectors (polite by design)

All outbound requests go through one polite client (`server/src/collectors/polite.ts`):

- honors `robots.txt`,
- enforces a per-host rate limit (`COLLECT_RATE_LIMIT_MS`, default 4s),
- caches responses on disk (`COLLECT_CACHE_TTL_MIN`, default 12h),
- identifies itself with a descriptive `User-Agent`.

| Collector | Source                                              |
| --------- | --------------------------------------------------- |
| website   | homepage snapshot + content-hash diff               |
| sitemap   | `sitemap.xml` watch for newly-added pages           |
| ats       | public Greenhouse JSON board API, or careers page   |
| rss       | configured RSS feeds + Google News RSS by name      |
| reddit    | Reddit's public `search.json` per subreddit         |
| review    | **no-op** — enabled only with an official first-party API |

### Hard constraints (enforced)

- **Never** collects Indeed, Glassdoor, Google Reviews/Maps, or Yelp — these
  hosts are on a hard blocklist (`server/src/config.ts`) and the reviews
  collector is a deliberate no-op until you wire an official, consented API.
- Local-first: SQLite on disk; the only outbound calls are the public collectors
  above and the Claude API.
- `ANTHROPIC_API_KEY` is read from the **server environment only** and is never
  sent to or exposed in the frontend.

---

## Deploying the preview in the Perplexity sandbox

The frontend talks to the backend through a typed fetch wrapper
(`client/src/lib/api.ts`). It uses a `__PORT_8000__` placeholder that resolves to
a same-origin relative path locally and to the deploy proxy path after
deployment, so API calls work in both environments. The app avoids
`localStorage` / `sessionStorage` / `indexedDB` / cookies entirely (it uses
in-memory React state and the backend DB), and uses hash-based routing so it
works inside the sandboxed iframe.

---

## Known limitations

- **Playwright chromium** is an optional dependency. If the browser binary isn't
  installed, the website collector degrades to a polite static `fetch` (still
  fully functional for most sites). Run `npx playwright install chromium` to
  enable JS-rendered capture.
- LIVE collection depends on the real availability and structure of each public
  source; collectors fail soft and fall back to seeded content.
- Reviews intelligence is intentionally disabled (see hard constraints).
- The seeded companies/URLs use `*.example.ca` placeholders for the offline demo.
