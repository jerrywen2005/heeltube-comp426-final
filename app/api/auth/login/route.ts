/** POST /api/auth/login: signs in and sets the Supabase session cookie. */

import { db } from "@/server/db";
import { badRequest, json, readBody, route } from "@/server/http";
import { LoginInput } from "@/server/models/inputs";
import { toProfileSummary } from "@/server/queries/profiles";
import { createSupabaseServerClient } from "@/utils/supabase/clients/server";

export const POST = route(async (req) => {
  const input = await readBody(req, LoginInput);
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.auth.signInWithPassword(input);
  if (error) throw badRequest(error.message);

  const profile = await db.query.profilesTable.findFirst({
    where: { id: data.user.id },
  });
  if (!profile) throw badRequest("This account has no profile.");

  return json({ user: toProfileSummary(profile) });
});
