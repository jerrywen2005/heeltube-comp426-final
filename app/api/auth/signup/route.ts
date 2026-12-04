/**
 * POST /api/auth/signup
 *
 * Sign-up goes through our API (not straight to Supabase from the browser)
 * so the @unc.edu rule and username checks happen on the server. Supabase
 * Auth creates the account; the `on_auth_user_created` trigger then creates
 * the profile and personal channel from the metadata passed below.
 */

import { db } from "@/server/db";
import { badRequest, json, readBody, route } from "@/server/http";
import { SignUpInput } from "@/server/models/inputs";
import { createSupabaseServerClient } from "@/utils/supabase/clients/server";

export const POST = route(async (req) => {
  const input = await readBody(req, SignUpInput);

  // The username also becomes the personal channel handle, so it must be free
  // in both places. Checking first gives a clear error instead of a failed trigger.
  const [profile, channel] = await Promise.all([
    db.query.profilesTable.findFirst({ where: { username: input.username } }),
    db.query.channelsTable.findFirst({ where: { handle: input.username } }),
  ]);
  if (profile || channel) throw badRequest("That username is taken.");

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: { username: input.username, display_name: input.displayName },
      emailRedirectTo: `${req.nextUrl.origin}/auth/confirm`,
    },
  });
  if (error || !data.user) throw badRequest(error?.message ?? "Sign up failed.");

  return json(
    { userId: data.user.id, message: "Check your UNC email to confirm" },
    201,
  );
});
