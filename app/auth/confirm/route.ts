/**
 * GET /auth/confirm: the link in the confirmation email lands here.
 *
 * Supabase's email template must point to
 * `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`
 * (set in the Supabase dashboard). Verifying the token signs the user in.
 */

import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/utils/supabase/clients/server";

export async function GET(req: NextRequest) {
  const tokenHash = req.nextUrl.searchParams.get("token_hash");
  const type = req.nextUrl.searchParams.get("type") as EmailOtpType | null;

  if (tokenHash && type) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) return NextResponse.redirect(new URL("/", req.url));
  }
  return NextResponse.redirect(new URL("/login?error=confirmation", req.url));
}
