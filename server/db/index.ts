/**
 * The shared Drizzle client. Only server code (route handlers) may import it.
 *
 * This connects as the database owner through `DATABASE_URL`, which bypasses
 * Row Level Security. That is deliberate: every write goes through our API,
 * and the API is where permission checks live (see `server/auth/permissions.ts`).
 * RLS still protects the tables from direct access with the public key.
 */

import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { relations } from "@/server/db/relations";

// In development every hot reload re-runs this file. Without reusing the
// client, each reload opened a new pool and the three of us quickly hit
// Supabase's connection limit ("max clients reached"), so the API failed.
const globalForDb = globalThis as unknown as { pgClient?: postgres.Sql };

// `prepare: false` is required by Supabase's transaction pooler (port 6543),
// which DATABASE_URL must use; the session pooler (5432) allows only 15
// connections for the whole team. A small `max` keeps each server's share low.
const client = globalForDb.pgClient ?? postgres(process.env.DATABASE_URL!, { prepare: false, max: 5 });
if (process.env.NODE_ENV !== "production") globalForDb.pgClient = client;

export const db = drizzle({ client, relations });
