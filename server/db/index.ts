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

// `prepare: false` is required by Supabase's transaction pooler.
const client = postgres(process.env.DATABASE_URL!, { prepare: false });

export const db = drizzle({ client, relations });
