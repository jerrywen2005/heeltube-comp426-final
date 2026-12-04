# Supabase setup

The tables come from Drizzle (`server/db/schema.ts`); everything Drizzle cannot express is plain SQL here. Run in order in the Supabase SQL editor after `npm run db:push`:

| File | What it does | Owner |
| --- | --- | --- |
| `sql/01_signup_trigger.sql` | Creates profile + personal channel on sign-up; blocks non-`@unc.edu` emails | ✅ |
| `sql/02_seed_badges.sql` | Teacher / TA / Officer badge rows | ✅ |
| `sql/03_rls.sql` | Enable RLS, public read policies | Luke |
| `sql/04_storage_policies.sql` | Users may only write to their own `<uid>/` folder | Luke |
| `sql/05_seed_demo.sql` (optional) | Demo channels and content | Luke |

Every file should be safe to re-run (`create or replace`, `on conflict do nothing`, `drop ... if exists`).

**After every `npm run db:push`, re-run `sql/03_rls.sql`.** The Drizzle schema declares no RLS policies, so a push may drop the policies and turn RLS back off. Check with `select tablename, rowsecurity from pg_tables where schemaname = 'public';` (every row should be `true`).
