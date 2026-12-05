# HeelTube

A YouTube-style video platform for the UNC Chapel Hill community (COMP 426 final project by Luke Aiello, Daniel Wang, and Jerry Wen).

Sign up with an `@unc.edu` email, watch and upload videos, like, comment, and subscribe. Clubs, classes, and organizations get **org channels** that many members post to, and channel owners give **badges** (Teacher, TA, Officer) so viewers can tell official posts apart.

**Live site:** https://heeltube-comp426-final-vkpr.vercel.app

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind + shadcn/ui · React Query · Zod · Drizzle ORM · Supabase (Postgres, Auth, Storage) · Vercel

## Team

| Member | Contributions |
| --- | --- |
| Luke Aiello | Initial project plan, Supabase setup and security, search, demo slideshow |
| Daniel Wang | Detailed planning: the project description and the database schema and API documentation; UI theme and polish |
| Jerry Wen | Architecture, database schema, API, pages, deployment |
| Everyone | Demo video recording |

## Getting started

```bash
npm install
cp .env.example .env   # fill in the shared Supabase values (ask Luke)
npm run dev            # http://localhost:3000
```

Setting up a fresh Supabase project: run `npm run db:push`, then follow [supabase/README.md](supabase/README.md).

## Docs

- [docs/architecture.md](docs/architecture.md): how it works and why
- [docs/api.md](docs/api.md): every endpoint and the file that implements it
- [docs/team.md](docs/team.md): who owns what
- [CLAUDE.md](CLAUDE.md): conventions for AI assistants (useful for humans too)

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate route types, then `tsc` |
| `npm run db:push` | Push the Drizzle schema to Supabase |
