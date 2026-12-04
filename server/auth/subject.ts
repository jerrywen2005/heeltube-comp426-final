/**
 * Who is making the request. Supabase Auth stores the session in cookies;
 * `getClaims()` verifies the JWT, so `subject.id` can be trusted as the
 * caller's profile id (profiles share ids with auth users).
 */

import { createSupabaseServerClient } from "@/utils/supabase/clients/server";
import { unauthorized } from "@/server/http";
import type { Subject } from "@/server/models/auth";

/** The signed-in user, or null for public endpoints that work logged out. */
export async function getSubject(): Promise<Subject | null> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  return data ? { id: data.claims.sub } : null;
}

/** The signed-in user; throws 401 for "Auth required: Yes" endpoints. */
export async function requireSubject(): Promise<Subject> {
  const subject = await getSubject();
  if (!subject) throw unauthorized();
  return subject;
}
