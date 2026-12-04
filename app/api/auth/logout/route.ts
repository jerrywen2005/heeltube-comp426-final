/** POST /api/auth/logout: ends the session and clears the cookie. */

import { requireSubject } from "@/server/auth/subject";
import { json, route } from "@/server/http";
import { createSupabaseServerClient } from "@/utils/supabase/clients/server";

export const POST = route(async () => {
  await requireSubject();
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  return json({ success: true });
});
