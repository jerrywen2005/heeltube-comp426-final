# HeelTube — context for Claude

HeelTube is a YouTube-style video site for the UNC Chapel Hill community (COMP 426 final project; team: Jerry Wen, Luke Aiello, Daniel Wang). Only `@unc.edu` accounts. Every user has a **personal channel**; clubs, classes, and organizations get **org channels** that many members post to. Channel owners give **badges** (Teacher, TA, Officer) that show next to a member's name *in that channel*.

Read before coding: `docs/architecture.md` (why things are built this way), `docs/api.md` (every endpoint and the file that implements it), `docs/team.md` (who owns what). `AGENTS.md` applies too: this is Next.js 16, whose APIs differ from older versions — check `node_modules/next/dist/docs/` when unsure.

## Source of truth

The team's submitted design docs (kept in Google Docs, not in this repo) define the features, the 10 tables, and the 40 REST endpoints. The repo's copy of that contract is:

- `server/db/schema.ts`: tables and columns
- `docs/api.md`: every endpoint, its auth level, and its exact request and response shape
- `server/models/inputs.ts` (requests) and `server/models/responses.ts` (shared JSON objects)

Names must stay as they are. If you need to change a shape, change `responses.ts`, the endpoint, and `docs/api.md` in the same PR, and tell Jerry so the Google Doc can be updated.

## Before you start

1. Have Jerry add you as a collaborator on `jerrywen2005/heeltube-comp426-final`, then clone it.
2. Get the shared `.env` values privately from Jerry or Luke and copy `.env.example` to `.env`. `DATABASE_URL` must use port **6543** (transaction pooler); 5432 runs out of connections. Never commit `.env`.
3. `npm install`, then `gh auth login` (needed to open PRs).
4. Check what is already done in `docs/team.md` before starting a task.

## Stack

Next.js 16 App Router + TypeScript, Tailwind v4 + shadcn/ui, TanStack React Query, Zod v3, Drizzle ORM (v1 RC, `defineRelations`), Supabase (Postgres, Auth, Storage), Vercel. The structure follows the course's A05 "Oriole" app, but the API is **REST route handlers, not tRPC**.

## How a request flows

Page (client component) → `apiFetch("/api/...")` in a React Query hook → route handler in `app/api/**/route.ts` wrapped in `route()` → validate with a Zod model from `server/models/inputs.ts` → check auth (`server/auth/subject.ts`) and permissions (`server/auth/permissions.ts`) → query with Drizzle (`server/db`) → serialize with `server/queries/*` into a type from `server/models/responses.ts` → `json(...)`.

Files never go through the API: the browser gets a signed URL from `POST /api/uploads`, uploads to Supabase Storage, and sends only the path (`utils/supabase/storage.ts`).

## Rules

- The server connects with `DATABASE_URL`, which **bypasses RLS**. Every permission check must happen in the route handler, via `server/auth/permissions.ts`. Never trust ids or paths from the client without checking ownership.
- Throw `badRequest` / `forbidden` / `notFound` / `unauthorized` from `server/http.ts`; never build error responses by hand.
- Return the shared shapes from `server/models/responses.ts`; reuse the serializers in `server/queries/` instead of writing new ones.
- Public pages work logged out. Protected pages call `requireUser()` in their `page.tsx` server component.
- Comments in code explain *why* (decisions, constraints), not what each line does. Keep code simple, at a college-course level. No new npm libraries without asking the team. Adding shadcn/ui components (`npx shadcn@latest add dialog`) is fine; they go in `components/ui/`.
- Only Jerry edits `server/db/schema.ts`; ask in the group chat for schema changes.

## Git workflow

- Branch from `main` per feature (`feature/search-api`, `feature/ui-theme`, `chore/...`). Make several small commits, one concern each.
- Open a pull request to `main`; a teammate reviews and merges on GitHub. Never merge locally.
- Never commit `.env`. Do not add AI attribution (`Co-Authored-By`, "Generated with ...") to commits or PRs.

## Commands

```bash
npm run dev        # http://localhost:3000
npm run typecheck  # next typegen + tsc (route handler types come from typegen)
npm run lint
npm run build
npm run db:push    # push server/db/schema.ts to Supabase (Luke/Jerry only)
```
