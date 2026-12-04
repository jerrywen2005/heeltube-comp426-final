"use client";

/**
 * Uploads a file from the browser straight to Supabase Storage.
 *
 * 1. Ask our API for a signed upload URL (it picks a path under the user's id).
 * 2. Send the bytes to Storage with that token; Vercel never sees the file.
 * 3. Return the path, which the caller saves with a normal API request.
 *
 * Size and type are checked here first so the user hears "too big" right
 * away instead of after a long upload; the API checks again.
 */

import {
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  type UploadBucket,
} from "@/server/models/inputs";
import { apiFetch } from "@/utils/api/client";
import { createSupabaseComponentClient } from "./clients/component";

export async function uploadFile(bucket: UploadBucket, file: File): Promise<string> {
  const max = bucket === "videos" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  if (file.size > max) {
    throw new Error(`${file.name} is larger than ${max / 1024 / 1024} MB.`);
  }

  const { path, token } = await apiFetch<{ path: string; token: string }>(
    "/api/uploads",
    {
      method: "POST",
      body: {
        bucket,
        fileName: file.name,
        contentType: file.type,
        sizeBytes: file.size,
      },
    },
  );

  const supabase = createSupabaseComponentClient();
  const { error } = await supabase.storage
    .from(bucket)
    .uploadToSignedUrl(path, token, file, { contentType: file.type });
  if (error) throw new Error(`Upload failed: ${error.message}`);

  return path;
}

/** Reads a video file's length in seconds without uploading it. */
export function readVideoDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    const url = URL.createObjectURL(file);
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(video.duration) ? Math.round(video.duration) : null);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    video.src = url;
  });
}
