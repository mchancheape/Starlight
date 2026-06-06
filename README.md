# Starlight ☀️

Your personal interview coach. Upload your CV, choose the job you're targeting,
and practise answering behavioural questions — with live **STAR-L** feedback
(Situation, Task, Action, Result, Learning) on every answer, a score, what you
missed, and a model example.

## Getting started

New here / non-technical? Follow **[SETUP.md](./SETUP.md)** — it walks you
through the three free accounts (Supabase, Anthropic/Claude, Vercel) and getting
the app running, step by step.

Quick version for developers:

```bash
npm install
cp .env.local.example .env.local   # then fill in your keys (see SETUP.md)
npm run dev                          # http://localhost:3000  (use Chrome/Edge)
```

Run the database setup once: paste `supabase/schema.sql` into the Supabase SQL
Editor and Run it.

## Tech

- **Next.js 16** (App Router, TypeScript) + **Tailwind CSS v4** + **Framer Motion**
- **Supabase** — auth, Postgres (with row-level security), and CV file storage
- **Claude API** (`claude-opus-4-8`) — CV analysis, question generation, STAR-L
  scoring, and example answers (reads PDFs natively; uses web search/fetch for
  job-description research)
- Speech-to-text via the browser **Web Speech API** (with a typed fallback)

## Project structure

| Path | What it is |
|---|---|
| `app/page.tsx` | Animated landing ("Ready to shine?") |
| `app/login/` | Email + password auth |
| `app/start/` | Intake: CV upload + job + question count |
| `app/api/` | Server routes: research-job, analyze-cv, score, summary |
| `lib/supabase/` | Browser/server clients + session proxy |
| `supabase/schema.sql` | Database tables, RLS policies, storage bucket |
