# OSC.ME web prototype

Next.js app: marketing site, student portal, educator portal, and the analysis pipeline
(Gemini observes, the deterministic engine in `src/lib/engine` marks).

## Run locally
```bash
cd web
npm install
npm run dev          # http://localhost:3000
```
Accounts and recordings are stored in `web/.data/` (git-ignored). The Gemini key is read from
`web/.env.local` or the repository-root `.env.local` (`GEMINI_API_KEY` or `GEMINI_OSCME_API_KEY`).

## Tests
```bash
npm test             # engine unit tests (deterministic)
```
`OSCME_PROVIDER=replay` replays recorded model output instead of calling Gemini. It exists for automated
browser tests only; reports produced this way show the model as `replay-fixture`.

## Hosting
See `docs/DEPLOY.md` at the repository root (Vercel + Supabase, London region).

## Where things are
- `src/lib/station/respiratory.ts` station, draft rubric, "counts as done" definitions
- `src/lib/ai/` prompts, response schemas, Gemini provider
- `src/lib/engine/` evidence ledger and marking rules (+ tests)
- `src/lib/pipeline.ts` upload → prepare → survey → verify → score
- `src/lib/store/` local JSON store and Supabase store
- `supabase/migrations/` database schema (RLS on every table)
