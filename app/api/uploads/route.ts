/**
 * POST /api/uploads: returns a one-time signed upload URL.
 *
 * Vercel rejects request bodies over 4.5 MB, so file bytes never pass through
 * our API. The browser asks for a signed URL here, uploads the file straight
 * to Supabase Storage, then sends only the returned `path` to another
 * endpoint (e.g. POST /api/videos). Every path starts with the uploader's id,
 * which is how the API later checks that a path belongs to the caller.
 */

import { requireSubject } from "@/server/auth/subject";
import { badRequest, json, readBody, route } from "@/server/http";
import { CreateUploadInput } from "@/server/models/inputs";
import { createSupabaseServerClient } from "@/utils/supabase/clients/server";

export const POST = route(async (req) => {
  const subject = await requireSubject();
  const input = await readBody(req, CreateUploadInput);

  const safeName = input.fileName.toLowerCase().replace(/[^a-z0-9.]+/g, "-");
  const path = `${subject.id}/${Date.now()}-${safeName}`;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.storage
    .from(input.bucket)
    .createSignedUploadUrl(path);
  if (error) throw badRequest(`Could not start upload: ${error.message}`);

  return json({ path: data.path, signedUrl: data.signedUrl, token: data.token });
});
