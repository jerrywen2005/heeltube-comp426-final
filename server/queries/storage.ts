/**
 * The database stores Storage *paths*; the API returns full public URLs.
 * All four buckets are public, so a URL is just the path appended to the
 * project's public storage endpoint, with no Supabase call needed.
 */

import type { UploadBucket } from "@/server/models/inputs";

export function publicUrl(bucket: UploadBucket, path: string): string;
export function publicUrl(bucket: UploadBucket, path: string | null): string | null;
export function publicUrl(bucket: UploadBucket, path: string | null) {
  if (!path) return null;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
}
